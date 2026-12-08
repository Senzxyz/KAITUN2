import { NextRequest } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

export const OWNER_DISCORD_IDS = new Set(['1005357318281641994', '1487524009703903364']);

// Discord ID of the caller if they are logged in as an owner, else null
export async function ownerFromRequest(req: NextRequest): Promise<string | null> {
  const auth = req.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) return null;
  const { data, error } = await getSupabaseAdmin().auth.getUser(token);
  if (error || !data?.user) return null;
  const u = data.user;
  const ids = [
    String(u.user_metadata?.provider_id || ''),
    String(u.user_metadata?.sub || ''),
    String(u.identities?.find((i) => i.provider === 'discord')?.id || ''),
  ];
  return ids.find((id) => id && OWNER_DISCORD_IDS.has(id)) || null;
}
