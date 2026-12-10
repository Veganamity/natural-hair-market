// One-off admin batch email: remind sellers with incomplete Stripe accounts to update bank info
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

    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    if (!resendApiKey) throw new Error("RESEND_API_KEY not configured");

    const stripe = new Stripe(stripeSecretKey, { apiVersion: "2024-12-18.acacia" });
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const { data: profiles, error } = await supabase
      .from("profiles")
      .select("id, email, first_name, full_name, stripe_account_id")
      .not("stripe_account_id", "is", null)
      .neq("stripe_account_status", "active");

    if (error) throw new Error(error.message);

    const frontendUrl = Deno.env.get("FRONTEND_URL") || "https://naturalhairmarket.com";
    const sent: string[] = [];
    const skipped: Array<{ id: string; reason: string }> = [];
    const results: Array<{ email: string; status: string; emailed: boolean }> = [];

    for (const p of profiles ?? []) {
      try {
        const account = await stripe.accounts.retrieve(p.stripe_account_id);
        const newStatus = computeStatus(account);
        const onboardingCompleted = (account.charges_enabled ?? false) && (account.payouts_enabled ?? false);

        if (newStatus !== p.stripe_account_status || onboardingCompleted !== (p.stripe_onboarding_completed ?? false)) {
          await supabase.from("profiles").update({
            stripe_account_status: newStatus,
            stripe_onboarding_completed: onboardingCompleted,
          }).eq("id", p.id);
        }

        if (newStatus === "active") {
          results.push({ email: p.email, status: newStatus, emailed: false });
          continue;
        }

        if (!p.email) {
          skipped.push({ id: p.id, reason: "no email" });
          results.push({ email: "(none)", status: newStatus, emailed: false });
          continue;
        }

        const name = p.first_name || p.full_name || "vendeur";
        const subject = "Action requise : complétez vos informations bancaires — Natural Hair Market";
        const html = `
      <div style="font-family:Arial,sans-serif;max-width:580px;margin:0 auto;background:#fff;">
        <div style="background:#059669;padding:28px 32px;">
          <h1 style="color:#fff;margin:0;font-size:22px;">Natural Hair Market</h1>
        </div>
        <div style="padding:32px;">
          <h2 style="color:#1f2937;margin-top:0;">Bonjour ${name},</h2>
          <p style="color:#374151;line-height:1.6;">
            Votre compte de vendeur n'est pas encore activé pour recevoir les paiements.
            <strong>Stripe demande encore quelques informations</strong> (le plus souvent une pièce d'identité ou une confirmation de vos données personnelles).
          </p>
          <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:20px;margin:24px 0;">
            <p style="margin:0;color:#92400e;font-size:14px;line-height:1.6;">
              <strong>Sans cette étape, vous ne pouvez pas recevoir l'argent de vos ventes.</strong>
              Cela prend généralement moins de 10 minutes.
            </p>
          </div>
          <div style="text-align:center;margin:32px 0;">
            <a href="${frontendUrl}/profile" target="_blank"
               style="display:inline-block;background:#059669;color:#fff;font-weight:700;padding:14px 32px;border-radius:10px;text-decoration:none;font-size:16px;">
              Compléter mes informations bancaires
            </a>
          </div>
          <p style="color:#374151;line-height:1.6;">
            Une fois connecté, rendez-vous dans la section <strong>« Informations bancaires »</strong> de votre profil
            et cliquez sur le bouton pour reprendre votre inscription. Vous serez guidé par Stripe pour fournir les éléments manquants.
          </p>
          <p style="color:#6b7280;font-size:13px;margin-top:32px;">
            Pour toute question : <a href="mailto:naturalhairmarket@gmail.com" style="color:#059669;">naturalhairmarket@gmail.com</a>
          </p>
        </div>
        <div style="background:#f9fafb;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;font-size:12px;color:#9ca3af;text-align:center;">
            Natural Hair Market · La marketplace de référence pour la vente de cheveux naturels
          </p>
        </div>
      </div>
    `;

        const emailRes = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${resendApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: "Natural Hair Market <noreply@naturalhairmarket.com>",
            to: [p.email as string],
            subject,
            html,
          }),
        });

        if (!emailRes.ok) {
          const errText = await emailRes.text();
          console.error(`Resend error for ${p.email}:`, errText);
          skipped.push({ id: p.id, reason: `email failed: ${errText.slice(0, 100)}` });
          results.push({ email: p.email, status: newStatus, emailed: false });
        } else {
          sent.push(p.email);
          results.push({ email: p.email, status: newStatus, emailed: true });
        }
      } catch (pErr) {
        const msg = pErr instanceof Error ? pErr.message : "unknown";
        console.error(`Error for ${p.stripe_account_id}:`, msg);
        skipped.push({ id: p.id, reason: msg.slice(0, 120) });
        results.push({ email: p.email, status: "error", emailed: false });
      }
    }

    return new Response(
      JSON.stringify({
        total_checked: profiles?.length ?? 0,
        emails_sent: sent.length,
        emails: sent,
        skipped,
        results,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Batch email error:", message);
    return new Response(JSON.stringify({ error: message }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
