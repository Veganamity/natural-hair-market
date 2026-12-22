import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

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
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const authHeader = req.headers.get("Authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);

    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { transactionId, reason } = await req.json();
    if (!transactionId) {
      return new Response(JSON.stringify({ error: "transactionId is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: transaction, error: txError } = await supabase
      .from("transactions")
      .select("id, buyer_id, status, delivery_status, stripe_payment_intent_id")
      .eq("id", transactionId)
      .maybeSingle();

    if (txError || !transaction) {
      return new Response(JSON.stringify({ error: "Transaction not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (transaction.buyer_id !== user.id) {
      return new Response(JSON.stringify({ error: "Seul l'acheteur peut ouvrir un litige" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!["pending", "processing"].includes(transaction.status)) {
      return new Response(
        JSON.stringify({ error: "Un litige ne peut être ouvert que sur une transaction en cours" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (transaction.delivery_status !== "shipped") {
      return new Response(
        JSON.stringify({ error: "Un litige peut uniquement être ouvert après expédition du colis" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (transaction.status === "disputed") {
      return new Response(JSON.stringify({ error: "Un litige est déjà ouvert sur cette transaction" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const now = new Date().toISOString();

    const { error: updateError } = await supabase
      .from("transactions")
      .update({
        status: "disputed",
        dispute_opened_at: now,
        dispute_reason: reason || "Problème signalé par l'acheteur",
        updated_at: now,
      })
      .eq("id", transactionId);

    if (updateError) throw updateError;

    // Email notifications: seller + admin
    try {
      const { data: sellerProfile } = await supabase
        .from("profiles")
        .select("email, first_name, full_name")
        .eq("id", transaction.seller_id)
        .maybeSingle();

      const resendApiKey = Deno.env.get("RESEND_API_KEY");
      const frontendUrl = Deno.env.get("FRONTEND_URL") || "https://naturalhairmarket.com";

      if (resendApiKey) {
        const { data: buyerProfile } = await supabase
          .from("profiles")
          .select("first_name, full_name")
          .eq("id", user.id)
          .maybeSingle();

        const buyerName = buyerProfile?.first_name || buyerProfile?.full_name || "L'acheteur";
        const reasonText = typeof reason === "string" && reason.trim()
          ? reason.trim().slice(0, 500)
          : "Problème signalé par l'acheteur";

        const html = `
          <div style="font-family:Arial,sans-serif;max-width:580px;margin:0 auto;background:#fff;">
            <div style="background:#059669;padding:28px 32px;">
              <h1 style="color:#fff;margin:0;font-size:22px;">Natural Hair Market</h1>
            </div>
            <div style="padding:32px;">
              <h2 style="color:#1f2937;margin-top:0;">Litige ouvert</h2>
              <p style="color:#374151;line-height:1.6;">
                ${buyerName} a ouvert un litige concernant la transaction <strong>#${transactionId.substring(0, 8)}</strong>.
              </p>
              <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:20px;margin:24px 0;">
                <p style="margin:0 0 8px;font-size:14px;color:#92400e;">Motif signalé</p>
                <p style="margin:0;font-size:15px;color:#1f2937;line-height:1.6;">${reasonText}</p>
              </div>
              <p style="color:#374151;line-height:1.6;">
                Un espace d'échange est ouvert dans l'espace litige : vous pouvez y répondre, y joindre des photos
                et suivre la décision de l'administrateur.
              </p>
              <div style="text-align:center;margin:32px 0;">
                <a href="${frontendUrl}/profile" target="_blank"
                   style="display:inline-block;background:#059669;color:#fff;font-weight:700;padding:14px 32px;border-radius:10px;text-decoration:none;font-size:16px;">
                  Ouvrir l'espace litige
                </a>
              </div>
            </div>
            <div style="background:#f9fafb;padding:16px 32px;border-top:1px solid #e5e7eb;">
              <p style="margin:0;font-size:12px;color:#9ca3af;text-align:center;">
                Natural Hair Market · La marketplace de référence pour la vente de cheveux naturels
              </p>
            </div>
          </div>`;

        const subject = "Litige ouvert sur Natural Hair Market";
        const recipients: string[] = [];
        if (sellerProfile?.email) recipients.push(sellerProfile.email);
        const { data: adminRow } = await supabase
          .from("profiles")
          .select("email")
          .eq("email", "stephaniebuisson1115@gmail.com")
          .maybeSingle();
        if (adminRow?.email) recipients.push(adminRow.email);

        for (const to of recipients) {
          const emailRes = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${resendApiKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              from: "Natural Hair Market <noreply@naturalhairmarket.com>",
              to: [to],
              subject,
              html,
            }),
          });
          if (!emailRes.ok) {
            console.error("Resend error (open-dispute):", await emailRes.text());
          }
        }
      }
    } catch (emailErr: unknown) {
      console.error("open-dispute email error:", emailErr instanceof Error ? emailErr.message : emailErr);
    }

    return new Response(
      JSON.stringify({ success: true, message: "Litige ouvert. L'administrateur va examiner votre demande." }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("open-dispute error:", message);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
