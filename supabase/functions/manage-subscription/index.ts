// ============================================================================
// Manage Subscription — Edge Function
// Cancel or update subscriptions for chapters or members
// ============================================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

const STRIPE_SECRET_KEY = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
const stripe = (await import("https://esm.sh/stripe@14.21.0?target=deno")).default(STRIPE_SECRET_KEY, {
  apiVersion: "2023-10-16",
});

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

    const { action, subscription_type, subscription_id } = await req.json();

    if (!action || !subscription_type) {
      return new Response(JSON.stringify({ error: "action and subscription_type are required" }), { status: 400, headers: { "Content-Type": "application/json" } });
    }

    // Cancel subscription
    if (action === "cancel") {
      let stripeSubId: string | null = null;

      if (subscription_type === "chapter_license") {
        const { data: sub } = await supabaseClient
          .from("chapter_subscriptions")
          .select("stripe_subscription_id")
          .eq("id", subscription_id)
          .eq("affiliate_id", user.id)
          .single();

        if (!sub) return new Response(JSON.stringify({ error: "Subscription not found" }), { status: 404, headers: { "Content-Type": "application/json" } });
        stripeSubId = sub.stripe_subscription_id;
      } else if (subscription_type === "member_dues") {
        const { data: sub } = await supabaseClient
          .from("member_subscriptions")
          .select("stripe_subscription_id")
          .eq("id", subscription_id)
          .eq("member_id", user.id)
          .single();

        if (!sub) return new Response(JSON.stringify({ error: "Subscription not found" }), { status: 404, headers: { "Content-Type": "application/json" } });
        stripeSubId = sub.stripe_subscription_id;
      }

      if (!stripeSubId) {
        return new Response(JSON.stringify({ error: "No Stripe subscription found" }), { status: 404, headers: { "Content-Type": "application/json" } });
      }

      // Cancel at period end (not immediately)
      await stripe.subscriptions.update(stripeSubId, { cancel_at_period_end: true });

      return new Response(JSON.stringify({ message: "Subscription will be canceled at period end" }), { status: 200, headers: { "Content-Type": "application/json" } });
    }

    // Get customer portal URL
    if (action === "portal") {
      const { data: customer } = await supabaseClient
        .from("stripe_customers")
        .select("stripe_customer_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!customer) {
        return new Response(JSON.stringify({ error: "No Stripe customer found" }), { status: 404, headers: { "Content-Type": "application/json" } });
      }

      const portalSession = await stripe.billingPortal.sessions.create({
        customer: customer.stripe_customer_id,
        return_url: `${Deno.env.get("APP_URL") || "http://localhost:5173"}/dashboard`,
      });

      return new Response(JSON.stringify({ url: portalSession.url }), { status: 200, headers: { "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ error: 'action must be "cancel" or "portal"' }), { status: 400, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
});