// ============================================================================
// Affiliate Stats — Edge Function
// Cross-chapter reporting for affiliates (Licensees)
// Returns aggregate KPIs across all chapters owned by the affiliate's org
// ============================================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

serve(async (req) => {
  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      {
        global: { headers: { Authorization: req.headers.get("Authorization")! } },
      }
    );

    const { data: { user }, error: userError } = await supabaseClient.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { "Content-Type": "application/json" } });
    }

    // Get user's orgs (affiliate or platform_admin)
    const { data: userOrgs } = await supabaseClient
      .from("user_roles")
      .select("org_id, role")
      .eq("user_id", user.id)
      .in("role", ["affiliate", "platform_admin"]);

    const orgIds = userOrgs?.map(r => r.org_id).filter(Boolean) || [];
    const isAdmin = userOrgs?.some(r => r.role === "platform_admin");

    // Non-affiliate/non-admin users should get 403, not 404
    if (!isAdmin && orgIds.length === 0) {
      return new Response(JSON.stringify({ error: "Forbidden: Affiliate or admin access required" }), { status: 403, headers: { "Content-Type": "application/json" } });
    }

    // Get all chapters for these orgs (or all if admin)
    let chaptersQuery = supabaseClient
      .from("chapters")
      .select("id, name, city, state, status, visibility, member_count, created_at");

    if (!isAdmin && orgIds.length > 0) {
      chaptersQuery = chaptersQuery.in("org_id", orgIds);
    } else if (!isAdmin) {
      return new Response(JSON.stringify({ error: "No organizations found" }), { status: 404, headers: { "Content-Type": "application/json" } });
    }

    const { data: chapters } = await chaptersQuery.order("created_at", { ascending: false });

    if (!chapters || chapters.length === 0) {
      return new Response(JSON.stringify({
        chapters: [],
        stats: {
          total_chapters: 0,
          active_chapters: 0,
          total_members: 0,
          avg_members_per_chapter: 0,
        },
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }

    const chapterIds = chapters.map(c => c.id);

    // Get aggregate referral stats across all chapters
    const { data: referralStats } = await supabaseClient
      .from("referrals")
      .select("status, estimated_value")
      .in("chapter_id", chapterIds);

    const totalReferrals = referralStats?.length || 0;
    const totalEstimatedValue = referralStats?.reduce((sum, r) => sum + (r.estimated_value || 0), 0) || 0;
    const closedWon = referralStats?.filter(r => r.status === "closed_won").length || 0;
    const closedLost = referralStats?.filter(r => r.status === "closed_lost").length || 0;

    // Get aggregate meeting stats
    const { data: meetingStats } = await supabaseClient
      .from("meetings")
      .select("status")
      .in("chapter_id", chapterIds);

    const totalMeetings = meetingStats?.length || 0;
    const completedMeetings = meetingStats?.filter(m => m.status === "completed").length || 0;

    // Get pending member requests
    const { data: pendingMembers } = await supabaseClient
      .from("chapter_members")
      .select("id, chapter_id")
      .in("chapter_id", chapterIds)
      .eq("membership_status", "pending");

    // Get recent affiliate activity
    const { data: recentActivity } = await supabaseClient
      .from("affiliate_activity_log")
      .select("*")
      .eq("affiliate_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20);

    const activeChapters = chapters.filter(c => c.status === "active");
    const totalMembers = chapters.reduce((sum, c) => sum + (c.member_count || 0), 0);

    return new Response(JSON.stringify({
      chapters,
      stats: {
        total_chapters: chapters.length,
        active_chapters: activeChapters.length,
        suspended_chapters: chapters.filter(c => c.status === "suspended").length,
        total_members: totalMembers,
        avg_members_per_chapter: chapters.length > 0 ? Math.round(totalMembers / chapters.length) : 0,
        total_referrals: totalReferrals,
        total_estimated_value: totalEstimatedValue,
        closed_won: closedWon,
        closed_lost: closedLost,
        win_rate: (closedWon + closedLost) > 0
          ? Math.round((closedWon / (closedWon + closedLost)) * 100)
          : 0,
        total_meetings: totalMeetings,
        completed_meetings: completedMeetings,
        pending_member_requests: pendingMembers?.length || 0,
      },
      recent_activity: recentActivity || [],
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
});
