import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

// Fallback only: the page normally calls dashboard_screens straight from the browser.
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const key = typeof body.key === 'string' ? body.key : '';
    const { data, error } = await getSupabaseAdmin().rpc('dashboard_screens', { p_key: key });
    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ ok: false, error: 'bad_request' }, { status: 400 });
  }
}
