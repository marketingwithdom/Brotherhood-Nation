// ============================================================================
// Update Meeting Status — Edge Function
// Accept, decline, complete, or cancel a meeting request
// ============================================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

type MeetingAction = "accepted" | "declined" | "completed" | "cancelled";

interface UpdateMeetingInput {
  meeting_id: string;
  action: MeetingAction;
  scheduled_at?: string;
  meeting_link?: string;
  location_details?: string;
  duration_minutes?: number;
  feedback?: string;
  rating?: number;
  cancelled_reason?: string;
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

    const { meeting_id, action, scheduled_at, meeting_link, location_details, duration_minutes, feedback, rating, cancelled_reason }: UpdateMeetingInput = await req.json();

    if (!meeting_id || !action) {
      return new Response(JSON.stringify({ error: "meeting_id and action are required" }), { status: 400, headers: { "Content-Type": "application/json" } });
    }

    // Fetch the meeting
    const { data: meeting, error: meetingError } = await supabaseClient
      .from("meetings")
      .select("*")
      .eq("id", meeting_id)
      .single();

    if (meetingError || !meeting) {
      return new Response(JSON.stringify({ error: "Meeting not found" }), { status: 404, headers: { "Content-Type": "application/json" } });
    }

    // Validate authorization based on action
    const isRequester = meeting.requester_id === user.id;
    const isReceiver = meeting.receiver_id === user.id;

    // Check if user has chapter leader role or admin privileges
    const { data: chapterRole } = await supabaseClient
      .from("user_roles")
      .select("role")
      .eq("chapter_id", meeting.chapter_id)
      .eq("user_id", user.id)
      .in("role", ["chapter_leader", "affiliate", "platform_admin"])
      .maybeSingle();

    // Also check for platform_admin at the org level (may not have chapter-level role)
    const { data: adminRole } = await supabaseClient
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "platform_admin")
      .maybeSingle();

    const isAdmin = chapterRole?.role === "platform_admin" || !!adminRole;
    const isChapterLeader = chapterRole?.role === "chapter_leader" || chapterRole?.role === "affiliate";

    // Action authorization
    switch (action) {
      case "accepted":
        if (!isReceiver && !isChapterLeader && !isAdmin) {
          return new Response(JSON.stringify({ error: "Only the recipient can accept a meeting" }), { status: 403, headers: { "Content-Type": "application/json" } });
        }
        break;
      case "declined":
        if (!isReceiver && !isChapterLeader && !isAdmin) {
          return new Response(JSON.stringify({ error: "Only the recipient can decline a meeting" }), { status: 403, headers: { "Content-Type": "application/json" } });
        }
        break;
      case "completed":
        if (!isRequester && !isReceiver && !isChapterLeader && !isAdmin) {
          return new Response(JSON.stringify({ error: "Only participants or leaders can complete a meeting" }), { status: 403, headers: { "Content-Type": "application/json" } });
        }
        break;
      case "cancelled":
        if (!isRequester && !isReceiver && !isChapterLeader && !isAdmin) {
          return new Response(JSON.stringify({ error: "Only participants or leaders can cancel a meeting" }), { status: 403, headers: { "Content-Type": "application/json" } });
        }
        break;
    }

    // Validate status transitions
    const validTransitions: Record<string, MeetingAction[]> = {
      pending: ["accepted", "declined", "cancelled"],
      accepted: ["completed", "cancelled"],
      completed: [],
      cancelled: [],
      declined: [],
    };

    const allowed = validTransitions[meeting.status] || [];
    if (!allowed.includes(action)) {
      return new Response(JSON.stringify({ error: `Cannot transition from '${meeting.status}' to '${action}'` }), { status: 400, headers: { "Content-Type": "application/json" } });
    }

    // Build update payload
    const updatePayload: Record<string, unknown> = { status: action };
    if (action === "accepted" && scheduled_at) updatePayload.scheduled_at = scheduled_at;
    if (meeting_link) updatePayload.meeting_link = meeting_link;
    if (location_details) updatePayload.location_details = location_details;
    if (duration_minutes) updatePayload.duration_minutes = duration_minutes;
    if (feedback) updatePayload.feedback = feedback;
    if (rating !== undefined) updatePayload.rating = rating;
    if (cancelled_reason) updatePayload.cancelled_reason = cancelled_reason;

    const { data, error: updateError } = await supabaseClient
      .from("meetings")
      .update(updatePayload)
      .eq("id", meeting_id)
      .select()
      .single();

    if (updateError) {
      return new Response(JSON.stringify({ error: updateError.message }), { status: 500, headers: { "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ message: `Meeting ${action}`, data }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
});