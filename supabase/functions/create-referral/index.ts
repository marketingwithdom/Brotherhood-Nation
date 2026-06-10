// ============================================================================
// Create Referral — Edge Function
// Send a business referral to another chapter member
// ============================================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

interface CreateReferralInput {
  chapter_id: string;
  receiver_id: string;
  description: string;
  estimated_value?: number;
  referral_type?: "client" | "partner" | "vendor" | "employee" | "investor" | "other";
  referral_source?: "chapter_meeting" | "event" | "direct" | "online" | "other";
  follow_up_date?: string;
  notes?: string;
  tags?: string[];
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

    const { chapter_id, receiver_id, description, estimated_value, referral_type, referral_source, follow_up_date, notes, tags }: CreateReferralInput = await req.json();

    if (!chapter_id || !receiver_id || !description) {
      return new Response(JSON.stringify({ error: "chapter_id, receiver_id, and description are required" }), { status: 400, headers: { "Content-Type": "application/json" } });
    }

    // Verify sender is a chapter member
    const { data: senderMembership } = await supabaseClient
      .from("chapter_members")
      .select("id")
      .eq("chapter_id", chapter_id)
      .eq("user_id", user.id)
      .eq("membership_status", "approved")
      .maybeSingle();

    const { data: senderRole } = await supabaseClient
      .from("user_roles")
      .select("id")
      .eq("chapter_id", chapter_id)
      .eq("user_id", user.id)
      .in("role", ["member", "chapter_leader", "affiliate"])
      .maybeSingle();

    if (!senderMembership && !senderRole) {
      return new Response(JSON.stringify({ error: "You must be a chapter member to send referrals" }), { status: 403, headers: { "Content-Type": "application/json" } });
    }

    // Create the referral
    const { data, error: insertError } = await supabaseClient
      .from("referrals")
      .insert({
        chapter_id,
        sender_id: user.id,
        receiver_id,
        description,
        estimated_value,
        referral_type,
        referral_source,
        follow_up_date: follow_up_date || null,
        notes,
        tags,
        status: "open",
      })
      .select(`
        id, chapter_id, sender_id, receiver_id, description, estimated_value, status, created_at,
        sender:profiles!referrals_sender_id_fkey(full_name, business_name),
        receiver:profiles!referrals_receiver_id_fkey(full_name, business_name)
      `)
      .single();

    if (insertError) {
      return new Response(JSON.stringify({ error: insertError.message }), { status: 500, headers: { "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ message: "Referral created successfully", data }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
});