import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { getAssetThumbnails } from '@/lib/roblox';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

// Full data for ONE screen (opened in the details panel). The screen list itself is
// read straight from Supabase (dashboard_screens), so this route only runs on demand.
const COLUMNS =
  'sync_key, license_key, username, user_id, mode, sub_mode, stage_name, difficulty, level, target_level, gems, gems_per_hour, power, red_stars, guild_name, team_up, wave, status, phase, has_secret, secret_units, mythic_units, team, logs, updated_at';
let gearColumn = true; // off if the "gear" column hasn't been added in Supabase yet

interface UnitObj {
  id?: string;
  name?: string;
  assetId?: string;
  icon_url?: string;
}

function cleanId(v: unknown) {
  return String(v || '').replace(/[^0-9]/g, '');
}

function collectAssetIds(arr: unknown, out: Set<string>) {
  if (!Array.isArray(arr)) return;
  for (const item of arr) {
    if (item && typeof item === 'object') {
      const id = cleanId((item as UnitObj).assetId);
      if (id) out.add(id);
    }
  }
}

function withIcons(arr: unknown, thumbs: Record<string, string>): UnitObj[] {
  if (!Array.isArray(arr)) return [];
  return arr.map((item) => {
    if (typeof item === 'string') return { name: item };
    if (item && typeof item === 'object') {
      const obj = item as UnitObj;
      const id = cleanId(obj.assetId);
      return { ...obj, icon_url: id ? thumbs[id] : undefined };
    }
    return { name: 'Unknown' };
  });
}

export async function GET(req: NextRequest) {
  try {
    const licenseKey = req.nextUrl.searchParams.get('license_key')?.trim().toUpperCase() || '';
    const syncKey = req.nextUrl.searchParams.get('sync_key')?.trim().toUpperCase() || '';
    if (licenseKey.length < 6 || syncKey.length < 6) {
      return NextResponse.json({ ok: false, error: 'missing_key' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();

    const { data: keyRow } = await supabase
      .from('license_keys')
      .select('active, tier')
      .eq('key_code', licenseKey)
      .maybeSingle();
    if (!keyRow || !keyRow.active) {
      return NextResponse.json({ ok: false, error: 'invalid_key' }, { status: 403 });
    }

    const isAdmin = keyRow.tier === 'admin'; // admin key may open any screen
    const run = (columns: string) => {
      let q = supabase.from('farm_accounts').select(columns).eq('sync_key', syncKey);
      if (!isAdmin) q = q.eq('license_key', licenseKey);
      return q.maybeSingle();
    };

    let result = await run(gearColumn ? `${COLUMNS}, gear` : COLUMNS);
    if (result.error && gearColumn && /gear/i.test(result.error.message)) {
      gearColumn = false;
      result = await run(COLUMNS);
    }
    if (result.error) {
      return NextResponse.json({ ok: false, error: result.error.message }, { status: 500 });
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const row = result.data as unknown as Record<string, any> | null;
    if (!row) {
      return NextResponse.json({ ok: false, error: 'not_found' }, { status: 404 });
    }

    const ids = new Set<string>();
    collectAssetIds(row.team, ids);
    collectAssetIds(row.secret_units, ids);
    collectAssetIds(row.mythic_units, ids);
    const thumbs = await getAssetThumbnails(Array.from(ids));

    return NextResponse.json({
      ok: true,
      account: {
        ...row,
        license_key: undefined,
        team: withIcons(row.team, thumbs),
        secret_units: withIcons(row.secret_units, thumbs),
        mythic_units: withIcons(row.mythic_units, thumbs),
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
