// ============================================================================
// Approve Opportunity — Edge Function
// Chapter leaders approve/reject business opportunities that require review
// ============================================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

interface ApproveOpportunityInput {
  opportunity_id: string;
  action: "approved" | "rejected";
  reviewer_notes?: string;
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

    const { opportunity_id, action, reviewer_notes }: ApproveOpportunityInput = await req.json();
    if (!opportunity_id || !action) {
      return new Response(JSON.stringify({ error: "opportunity_id and action are required" }), { status: 400, headers: { "Content-Type": "application/json" } });
    }

    if (!["approved", "rejected"].includes(action)) {
      return new Response(JSON.stringify({ error: 'action must be "approved" or "rejected"' }), { status: 400, headers: { "Content-Type": "application/json" } });
    }

    // Fetch the opportunity
    const { data: opportunity, error: oppError } = await supabaseClient
      .from("opportunities")
      .select("*")
      .eq("id", opportunity_id)
      .single();

    if (oppError || !opportunity) {
      return new Response(JSON.stringify({ error: "Opportunity not found" }), { status: 404, headers: { "Content-Type": "application/json" } });
    }

    if (!opportunity.requires_review) {
      return new Response(JSON.stringify({ error: "This opportunity does not require review" }), { status: 400, headers: { "Content-Type": "application/json" } });
    }

    // Verify user has chapter leader/affiliate/admin role
    const { data: userRole } = await supabaseClient
      .from("user_roles")
      .select("role")
      .eq("chapter_id", opportunity.chapter_id)
      .eq("user_id", user.id)
      .in("role", ["chapter_leader", "affiliate"])
      .maybeSingle();

    const { data: adminRole } = await supabaseClient
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "platform_admin")
      .maybeSingle();

    if (!userRole?.data && !adminRole?.data) {
      return new Response(JSON.stringify({ error: "Only chapter leaders can approve opportunities" }), { status: 403, headers: { "Content-Type": "application/json" } });
    }

    const updatePayload: Record<string, unknown> = {
      is_approved: action === "approved",
      requires_review: false,
      reviewed_by: user.id,
      reviewed_at: new Date().toISOString(),
    };
    if (reviewer_notes) updatePayload.reviewer_notes = reviewer_notes;
    if (action === "approved") updatePayload.status = "open";
    if (action === "rejected") updatePayload.status = "closed";

    const { data, error: updateError } = await supabaseClient
      .from("opportunities")
      .update(updatePayload)
      .eq("id", opportunity_id)
      .select()
      .single();

    if (updateError) {
      return new Response(JSON.stringify({ error: updateError.message }), { status: 500, headers: { "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({
      message: `Opportunity ${action === "approved" ? "approved" : "rejected"} successfully`,
      data,
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
});