// ============================================================================
// Create Event — Edge Function
// Chapter leaders and members can create events for their chapter
// ============================================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

interface CreateEventInput {
  chapter_id: string;
  title: string;
  description?: string;
  category?: string;
  type?: string;
  start_time: string;
  end_time?: string;
  is_virtual?: boolean;
  virtual_meeting_url?: string;
  address_line1?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  max_attendees?: number;
  cover_image_url?: string;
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

    const input: CreateEventInput = await req.json();
    if (!input.chapter_id || !input.title || !input.start_time) {
      return new Response(JSON.stringify({ error: "chapter_id, title, and start_time are required" }), { status: 400, headers: { "Content-Type": "application/json" } });
    }

    // Verify user can create events in this chapter
    const { data: membership } = await supabaseClient
      .from("chapter_members")
      .select("id")
      .eq("chapter_id", input.chapter_id)
      .eq("user_id", user.id)
      .eq("membership_status", "approved")
      .maybeSingle();

    const { data: userRole } = await supabaseClient
      .from("user_roles")
      .select("role")
      .eq("chapter_id", input.chapter_id)
      .eq("user_id", user.id)
      .in("role", ["chapter_leader", "affiliate", "member"])
      .maybeSingle();

    if (!membership && !userRole?.data) {
      return new Response(JSON.stringify({ error: "You must be a chapter member to create events" }), { status: 403, headers: { "Content-Type": "application/json" } });
    }

    // Determine if event needs moderation
    const isLeader = userRole?.data?.role === "chapter_leader" || userRole?.data?.role === "affiliate";
    const requires_moderation = !isLeader;

    // Build location JSON from structured fields
    const location_parts = [input.address_line1, input.city, input.state, input.zip_code].filter(Boolean).join(", ");

    const { data, error: insertError } = await supabaseClient
      .from("events")
      .insert({
        chapter_id: input.chapter_id,
        title: input.title,
        description: input.description || null,
        category: input.category || input.type || "networking",
        type: input.type || input.category || "networking",
        start_time: input.start_time,
        end_time: input.end_time || null,
        is_virtual: input.is_virtual || false,
        virtual_meeting_url: input.virtual_meeting_url || null,
        location: location_parts || null,
        address_line1: input.address_line1 || null,
        city: input.city || null,
        state: input.state || null,
        zip_code: input.zip_code || null,
        max_attendees: input.max_attendees || null,
        cover_image_url: input.cover_image_url || null,
        is_approved: !requires_moderation,
        requires_moderation,
        updated_by: user.id,
      })
      .select()
      .single();

    if (insertError) {
      return new Response(JSON.stringify({ error: insertError.message }), { status: 500, headers: { "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({
      message: requires_moderation ? "Event created and pending approval" : "Event created successfully",
      data,
    }), { status: 200, headers: { "Content-Type": "application/json" } });

  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
});