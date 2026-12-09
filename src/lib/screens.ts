// Shared types + helpers for the screen dashboard.

export interface Screen {
  sync_key: string;
  username: string;
  user_id: number | null;
  mode: string;
  sub_mode: string;
  stage_name: string;
  difficulty: string;
  level: number;
  gems: number;
  gems_per_hour: number;
  power: number;
  wave: number;
  status: string;
  phase: string;
  has_secret: boolean;
  secret_gear?: number;
  logs: string[];
  updated_at: string;
}

export interface UnitInfo {
  id?: string;
  name: string;
  icon_url?: string;
  count?: number;
  rarity?: string;
  bag?: boolean;
}

export interface GearItem {
  n: string;
  r: string;
  g?: string;
  q?: number;
  l?: number;
  at?: string;
}

export interface GearInfo {
  team?: { unit: string; items: GearItem[] }[];
  best?: GearItem[];
  drops?: GearItem[];
  counts?: Record<string, number> | unknown[];
  used?: number;
  cap?: number;
}

export interface ScreenDetail extends Screen {
  target_level?: number;
  red_stars?: number;
  guild_name?: string;
  team_up?: string;
  secret_units?: UnitInfo[];
  mythic_units?: UnitInfo[];
  team?: UnitInfo[];
  gear?: GearInfo | null;
  bag?: BagInfo | null;
  pets?: PetInfo | null;
}

// one bag row: [name, rarity 1-8, grade, quality %, +level, worn by]
export type BagItem = [string, number, string, number, number, string];
// [id, name, category, count, rarity] of non-gear items (eggs, secret tokens, materials...)
export type BagThing = [string, string, string, number, string];
export interface BagInfo {
  at: number;
  cap: number;
  items: BagItem[];
  things?: BagThing[] | null;
}
export interface PetRow {
  n: string;
  r?: string;
  l?: number;
  g?: string;
  q?: number;
  s?: boolean;
  e?: boolean;
  c?: number;
}
export interface PetInfo {
  at: number;
  list: PetRow[];
  eggs?: { n: string; c: number }[];
}

export const RARITY_NAMES = ['', 'Common', 'Rare', 'Epic', 'Legendary', 'Mythic', 'Limited', 'Secret', 'Divine'];

export interface ScreensResponse {
  ok: boolean;
  error?: string;
  tier?: string;
  max_devices?: number;
  now?: string;
  screens?: Screen[];
}

export type Lang = 'th' | 'en';

// the script reports every 2 minutes; 5 minutes of silence = the screen is gone
export const ONLINE_MS = 12 * 60 * 1000; // screens report every 5 minutes

export function isOnline(s: Screen, nowMs: number) {
  return nowMs - new Date(s.updated_at).getTime() < ONLINE_MS;
}

export function maskKey(key: string) {
  const parts = key.split('-');
  if (parts.length < 3) return key.slice(0, 4) + '••••';
  return parts.map((p, i) => (i === parts.length - 2 ? '••••' : p)).join('-');
}

export function ago(iso: string, nowMs: number, lang: Lang) {
  const s = Math.max(0, Math.floor((nowMs - new Date(iso).getTime()) / 1000));
  if (lang === 'en') {
    if (s < 30) return 'now';
    if (s < 3600) return `${Math.max(1, Math.floor(s / 60))}m`;
    if (s < 86400) return `${Math.floor(s / 3600)}h`;
    return `${Math.floor(s / 86400)}d`;
  }
  if (s < 30) return 'เมื่อกี้';
  if (s < 3600) return `${Math.max(1, Math.floor(s / 60))} นาที`;
  if (s < 86400) return `${Math.floor(s / 3600)} ชม.`;
  return `${Math.floor(s / 86400)} วัน`;
}

export function fmt(n: number | undefined | null) {
  return Math.round(Number(n) || 0).toLocaleString('en-US');
}

export function compact(n: number | undefined | null) {
  const v = Number(n) || 0;
  if (Math.abs(v) >= 1_000_000) return `${(v / 1_000_000).toFixed(v >= 10_000_000 ? 0 : 1)}M`;
  if (Math.abs(v) >= 10_000) return `${Math.round(v / 1000)}k`;
  return fmt(v);
}

const PHASE_TH: Record<string, string> = {
  Raid: 'ลงเรด',
  BossRush: 'Boss Rush',
  Build: 'ปั้นทีม',
  Gear: 'หาเกียร์',
  Setup: 'เตรียมไอดี',
  Stopped: 'หยุดอยู่',
};
const PHASE_EN: Record<string, string> = {
  Raid: 'Raid',
  BossRush: 'Boss Rush',
  Build: 'Building team',
  Gear: 'Farming gear',
  Setup: 'Setting up',
  Stopped: 'Stopped',
};

// "what is this screen doing" in one short phrase + the place it's doing it
export function splitStatus(s: Screen): { why: string; status: string } {
  const st = s.status || '';
  const i = s.mode === 'Kaitun' ? st.indexOf(' | ') : -1;
  if (i < 0) return { why: '', status: st };
  return { why: st.slice(0, i), status: st.slice(i + 3) };
}

export function activity(s: Screen, lang: Lang): { what: string; where: string } {
  const full = activityRaw(s, lang);
  // "Boss Rush" + "Boss Rush NORMAL" -> "Boss Rush" + "NORMAL"
  if (full.where.toLowerCase().startsWith(full.what.toLowerCase())) {
    full.where = full.where.slice(full.what.length).trim();
  }
  return full;
}

function activityRaw(s: Screen, lang: Lang): { what: string; where: string } {
  const where = [s.stage_name, s.difficulty].filter(Boolean).join(' ');
  if (s.mode === 'Kaitun') {
    const ph = (s.sub_mode || '').replace(/^Cycle:/, '');
    const map = lang === 'th' ? PHASE_TH : PHASE_EN;
    return { what: map[ph] || ph || 'Kaitun', where };
  }
  if (s.mode === 'GemsFarm' || s.mode === 'GemsOnly') {
    return { what: lang === 'th' ? 'ฟาร์มเพชร' : 'Gem farm', where: where || s.sub_mode };
  }
  if (s.mode === 'SecretHunt') {
    return { what: lang === 'th' ? 'สุ่มหาตัวลับ' : 'Secret hunt', where: where || s.sub_mode };
  }
  if (!s.mode || s.mode === 'Idle') return { what: lang === 'th' ? 'ว่าง' : 'Idle', where: '' };
  return { what: s.mode, where };
}

// one stable colour per screen so its lines are easy to follow in the shared log
const SCREEN_HUES = ['#58C4E8', '#F0B84A', '#7BD88F', '#E79AD8', '#9AA8FF', '#EF8F6E', '#6FD6C4', '#D8D86A'];
export function screenHue(key: string) {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) | 0;
  return SCREEN_HUES[Math.abs(h) % SCREEN_HUES.length];
}

export interface LogLine {
  t: number;
  clock: string;
  text: string;
  key: string;
  name: string;
}

// Log lines are "[HH:MM:SS] text" in the player's own clock. The newest line was written
// around updated_at, so every line is placed relative to that: works across time zones
// and midnight without trusting the player's clock.
export function parseLogs(s: Screen): LogLine[] {
  const lines = Array.isArray(s.logs) ? s.logs : [];
  const parsed = lines.map((raw) => {
    const m = /^\[(\d{1,2}):(\d{2})(?::(\d{2}))?\]\s*(.*)$/.exec(String(raw));
    if (!m) return { sec: null as number | null, clock: '', text: String(raw) };
    const sec = Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3] || 0);
    return { sec, clock: `${m[1].padStart(2, '0')}:${m[2]}`, text: m[4] };
  });
  const anchor = new Date(s.updated_at).getTime();
  let lastSec: number | null = null;
  for (let i = parsed.length - 1; i >= 0; i--) {
    if (parsed[i].sec !== null) {
      lastSec = parsed[i].sec;
      break;
    }
  }
  return parsed.map((p, i) => {
    let t = anchor - (parsed.length - 1 - i) * 1000;
    if (p.sec !== null && lastSec !== null) {
      const back = (lastSec - p.sec + 86400) % 86400;
      t = anchor - back * 1000 - (parsed.length - 1 - i); // tie-break keeps original order
    }
    return { t, clock: p.clock, text: p.text, key: s.sync_key, name: s.username };
  });
}

export const GEAR_TONE: Record<string, string> = {
  Common: 'text-mute',
  Rare: 'text-[#8FB8FF]',
  Epic: 'text-[#C39BFF]',
  Legendary: 'text-gold',
  Mythic: 'text-ember',
  Limited: 'text-[#6FD6C4]',
  Secret: 'text-[#F29BE0]',
  Divine: 'text-[#FFE68A]',
};
