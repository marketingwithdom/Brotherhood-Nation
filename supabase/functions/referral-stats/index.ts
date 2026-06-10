// ============================================================================
// Referral Stats — Edge Function
// Get KPI statistics for a chapter's referrals and meetings
// Returns aggregate data for dashboard display
// ============================================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

interface StatsQuery {
  chapter_id: string;
}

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

    const { chapter_id }: StatsQuery = await req.json();
    if (!chapter_id) {
      return new Response(JSON.stringify({ error: "chapter_id is required" }), { status: 400, headers: { "Content-Type": "application/json" } });
    }

    // Verify the user has access to this chapter via RLS
    const { data: chapter, error: chapterError } = await supabaseClient
      .from("chapters")
      .select("id")
      .eq("id", chapter_id)
      .single();

    if (chapterError || !chapter) {
      return new Response(JSON.stringify({ error: "Chapter not found or access denied" }), { status: 404, headers: { "Content-Type": "application/json" } });
    }

    // Get referral stats using the DB function
    const { data: referralStats, error: refError } = await supabaseClient
      .rpc("get_chapter_referral_stats", { target_chapter_id: chapter_id });

    // Get meeting stats using the DB function
    const { data: meetingStats, error: meetingError } = await supabaseClient
      .rpc("get_chapter_meeting_stats", { target_chapter_id: chapter_id });

    // Get monthly KPI summaries
    const { data: referralMonthly } = await supabaseClient
      .from("referral_kpi_summary")
      .select("*")
      .eq("chapter_id", chapter_id)
      .eq("period", "monthly")
      .order("period_start", { ascending: false })
      .limit(6);

    const { data: meetingMonthly } = await supabaseClient
      .from("meeting_kpi_summary")
      .select("*")
      .eq("chapter_id", chapter_id)
      .eq("period", "monthly")
      .order("period_start", { ascending: false })
      .limit(6);

    // Get recent referrals
    const { data: recentReferrals } = await supabaseClient
      .from("referrals")
      .select(`
        id, description, estimated_value, status, created_at,
        sender:profiles!referrals_sender_id_fkey(full_name, business_name),
        receiver:profiles!referrals_receiver_id_fkey(full_name, business_name)
      `)
      .eq("chapter_id", chapter_id)
      .order("created_at", { ascending: false })
      .limit(10);

    // Get upcoming meetings
    const { data: upcomingMeetings } = await supabaseClient
      .from("meetings")
      .select(`
        id, type, status, scheduled_at, notes,
        requester:profiles!meetings_requester_id_fkey(full_name, business_name),
        receiver:profiles!meetings_receiver_id_fkey(full_name, business_name)
      `)
      .eq("chapter_id", chapter_id)
      .in("status", ["pending", "accepted"])
      .order("scheduled_at", { ascending: true })
      .limit(10);

    return new Response(JSON.stringify({
      referral_stats: referralStats?.[0] || {},
      meeting_stats: meetingStats?.[0] || {},
      referral_monthly_trend: referralMonthly || [],
      meeting_monthly_trend: meetingMonthly || [],
      recent_referrals: recentReferrals || [],
      upcoming_meetings: upcomingMeetings || [],
    }), { status: 200, headers: { "Content-Type": "application/json" } });

  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
});