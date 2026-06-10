// ============================================================================
// Schedule Meeting — Edge Function
// Request a 1-on-1 networking meeting with another chapter member
// ============================================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

interface ScheduleMeetingInput {
  chapter_id: string;
  receiver_id: string;
  type: "coffee" | "lunch" | "virtual" | "phone" | "other";
  notes?: string;
  suggested_times?: string[];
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

    const { chapter_id, receiver_id, type, notes, suggested_times }: ScheduleMeetingInput = await req.json();

    if (!chapter_id || !receiver_id || !type) {
      return new Response(JSON.stringify({ error: "chapter_id, receiver_id, and type are required" }), { status: 400, headers: { "Content-Type": "application/json" } });
    }

    // Verify both users are members of this chapter
    const { data: senderMembership } = await supabaseClient
      .from("chapter_members")
      .select("id")
      .eq("chapter_id", chapter_id)
      .eq("user_id", user.id)
      .eq("membership_status", "approved")
      .maybeSingle();

    const { data: receiverMembership } = await supabaseClient
      .from("chapter_members")
      .select("id")
      .eq("chapter_id", chapter_id)
      .eq("user_id", receiver_id)
      .eq("membership_status", "approved")
      .maybeSingle();

    const senderHasRole = await supabaseClient
      .from("user_roles")
      .select("id")
      .eq("chapter_id", chapter_id)
      .eq("user_id", user.id)
      .in("role", ["member", "chapter_leader", "affiliate"])
      .maybeSingle();

    const receiverHasRole = await supabaseClient
      .from("user_roles")
      .select("id")
      .eq("chapter_id", chapter_id)
      .eq("user_id", receiver_id)
      .in("role", ["member", "chapter_leader", "affiliate"])
      .maybeSingle();

    if (!senderMembership && !senderHasRole.data) {
      return new Response(JSON.stringify({ error: "You are not an approved member of this chapter" }), { status: 403, headers: { "Content-Type": "application/json" } });
    }

    if (!receiverMembership && !receiverHasRole.data) {
      return new Response(JSON.stringify({ error: "Recipient is not a member of this chapter" }), { status: 400, headers: { "Content-Type": "application/json" } });
    }

    // Create the meeting request
    const { data, error: insertError } = await supabaseClient
      .from("meetings")
      .insert({
        chapter_id,
        requester_id: user.id,
        receiver_id,
        type,
        notes,
        status: "pending",
      })
      .select(`
        id, chapter_id, requester_id, receiver_id, type, notes, status, created_at,
        requester:profiles!meetings_requester_id_fkey(full_name, business_name),
        receiver:profiles!meetings_receiver_id_fkey(full_name, business_name)
      `)
      .single();

    if (insertError) {
      return new Response(JSON.stringify({ error: insertError.message }), { status: 500, headers: { "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ message: "Meeting request sent", data }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
});