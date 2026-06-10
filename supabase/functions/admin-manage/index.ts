// ============================================================================
// Admin Manage — Edge Function
// Super Admin CRUD operations for organizations, users, subscription plans,
// chapters, and system-wide settings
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

    // Verify platform admin
    const { data: adminRole } = await supabaseClient
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "platform_admin")
      .maybeSingle();

    if (!adminRole) return new Response(JSON.stringify({ error: "Forbidden: Admins only" }), { status: 403, headers: { "Content-Type": "application/json" } });

    const { action, entity, ...input } = await req.json();
    if (!action || !entity) {
      return new Response(JSON.stringify({ error: "action and entity are required" }), { status: 400, headers: { "Content-Type": "application/json" } });
    }

    // Helper: log action
    const logAction = async (entityType: string, entityId: string | undefined, description: string, changes = {}) => {
      await supabaseClient.from("admin_audit_log").insert({
        admin_id: user.id,
        action,
        entity_type: entityType,
        entity_id: entityId,
        description,
        changes,
      });
    };

    // === ORGANIZATION MANAGEMENT ===
    if (entity === "organization") {
      if (action === "list") {
        const { data } = await supabaseClient.from("organizations").select("*").order("created_at", { ascending: false });
        return new Response(JSON.stringify({ data }), { status: 200, headers: { "Content-Type": "application/json" } });
      }

      if (action === "get") {
        if (!input.org_id) return new Response(JSON.stringify({ error: "org_id required" }), { status: 400, headers: { "Content-Type": "application/json" } });
        const { data, error } = await supabaseClient.from("organizations").select("*").eq("id", input.org_id).single();
        if (error) return new Response(JSON.stringify({ error: "Not found" }), { status: 404, headers: { "Content-Type": "application/json" } });
        return new Response(JSON.stringify({ data }), { status: 200, headers: { "Content-Type": "application/json" } });
      }

      if (action === "update") {
        if (!input.org_id) return new Response(JSON.stringify({ error: "org_id required" }), { status: 400, headers: { "Content-Type": "application/json" } });
        const updatePayload: Record<string, unknown> = {};
        ["name", "slug", "logo_url", "website_url", "description", "contact_email", "subscription_status"].forEach(f => {
          if (input[f] !== undefined) updatePayload[f] = input[f];
        });
        const { data, error } = await supabaseClient.from("organizations").update(updatePayload).eq("id", input.org_id).select().single();
        if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { "Content-Type": "application/json" } });
        await logAction("organization", input.org_id, `Updated organization`, updatePayload);
        return new Response(JSON.stringify({ message: "Organization updated", data }), { status: 200, headers: { "Content-Type": "application/json" } });
      }
    }

    // === CHAPTER MANAGEMENT ===
    if (entity === "chapter") {
      if (action === "list") {
        const { data } = await supabaseClient.from("chapters").select("*, org:organizations(name)").order("created_at", { ascending: false });
        return new Response(JSON.stringify({ data }), { status: 200, headers: { "Content-Type": "application/json" } });
      }

      if (action === "suspend") {
        if (!input.chapter_id) return new Response(JSON.stringify({ error: "chapter_id required" }), { status: 400, headers: { "Content-Type": "application/json" } });
        const { data, error } = await supabaseClient.from("chapters").update({ status: "suspended" }).eq("id", input.chapter_id).select().single();
        if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { "Content-Type": "application/json" } });
        await logAction("chapter", input.chapter_id, "Suspended chapter");
        return new Response(JSON.stringify({ message: "Chapter suspended", data }), { status: 200, headers: { "Content-Type": "application/json" } });
      }

      if (action === "reactivate") {
        if (!input.chapter_id) return new Response(JSON.stringify({ error: "chapter_id required" }), { status: 400, headers: { "Content-Type": "application/json" } });
        const { data, error } = await supabaseClient.from("chapters").update({ status: "active" }).eq("id", input.chapter_id).select().single();
        if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { "Content-Type": "application/json" } });
        await logAction("chapter", input.chapter_id, "Reactivated chapter");
        return new Response(JSON.stringify({ message: "Chapter reactivated", data }), { status: 200, headers: { "Content-Type": "application/json" } });
      }
    }

    // === USER MANAGEMENT ===
    if (entity === "user") {
      if (action === "list") {
        const { data } = await supabaseClient
          .from("profiles")
          .select("*, roles:user_roles(role, org_id, chapter_id)")
          .order("created_at", { ascending: false })
          .limit(100);
        return new Response(JSON.stringify({ data }), { status: 200, headers: { "Content-Type": "application/json" } });
      }

      if (action === "assign_role") {
        if (!input.user_id || !input.role) {
          return new Response(JSON.stringify({ error: "user_id and role required" }), { status: 400, headers: { "Content-Type": "application/json" } });
        }
        const { data, error } = await supabaseClient.from("user_roles").insert({
          user_id: input.user_id,
          role: input.role,
          org_id: input.org_id || null,
          chapter_id: input.chapter_id || null,
        }).select().single();
        if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { "Content-Type": "application/json" } });
        await logAction("user_role", input.user_id, `Assigned role '${input.role}' to user`);
        return new Response(JSON.stringify({ message: "Role assigned", data }), { status: 200, headers: { "Content-Type": "application/json" } });
      }
    }

    // === SUBSCRIPTION PLAN MANAGEMENT ===
    if (entity === "plan") {
      if (action === "list") {
        const { data } = await supabaseClient.from("subscription_plans").select("*").order("amount");
        return new Response(JSON.stringify({ data }), { status: 200, headers: { "Content-Type": "application/json" } });
      }

      if (action === "create") {
        if (!input.name || !input.stripe_price_id || !input.stripe_product_id || !input.amount || !input.plan_type || !input.interval) {
          return new Response(JSON.stringify({ error: "Missing required plan fields" }), { status: 400, headers: { "Content-Type": "application/json" } });
        }
        const { data, error } = await supabaseClient.from("subscription_plans").insert({
          name: input.name, description: input.description, plan_type: input.plan_type,
          stripe_price_id: input.stripe_price_id, stripe_product_id: input.stripe_product_id,
          amount: input.amount, currency: input.currency || "usd", interval: input.interval,
          trial_days: input.trial_days || 0, features: input.features || {},
        }).select().single();
        if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { "Content-Type": "application/json" } });
        await logAction("subscription_plan", data.id, `Created plan '${input.name}'`);
        return new Response(JSON.stringify({ message: "Plan created", data }), { status: 200, headers: { "Content-Type": "application/json" } });
      }

      if (action === "toggle") {
        if (!input.plan_id) return new Response(JSON.stringify({ error: "plan_id required" }), { status: 400, headers: { "Content-Type": "application/json" } });
        const { data: plan } = await supabaseClient.from("subscription_plans").select("is_active").eq("id", input.plan_id).single();
        const { data, error } = await supabaseClient.from("subscription_plans").update({ is_active: !plan?.is_active }).eq("id", input.plan_id).select().single();
        if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { "Content-Type": "application/json" } });
        await logAction("subscription_plan", input.plan_id, `Toggled plan active=${data.is_active}`);
        return new Response(JSON.stringify({ message: `Plan ${data.is_active ? "activated" : "deactivated"}`, data }), { status: 200, headers: { "Content-Type": "application/json" } });
      }
    }

    // === USER ROLE LOOKUP (for admin to see everyone's roles) ===
    if (entity === "roles") {
      if (action === "list") {
        const { data } = await supabaseClient
          .from("user_roles")
          .select("*, user:profiles!user_roles_user_id_fkey(full_name, email), org:organizations(name), chapter:chapters(name)")
          .order("created_at", { ascending: false });
        return new Response(JSON.stringify({ data }), { status: 200, headers: { "Content-Type": "application/json" } });
      }
    }

    return new Response(JSON.stringify({ error: `Invalid action/entity combination: ${action}/${entity}` }), { status: 400, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
});