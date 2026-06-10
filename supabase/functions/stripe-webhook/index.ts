// ============================================================================
// Stripe Webhook — Edge Function
// Handles Stripe subscription lifecycle events:
// - checkout.session.completed
// - customer.subscription.updated
// - customer.subscription.deleted
// - invoice.payment_succeeded
// - invoice.payment_failed
// Updates subscription status, chapter status, and member access
// ============================================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

const STRIPE_SECRET_KEY = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
const STRIPE_WEBHOOK_SECRET = Deno.env.get("STRIPE_WEBHOOK_SECRET") ?? "";

const stripe = (await import("https://esm.sh/stripe@14.21.0?target=deno")).default(STRIPE_SECRET_KEY, {
  apiVersion: "2023-10-16",
});

serve(async (req) => {
  const signature = req.headers.get("stripe-signature");

  if (!signature) {
    return new Response(JSON.stringify({ error: "No signature" }), { status: 400, headers: { "Content-Type": "application/json" } });
  }

  // Verify webhook signature
  let event;
  try {
    const body = await req.text();
    event = stripe.webhooks.constructEvent(body, signature, STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    return new Response(JSON.stringify({ error: `Webhook signature verification failed: ${err.message}` }), { status: 400, headers: { "Content-Type": "application/json" } });
  }

  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false } }
  );

  try {
    // Idempotency check: skip if we've already processed this Stripe event
    const { data: existingEvent } = await supabaseAdmin
      .from("payment_transactions")
      .select("id")
      .eq("stripe_event_id", event.id)
      .maybeSingle();

    if (existingEvent) {
      return new Response(JSON.stringify({ received: true, idempotent: true }), { status: 200, headers: { "Content-Type": "application/json" } });
    }

    switch (event.type) {
      // === CHECKOUT COMPLETED ===
      case "checkout.session.completed": {
        const session = event.data.object;
        const subscriptionId = session.subscription;
        const customerId = session.customer;
        const metadata = session.metadata || {};
        const { supabase_user_id, chapter_id, subscription_type } = metadata;

        if (!subscriptionId || !supabase_user_id || !chapter_id || !subscription_type) break;

        // Retrieve the subscription to get current period
        const subscription = await stripe.subscriptions.retrieve(subscriptionId);

        const subData = {
          stripe_subscription_id: subscriptionId,
          stripe_customer_id: customerId,
          status: subscription.status,
          current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
          current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
          trial_end: subscription.trial_end ? new Date(subscription.trial_end * 1000).toISOString() : null,
        };

        if (subscription_type === "chapter_license") {
          await supabaseAdmin.from("chapter_subscriptions").upsert({
            chapter_id,
            affiliate_id: supabase_user_id,
            ...subData,
          }, { onConflict: "stripe_subscription_id" });
        } else if (subscription_type === "member_dues") {
          await supabaseAdmin.from("member_subscriptions").upsert({
            member_id: supabase_user_id,
            chapter_id,
            ...subData,
          }, { onConflict: "stripe_subscription_id" });
        }

        // Log transaction
        await supabaseAdmin.from("payment_transactions").insert({
          stripe_event_id: event.id,
          stripe_payment_intent_id: session.payment_intent,
          subscription_type,
          chapter_id,
          user_id: supabase_user_id,
          amount: session.amount_total || 0,
          currency: session.currency || "usd",
          status: "succeeded",
          stripe_raw: { event: event.type, session_id: session.id },
        });
        break;
      }

      // === SUBSCRIPTION UPDATED ===
      case "customer.subscription.updated": {
        const sub = event.data.object;
        const subId = sub.id;
        const status = sub.status;

        // Update chapter subscription
        const { data: chapterSub } = await supabaseAdmin
          .from("chapter_subscriptions")
          .update({
            status,
            current_period_start: new Date(sub.current_period_start * 1000).toISOString(),
            current_period_end: new Date(sub.current_period_end * 1000).toISOString(),
            canceled_at: sub.canceled_at ? new Date(sub.canceled_at * 1000).toISOString() : null,
            updated_at: new Date().toISOString(),
          })
          .eq("stripe_subscription_id", subId)
          .select()
          .single();

        if (chapterSub) {
          // If subscription is past_due or unpaid, flag the chapter
          if (["past_due", "unpaid", "canceled"].includes(status)) {
            await supabaseAdmin
              .from("chapters")
              .update({ status: "suspended" })
              .eq("id", chapterSub.chapter_id);
          } else if (status === "active" || status === "trialing") {
            await supabaseAdmin
              .from("chapters")
              .update({ status: "active" })
              .eq("id", chapterSub.chapter_id);
          }
          break;
        }

        // Try member subscription
        const { data: memberSub } = await supabaseAdmin
          .from("member_subscriptions")
          .update({
            status,
            current_period_start: new Date(sub.current_period_start * 1000).toISOString(),
            current_period_end: new Date(sub.current_period_end * 1000).toISOString(),
            canceled_at: sub.canceled_at ? new Date(sub.canceled_at * 1000).toISOString() : null,
            updated_at: new Date().toISOString(),
          })
          .eq("stripe_subscription_id", subId)
          .select()
          .single();

        if (memberSub && ["past_due", "unpaid", "canceled"].includes(status)) {
          // Remove member access when payment fails
          await supabaseAdmin
            .from("chapter_members")
            .update({ membership_status: "rejected" })
            .eq("chapter_id", memberSub.chapter_id)
            .eq("user_id", memberSub.member_id);
        }
        break;
      }

      // === SUBSCRIPTION DELETED / CANCELED ===
      case "customer.subscription.deleted": {
        const sub = event.data.object;
        const subId = sub.id;

        const { data: chapterSub } = await supabaseAdmin
          .from("chapter_subscriptions")
          .update({ status: "canceled", canceled_at: new Date().toISOString(), updated_at: new Date().toISOString() })
          .eq("stripe_subscription_id", subId)
          .select()
          .single();

        if (chapterSub) {
          await supabaseAdmin.from("chapters").update({ status: "suspended" }).eq("id", chapterSub.chapter_id);
          break;
        }

        await supabaseAdmin
          .from("member_subscriptions")
          .update({ status: "canceled", canceled_at: new Date().toISOString(), updated_at: new Date().toISOString() })
          .eq("stripe_subscription_id", subId);

        // Also revoke the member's chapter access on subscription cancellation
        const { data: canceledMemberSub } = await supabaseAdmin
          .from("member_subscriptions")
          .select("chapter_id, member_id")
          .eq("stripe_subscription_id", subId)
          .single();

        if (canceledMemberSub) {
          await supabaseAdmin
            .from("chapter_members")
            .update({ membership_status: "rejected" })
            .eq("chapter_id", canceledMemberSub.chapter_id)
            .eq("user_id", canceledMemberSub.member_id);
        }
        break;
      }

      // === INVOICE PAYMENT SUCCEEDED ===
      case "invoice.payment_succeeded": {
        const invoice = event.data.object;
        const subscriptionId = invoice.subscription;

        if (subscriptionId) {
          await supabaseAdmin.from("payment_transactions").insert({
            stripe_event_id: event.id,
            stripe_invoice_id: invoice.id,
            stripe_payment_intent_id: invoice.payment_intent,
            subscription_id: subscriptionId,
            amount: invoice.amount_paid || 0,
            currency: invoice.currency || "usd",
            status: "succeeded",
            stripe_raw: { event: event.type, invoice_id: invoice.id },
          });
        }
        break;
      }

      // === INVOICE PAYMENT FAILED ===
      case "invoice.payment_failed": {
        const invoice = event.data.object;
        await supabaseAdmin.from("payment_transactions").insert({
          stripe_event_id: event.id,
          stripe_invoice_id: invoice.id,
          amount: invoice.amount_due || 0,
          currency: invoice.currency || "usd",
          status: "failed",
          stripe_raw: { event: event.type, invoice_id: invoice.id },
        });
        break;
      }

      // === TRIAL ENDING ===
      case "customer.subscription.trial_will_end": {
        const trialSub = event.data.object;
        // Log the trial ending event; can be extended to send notifications
        await supabaseAdmin.from("payment_transactions").insert({
          stripe_event_id: event.id,
          subscription_id: trialSub.id,
          amount: 0,
          currency: "usd",
          status: "pending",
          stripe_raw: { event: event.type, trial_end: trialSub.trial_end, subscription_id: trialSub.id },
        });
        break;
      }

      // === DISPUTE CREATED ===
      case "charge.dispute.created": {
        const dispute = event.data.object;
        // Log dispute for manual review
        await supabaseAdmin.from("payment_transactions").insert({
          stripe_event_id: event.id,
          stripe_payment_intent_id: dispute.payment_intent,
          amount: dispute.amount || 0,
          currency: dispute.currency || "usd",
          status: "pending",
          stripe_raw: { event: event.type, dispute_id: dispute.id, reason: dispute.reason, status: dispute.status },
        });
        break;
      }
    }

    return new Response(JSON.stringify({ received: true }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
});