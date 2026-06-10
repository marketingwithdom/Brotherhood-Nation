// ============================================================================
// Join Chapter — Edge Function
// Allows a user to request to join a chapter
// Triggered when a user clicks "Apply to Join" on a chapter
// ============================================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

interface JoinRequest {
  chapter_id: string;
}

serve(async (req) => {
  try {
    // Create Supabase client with the request's auth context
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      {
        global: { headers: { Authorization: req.headers.get("Authorization")! } },
      }
    );

    // Get the authenticated user
    const {
      data: { user },
      error: userError,
    } = await supabaseClient.auth.getUser();

    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Parse request body
    const { chapter_id }: JoinRequest = await req.json();

    if (!chapter_id) {
      return new Response(JSON.stringify({ error: "chapter_id is required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Check if chapter exists and is open for applications
    const { data: chapter, error: chapterError } = await supabaseClient
      .from("chapters")
      .select("id, name, visibility, status")
      .eq("id", chapter_id)
      .single();

    if (chapterError || !chapter) {
      return new Response(JSON.stringify({ error: "Chapter not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    if (chapter.status !== "active") {
      return new Response(JSON.stringify({ error: "Chapter is not active" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    if (chapter.visibility === "hidden") {
      return new Response(JSON.stringify({ error: "Chapter is not accepting applications" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Check if user already has a pending or approved membership
    const { data: existing } = await supabaseClient
      .from("chapter_members")
      .select("membership_status")
      .eq("chapter_id", chapter_id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (existing) {
      if (existing.membership_status === "approved") {
        return new Response(
          JSON.stringify({ error: "You are already a member of this chapter" }),
          { status: 409, headers: { "Content-Type": "application/json" } }
        );
      }
      if (existing.membership_status === "pending") {
        return new Response(
          JSON.stringify({ error: "You already have a pending request for this chapter" }),
          { status: 409, headers: { "Content-Type": "application/json" } }
        );
      }
      if (existing.membership_status === "rejected") {
        return new Response(
          JSON.stringify({ error: "Your previous request to join this chapter was rejected" }),
          { status: 409, headers: { "Content-Type": "application/json" } }
        );
      }
    }

    // Create the membership request with 'pending' status
    const { data, error: insertError } = await supabaseClient
      .from("chapter_members")
      .insert({
        chapter_id,
        user_id: user.id,
        membership_status: "pending",
      })
      .select()
      .single();

    if (insertError) {
      return new Response(JSON.stringify({ error: insertError.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({
        message: "Join request submitted successfully",
        data,
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});