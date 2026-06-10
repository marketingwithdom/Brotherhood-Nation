// ============================================================================
// Approve / Reject Member — Edge Function
// Allows chapter leaders and affiliates to approve or reject join requests
// When approved, triggers the handle_member_approved DB trigger automatically
// ============================================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

interface ApproveMemberRequest {
  membership_id: string;
  action: "approved" | "rejected";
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

    const { membership_id, action }: ApproveMemberRequest = await req.json();

    if (!membership_id || !action) {
      return new Response(
        JSON.stringify({ error: "membership_id and action are required" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    if (!["approved", "rejected"].includes(action)) {
      return new Response(
        JSON.stringify({ error: 'action must be "approved" or "rejected"' }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Get the membership record
    const { data: membership, error: membershipError } = await supabaseClient
      .from("chapter_members")
      .select("id, chapter_id, user_id, membership_status")
      .eq("id", membership_id)
      .single();

    if (membershipError || !membership) {
      return new Response(JSON.stringify({ error: "Membership record not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    if (membership.membership_status !== "pending") {
      return new Response(
        JSON.stringify({ error: "This request has already been processed" }),
        { status: 409, headers: { "Content-Type": "application/json" } }
      );
    }

    // Check if the current user has chapter_leader or affiliate role for this chapter
    const { data: userRole } = await supabaseClient
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("chapter_id", membership.chapter_id)
      .in("role", ["chapter_leader", "affiliate"])
      .maybeSingle();

    // Also check org-level affiliate role
    const { data: orgRole } = await supabaseClient
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .in("role", ["platform_admin", "affiliate"])
      .maybeSingle();

    const isPlatformAdmin = orgRole?.role === "platform_admin";
    const isAuthorized = userRole || orgRole || isPlatformAdmin;

    if (!isAuthorized) {
      return new Response(
        JSON.stringify({ error: "You do not have permission to manage members in this chapter" }),
        { status: 403, headers: { "Content-Type": "application/json" } }
      );
    }

    // Update the membership status
    // The database trigger handle_member_approved will fire for 'approved' actions
    const { data, error: updateError } = await supabaseClient
      .from("chapter_members")
      .update({ membership_status: action })
      .eq("id", membership_id)
      .select()
      .single();

    if (updateError) {
      return new Response(JSON.stringify({ error: updateError.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({
        message: `Member ${action === "approved" ? "approved" : "rejected"} successfully`,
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