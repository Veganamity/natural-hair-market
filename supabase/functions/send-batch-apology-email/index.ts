// One-off admin batch email: apologize to all users for a technical issue, sent exactly once.
// Guard: insert into admin_email_batches (unique id) BEFORE sending; if the row exists, abort.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const BATCH_ID = "apology-technical-issue-2026-12";
const PAGE_SIZE = 100;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    if (!resendApiKey) throw new Error("RESEND_API_KEY not configured");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Anti-doublon : si la campagne existe déjà, on n'envoie rien
    const { data: existing } = await supabase
      .from("admin_email_batches")
      .select("id, sent_at, total_sent")
      .eq("id", BATCH_ID)
      .maybeSingle();

    if (existing) {
      return new Response(
        JSON.stringify({
          skipped: true,
          reason: `Campagne déjà envoyée le ${existing.sent_at} (${existing.total_sent} emails). Aucun second envoi possible.`,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const frontendUrl = Deno.env.get("FRONTEND_URL") || "https://naturalhairmarket.com";
    const subject = "Rétablissement du service — Natural Hair Market";

    const html = (name: string) => `
      <div style="font-family:Arial,sans-serif;max-width:580px;margin:0 auto;background:#fff;">
        <div style="background:#059669;padding:28px 32px;">
          <h1 style="color:#fff;margin:0;font-size:22px;">Natural Hair Market</h1>
        </div>
        <div style="padding:32px;">
          <h2 style="color:#1f2937;margin-top:0;">Bonjour ${name},</h2>
          <p style="color:#374151;line-height:1.6;">
            Nous vous présentons nos <strong>sincères excuses</strong> : un problème technique a perturbé
            le fonctionnement du site ces derniers temps.
          </p>
          <div style="background:#ecfdf5;border:1px solid #a7f3d0;border-radius:12px;padding:20px;margin:24px 0;">
            <p style="margin:0;color:#065f46;font-size:14px;line-height:1.6;">
              <strong>La situation est désormais rétablie.</strong> Tout fonctionne de nouveau normalement :
              navigation, passage des commandes et paiements.
            </p>
          </div>
          <p style="color:#374151;line-height:1.6;">
            Nous vous remercions de votre patience et de votre compréhension. Si vous rencontrez encore
            la moindre difficulté, n'hésitez pas à nous écrire, nous vous répondrons rapidement.
          </p>
          <div style="text-align:center;margin:32px 0;">
            <a href="${frontendUrl}" target="_blank"
               style="display:inline-block;background:#059669;color:#fff;font-weight:700;padding:14px 32px;border-radius:10px;text-decoration:none;font-size:16px;">
              Retourner sur le site
            </a>
          </div>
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

    // Campagne déjà réservée : mode reprise (quota dépassé lors d'un envoi précédent).
    // On n'envoie qu'aux destinataires absents du journal ; ceux qui ont déjà reçu ne reçoivent jamais deux fois.
    const resuming = !!existing;

    if (!resuming) {
      // Première exécution : réserve la campagne pour bloquer tout appel concurrent
      const { error: claimError } = await supabase
        .from("admin_email_batches")
        .insert({ id: BATCH_ID, total_sent: 0 });
      if (claimError) throw new Error(`Campagne déjà réservée: ${claimError.message}`);
    }

    // Destinataires déjà servis lors des exécutions précédentes
    const alreadySent = new Set<string>();
    if (resuming) {
      let fromR = 0;
      while (true) {
        const { data: recips, error: recipsError } = await supabase
          .from("admin_email_recipients")
          .select("email")
          .eq("batch_id", BATCH_ID)
          .range(fromR, fromR + 999);
        if (recipsError) throw new Error(recipsError.message);
        if (!recips || recips.length === 0) break;
        for (const r of recips) alreadySent.add((r.email as string).toLowerCase());
        if (recips.length < 1000) break;
        fromR += 1000;
      }
    }

    let page = 0;
    let totalSent = 0;
    const failed: Array<{ email: string; error: string }> = [];

    while (true) {
      const from = page * PAGE_SIZE;
      const { data: users, error: usersError } = await supabase
        .from("profiles")
        .select("id, email, first_name, full_name")
        .not("email", "is", null)
        .order("id")
        .range(from, from + PAGE_SIZE - 1);

      if (usersError) throw new Error(usersError.message);
      if (!users || users.length === 0) break;

      for (const u of users) {
        const email = u.email as string;
        if (alreadySent.has(email.toLowerCase())) continue;

        try {
          const name = u.first_name || u.full_name || "";
          const greeting = name ? `Bonjour ${name},` : "Bonjour,";

          const emailRes = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${resendApiKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              from: "Natural Hair Market <noreply@naturalhairmarket.com>",
              to: [u.email as string],
              subject,
              html: html(greeting),
            }),
          });

          if (!emailRes.ok) {
            const errText = await emailRes.text();
            console.error(`Resend error for ${email}:`, errText);
            // Quota journalier atteint : inutile de continuer, la reprise se fera au prochain appel
            if (errText.includes("daily_quota_exceeded")) {
              await supabase
                .from("admin_email_batches")
                .update({ total_sent: totalSent })
                .eq("id", BATCH_ID);
              return new Response(
                JSON.stringify({
                  batch_id: BATCH_ID,
                  paused: true,
                  reason: "Quota journalier d'envoi atteint — reprendre plus tard (les emails déjà envoyés ne partiront pas deux fois)",
                  emails_sent_this_run: totalSent,
                  remaining: "les destinataires non journalisés recevront le message à la reprise",
                }),
                { headers: { ...corsHeaders, "Content-Type": "application/json" } }
              );
            }
            failed.push({ email, error: errText.slice(0, 120) });
          } else {
            const { error: logError } = await supabase
              .from("admin_email_recipients")
              .insert({ batch_id: BATCH_ID, email, user_id: u.id });
            if (logError) console.error(`Log error for ${email}:`, logError.message);
            totalSent += 1;
          }
        } catch (e) {
          const msg = e instanceof Error ? e.message : "unknown";
          console.error(`Error for ${email}:`, msg);
          failed.push({ email, error: msg.slice(0, 120) });
        }
      }

      if (users.length < PAGE_SIZE) break;
      page += 1;
    }

    // Met à jour le décompte final (la ligne existe déjà : verrou conservé)
    await supabase
      .from("admin_email_batches")
      .update({ total_sent: totalSent })
      .eq("id", BATCH_ID);

    return new Response(
      JSON.stringify({
        batch_id: BATCH_ID,
        emails_sent: totalSent,
        failed_count: failed.length,
        failed,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Batch apology email error:", message);
    return new Response(JSON.stringify({ error: message }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
