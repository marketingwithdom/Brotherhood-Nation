// ============================================================================
// Manage Project — Edge Function  
// Create and update collaborative projects within chapters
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

    const { action, ...input } = await req.json();

    if (action === "create") {
      if (!input.chapter_id || !input.name) {
        return new Response(JSON.stringify({ error: "chapter_id and name are required" }), { status: 400, headers: { "Content-Type": "application/json" } });
      }

      // Verify chapter membership
      const { data: membership } = await supabaseClient
        .from("chapter_members")
        .select("id")
        .eq("chapter_id", input.chapter_id)
        .eq("user_id", user.id)
        .eq("membership_status", "approved")
        .maybeSingle();

      if (!membership) {
        return new Response(JSON.stringify({ error: "You must be a chapter member to create projects" }), { status: 403, headers: { "Content-Type": "application/json" } });
      }

      const { data, error: insertError } = await supabaseClient
        .from("projects")
        .insert({
          chapter_id: input.chapter_id,
          leader_id: user.id,
          name: input.name,
          description: input.description || null,
          problem: input.problem || null,
          solution: input.solution || null,
          business_model: input.business_model || null,
          target_audience: input.target_audience || null,
          key_metrics: input.key_metrics || null,
          resources_needed: input.resources_needed || null,
          github_url: input.github_url || null,
          slack_channel: input.slack_channel || null,
          website_url: input.website_url || null,
          logo_url: input.logo_url || null,
          tags: input.tags || null,
          start_date: input.start_date || null,
          target_completion_date: input.target_completion_date || null,
          visibility: input.visibility || "chapter",
          status: "idea",
        })
        .select()
        .single();

      if (insertError) {
        return new Response(JSON.stringify({ error: insertError.message }), { status: 500, headers: { "Content-Type": "application/json" } });
      }

      return new Response(JSON.stringify({ message: "Project created", data }), { status: 200, headers: { "Content-Type": "application/json" } });
    }

    if (action === "update") {
      if (!input.project_id) {
        return new Response(JSON.stringify({ error: "project_id is required" }), { status: 400, headers: { "Content-Type": "application/json" } });
      }

      const { data: project } = await supabaseClient
        .from("projects")
        .select("*")
        .eq("id", input.project_id)
        .single();

      if (!project) {
        return new Response(JSON.stringify({ error: "Project not found" }), { status: 404, headers: { "Content-Type": "application/json" } });
      }

      // Verify permission
      const isLeader = project.leader_id === user.id;
      const { data: memberRole } = await supabaseClient
        .from("project_members")
        .select("role")
        .eq("project_id", input.project_id)
        .eq("user_id", user.id)
        .maybeSingle();

      const { data: chapterRole } = await supabaseClient
        .from("user_roles")
        .select("role")
        .eq("chapter_id", project.chapter_id)
        .eq("user_id", user.id)
        .in("role", ["chapter_leader", "affiliate"])
        .maybeSingle();

      const { data: adminRole } = await supabaseClient
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "platform_admin")
        .maybeSingle();

      if (!isLeader && !adminRole?.data && !chapterRole?.data && memberRole?.data?.role !== "co_leader") {
        return new Response(JSON.stringify({ error: "Not authorized to update this project" }), { status: 403, headers: { "Content-Type": "application/json" } });
      }

      const updatePayload: Record<string, unknown> = {};
      const fields = ["name", "description", "problem", "solution", "business_model", "status", "visibility", "target_audience", "key_metrics", "resources_needed", "github_url", "slack_channel", "website_url", "logo_url", "tags", "start_date", "target_completion_date"];
      for (const field of fields) {
        if (input[field] !== undefined) updatePayload[field] = input[field];
      }

      if (input.status === "completed") updatePayload.completed_at = new Date().toISOString();

      const { data, error: updateError } = await supabaseClient
        .from("projects")
        .update(updatePayload)
        .eq("id", input.project_id)
        .select()
        .single();

      if (updateError) {
        return new Response(JSON.stringify({ error: updateError.message }), { status: 500, headers: { "Content-Type": "application/json" } });
      }

      return new Response(JSON.stringify({ message: "Project updated", data }), { status: 200, headers: { "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ error: 'action must be "create" or "update"' }), { status: 400, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
});