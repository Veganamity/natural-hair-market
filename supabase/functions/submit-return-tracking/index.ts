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
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { transactionId, trackingNumber, carrier } = await req.json();
    if (!transactionId) {
      return new Response(JSON.stringify({ error: "transactionId is required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const tracking = typeof trackingNumber === "string" ? trackingNumber.trim() : "";
    const carrierClean = typeof carrier === "string" ? carrier.trim().slice(0, 100) : null;

    if (!tracking || tracking.length > 100) {
      return new Response(JSON.stringify({ error: "Numéro de suivi invalide" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: transaction, error: txError } = await supabase
      .from("transactions")
      .select("id, buyer_id, status, return_requested_at")
      .eq("id", transactionId)
      .maybeSingle();

    if (txError || !transaction) {
      return new Response(JSON.stringify({ error: "Transaction not found" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (transaction.buyer_id !== user.id) {
      return new Response(JSON.stringify({ error: "Seul l'acheteur peut enregistrer le suivi de retour" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (transaction.status !== "disputed") {
      return new Response(JSON.stringify({ error: "Cette transaction n'est pas en litige" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!transaction.return_requested_at) {
      return new Response(JSON.stringify({ error: "RETURN_NOT_REQUESTED: le renvoi de l'article n'a pas été demandé" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const now = new Date().toISOString();

    const { error: updateError } = await supabase
      .from("transactions")
      .update({
        return_tracking_number: tracking,
        return_carrier: carrierClean,
        return_shipped_at: now,
        updated_at: now,
      })
      .eq("id", transactionId);

    if (updateError) throw updateError;

    return new Response(
      JSON.stringify({ success: true }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("submit-return-tracking error:", message);
    return new Response(JSON.stringify({ error: "Une erreur est survenue. Veuillez réessayer." }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
