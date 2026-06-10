// ============================================================================
// Manage Project Member — Edge Function
// Add/remove members from collaborative projects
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

    const { action, project_id, target_user_id, role } = await req.json();

    if (!action || !project_id) {
      return new Response(JSON.stringify({ error: "action and project_id are required" }), { status: 400, headers: { "Content-Type": "application/json" } });
    }

    // Get project info
    const { data: project } = await supabaseClient
      .from("projects")
      .select("*")
      .eq("id", project_id)
      .single();

    if (!project) {
      return new Response(JSON.stringify({ error: "Project not found" }), { status: 404, headers: { "Content-Type": "application/json" } });
    }

    // Check if user has permission (leader/co_leader of project, or chapter leader)
    const { data: myMembership } = await supabaseClient
      .from("project_members")
      .select("role")
      .eq("project_id", project_id)
      .eq("user_id", user.id)
      .maybeSingle();

    const isProjectLeader = myMembership?.data?.role === "leader" || myMembership?.data?.role === "co_leader";
    const isProjectOwner = project.leader_id === user.id;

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

    const isAuthorized = isProjectOwner || isProjectLeader || chapterRole?.data || adminRole?.data;

    if (action === "add") {
      if (!isAuthorized) {
        return new Response(JSON.stringify({ error: "Only project leaders can add members" }), { status: 403, headers: { "Content-Type": "application/json" } });
      }
      if (!target_user_id) {
        return new Response(JSON.stringify({ error: "target_user_id is required" }), { status: 400, headers: { "Content-Type": "application/json" } });
      }

      const { data, error } = await supabaseClient
        .from("project_members")
        .insert({ project_id, user_id: target_user_id, role: role || "member" })
        .select()
        .single();

      if (error) {
        return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { "Content-Type": "application/json" } });
      }
      return new Response(JSON.stringify({ message: "Member added", data }), { status: 200, headers: { "Content-Type": "application/json" } });
    }

    if (action === "remove") {
      if (!isAuthorized) {
        return new Response(JSON.stringify({ error: "Only project leaders can remove members" }), { status: 403, headers: { "Content-Type": "application/json" } });
      }
      if (!target_user_id) {
        return new Response(JSON.stringify({ error: "target_user_id is required" }), { status: 400, headers: { "Content-Type": "application/json" } });
      }

      const { error } = await supabaseClient
        .from("project_members")
        .delete()
        .eq("project_id", project_id)
        .eq("user_id", target_user_id);

      if (error) {
        return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { "Content-Type": "application/json" } });
      }
      return new Response(JSON.stringify({ message: "Member removed" }), { status: 200, headers: { "Content-Type": "application/json" } });
    }

    if (action === "join") {
      // Any chapter member can join a project
      const { data: membership } = await supabaseClient
        .from("chapter_members")
        .select("id")
        .eq("chapter_id", project.chapter_id)
        .eq("user_id", user.id)
        .eq("membership_status", "approved")
        .maybeSingle();

      if (!membership && !adminRole?.data) {
        return new Response(JSON.stringify({ error: "You must be a chapter member to join projects" }), { status: 403, headers: { "Content-Type": "application/json" } });
      }

      const { data, error } = await supabaseClient
        .from("project_members")
        .insert({ project_id, user_id: user.id, role: "member" })
        .select()
        .single();

      if (error) {
        return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { "Content-Type": "application/json" } });
      }
      return new Response(JSON.stringify({ message: "Joined project", data }), { status: 200, headers: { "Content-Type": "application/json" } });
    }

    if (action === "leave") {
      const { error } = await supabaseClient
        .from("project_members")
        .delete()
        .eq("project_id", project_id)
        .eq("user_id", user.id);

      if (error) {
        return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { "Content-Type": "application/json" } });
      }
      return new Response(JSON.stringify({ message: "Left project" }), { status: 200, headers: { "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ error: 'Invalid action' }), { status: 400, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
});