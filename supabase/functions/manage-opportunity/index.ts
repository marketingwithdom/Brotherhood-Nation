// ============================================================================
// Manage Opportunity — Edge Function
// Create and update business opportunities within chapters
// ============================================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

type OppAction = "create" | "update";

interface ManageOppInput {
  action: OppAction;
  // For create:
  chapter_id?: string;
  title?: string;
  description?: string;
  type?: string;
  company_name?: string;
  contact_name?: string;
  contact_email?: string;
  contact_phone?: string;
  location_city?: string;
  location_state?: string;
  compensation?: string;
  urgency?: string;
  requires_review?: boolean;
  // For update:
  opportunity_id?: string;
  status?: string;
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

    const input: ManageOppInput = await req.json();
    if (!input.action) {
      return new Response(JSON.stringify({ error: "action is required (create|update)" }), { status: 400, headers: { "Content-Type": "application/json" } });
    }

    // --- CREATE ---
    if (input.action === "create") {
      if (!input.chapter_id || !input.title || !input.description) {
        return new Response(JSON.stringify({ error: "chapter_id, title, and description are required" }), { status: 400, headers: { "Content-Type": "application/json" } });
      }

      // Verify membership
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
        .maybeSingle();

      if (!membership && !userRole?.data) {
        return new Response(JSON.stringify({ error: "You must be a chapter member to create opportunities" }), { status: 403, headers: { "Content-Type": "application/json" } });
      }

      const { data, error: insertError } = await supabaseClient
        .from("opportunities")
        .insert({
          chapter_id: input.chapter_id,
          author_id: user.id,
          title: input.title,
          description: input.description,
          type: input.type || "other",
          company_name: input.company_name || null,
          contact_name: input.contact_name || null,
          contact_email: input.contact_email || null,
          contact_phone: input.contact_phone || null,
          location_city: input.location_city || null,
          location_state: input.location_state || null,
          compensation: input.compensation || null,
          urgency: input.urgency || "medium",
          requires_review: input.requires_review ?? false,
          is_approved: !input.requires_review,
          status: "open",
        })
        .select()
        .single();

      if (insertError) {
        return new Response(JSON.stringify({ error: insertError.message }), { status: 500, headers: { "Content-Type": "application/json" } });
      }

      return new Response(JSON.stringify({ message: "Opportunity created", data }), { status: 200, headers: { "Content-Type": "application/json" } });
    }

    // --- UPDATE ---
    if (input.action === "update") {
      if (!input.opportunity_id) {
        return new Response(JSON.stringify({ error: "opportunity_id is required" }), { status: 400, headers: { "Content-Type": "application/json" } });
      }

      const { data: opportunity, error: oppError } = await supabaseClient
        .from("opportunities")
        .select("*")
        .eq("id", input.opportunity_id)
        .single();

      if (oppError || !opportunity) {
        return new Response(JSON.stringify({ error: "Opportunity not found" }), { status: 404, headers: { "Content-Type": "application/json" } });
      }

      // Verify permission (author or leader)
      const isAuthor = opportunity.author_id === user.id;
      const { data: role } = await supabaseClient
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

      if (!isAuthor && !role?.data && !adminRole?.data) {
        return new Response(JSON.stringify({ error: "Not authorized to update this opportunity" }), { status: 403, headers: { "Content-Type": "application/json" } });
      }

      const updatePayload: Record<string, unknown> = {};
      if (input.title) updatePayload.title = input.title;
      if (input.description) updatePayload.description = input.description;
      if (input.type) updatePayload.type = input.type;
      if (input.status) updatePayload.status = input.status;
      if (input.company_name !== undefined) updatePayload.company_name = input.company_name;
      if (input.urgency) updatePayload.urgency = input.urgency;
      if (input.compensation !== undefined) updatePayload.compensation = input.compensation;

      const { data, error: updateError } = await supabaseClient
        .from("opportunities")
        .update(updatePayload)
        .eq("id", input.opportunity_id)
        .select()
        .single();

      if (updateError) {
        return new Response(JSON.stringify({ error: updateError.message }), { status: 500, headers: { "Content-Type": "application/json" } });
      }

      return new Response(JSON.stringify({ message: "Opportunity updated", data }), { status: 200, headers: { "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ error: 'Invalid action' }), { status: 400, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
});