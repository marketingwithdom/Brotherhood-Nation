// ============================================================================
// Update Referral Status — Edge Function
// Track referral lifecycle: open → in_progress → closed_won / closed_lost
// ============================================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

type ReferralAction = "open" | "in_progress" | "closed_won" | "closed_lost";

interface UpdateReferralInput {
  referral_id: string;
  status: ReferralAction;
  estimated_value?: number;
  outcome?: string;
  notes?: string;
  follow_up_date?: string;
  commission_value?: number;
}

const VALID_TRANSITIONS: Record<string, ReferralAction[]> = {
  open: ["in_progress", "closed_lost"],
  in_progress: ["closed_won", "closed_lost"],
  closed_won: [],
  closed_lost: [],
};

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

    const { referral_id, status, estimated_value, outcome, notes, follow_up_date, commission_value }: UpdateReferralInput = await req.json();
    if (!referral_id || !status) {
      return new Response(JSON.stringify({ error: "referral_id and status are required" }), { status: 400, headers: { "Content-Type": "application/json" } });
    }

    const { data: referral, error: refError } = await supabaseClient
      .from("referrals")
      .select("*")
      .eq("id", referral_id)
      .single();

    if (refError || !referral) {
      return new Response(JSON.stringify({ error: "Referral not found" }), { status: 404, headers: { "Content-Type": "application/json" } });
    }

    // Authorization: sender, receiver, chapter leader, or admin
    const isSender = referral.sender_id === user.id;
    const isReceiver = referral.receiver_id === user.id;
    const { data: chapterRole } = await supabaseClient
      .from("user_roles")
      .select("role")
      .eq("chapter_id", referral.chapter_id)
      .eq("user_id", user.id)
      .maybeSingle();

    const isAdmin = chapterRole?.role === "platform_admin";
    const isLeader = chapterRole?.role === "chapter_leader" || chapterRole?.role === "affiliate";

    if (!isSender && !isReceiver && !isLeader && !isAdmin) {
      return new Response(JSON.stringify({ error: "Not authorized" }), { status: 403, headers: { "Content-Type": "application/json" } });
    }

    // Validate transition
    const allowed = VALID_TRANSITIONS[referral.status] || [];
    if (!allowed.includes(status)) {
      return new Response(JSON.stringify({ error: `Cannot transition from '${referral.status}' to '${status}'` }), { status: 400, headers: { "Content-Type": "application/json" } });
    }

    const updatePayload: Record<string, unknown> = { status };
    if (estimated_value !== undefined) updatePayload.estimated_value = estimated_value;
    if (outcome) updatePayload.outcome = outcome;
    if (notes) updatePayload.notes = notes;
    if (follow_up_date) updatePayload.follow_up_date = follow_up_date;
    if (commission_value !== undefined) updatePayload.commission_value = commission_value;

    const { data, error: updateError } = await supabaseClient
      .from("referrals")
      .update(updatePayload)
      .eq("id", referral_id)
      .select()
      .single();

    if (updateError) {
      return new Response(JSON.stringify({ error: updateError.message }), { status: 500, headers: { "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ message: `Referral status updated to '${status}'`, data }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
});