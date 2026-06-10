// ============================================================================
// Event RSVP — Edge Function
// Members can RSVP to events and chapter leaders can view/manage RSVPs
// ============================================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

type RsvpAction = "rsvp" | "update" | "cancel";

interface RsvpInput {
  action: RsvpAction;
  event_id?: string;
  status?: "going" | "maybe" | "not_going";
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

    const input: RsvpInput = await req.json();
    if (!input.action || !input.event_id) {
      return new Response(JSON.stringify({ error: "action and event_id are required" }), { status: 400, headers: { "Content-Type": "application/json" } });
    }

    // Verify event exists
    const { data: event, error: eventError } = await supabaseClient
      .from("events")
      .select("id, chapter_id, max_attendees, attendee_count")
      .eq("id", input.event_id)
      .single();

    if (eventError || !event) {
      return new Response(JSON.stringify({ error: "Event not found" }), { status: 404, headers: { "Content-Type": "application/json" } });
    }

    if (input.action === "rsvp") {
      if (!input.status) {
        return new Response(JSON.stringify({ error: "status is required for rsvp" }), { status: 400, headers: { "Content-Type": "application/json" } });
      }

      // Check if already RSVP'd
      const { data: existing } = await supabaseClient
        .from("event_rsvps")
        .select("status")
        .eq("event_id", input.event_id)
        .eq("user_id", user.id)
        .maybeSingle();

      if (existing) {
        return new Response(JSON.stringify({ error: "You already have an RSVP for this event", current_status: existing.status }), { status: 409, headers: { "Content-Type": "application/json" } });
      }

      // Check capacity
      if (input.status === "going" && event.max_attendees && (event.attendee_count || 0) >= event.max_attendees) {
        return new Response(JSON.stringify({ error: "Event is at full capacity" }), { status: 400, headers: { "Content-Type": "application/json" } });
      }

      const { data, error: insertError } = await supabaseClient
        .from("event_rsvps")
        .insert({ event_id: input.event_id, user_id: user.id, status: input.status })
        .select()
        .single();

      if (insertError) {
        return new Response(JSON.stringify({ error: insertError.message }), { status: 500, headers: { "Content-Type": "application/json" } });
      }

      return new Response(JSON.stringify({ message: "RSVP recorded", data }), { status: 200, headers: { "Content-Type": "application/json" } });
    }

    if (input.action === "update" || input.action === "cancel") {
      if (!input.status && input.action === "update") {
        return new Response(JSON.stringify({ error: "status is required for update" }), { status: 400, headers: { "Content-Type": "application/json" } });
      }

      const newStatus = input.action === "cancel" ? "not_going" : input.status;
      const { data, error: updateError } = await supabaseClient
        .from("event_rsvps")
        .update({ status: newStatus })
        .eq("event_id", input.event_id)
        .eq("user_id", user.id)
        .select()
        .single();

      if (updateError) {
        return new Response(JSON.stringify({ error: updateError.message }), { status: 500, headers: { "Content-Type": "application/json" } });
      }

      return new Response(JSON.stringify({
        message: input.action === "cancel" ? "RSVP cancelled" : "RSVP updated",
        data,
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ error: "Invalid action" }), { status: 400, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
});