import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

// Gear totals across every screen of one key, built from each screen's bag
// (bag.items = [name, rarity, grade, quality %, level, worn by]). Loaded only when the
// summary is opened, and cached per key for a minute.
type BagItem = [string, number, string, number, number, string];

interface GearRow {
  n: string;
  r: number;
  total: number;
  accounts: number;
  worn: number;
  best: string;
  bestQ: number;
  who: { u: string; c: number }[];
}

const cache = new Map<string, { at: number; body: unknown }>();
const TTL = 60_000;
const GRADES = ['S', 'A', 'B', 'C', 'D'];

function gradeRank(g: string) {
  const i = GRADES.indexOf(g);
  return i < 0 ? 99 : i;
}

export async function GET(req: NextRequest) {
  try {
    const key = req.nextUrl.searchParams.get('license_key')?.trim().toUpperCase() || '';
    if (key.length < 6) return NextResponse.json({ ok: false, error: 'missing_key' }, { status: 400 });

    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < TTL) return NextResponse.json(hit.body);

    const supabase = getSupabaseAdmin();
    const { data: keyRow } = await supabase.from('license_keys').select('active').eq('key_code', key).maybeSingle();
    if (!keyRow || !keyRow.active) {
      return NextResponse.json({ ok: false, error: 'invalid_key' }, { status: 403 });
    }

    const since = new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString();
    const { data, error } = await supabase
      .from('farm_accounts')
      .select('sync_key, user_id, username, bag, updated_at')
      .eq('license_key', key)
      .gt('updated_at', since)
      .order('updated_at', { ascending: false });
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });

    // newest row per Roblox account, like the screen list
    const seen = new Set<string>();
    const rows: Record<string, GearRow> = {};
    let screens = 0;
    for (const s of data || []) {
      const id = String(s.user_id ?? s.sync_key);
      if (seen.has(id)) continue;
      seen.add(id);
      const items = (s.bag as { items?: BagItem[] } | null)?.items;
      if (!Array.isArray(items)) continue;
      screens += 1;
      const mine: Record<string, number> = {};
      for (const it of items) {
        if (!Array.isArray(it) || typeof it[0] !== 'string') continue;
        const k = `${it[0]}|${it[1]}`;
        let row = rows[k];
        if (!row) {
          row = rows[k] = { n: it[0], r: Number(it[1]) || 0, total: 0, accounts: 0, worn: 0, best: '', bestQ: 0, who: [] };
        }
        row.total += 1;
        if (it[5]) row.worn += 1;
        const g = String(it[2] || '');
        const q = Number(it[3]) || 0;
        if (g && (row.best === '' || gradeRank(g) < gradeRank(row.best) || (g === row.best && q > row.bestQ))) {
          row.best = g;
          row.bestQ = q;
        }
        mine[k] = (mine[k] || 0) + 1;
      }
      for (const k of Object.keys(mine)) {
        rows[k].accounts += 1;
        rows[k].who.push({ u: String(s.username || '?'), c: mine[k] });
      }
    }

    const gear = Object.values(rows).sort((a, b) => b.r - a.r || b.accounts - a.accounts || a.n.localeCompare(b.n));
    for (const g of gear) g.who.sort((a, b) => b.c - a.c || a.u.localeCompare(b.u));
    const body = { ok: true, screens, at: Date.now(), gear };
    cache.set(key, { at: Date.now(), body });
    return NextResponse.json(body);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
