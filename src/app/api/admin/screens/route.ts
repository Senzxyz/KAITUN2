import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { ownerFromRequest } from '@/lib/owner';

export const dynamic = 'force-dynamic';

// Every screen of every key. Owner's Discord login only.
export async function GET(req: NextRequest) {
  if (!(await ownerFromRequest(req))) {
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  }
  const supabase = getSupabaseAdmin();
  const since = new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString();
  const { data, error } = await supabase
    .from('farm_accounts')
    .select(
      'sync_key, license_key, username, user_id, mode, sub_mode, stage_name, difficulty, level, gems, gems_per_hour, power, wave, status, phase, has_secret, logs, updated_at'
    )
    .gt('updated_at', since)
    .order('updated_at', { ascending: false })
    .limit(1000);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });

  // newest row per Roblox account
  const seen = new Set<string>();
  const screens = (data || []).filter((r) => {
    const id = r.user_id ? String(r.user_id) : r.sync_key;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });

  const { data: keys } = await supabase.from('license_keys').select('key_code, note');
  const notes: Record<string, string> = {};
  for (const k of keys || []) notes[k.key_code] = k.note || '';

  return NextResponse.json({
    ok: true,
    now: new Date().toISOString(),
    screens: screens.map((s) => ({ ...s, key_note: s.license_key ? notes[s.license_key] || '' : '' })),
  });
}

// ?sync_key=APL-XXXX deletes one screen; ?offline=1 deletes every screen silent for 10+ minutes
export async function DELETE(req: NextRequest) {
  if (!(await ownerFromRequest(req))) {
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  }
  const supabase = getSupabaseAdmin();
  const syncKey = req.nextUrl.searchParams.get('sync_key')?.trim().toUpperCase() || '';
  if (syncKey) {
    const { data: row } = await supabase
      .from('farm_accounts')
      .select('license_key, user_id')
      .eq('sync_key', syncKey)
      .maybeSingle();
    if (row?.license_key && row.user_id) {
      await supabase.from('license_devices').delete().eq('license_key', row.license_key).eq('user_id', row.user_id);
    }
    const { error } = await supabase.from('farm_accounts').delete().eq('sync_key', syncKey);
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, deleted: 1 });
  }
  if (req.nextUrl.searchParams.get('offline') === '1') {
    const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const { data, error } = await supabase.from('farm_accounts').delete().lt('updated_at', since).select('sync_key');
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, deleted: (data || []).length });
  }
  return NextResponse.json({ ok: false, error: 'missing sync_key' }, { status: 400 });
}
