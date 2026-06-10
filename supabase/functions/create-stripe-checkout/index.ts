// ============================================================================
// Stripe Checkout Session — Edge Function
// Creates a Stripe Checkout session for chapter license or member dues
// ============================================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

const STRIPE_SECRET_KEY = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
const STRIPE_WEBHOOK_SECRET = Deno.env.get("STRIPE_WEBHOOK_SECRET") ?? "";
const APP_URL = Deno.env.get("APP_URL") ?? "http://localhost:5173";

// Dynamic import of Stripe
const stripe = (await import("https://esm.sh/stripe@14.21.0?target=deno")).default(STRIPE_SECRET_KEY, {
  apiVersion: "2023-10-16",
});

interface CheckoutInput {
  price_id: string;
  subscription_type: "chapter_license" | "member_dues";
  chapter_id: string;
  success_url?: string;
  cancel_url?: string;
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

    const { data: { user }, error: userError } = await supabaseClient.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { "Content-Type": "application/json" } });
    }

    const { price_id, subscription_type, chapter_id, success_url, cancel_url }: CheckoutInput = await req.json();

    if (!price_id || !subscription_type || !chapter_id) {
      return new Response(JSON.stringify({ error: "price_id, subscription_type, and chapter_id are required" }), { status: 400, headers: { "Content-Type": "application/json" } });
    }

    if (!["chapter_license", "member_dues"].includes(subscription_type)) {
      return new Response(JSON.stringify({ error: "Invalid subscription_type" }), { status: 400, headers: { "Content-Type": "application/json" } });
    }

    // Verify the plan exists and is active
    const { data: plan, error: planError } = await supabaseClient
      .from("subscription_plans")
      .select("*")
      .eq("stripe_price_id", price_id)
      .eq("is_active", true)
      .single();

    if (planError || !plan) {
      return new Response(JSON.stringify({ error: "Plan not found or inactive" }), { status: 404, headers: { "Content-Type": "application/json" } });
    }

    if (plan.plan_type !== subscription_type) {
      return new Response(JSON.stringify({ error: "Plan type mismatch" }), { status: 400, headers: { "Content-Type": "application/json" } });
    }

    // Check if chapter exists
    const { data: chapter } = await supabaseClient
      .from("chapters")
      .select("id, name")
      .eq("id", chapter_id)
      .single();

    if (!chapter) {
      return new Response(JSON.stringify({ error: "Chapter not found" }), { status: 404, headers: { "Content-Type": "application/json" } });
    }

    // Get or create Stripe customer
    const { data: existingCustomer } = await supabaseClient
      .from("stripe_customers")
      .select("stripe_customer_id")
      .eq("user_id", user.id)
      .maybeSingle();

    let stripeCustomerId = existingCustomer?.stripe_customer_id;

    if (!stripeCustomerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        metadata: {
          supabase_user_id: user.id,
        },
      });
      stripeCustomerId = customer.id;

      // Save customer mapping
      await supabaseClient.from("stripe_customers").insert({
        user_id: user.id,
        stripe_customer_id: stripeCustomerId,
        email: user.email,
      });
    }

    // Create checkout session
    const session = await stripe.checkout.sessions.create({
      customer: stripeCustomerId,
      mode: "subscription",
      line_items: [{ price: price_id, quantity: 1 }],
      metadata: {
        supabase_user_id: user.id,
        chapter_id: chapter_id,
        subscription_type: subscription_type,
      },
      subscription_data: {
        metadata: {
          supabase_user_id: user.id,
          chapter_id: chapter_id,
          subscription_type: subscription_type,
        },
        trial_period_days: plan.trial_days > 0 ? plan.trial_days : undefined,
      },
      success_url: success_url || `${APP_URL}/dashboard?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: cancel_url || `${APP_URL}/dashboard?checkout=canceled`,
    });

    return new Response(JSON.stringify({
      url: session.url,
      session_id: session.id,
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
});