import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

// Remembers which SENZY key a Discord user uses, so logging in on any device shows their screens.

async function discordIdOf(req: NextRequest): Promise<string | null> {
  const auth = req.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) return null;
  const { data, error } = await getSupabaseAdmin().auth.getUser(token);
  if (error || !data?.user) return null;
  const u = data.user;
  return String(u.user_metadata?.provider_id || u.identities?.find((i) => i.provider === 'discord')?.id || u.id);
}

export async function GET(req: NextRequest) {
  const id = await discordIdOf(req);
  if (!id) return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  const { data } = await getSupabaseAdmin()
    .from('user_webhooks')
    .select('license_key')
    .eq('discord_id', id)
    .maybeSingle();
  return NextResponse.json({ ok: true, license_key: data?.license_key || '' });
}

export async function POST(req: NextRequest) {
  const id = await discordIdOf(req);
  if (!id) return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  try {
    const body = await req.json();
    const key = typeof body.license_key === 'string' ? body.license_key.trim().toUpperCase() : '';
    const supabase = getSupabaseAdmin();
    if (key) {
      const { data: row } = await supabase.from('license_keys').select('active').eq('key_code', key).maybeSingle();
      if (!row || !row.active) return NextResponse.json({ ok: false, error: 'invalid_key' }, { status: 400 });
    }
    const { error } = await supabase
      .from('user_webhooks')
      .upsert({ discord_id: id, license_key: key || null, updated_at: new Date().toISOString() }, { onConflict: 'discord_id' });
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: 'bad_request' }, { status: 400 });
  }
}
