'use client';

import { useEffect, useState } from 'react';
import { getSupabaseBrowser } from '@/lib/supabase-browser';

// UI hint only: the admin API checks the same IDs on every request
export const OWNER_IDS = new Set(['1005357318281641994', '1487524009703903364']);

export interface DiscordUser {
  id: string;
  name: string;
  avatar: string | null;
  token: string;
}

export function useDiscord() {
  const [user, setUser] = useState<DiscordUser | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const sb = getSupabaseBrowser();
    if (!sb) {
      setChecked(true);
      return;
    }
    const sync = async () => {
      const { data } = await sb.auth.getSession();
      const s = data.session;
      if (s?.user) {
        const u = s.user;
        setUser({
          id: String(u.user_metadata?.provider_id || u.identities?.find((i) => i.provider === 'discord')?.id || ''),
          name: String(
            u.user_metadata?.custom_claims?.global_name || u.user_metadata?.full_name || u.user_metadata?.name || 'Discord'
          ),
          avatar: u.user_metadata?.avatar_url || null,
          token: s.access_token,
        });
      } else {
        setUser(null);
      }
      setChecked(true);
    };
    sync();
    const { data: sub } = sb.auth.onAuthStateChange(() => sync());
    return () => sub.subscription.unsubscribe();
  }, []);

  const login = async (path = '/') => {
    const sb = getSupabaseBrowser();
    if (!sb) return;
    await sb.auth.signInWithOAuth({
      provider: 'discord',
      options: { redirectTo: `${window.location.origin}${path}` },
    });
  };

  const logout = async () => {
    await getSupabaseBrowser()?.auth.signOut();
    setUser(null);
  };

  return { user, checked, isOwner: Boolean(user && OWNER_IDS.has(user.id)), login, logout };
}
