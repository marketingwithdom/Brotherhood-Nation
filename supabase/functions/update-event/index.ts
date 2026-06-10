// ============================================================================
// Update Event — Edge Function
// Chapter leaders can update event details, approve/reject events
// ============================================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

interface UpdateEventInput {
  event_id: string;
  title?: string;
  description?: string;
  category?: string;
  start_time?: string;
  end_time?: string;
  is_virtual?: boolean;
  virtual_meeting_url?: string;
  address_line1?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  max_attendees?: number;
  cover_image_url?: string;
  is_approved?: boolean;
  requires_moderation?: boolean;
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

    const input: UpdateEventInput = await req.json();
    if (!input.event_id) {
      return new Response(JSON.stringify({ error: "event_id is required" }), { status: 400, headers: { "Content-Type": "application/json" } });
    }

    // Fetch the event
    const { data: event, error: eventError } = await supabaseClient
      .from("events")
      .select("*")
      .eq("id", input.event_id)
      .single();

    if (eventError || !event) {
      return new Response(JSON.stringify({ error: "Event not found" }), { status: 404, headers: { "Content-Type": "application/json" } });
    }

    // Verify user has permission (chapter leader, affiliate, or admin)
    const { data: userRole } = await supabaseClient
      .from("user_roles")
      .select("role")
      .eq("chapter_id", event.chapter_id)
      .eq("user_id", user.id)
      .in("role", ["chapter_leader", "affiliate", "platform_admin"])
      .maybeSingle();

    if (!userRole?.data) {
      // Check platform admin at org level
      const { data: adminRole } = await supabaseClient
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "platform_admin")
        .maybeSingle();

      if (!adminRole?.data) {
        return new Response(JSON.stringify({ error: "Only chapter leaders can update events" }), { status: 403, headers: { "Content-Type": "application/json" } });
      }
    }

    // Build update payload
    const updatePayload: Record<string, unknown> = { updated_by: user.id };

    if (input.title !== undefined) updatePayload.title = input.title;
    if (input.description !== undefined) updatePayload.description = input.description;
    if (input.category !== undefined) updatePayload.category = input.category;
    if (input.start_time !== undefined) updatePayload.start_time = input.start_time;
    if (input.end_time !== undefined) updatePayload.end_time = input.end_time;
    if (input.is_virtual !== undefined) updatePayload.is_virtual = input.is_virtual;
    if (input.virtual_meeting_url !== undefined) updatePayload.virtual_meeting_url = input.virtual_meeting_url;
    if (input.address_line1 !== undefined) updatePayload.address_line1 = input.address_line1;
    if (input.city !== undefined) updatePayload.city = input.city;
    if (input.state !== undefined) updatePayload.state = input.state;
    if (input.zip_code !== undefined) updatePayload.zip_code = input.zip_code;
    if (input.max_attendees !== undefined) updatePayload.max_attendees = input.max_attendees;
    if (input.cover_image_url !== undefined) updatePayload.cover_image_url = input.cover_image_url;
    if (input.is_approved !== undefined) updatePayload.is_approved = input.is_approved;
    if (input.requires_moderation !== undefined) updatePayload.requires_moderation = input.requires_moderation;

    // Rebuild location if address fields changed
    const addrParts = [
      input.address_line1 ?? event.address_line1,
      input.city ?? event.city,
      input.state ?? event.state,
      input.zip_code ?? event.zip_code,
    ];
    if (input.address_line1 || input.city || input.state || input.zip_code) {
      updatePayload.location = addrParts.filter(Boolean).join(", ");
    }

    const { data, error: updateError } = await supabaseClient
      .from("events")
      .update(updatePayload)
      .eq("id", input.event_id)
      .select()
      .single();

    if (updateError) {
      return new Response(JSON.stringify({ error: updateError.message }), { status: 500, headers: { "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ message: "Event updated successfully", data }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
});