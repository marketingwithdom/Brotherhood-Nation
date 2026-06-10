// ============================================================================
// Admin Stats — Edge Function
// Platform-wide dashboard for Super Admin (HQ)
// Returns aggregate metrics across the entire Brotherhood Nation network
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
    if (userError || !user) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { "Content-Type": "application/json" } });

    // Verify platform admin
    const { data: adminRole } = await supabaseClient
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "platform_admin")
      .maybeSingle();

    if (!adminRole) return new Response(JSON.stringify({ error: "Forbidden: Admins only" }), { status: 403, headers: { "Content-Type": "application/json" } });

    // Get all orgs
    const { data: orgs } = await supabaseClient.from("organizations").select("*").order("created_at", { ascending: false });
    const { data: chapters } = await supabaseClient.from("chapters").select("*").order("created_at", { ascending: false });
    const { data: profiles } = await supabaseClient.from("profiles").select("id, created_at");
    const { data: roles } = await supabaseClient.from("user_roles").select("role");
    const { data: referrals } = await supabaseClient.from("referrals").select("status, estimated_value");
    const { data: meetings } = await supabaseClient.from("meetings").select("status");
    const { data: events } = await supabaseClient.from("events").select("id");
    const { data: pendingApps } = await supabaseClient.from("license_applications").select("id").eq("status", "pending");
    const { data: pendingMembers } = await supabaseClient.from("chapter_members").select("id").eq("membership_status", "pending");
    const { data: subscriptions } = await supabaseClient.from("chapter_subscriptions").select("status");

    const totalOrgs = orgs?.length || 0;
    const totalChapters = chapters?.length || 0;
    const activeChapters = chapters?.filter(c => c.status === "active").length || 0;
    const suspendedChapters = chapters?.filter(c => c.status === "suspended").length || 0;
    const totalUsers = profiles?.length || 0;
    const totalAffiliates = roles?.filter(r => r.role === "affiliate").length || 0;
    const totalAdmins = roles?.filter(r => r.role === "platform_admin").length || 0;
    const totalLeaders = roles?.filter(r => r.role === "chapter_leader").length || 0;
    const totalMembers = roles?.filter(r => r.role === "member").length || 0;
    const totalReferrals = referrals?.length || 0;
    const totalReferralValue = referrals?.reduce((s, r) => s + (r.estimated_value || 0), 0) || 0;
    const closedWon = referrals?.filter(r => r.status === "closed_won").length || 0;
    const totalMeetings = meetings?.length || 0;
    const completedMeetings = meetings?.filter(m => m.status === "completed").length || 0;
    const totalEvents = events?.length || 0;
    const activeSubscriptions = subscriptions?.filter(s => s.status === "active").length || 0;

    // Get recent admin audit log
    const { data: recentActivity } = await supabaseClient
      .from("admin_audit_log")
      .select("*, admin:profiles!admin_audit_log_admin_id_fkey(full_name)")
      .order("created_at", { ascending: false })
      .limit(50);

    // Get recent applications
    const { data: recentApps } = await supabaseClient
      .from("license_applications")
      .select("*, applicant:profiles!license_applications_user_id_fkey(full_name, email)")
      .order("created_at", { ascending: false })
      .limit(20);

    // Get monthly new users (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const monthlySignups = profiles?.filter(p => new Date(p.created_at) >= sixMonthsAgo)
      .reduce((acc: Record<string, number>, p) => {
        const month = new Date(p.created_at).toISOString().slice(0, 7);
        acc[month] = (acc[month] || 0) + 1;
        return acc;
      }, {}) || {};

    return new Response(JSON.stringify({
      overview: {
        total_organizations: totalOrgs,
        total_chapters: totalChapters,
        active_chapters: activeChapters,
        suspended_chapters: suspendedChapters,
        total_users: totalUsers,
        total_affiliates: totalAffiliates,
        total_chapter_leaders: totalLeaders,
        total_members: totalMembers,
        total_admins: totalAdmins,
      },
      engagement: {
        total_referrals: totalReferrals,
        total_referral_value: totalReferralValue,
        closed_won: closedWon,
        win_rate: totalReferrals > 0 ? Math.round((closedWon / totalReferrals) * 100) : 0,
        total_meetings: totalMeetings,
        completed_meetings: completedMeetings,
        total_events: totalEvents,
      },
      pending: {
        license_applications: pendingApps?.length || 0,
        member_requests: pendingMembers?.length || 0,
      },
      subscriptions: {
        total: subscriptions?.length || 0,
        active: activeSubscriptions,
      },
      monthly_signups: monthlySignups,
      recent_activity: recentActivity || [],
      recent_applications: recentApps || [],
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
});