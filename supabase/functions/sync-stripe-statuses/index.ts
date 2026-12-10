// One-off admin sync: refresh all sellers' Stripe account statuses from Stripe
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import Stripe from "npm:stripe@17.5.0";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function computeStatus(account: Stripe.Account): string {
  const chargesEnabled = account.charges_enabled ?? false;
  const payoutsEnabled = account.payouts_enabled ?? false;
  const currentlyDue = account.requirements?.currently_due ?? [];
  const pastDue = account.requirements?.past_due ?? [];
  const disabledReason = account.requirements?.disabled_reason;

  if (chargesEnabled && payoutsEnabled) return "active";
  if (currentlyDue.length > 0 || pastDue.length > 0 || disabledReason === "rejected" || disabledReason === "under_review") return "incomplete";
  return "pending";
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const stripeSecretKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeSecretKey) throw new Error("STRIPE_SECRET_KEY not configured");

    const stripe = new Stripe(stripeSecretKey, { apiVersion: "2024-12-18.acacia" });

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const { data: profiles, error } = await supabase
      .from("profiles")
      .select("id, stripe_account_id, stripe_account_status, stripe_onboarding_completed")
      .not("stripe_account_id", "is", null);

    if (error) throw new Error(error.message);
    if (!profiles || profiles.length === 0) {
      return new Response(JSON.stringify({ synced: 0, results: [] }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const results: Array<{ id: string; account: string; from: string; to: string }> = [];

    for (const p of profiles) {
      try {
        const account = await stripe.accounts.retrieve(p.stripe_account_id);
        const newStatus = computeStatus(account);
        const onboardingCompleted = (account.charges_enabled ?? false) && (account.payouts_enabled ?? false);

        if (p.stripe_account_status !== newStatus || p.stripe_onboarding_completed !== onboardingCompleted) {
          await supabase.from("profiles").update({
            stripe_account_status: newStatus,
            stripe_onboarding_completed: onboardingCompleted,
          }).eq("id", p.id);

          results.push({ id: p.id, account: p.stripe_account_id, from: p.stripe_account_status, to: newStatus });
        } else {
          results.push({ id: p.id, account: p.stripe_account_id, from: p.stripe_account_status, to: newStatus });
        }
      } catch (retrieveErr) {
        const msg = retrieveErr instanceof Error ? retrieveErr.message : "unknown";
        console.error(`Retrieve failed for ${p.stripe_account_id}: ${msg}`);
        results.push({ id: p.id, account: p.stripe_account_id, from: p.stripe_account_status, to: `error: ${msg}` });
      }
    }

    return new Response(
      JSON.stringify({ synced: profiles.length, changed: results.filter(r => r.from !== r.to).length, results }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Sync error:", message);
    return new Response(JSON.stringify({ error: message }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
