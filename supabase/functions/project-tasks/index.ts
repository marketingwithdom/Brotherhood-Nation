// ============================================================================
// Project Tasks — Edge Function
// Create, update, and manage tasks within collaborative projects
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
      if (!input.project_id || !input.title) {
        return new Response(JSON.stringify({ error: "project_id and title are required" }), { status: 400, headers: { "Content-Type": "application/json" } });
      }

      // Verify user is a project member
      const { data: membership } = await supabaseClient
        .from("project_members")
        .select("id")
        .eq("project_id", input.project_id)
        .eq("user_id", user.id)
        .maybeSingle();

      if (!membership) {
        return new Response(JSON.stringify({ error: "You must be a project member to create tasks" }), { status: 403, headers: { "Content-Type": "application/json" } });
      }

      const { data, error } = await supabaseClient
        .from("project_tasks")
        .insert({
          project_id: input.project_id,
          created_by: user.id,
          title: input.title,
          description: input.description || null,
          assigned_to: input.assigned_to || null,
          priority: input.priority || "medium",
          due_date: input.due_date || null,
          status: "todo",
        })
        .select()
        .single();

      if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { "Content-Type": "application/json" } });
      return new Response(JSON.stringify({ message: "Task created", data }), { status: 200, headers: { "Content-Type": "application/json" } });
    }

    if (action === "update") {
      if (!input.task_id) {
        return new Response(JSON.stringify({ error: "task_id is required" }), { status: 400, headers: { "Content-Type": "application/json" } });
      }

      const { data: task } = await supabaseClient
        .from("project_tasks")
        .select("*")
        .eq("id", input.task_id)
        .single();

      if (!task) {
        return new Response(JSON.stringify({ error: "Task not found" }), { status: 404, headers: { "Content-Type": "application/json" } });
      }

      // Verify permission (creator, assignee, or project leader)
      const isCreator = task.created_by === user.id;
      const isAssignee = task.assigned_to === user.id;

      const { data: memberRole } = await supabaseClient
        .from("project_members")
        .select("role")
        .eq("project_id", task.project_id)
        .eq("user_id", user.id)
        .maybeSingle();

      const isLeader = memberRole?.data?.role === "leader" || memberRole?.data?.role === "co_leader";

      if (!isCreator && !isAssignee && !isLeader) {
        return new Response(JSON.stringify({ error: "Not authorized to update this task" }), { status: 403, headers: { "Content-Type": "application/json" } });
      }

      const updatePayload: Record<string, unknown> = {};
      const fields = ["title", "description", "status", "priority", "assigned_to", "due_date"];
      for (const field of fields) {
        if (input[field] !== undefined) updatePayload[field] = input[field];
      }
      if (input.status === "done") updatePayload.completed_at = new Date().toISOString();
      updatePayload.updated_at = new Date().toISOString();

      const { data, error } = await supabaseClient
        .from("project_tasks")
        .update(updatePayload)
        .eq("id", input.task_id)
        .select()
        .single();

      if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { "Content-Type": "application/json" } });
      return new Response(JSON.stringify({ message: "Task updated", data }), { status: 200, headers: { "Content-Type": "application/json" } });
    }

    if (action === "delete") {
      if (!input.task_id) {
        return new Response(JSON.stringify({ error: "task_id is required" }), { status: 400, headers: { "Content-Type": "application/json" } });
      }

      const { data: task } = await supabaseClient
        .from("project_tasks")
        .select("project_id, created_by")
        .eq("id", input.task_id)
        .single();

      if (!task) {
        return new Response(JSON.stringify({ error: "Task not found" }), { status: 404, headers: { "Content-Type": "application/json" } });
      }

      const { data: memberRole } = await supabaseClient
        .from("project_members")
        .select("role")
        .eq("project_id", task.project_id)
        .eq("user_id", user.id)
        .maybeSingle();

      const isLeader = memberRole?.data?.role === "leader" || memberRole?.data?.role === "co_leader";
      if (task.created_by !== user.id && !isLeader) {
        return new Response(JSON.stringify({ error: "Not authorized to delete this task" }), { status: 403, headers: { "Content-Type": "application/json" } });
      }

      const { error } = await supabaseClient.from("project_tasks").delete().eq("id", input.task_id);
      if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { "Content-Type": "application/json" } });
      return new Response(JSON.stringify({ message: "Task deleted" }), { status: 200, headers: { "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ error: 'action must be "create", "update", or "delete"' }), { status: 400, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
});