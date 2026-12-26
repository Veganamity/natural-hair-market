import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

// Bloque le partage de coordonnées (contournement de la plateforme)
function containsContactInfo(text: string): boolean {
  if (/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(text)) return true;
  if (/https?:\/\/|www\./i.test(text)) return true;
  if (/whatsapp|telegram|signal|snapchat|messenger|instagram|tiktok|facebook|skype|discord/i.test(text)) return true;
  const runs = text.match(/\d[\d\s.\-()\/]*/g) || [];
  for (const run of runs) {
    const digits = (run.match(/\d/g) || []).length;
    if (digits >= 9) return true;
  }
  return false;
}

const ADMIN_EMAIL = "stephaniebuisson1115@gmail.com";

// Statuses for which the buyer-seller messaging space stays open.
// Any other status (cancelled, refunded, failed) closes it.
const OPEN_STATUSES = ["pending", "processing", "completed"];

function json(status: number, payload: unknown) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function baseEmail(title: string, bodyHtml: string, ctaLabel: string, ctaUrl: string) {
  return `
    <div style="font-family:Arial,sans-serif;max-width:580px;margin:0 auto;background:#fff;">
      <div style="background:#059669;padding:28px 32px;">
        <h1 style="color:#fff;margin:0;font-size:22px;">Natural Hair Market</h1>
      </div>
      <div style="padding:32px;">
        <h2 style="color:#1f2937;margin-top:0;">${title}</h2>
        ${bodyHtml}
        <div style="text-align:center;margin:32px 0;">
          <a href="${ctaUrl}" target="_blank"
             style="display:inline-block;background:#059669;color:#fff;font-weight:700;padding:14px 32px;border-radius:10px;text-decoration:none;font-size:16px;">
            ${ctaLabel}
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
      </div>`;
}

async function sendEmail(resendApiKey: string, to: string, subject: string, html: string) {
  const res = await fetch("https://api.resend.com/emails", {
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
  if (!res.ok) {
    console.error("Resend error:", await res.text());
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace("Bearer ", "").trim();
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    if (userError || !user) return json(401, { error: "Unauthorized" });

    const url = new URL(req.url);
    const transactionId = req.method === "GET"
      ? url.searchParams.get("transactionId")
      : (await req.json().catch(() => ({}))).transactionId;

    if (!transactionId) return json(400, { error: "transactionId is required" });

    const { data: tx, error: txError } = await supabase
      .from("transactions")
      .select("id, buyer_id, seller_id, status, delivery_status, stripe_payment_intent_id, listing:listings(title)")
      .eq("id", transactionId)
      .maybeSingle();

    if (txError || !tx) return json(404, { error: "Transaction introuvable" });

    const { data: adminProfile } = await supabase
      .from("profiles")
      .select("id, email")
      .eq("email", ADMIN_EMAIL)
      .maybeSingle();

    const isAdmin = !!adminProfile && adminProfile.id === user.id;
    const isParticipant = tx.buyer_id === user.id || tx.seller_id === user.id;

    if (!isParticipant && !isAdmin) {
      return json(403, { error: "Accès réservé à l'acheteur et au vendeur" });
    }

    // Messaging opens once the payment is secured with Stripe (authorization exists)
    // and closes as soon as the transaction is cancelled, refunded or failed.
    const hasPayment = !!tx.stripe_payment_intent_id;
    const isOpen = hasPayment && OPEN_STATUSES.includes(tx.status);

    if (!isOpen && !isAdmin) {
      return json(403, { error: "MESSAGING_CLOSED" });
    }

    const listing = tx.listing as unknown as { title: string | null } | null;
    const listingTitle = listing?.title || "Article supprimé";

    // ---- GET: retrieve messages (including signed URLs for photos) ----
    if (req.method === "GET") {
      const url = new URL(req.url);
      const readerLang = (url.searchParams.get("lang") || "").slice(0, 5).toLowerCase();

      const { data: messages, error: msgError } = await supabase
        .from("dispute_messages")
        .select("id, transaction_id, sender_id, body, photo_paths, created_at")
        .eq("transaction_id", transactionId)
        .order("created_at", { ascending: true });

      if (msgError) return json(500, { error: "Impossible de charger la discussion" });

      const rows = messages || [];
      const photoPaths = rows.flatMap((m) => m.photo_paths || []);

      const signedUrls = new Map<string, string>();
      if (photoPaths.length > 0) {
        const { data } = await supabase.storage
          .from("dispute-attachments")
          .createSignedUrls(photoPaths, 3600);
        for (const f of data || []) {
          if (f.signedUrl) signedUrls.set(f.path!, f.signedUrl);
        }
        for (const m of rows) {
          (m as Record<string, unknown>).photos = (m.photo_paths || [])
            .map((p: string) => signedUrls.get(p))
            .filter(Boolean);
        }
        for (const m of rows) {
          delete (m as Record<string, unknown>).photo_paths;
        }
      }

      const senderIds = [...new Set(rows.map((m) => m.sender_id))];
      const senderMap: Record<string, { full_name: string | null; email: string | null }> = {};
      if (senderIds.length > 0) {
        const { data: senders } = await supabase
          .from("profiles")
          .select("id, full_name, email")
          .in("id", senderIds);
        for (const s of senders || []) {
          senderMap[s.id] = { full_name: s.full_name, email: s.email };
        }
      }

      // ---- Automatic translation of messages into the reader's language ----
      const translations = new Map<string, { text: string; sourceLang: string | null }>();
      const targetLang = /^(fr|en|it|es)$/.test(readerLang) ? readerLang : "";

      const translateText = async (text: string, lang: string): Promise<{ text: string; sourceLang: string | null } | null> => {
        try {
          const res = await fetch(
            `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(lang)}&dt=t&q=${encodeURIComponent(text)}`,
          );
          if (!res.ok) return null;
          const data = await res.json();
          const translated = Array.isArray(data?.[0])
            ? data[0].map((seg: unknown[]) => (Array.isArray(seg) ? String(seg[0] ?? "") : "")).join("")
            : "";
          if (!translated) return null;
          const sourceLang = typeof data?.[2] === "string" ? data[2] : null;
          return { text: translated, sourceLang };
        } catch (_err) {
          return null;
        }
      };

      if (targetLang && rows.length > 0) {
        const messageIds = rows.map((m) => m.id);
        const { data: cached } = await supabase
          .from("message_translations")
          .select("message_id, lang, text, source_lang")
          .in("message_id", messageIds)
          .eq("lang", targetLang);
        for (const c of cached || []) {
          translations.set(c.message_id, { text: c.text, sourceLang: c.source_lang });
        }

        for (const m of rows) {
          if (!m.body || translations.has(m.id)) continue;
          const result = await translateText(m.body, targetLang);
          // Same language as the reader: no translation to display or cache
          if (!result || (result.sourceLang && result.sourceLang.startsWith(targetLang))) continue;
          translations.set(m.id, result);
          await supabase
            .from("message_translations")
            .upsert(
              { message_id: m.id, lang: targetLang, text: result.text, source_lang: result.sourceLang },
              { onConflict: "message_id,lang" },
            );
        }
      }

      return json(200, {
        success: true,
        messages: rows.map((m) => ({
          id: m.id,
          body: m.body,
          translation: translations.get(m.id)?.text || null,
          translationLang: translations.get(m.id)?.sourceLang || null,
          photos: (m as Record<string, unknown>).photos as string[],
          createdAt: m.created_at,
          senderId: m.sender_id,
          senderName: senderMap[m.sender_id]?.full_name || "Utilisateur",
          senderEmail: senderMap[m.sender_id]?.email || null,
          isOwn: m.sender_id === user.id,
        })),
      });
    }

    // ---- POST: send a message (text and/or photos) ----
    if (req.method === "POST") {
      const { body, photoPaths } = await req.json().catch(() => ({ body: "", photoPaths: [] }));
      const cleanBody = typeof body === "string" ? body.trim().slice(0, 5000) : "";

      const rawPaths = Array.isArray(photoPaths) ? photoPaths : [];
      const cleanPaths = rawPaths
        .filter((p: unknown): p is string => typeof p === "string" && p.length > 0 && p.length <= 300)
        .slice(0, 5);

      if (!cleanBody && cleanPaths.length === 0) {
        return json(400, { error: "Message vide" });
      }

      if (containsContactInfo(cleanBody)) {
        return json(400, { error: "CONTACT_BLOCKED" });
      }

      for (const p of cleanPaths) {
        if (!p.startsWith(`${transactionId}/`)) {
          return json(400, { error: "Chemin de photo invalide" });
        }
        const pathParts = p.split("/");
        if (pathParts.length !== 2 || !pathParts[1].includes(".")) {
          return json(400, { error: "Chemin de photo invalide" });
        }
      }

      const { data: inserted, error: insertError } = await supabase
        .from("dispute_messages")
        .insert({
          transaction_id: transactionId,
          sender_id: user.id,
          body: cleanBody,
          photo_paths: cleanPaths,
        })
        .select("id, created_at")
        .maybeSingle();

      if (insertError || !inserted) return json(500, { error: "Impossible d'envoyer le message" });

      // ---- Email notifications to the other party ----
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("id, email, first_name, full_name")
        .in("id", [tx.buyer_id, tx.seller_id].filter((id: string | null) => !!id));

      const buyerProfile = profilesData?.find((p) => p.id === tx.buyer_id);
      const sellerProfile = profilesData?.find((p) => p.id === tx.seller_id);

      const isBuyerSender = buyerProfile?.id === user.id;
      const senderName = isBuyerSender
        ? (buyerProfile?.first_name || buyerProfile?.full_name || "L'acheteur")
        : (sellerProfile?.first_name || sellerProfile?.full_name || "Le vendeur");

      const recipient = isBuyerSender ? sellerProfile : buyerProfile;

      const resendApiKey = Deno.env.get("RESEND_API_KEY");
      const frontendUrl = Deno.env.get("FRONTEND_URL") || "https://naturalhairmarket.com";

      if (resendApiKey && recipient?.email) {
        const photoNote = cleanPaths.length > 0
          ? `<p style="color:#374151;line-height:1.6;">${cleanPaths.length} photo${cleanPaths.length > 1 ? "s" : ""} joint${cleanPaths.length > 1 ? "s" : ""} à ce message.</p>`
          : "";

        const excerpt = cleanBody
          ? `<div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:20px;margin:24px 0;">
               <p style="margin:0 0 8px;font-size:14px;color:#6b7280;">Message de ${senderName}</p>
               <p style="margin:0;font-size:15px;color:#1f2937;line-height:1.6;">${cleanBody.slice(0, 500)}${cleanBody.length > 500 ? "…" : ""}</p>
             </div>`
          : "";

        const html = baseEmail(
          `Nouveau message concernant votre commande — ${listingTitle}`,
          `<p style="color:#374151;line-height:1.6;">${senderName} vous a écrit dans l'espace d'échange de la commande concernant <strong>${listingTitle}</strong>.</p>
           ${excerpt}
           ${photoNote}`,
          "Ouvrir la conversation",
          `${frontendUrl}/profile`,
        );

        await sendEmail(
          resendApiKey,
          recipient.email,
          `Nouveau message concernant votre commande — ${listingTitle}`,
          html,
        );
      }

      return json(200, {
        success: true,
        message: {
          id: inserted.id,
          body: cleanBody,
          photos: [],
          createdAt: inserted.created_at,
          senderId: user.id,
          senderName,
          senderEmail: user.email ?? null,
          isOwn: true,
        },
      });
    }

    return json(405, { error: "Method not allowed" });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("transaction-messages error:", message);
    return json(500, { error: "Une erreur est survenue. Veuillez réessayer." });
  }
});
