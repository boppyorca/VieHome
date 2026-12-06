// Supabase Edge Function: sepay-webhook
// Receives SePay transfer notifications, enforces Authorization: Apikey,
// guarantees idempotency via UNIQUE(sepay_tx_id), matches PT XXXX Payment Code,
// or stores in unmatched_bank_transfers. Always responds HTTP 200 {"success": true}.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

function extractPaymentCode(memo: string): string | null {
  if (!memo) return null;
  const match = memo.toUpperCase().match(/\bPT[\s\-_]?([A-Z0-9]{4,6})\b/);
  if (!match || !match[1]) return null;
  return `PT ${match[1]}`;
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const expectedKey = Deno.env.get('SEPAY_API_KEY') ?? '';
  if (expectedKey) {
    const authHeader = req.headers.get('authorization') ?? '';
    const providedKey = authHeader.replace(/^Apikey\s+/i, '').trim();
    if (providedKey !== expectedKey) {
      return new Response(JSON.stringify({ success: false, error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  if (!supabaseUrl || !serviceKey) {
    return new Response(JSON.stringify({ success: true, note: 'missing_supabase_env' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await req.json();
    const sepayTxId = typeof body?.id === 'number' ? body.id : Number(body?.id);
    const transferType = String(body?.transferType ?? '');
    const amount = Math.round(Number(body?.transferAmount ?? 0));
    const content = String(body?.content ?? body?.description ?? '');
    const referenceCode = body?.referenceCode ? String(body.referenceCode) : null;
    const gateway = String(body?.gateway ?? '');
    const accountNumber = String(body?.accountNumber ?? '');
    const transactionDate = String(body?.transactionDate ?? new Date().toISOString());

    if (transferType !== 'in' || !Number.isFinite(sepayTxId) || amount <= 0) {
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(supabaseUrl, serviceKey);
    const paymentCode = extractPaymentCode(content);

    if (paymentCode) {
      const { data: cycle } = await supabase
        .from('room_cycles')
        .select('id, user_id')
        .eq('payment_code', paymentCode)
        .order('start_date', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (cycle) {
        await supabase.rpc('add_payment_entry', {
          p_entry_id: `sepay_${sepayTxId}`,
          p_cycle_id: cycle.id,
          p_amount: amount,
          p_source: 'sepay',
          p_sepay_tx_id: sepayTxId,
          p_reference_code: referenceCode,
          p_note: content.slice(0, 200),
          p_paid_at: transactionDate,
        });

        return new Response(JSON.stringify({ success: true, matched: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }

    // Fallback: route to unmatched_bank_transfers for the landlord matching this bank account
    // Checks both default landlord bank and per-house custom bank overrides.
    const cleanTargetAcc = accountNumber.replace(/\s+/g, '');
    let ownerUserId: string | null = null;

    if (cleanTargetAcc) {
      const { data: profiles } = await supabase
        .from('landlord_profiles')
        .select('user_id, settings')
        .limit(50);

      for (const p of profiles ?? []) {
        const accNo = String(p?.settings?.bank?.bankAccountNumber ?? '').replace(/\s+/g, '');
        if (accNo && accNo === cleanTargetAcc) {
          ownerUserId = p.user_id;
          break;
        }
      }

      if (!ownerUserId) {
        const { data: customHouses } = await supabase
          .from('houses')
          .select('user_id, bank_override')
          .eq('use_custom_bank', true)
          .limit(100);

        for (const h of customHouses ?? []) {
          const accNo = String(h?.bank_override?.bankAccountNumber ?? '').replace(/\s+/g, '');
          if (accNo && accNo === cleanTargetAcc) {
            ownerUserId = h.user_id;
            break;
          }
        }
      }
    }

    if (ownerUserId) {
      await supabase.from('unmatched_bank_transfers').upsert(
        {
          id: `unm_${sepayTxId}`,
          user_id: ownerUserId,
          sepay_tx_id: sepayTxId,
          amount,
          content,
          gateway,
          account_number: accountNumber,
          transaction_date: transactionDate,
          reference_code: referenceCode,
        },
        { onConflict: 'sepay_tx_id', ignoreDuplicates: true }
      );
    }

    return new Response(JSON.stringify({ success: true, matched: false }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});
