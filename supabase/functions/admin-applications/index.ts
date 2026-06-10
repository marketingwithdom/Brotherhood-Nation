// ============================================================================
// Admin Applications — Edge Function
// Super Admin management of affiliate license applications
// ============================================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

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
    if (userError || !user) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { "Content-Type": "application/json" } });

    const { data: adminRole } = await supabaseClient
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "platform_admin")
      .maybeSingle();

    if (!adminRole) return new Response(JSON.stringify({ error: "Forbidden" }), { status: 403, headers: { "Content-Type": "application/json" } });

    const { action, ...input } = await req.json();

    // LIST all applications
    if (action === "list") {
      const statusFilter = input.status ? { status: input.status } : {};
      const { data } = await supabaseClient
        .from("license_applications")
        .select("*, applicant:profiles!license_applications_user_id_fkey(full_name, email, business_name, city)")
        .match(statusFilter)
        .order("created_at", { ascending: false })
        .limit(input.limit || 50);

      return new Response(JSON.stringify({ data }), { status: 200, headers: { "Content-Type": "application/json" } });
    }

    // UPDATE application status (approve/reject/start review)
    if (action === "update") {
      if (!input.application_id || !input.status) {
        return new Response(JSON.stringify({ error: "application_id and status required" }), { status: 400, headers: { "Content-Type": "application/json" } });
      }

      const validStatuses = ["pending", "under_review", "approved", "rejected", "onboarding"];
      if (!validStatuses.includes(input.status)) {
        return new Response(JSON.stringify({ error: `Invalid status. Must be: ${validStatuses.join(", ")}` }), { status: 400, headers: { "Content-Type": "application/json" } });
      }

      const { data: app } = await supabaseClient.from("license_applications").select("*").eq("id", input.application_id).single();
      if (!app) return new Response(JSON.stringify({ error: "Application not found" }), { status: 404, headers: { "Content-Type": "application/json" } });

      const { data, error } = await supabaseClient
        .from("license_applications")
        .update({ status: input.status })
        .eq("id", input.application_id)
        .select()
        .single();

      if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { "Content-Type": "application/json" } });

      // Log to admin audit
      await supabaseClient.from("admin_audit_log").insert({
        admin_id: user.id,
        action: "update_status",
        entity_type: "license_application",
        entity_id: input.application_id,
        description: `Updated license application to '${input.status}'`,
        changes: { from: app.status, to: input.status },
      });

      return new Response(JSON.stringify({ message: `Application ${input.status}`, data }), { status: 200, headers: { "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ error: 'action must be "list" or "update"' }), { status: 400, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
});