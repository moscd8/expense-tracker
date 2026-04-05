import { supabase } from './supabase.js';
import { makeTx } from './utils.js';

// ── Fetch all transactions from Supabase ──────────────────────
export async function dbFetchAll() {
  const { data, error } = await supabase
    .from('transactions')
    .select('date_str, merchant, category_heb, card, amount, is_standing')
    .order('date_str', { ascending: true });

  if (error) throw new Error(error.message);

  return data.map(r =>
    makeTx([r.date_str, r.merchant, r.category_heb, r.card, r.amount, r.is_standing])
  );
}

// ── Insert new transactions (ignores duplicates via UNIQUE constraint) ───
export async function dbInsert(txObjects) {
  if (!txObjects.length) return;

  const rows = txObjects.map(t => ({
    date_str:     t.dateStr,
    merchant:     t.merchant,
    category_heb: t.categoryHeb,
    card:         t.card,
    amount:       t.amount,
    is_standing:  t.isStanding,
  }));

  const { error } = await supabase
    .from('transactions')
    .upsert(rows, { onConflict: 'date_str,merchant,amount', ignoreDuplicates: true });

  if (error) throw new Error(error.message);
}

// ── Delete all transactions ───────────────────────────────────
export async function dbClear() {
  const { error } = await supabase
    .from('transactions')
    .delete()
    .not('id', 'is', null);

  if (error) throw new Error(error.message);
}
