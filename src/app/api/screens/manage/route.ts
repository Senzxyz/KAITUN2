import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

// A customer removes old (offline) screens of their own key.
// Screens that reported in the last 5 minutes are still running and are never deleted.
const ONLINE_MS = 12 * 60 * 1000;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const key = typeof body.key === 'string' ? body.key.trim().toUpperCase() : '';
    const syncKeys: string[] = Array.isArray(body.sync_keys)
      ? body.sync_keys.filter((k: unknown) => typeof k === 'string').slice(0, 200)
      : [];
    if (key.length < 6 || syncKeys.length === 0) {
      return NextResponse.json({ ok: false, error: 'missing_key' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data: keyRow } = await supabase.from('license_keys').select('active').eq('key_code', key).maybeSingle();
    if (!keyRow || !keyRow.active) {
      return NextResponse.json({ ok: false, error: 'invalid_key' }, { status: 403 });
    }

    const cutoff = new Date(Date.now() - ONLINE_MS).toISOString();
    const { data: rows, error } = await supabase
      .from('farm_accounts')
      .delete()
      .eq('license_key', key)
      .in('sync_key', syncKeys)
      .lt('updated_at', cutoff)
      .select('user_id');
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });

    const ids = (rows || []).map((r) => r.user_id).filter(Boolean);
    if (ids.length > 0) {
      await supabase.from('license_devices').delete().eq('license_key', key).in('user_id', ids);
    }
    return NextResponse.json({ ok: true, deleted: (rows || []).length });
  } catch {
    return NextResponse.json({ ok: false, error: 'bad_request' }, { status: 400 });
  }
}
