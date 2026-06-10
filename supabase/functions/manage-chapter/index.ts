// ============================================================================
// Manage Chapter — Edge Function
// Affiliates can create and manage their chapters (chapter CRUD + leader mgmt)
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
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { "Content-Type": "application/json" } });
    }

    // Verify user has affiliate or admin role
    const { data: userRoles } = await supabaseClient
      .from("user_roles")
      .select("org_id, role")
      .eq("user_id", user.id)
      .in("role", ["affiliate", "platform_admin"]);

    const isAdmin = userRoles?.some(r => r.role === "platform_admin");
    const affiliateOrgIds = userRoles?.filter(r => r.role === "affiliate").map(r => r.org_id).filter(Boolean) || [];

    const { action, ...input } = await req.json();

    // === CREATE CHAPTER ===
    if (action === "create") {
      if (!input.name || !input.org_id) {
        return new Response(JSON.stringify({ error: "name and org_id are required" }), { status: 400, headers: { "Content-Type": "application/json" } });
      }

      const hasAccess = isAdmin || affiliateOrgIds.includes(input.org_id);
      if (!hasAccess) {
        return new Response(JSON.stringify({ error: "Not authorized to create chapters in this org" }), { status: 403, headers: { "Content-Type": "application/json" } });
      }

      // Generate slug from name
      const slug = input.slug || input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

      const { data: chapter, error: insertError } = await supabaseClient
        .from("chapters")
        .insert({
          org_id: input.org_id,
          name: input.name,
          slug,
          city: input.city || null,
          state: input.state || null,
          region: input.region || null,
          description: input.description || null,
          meeting_day: input.meeting_day || null,
          meeting_time: input.meeting_time || null,
          meeting_frequency: input.meeting_frequency || "monthly",
          max_members: input.max_members || null,
          visibility: input.visibility || "public_apply",
          status: "active",
        })
        .select()
        .single();

      if (insertError) {
        return new Response(JSON.stringify({ error: insertError.message }), { status: 500, headers: { "Content-Type": "application/json" } });
      }

      // Assign affiliate as chapter_leader
      await supabaseClient.from("user_roles").insert({
        user_id: user.id,
        org_id: input.org_id,
        chapter_id: chapter.id,
        role: "chapter_leader",
      });

      // Log activity
      await supabaseClient.from("affiliate_activity_log").insert({
        affiliate_id: user.id,
        org_id: input.org_id,
        activity_type: "chapter_created",
        description: `Created chapter "${input.name}"`,
        metadata: { chapter_id: chapter.id },
      });

      return new Response(JSON.stringify({ message: "Chapter created", data: chapter }), { status: 200, headers: { "Content-Type": "application/json" } });
    }

    // === UPDATE CHAPTER ===
    if (action === "update") {
      if (!input.chapter_id) {
        return new Response(JSON.stringify({ error: "chapter_id is required" }), { status: 400, headers: { "Content-Type": "application/json" } });
      }

      const { data: chapter } = await supabaseClient
        .from("chapters")
        .select("*")
        .eq("id", input.chapter_id)
        .single();

      if (!chapter) {
        return new Response(JSON.stringify({ error: "Chapter not found" }), { status: 404, headers: { "Content-Type": "application/json" } });
      }

      const hasAccess = isAdmin || affiliateOrgIds.includes(chapter.org_id);
      if (!hasAccess) {
        return new Response(JSON.stringify({ error: "Not authorized to update this chapter" }), { status: 403, headers: { "Content-Type": "application/json" } });
      }

      const updatePayload: Record<string, unknown> = {};
      const fields = ["name", "city", "state", "region", "description", "status", "visibility", "meeting_day", "meeting_time", "meeting_frequency", "max_members"];
      for (const field of fields) {
        if (input[field] !== undefined) updatePayload[field] = input[field];
      }

      const { data, error: updateError } = await supabaseClient
        .from("chapters")
        .update(updatePayload)
        .eq("id", input.chapter_id)
        .select()
        .single();

      if (updateError) {
        return new Response(JSON.stringify({ error: updateError.message }), { status: 500, headers: { "Content-Type": "application/json" } });
      }

      // Log activity
      if (input.status === "suspended") {
        await supabaseClient.from("affiliate_activity_log").insert({
          affiliate_id: user.id,
          org_id: chapter.org_id,
          activity_type: "chapter_suspended",
          description: `Suspended chapter "${chapter.name}"`,
          metadata: { chapter_id: input.chapter_id },
        });
      } else {
        await supabaseClient.from("affiliate_activity_log").insert({
          affiliate_id: user.id,
          org_id: chapter.org_id,
          activity_type: "chapter_updated",
          description: `Updated chapter "${chapter.name}"`,
          metadata: { chapter_id: input.chapter_id, changes: Object.keys(updatePayload) },
        });
      }

      return new Response(JSON.stringify({ message: "Chapter updated", data }), { status: 200, headers: { "Content-Type": "application/json" } });
    }

    // === ASSIGN LEADER ===
    if (action === "assign_leader") {
      if (!input.chapter_id || !input.leader_user_id) {
        return new Response(JSON.stringify({ error: "chapter_id and leader_user_id are required" }), { status: 400, headers: { "Content-Type": "application/json" } });
      }

      const { data: chapter } = await supabaseClient
        .from("chapters")
        .select("id, name, org_id")
        .eq("id", input.chapter_id)
        .single();

      if (!chapter) {
        return new Response(JSON.stringify({ error: "Chapter not found" }), { status: 404, headers: { "Content-Type": "application/json" } });
      }

      const hasAccess = isAdmin || affiliateOrgIds.includes(chapter.org_id);
      if (!hasAccess) {
        return new Response(JSON.stringify({ error: "Not authorized" }), { status: 403, headers: { "Content-Type": "application/json" } });
      }

      // Assign chapter_leader role
      const { data, error: roleError } = await supabaseClient
        .from("user_roles")
        .upsert({
          user_id: input.leader_user_id,
          org_id: chapter.org_id,
          chapter_id: input.chapter_id,
          role: "chapter_leader",
        }, { onConflict: "user_id, org_id, chapter_id, role" })
        .select()
        .single();

      if (roleError) {
        return new Response(JSON.stringify({ error: roleError.message }), { status: 500, headers: { "Content-Type": "application/json" } });
      }

      // Log activity
      await supabaseClient.from("affiliate_activity_log").insert({
        affiliate_id: user.id,
        org_id: chapter.org_id,
        activity_type: "leader_assigned",
        description: `Assigned leader to chapter "${chapter.name}"`,
        metadata: { chapter_id: input.chapter_id, leader_id: input.leader_user_id },
      });

      return new Response(JSON.stringify({ message: "Leader assigned", data }), { status: 200, headers: { "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ error: 'action must be "create", "update", or "assign_leader"' }), { status: 400, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
});