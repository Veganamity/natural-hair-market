import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { payment_intent_id }: { payment_intent_id: string } = await req.json();

    if (!payment_intent_id) {
      return new Response(
        JSON.stringify({ error: "payment_intent_id is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const { data: transaction, error: txError } = await supabase
      .from("transactions")
      .select("id, amount, seller_id, buyer_id, shipping_carrier, shipping_deadline_at, listing_id")
      .eq("stripe_payment_intent_id", payment_intent_id)
      .maybeSingle();

    if (txError || !transaction) {
      return new Response(
        JSON.stringify({ error: "Transaction introuvable" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const { data: seller } = await supabase
      .from("profiles")
      .select("email, full_name, first_name")
      .eq("id", transaction.seller_id)
      .maybeSingle();

    if (!seller || !seller.email) {
      return new Response(
        JSON.stringify({ success: true, message: "Vendeur sans email" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    if (!resendApiKey) {
      return new Response(
        JSON.stringify({ success: true, message: "Email non configure" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const { data: listing } = await supabase
      .from("listings")
      .select("title")
      .eq("id", transaction.listing_id)
      .maybeSingle();

    const { data: buyer } = await supabase
      .from("profiles")
      .select("first_name, full_name")
      .eq("id", transaction.buyer_id)
      .maybeSingle();

    const sellerName = seller.first_name || seller.full_name || "vendeur";
    const buyerName = buyer?.first_name || buyer?.full_name || "un acheteur";
    const listingTitle = listing?.title || "votre annonce";
    const amountStr = `${Number(transaction.amount).toFixed(2)} €`;
    const carrier = transaction.shipping_carrier || "le transporteur choisi par l'acheteur";
    const frontendUrl = Deno.env.get("FRONTEND_URL") || "https://naturalhairmarket.com";

    const deadline = transaction.shipping_deadline_at
      ? new Date(transaction.shipping_deadline_at).toLocaleDateString("fr-FR", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : "";

    const deadlineBlock = deadline
      ? `<p style="color:#374151;line-height:1.6;">
           <strong>Date limite d'expédition : ${deadline}</strong> (5 jours ouvrés après le paiement).
         </p>`
      : "";

    const subject = `Nouvelle vente — préparez le colis : ${listingTitle}`;

    const html = `
      <div style="font-family:Arial,sans-serif;max-width:580px;margin:0 auto;background:#fff;">
        <div style="background:#059669;padding:28px 32px;">
          <h1 style="color:#fff;margin:0;font-size:22px;">Natural Hair Market</h1>
        </div>
        <div style="padding:32px;">
          <h2 style="color:#1f2937;margin-top:0;">Bonjour ${sellerName},</h2>
          <p style="color:#374151;line-height:1.6;">
            <strong>${buyerName}</strong> a finalisé son paiement pour votre annonce
            <strong style="color:#059669;">${listingTitle}</strong>.
            Les fonds de <strong>${amountStr}</strong> sont désormais sécurisés sur Stripe.
          </p>
          ${deadlineBlock}
          <p style="color:#374151;line-height:1.6;">
            <strong>La prochaine étape vous concerne :</strong> préparez le colis, puis générez votre
            bon d'expédition ${carrier} depuis votre espace.
          </p>
          <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:20px;margin:24px 0;">
            <p style="margin:0 0 8px;font-size:14px;color:#6b7280;">Récapitulatif</p>
            <p style="margin:0 0 12px;font-size:18px;font-weight:700;color:#1f2937;">${listingTitle}</p>
            <ul style="margin:0;padding-left:20px;color:#374151;line-height:1.8;">
              <li>Montant payé par l'acheteur : <strong>${amountStr}</strong></li>
              <li>Transporteur : <strong>${carrier}</strong></li>
              <li>Statut : <strong>paiement sécurisé, en attente d'expédition</strong></li>
            </ul>
          </div>
          <div style="text-align:center;margin:32px 0;">
            <a href="${frontendUrl}/profile" target="_blank"
               style="display:inline-block;background:#059669;color:#fff;font-weight:700;padding:14px 32px;border-radius:10px;text-decoration:none;font-size:16px;">
              Préparer le colis
            </a>
          </div>
          <p style="color:#374151;line-height:1.6;">
            Une fois le colis remis au transporteur, pensez à saisir le numéro de suivi dans votre
            espace : l'acheteur en sera informé automatiquement.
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
        to: [seller.email as string],
        subject,
        html,
      }),
    });

    if (!emailRes.ok) {
      const errText = await emailRes.text();
      console.error("Resend error:", errText);
    }

    return new Response(
      JSON.stringify({ success: true }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    console.error("notify-seller-new-order error:", String(err));
    return new Response(
      JSON.stringify({ success: true, message: "Notification non bloquante" }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
