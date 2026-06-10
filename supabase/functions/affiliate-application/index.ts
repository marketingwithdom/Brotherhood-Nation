// ============================================================================
// Affiliate Application — Edge Function
// Handles the lifecycle of affiliate (license) applications:
// - Submit a new application
// - Review/update application status (platform admin only)
// - Transition through statuses: pending → under_review → approved/rejected → onboarding
// ============================================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

const VALID_TRANSITIONS: Record<string, string[]> = {
  pending: ["under_review", "rejected"],
  under_review: ["approved", "rejected"],
  approved: ["onboarding"],
  onboarding: [],
  rejected: [],
};

interface AffiliateApplicationInput {
  action: "submit" | "review";
  application_id?: string;
  city_region?: string;
  status?: "under_review" | "approved" | "rejected" | "onboarding";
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

    const { action, application_id, city_region, status }: AffiliateApplicationInput =
      await req.json();

    if (!action) {
      return new Response(JSON.stringify({ error: "action is required (submit|review)" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // --- ACTION: SUBMIT ---
    // A user submits a new affiliate application to run a chapter
    if (action === "submit") {
      if (!city_region) {
        return new Response(
          JSON.stringify({ error: "city_region is required when submitting an application" }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      // Check if user already has a pending application
      const { data: existing } = await supabaseClient
        .from("license_applications")
        .select("id, status")
        .eq("user_id", user.id)
        .in("status", ["pending", "under_review"])
        .maybeSingle();

      if (existing) {
        return new Response(
          JSON.stringify({
            error: `You already have a ${existing.status} application`,
            application_id: existing.id,
          }),
          { status: 409, headers: { "Content-Type": "application/json" } }
        );
      }

      // Create a new application
      const { data, error: insertError } = await supabaseClient
        .from("license_applications")
        .insert({
          user_id: user.id,
          city_region,
          status: "pending",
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
          message: "Affiliate application submitted successfully",
          data,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    // --- ACTION: REVIEW ---
    // Platform admin reviews and updates the application status
    if (action === "review") {
      if (!application_id || !status) {
        return new Response(
          JSON.stringify({ error: "application_id and status are required for review" }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      // Verify the user is a platform admin
      const { data: adminRole } = await supabaseClient
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "platform_admin")
        .maybeSingle();

      if (!adminRole) {
        return new Response(
          JSON.stringify({ error: "Only platform admins can review applications" }),
          { status: 403, headers: { "Content-Type": "application/json" } }
        );
      }

      // Get the current application
      const { data: application, error: appError } = await supabaseClient
        .from("license_applications")
        .select("*")
        .eq("id", application_id)
        .single();

      if (appError || !application) {
        return new Response(JSON.stringify({ error: "Application not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" },
        });
      }

      // Validate status transition
      const allowedTransitions = VALID_TRANSITIONS[application.status] || [];
      if (!allowedTransitions.includes(status)) {
        return new Response(
          JSON.stringify({
            error: `Cannot transition from '${application.status}' to '${status}'`,
            allowed_transitions: allowedTransitions,
          }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      // Update the application status
      // The DB trigger handle_affiliate_approved will fire for 'approved' transitions
      const { data, error: updateError } = await supabaseClient
        .from("license_applications")
        .update({ status })
        .eq("id", application_id)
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
          message: `Application status updated to '${status}'`,
          data,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Invalid action. Must be "submit" or "review"' }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});