'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bell, KeyRound, RefreshCw, X } from 'lucide-react';
import { getSupabaseBrowser } from '@/lib/supabase-browser';
import { DiscordUser, useDiscord } from '@/lib/discord';
import {
  GEAR_TONE,
  BagInfo,
  BagItem,
  GearItem,
  Lang,
  PetInfo,
  RARITY_NAMES,
  LogLine,
  Screen,
  ScreenDetail,
  ScreensResponse,
  UnitInfo,
  activity,
  ago,
  compact,
  fmt,
  isOnline,
  maskKey,
  parseLogs,
  screenHue,
  splitStatus,
} from '@/lib/screens';

const KEY_STORE = 'senzy_license_key';
const LANG_STORE = 'senzy_lang';
const LOGCUT_STORE = 'senzy_log_cut';
const POLL_MS = 60_000;

const T = {
  th: {
    gateTitle: 'ใส่คีย์ SENZY ของคุณ',
    gateHelp: 'ใช้คีย์เดียวกับที่ใส่ในสคริปต์ ทุกจอที่รันด้วยคีย์นี้จะขึ้นให้เอง',
    gateBtn: 'ดูจอ',
    gateChecking: 'กำลังเช็คคีย์...',
    errInvalid: 'ไม่พบคีย์นี้ ลองเช็คตัวอักษรอีกครั้ง',
    errDisabled: 'คีย์นี้ถูกปิดใช้งาน ติดต่อผู้ขาย',
    errNet: 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง',
    changeKey: 'เปลี่ยนคีย์',
    notify: 'แจ้งเตือน Discord',
    gemsTotal: 'เพชรรวมของจอที่ออนไลน์',
    perHour: 'ต่อชั่วโมง',
    online: 'จอออนไลน์',
    secrets: 'จอที่ได้ตัวลับ',
    secretGear: 'จอที่มีเกียร์ Secret',
    secretGearTip: (n: number) => `มีเกียร์ Secret ${n} ชิ้น`,
    screens: 'จอที่รันอยู่',
    noScreens: 'ยังไม่มีจอที่รันอยู่',
    noScreensHelp: 'เปิดสคริปต์ในเกมด้วยคีย์นี้ จอจะขึ้นที่นี่เองภายใน 2 นาที',
    showOffline: (n: number) => `จอที่ออฟไลน์ ${n} จอ`,
    hideOffline: 'ซ่อนจอที่ออฟไลน์',
    selectAll: 'เลือกทั้งหมด',
    selectedN: (n: number) => `เลือก ${n} จอ`,
    clearLog: 'ล้าง Log',
    deleteN: (n: number) => `ลบจอ (${n})`,
    deleteOnlyOffline: 'ลบได้เฉพาะจอที่ออฟไลน์',
    deleteConfirm: (n: number) => `ลบจอที่ออฟไลน์ ${n} จอ? ลบแล้วกู้คืนไม่ได้ ถ้าไอดีนั้นกลับมารันจะขึ้นใหม่เอง`,
    deleted: (n: number) => `ลบแล้ว ${n} จอ`,
    logCleared: 'ล้าง Log แล้ว',
    cancel: 'ยกเลิก',
    colName: 'ไอดี',
    colDoing: 'กำลังทำ',
    colGems: 'เพชร',
    colRate: 'ต่อชม.',
    colSeen: 'ล่าสุด',
    log: 'Log รวม',
    allScreens: 'ทุกจอ',
    noLog: 'ยังไม่มี log',
    offline: 'ออฟไลน์',
    level: 'เลเวล',
    power: 'พลังทีม',
    gems: 'เพชร',
    rate: 'เพชร/ชม.',
    wave: 'Wave',
    redStars: 'ดาวแดง',
    guild: 'กิลด์',
    teamUp: 'Team-up',
    team: 'ทีมที่ใช้',
    gear: 'เกียร์',
    gearTeam: 'ที่ทีมใส่อยู่',
    gearDrops: 'ได้มาล่าสุด (ทองขึ้นไป)',
    gearSpare: 'ของสำรองที่ดีที่สุด',
    bag: 'กระเป๋า',
    noGear: 'ยังไม่มีข้อมูลเกียร์ ต้องใช้สคริปต์เวอร์ชันล่าสุด',
    pulls: 'สุ่มได้ (Mythic ขึ้นไป)',
    noPulls: 'ยังไม่ได้ Mythic หรือตัวลับ',
    secretGot: 'ได้ตัวลับแล้ว',
    screenLog: 'Log ของจอนี้',
    tabOverview: 'ภาพรวม',
    tabBag: 'กระเป๋า',
    tabPets: 'สัตว์เลี้ยง',
    allRarity: 'ทั้งหมด',
    gearSum: 'สรุปเกียร์',
    gearSumTitle: 'สรุปเกียร์ทุกไอดี',
    gearFrom: (n: number) => `จาก ${n} ไอดี ใช้ข้อมูลกระเป๋าล่าสุดของแต่ละจอ`,
    colGear: 'เกียร์',
    colAccounts: 'ไอดีที่มี',
    colTotal: 'จำนวน',
    colBest: 'ดีสุด',
    gearNone: 'ยังไม่มีข้อมูลกระเป๋า จอต้องใช้สคริปต์เวอร์ชันล่าสุด',
    searchGear: 'ค้นหาชื่อเกียร์',
    pieces: 'ชิ้น',
    bagNote: (ago: string) => `อัปเดตทุก 5 นาทีเมื่อข้อมูลเปลี่ยน ล่าสุด ${ago}`,
    noBag: 'ยังไม่มีข้อมูลกระเป๋า ต้องใช้สคริปต์เวอร์ชันล่าสุด ข้อมูลจะขึ้นภายใน 5 นาที',
    noPets: 'ยังไม่มีข้อมูลสัตว์เลี้ยง ต้องใช้สคริปต์เวอร์ชันล่าสุด ข้อมูลจะขึ้นภายใน 5 นาที',
    wornBy: 'ใส่อยู่',
    secretTitle: 'ตัวลับ',
    secretNone: 'ยังไม่ได้ตัวลับ',
    secretHave: (n: number) => `ได้แล้ว ${n} ตัว`,
    secretInBag: 'อยู่ในกระเป๋าเป็นไอเทม ยังไม่ได้กดใช้',
    bagThings: 'ไอเทม',
    gearView: 'เกียร์',
    viewList: 'ทุกชิ้น',
    viewUnit: 'สรุปตามตัวละคร',
    spare: 'ยังไม่มีใครใส่',
    eggs: 'ไข่ที่ยังไม่ฟัก',
    equipped: 'ใช้อยู่',
    shiny: 'Shiny',
    noMatch: 'ไม่มีชิ้นที่ตรงกับตัวกรอง',
    loading: 'กำลังโหลด...',
    close: 'ปิด',
    notifyTitle: 'แจ้งเตือนเมื่อได้ตัวลับ',
    notifyHelp: 'ใส่ Webhook ของห้อง Discord เมื่อจอไหนได้ตัวลับ บอทจะส่งข้อความและแท็กคุณ',
    webhook: 'Discord Webhook URL',
    userId: 'Discord User ID ที่จะให้แท็ก',
    save: 'บันทึก',
    saved: 'บันทึกแล้ว',
    saveFail: 'บันทึกไม่สำเร็จ',
    refresh: 'โหลดใหม่',
    login: 'เข้าสู่ระบบ Discord',
    logout: 'ออกจากระบบ',
    manageKeys: 'จัดการคีย์',
    gateDiscord: 'เข้าสู่ระบบด้วย Discord',
    gateDiscordHelp: 'ถ้าเคยใส่คีย์ตอนล็อกอินไว้ เว็บจะดึงคีย์มาให้เอง',
  },
  en: {
    gateTitle: 'Enter your SENZY key',
    gateHelp: 'Use the same key you put in the script. Every screen running with it shows up here.',
    gateBtn: 'Show screens',
    gateChecking: 'Checking key...',
    errInvalid: 'Key not found. Check the letters and try again.',
    errDisabled: 'This key is disabled. Contact the seller.',
    errNet: "Can't reach the server. Try again.",
    changeKey: 'Change key',
    notify: 'Discord alerts',
    gemsTotal: 'Gems across online screens',
    perHour: 'per hour',
    online: 'Screens online',
    secrets: 'Screens with a secret',
    secretGear: 'Screens with Secret gear',
    secretGearTip: (n: number) => `${n} Secret gear`,
    screens: 'Running screens',
    noScreens: 'No screens running yet',
    noScreensHelp: 'Start the script in game with this key. Screens appear here within 2 minutes.',
    showOffline: (n: number) => `${n} offline screen${n === 1 ? '' : 's'}`,
    hideOffline: 'Hide offline screens',
    selectAll: 'Select all',
    selectedN: (n: number) => `${n} selected`,
    clearLog: 'Clear log',
    deleteN: (n: number) => `Delete (${n})`,
    deleteOnlyOffline: 'Only offline screens can be deleted',
    deleteConfirm: (n: number) => `Delete ${n} offline screen${n === 1 ? '' : 's'}? This can't be undone. If an account runs again it shows up again.`,
    deleted: (n: number) => `Deleted ${n}`,
    logCleared: 'Log cleared',
    cancel: 'Cancel',
    colName: 'Account',
    colDoing: 'Doing',
    colGems: 'Gems',
    colRate: 'Per hr',
    colSeen: 'Seen',
    log: 'Shared log',
    allScreens: 'All screens',
    noLog: 'No log yet',
    offline: 'Offline',
    level: 'Level',
    power: 'Team power',
    gems: 'Gems',
    rate: 'Gems/hr',
    wave: 'Wave',
    redStars: 'Red stars',
    guild: 'Guild',
    teamUp: 'Team-up',
    team: 'Team',
    gear: 'Gear',
    gearTeam: 'Worn by the team',
    gearDrops: 'Recent drops (Legendary+)',
    gearSpare: 'Best spare pieces',
    bag: 'Bag',
    noGear: 'No gear data yet. Needs the latest script.',
    pulls: 'Pulled (Mythic+)',
    noPulls: 'No Mythic or secret yet',
    secretGot: 'Secret obtained',
    screenLog: 'This screen’s log',
    tabOverview: 'Overview',
    tabBag: 'Bag',
    tabPets: 'Pets',
    allRarity: 'All',
    gearSum: 'Gear summary',
    gearSumTitle: 'Gear across all accounts',
    gearFrom: (n: number) => `From ${n} accounts, using each screen's latest bag`,
    colGear: 'Gear',
    colAccounts: 'Accounts',
    colTotal: 'Pieces',
    colBest: 'Best',
    gearNone: 'No bag data yet. Screens need the latest script.',
    searchGear: 'Search gear',
    pieces: 'pieces',
    bagNote: (ago: string) => `Updates every 5 minutes when something changes. Last: ${ago}`,
    noBag: 'No bag data yet. Needs the latest script; it shows up within 5 minutes.',
    noPets: 'No pet data yet. Needs the latest script; it shows up within 5 minutes.',
    wornBy: 'Worn by',
    secretTitle: 'Secret',
    secretNone: 'No secret yet',
    secretHave: (n: number) => `${n} obtained`,
    secretInBag: 'In the bag as an item, not used yet',
    bagThings: 'Items',
    gearView: 'Gear',
    viewList: 'All pieces',
    viewUnit: 'By unit',
    spare: 'Not worn',
    eggs: 'Unhatched eggs',
    equipped: 'Equipped',
    shiny: 'Shiny',
    noMatch: 'Nothing matches the filter',
    loading: 'Loading...',
    close: 'Close',
    notifyTitle: 'Alert me when a secret drops',
    notifyHelp: 'Paste a Discord channel webhook. When any screen gets a secret, the bot posts there and tags you.',
    webhook: 'Discord Webhook URL',
    userId: 'Discord User ID to tag',
    save: 'Save',
    saved: 'Saved',
    saveFail: 'Could not save',
    refresh: 'Reload',
    login: 'Log in with Discord',
    logout: 'Log out',
    manageKeys: 'Manage keys',
    gateDiscord: 'Log in with Discord',
    gateDiscordHelp: 'If you used a key while logged in before, it loads automatically.',
  },
};
type Dict = (typeof T)['th'];

async function loadScreens(key: string): Promise<ScreensResponse> {
  const sb = getSupabaseBrowser();
  if (sb) {
    const { data, error } = await sb.rpc('dashboard_screens', { p_key: key });
    if (error) throw new Error(error.message);
    return data as ScreensResponse;
  }
  const res = await fetch('/api/screens', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key }),
    cache: 'no-store',
  });
  return (await res.json()) as ScreensResponse;
}

export default function Page() {
  const [lang, setLang] = useState<Lang>('th');
  const t = T[lang];
  const [ready, setReady] = useState(false);
  const [licenseKey, setLicenseKey] = useState('');
  const [resp, setResp] = useState<ScreensResponse | null>(null);
  const [clockOffset, setClockOffset] = useState(0);
  const [tick, setTick] = useState(Date.now());
  const [loading, setLoading] = useState(false);
  const [showOffline, setShowOffline] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [logCut, setLogCut] = useState<Record<string, number>>({});
  const [toast, setToast] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [notifyOpen, setNotifyOpen] = useState(false);
  const [gearOpen, setGearOpen] = useState(false);
  const discord = useDiscord();
  const autoLoaded = useRef(false);
  const lastSaved = useRef('');

  useEffect(() => {
    try {
      const k = localStorage.getItem(KEY_STORE);
      if (k) setLicenseKey(k);
      const l = localStorage.getItem(LANG_STORE);
      if (l === 'th' || l === 'en') setLang(l);
      const cut = JSON.parse(localStorage.getItem(LOGCUT_STORE) || '{}');
      if (cut && typeof cut === 'object') setLogCut(cut);
    } catch {
      // storage blocked: the page still works, it just won't remember
    }
    setReady(true);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(LANG_STORE, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  const refresh = useCallback(
    async (key: string) => {
      if (!key) return;
      setLoading(true);
      try {
        const data = await loadScreens(key);
        if (!data.ok && (data.error === 'invalid_key' || data.error === 'disabled')) {
          // key was deleted or disabled since last visit: back to the key screen
          try {
            localStorage.removeItem(KEY_STORE);
          } catch {
            // ignore
          }
          setLicenseKey('');
          setResp(null);
          return;
        }
        setResp(data);
        if (data.now) setClockOffset(new Date(data.now).getTime() - Date.now());
      } catch {
        // keep the last good data on screen
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!licenseKey) return;
    refresh(licenseKey);
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') refresh(licenseKey);
    }, POLL_MS);
    const onVis = () => {
      if (document.visibilityState === 'visible') refresh(licenseKey);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [licenseKey, refresh]);

  // logged in with no key on this device: use the key saved to their Discord (once per visit)
  useEffect(() => {
    const u = discord.user;
    if (!ready || !u || licenseKey || autoLoaded.current) return;
    autoLoaded.current = true;
    fetch('/api/user/key', { headers: { Authorization: `Bearer ${u.token}` }, cache: 'no-store' })
      .then((r) => r.json())
      .then(async (d) => {
        if (!d.ok || !d.license_key) return;
        const data = await loadScreens(d.license_key);
        if (!data.ok) return;
        try {
          localStorage.setItem(KEY_STORE, d.license_key);
        } catch {
          // ignore
        }
        lastSaved.current = d.license_key;
        setResp(data);
        if (data.now) setClockOffset(new Date(data.now).getTime() - Date.now());
        setLicenseKey(d.license_key);
      })
      .catch(() => {});
  }, [ready, discord.user, licenseKey]);

  // logged in with a key: remember it on their Discord account
  useEffect(() => {
    const u = discord.user;
    // owners open customers' keys from /admin: don't save those as their own
    if (!u || discord.isOwner || !licenseKey || lastSaved.current === licenseKey) return;
    lastSaved.current = licenseKey;
    fetch('/api/user/key', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${u.token}` },
      body: JSON.stringify({ license_key: licenseKey }),
    }).catch(() => {});
  }, [discord.user, discord.isOwner, licenseKey]);

  // re-render "x min ago" and online state without hitting the server
  useEffect(() => {
    const id = setInterval(() => setTick(Date.now()), 15_000);
    return () => clearInterval(id);
  }, []);

  const nowMs = tick + clockOffset;
  const screens = resp?.screens || [];
  const online = useMemo(() => screens.filter((s) => isOnline(s, nowMs)), [screens, nowMs]);
  const offline = useMemo(() => screens.filter((s) => !isOnline(s, nowMs)), [screens, nowMs]);

  // forget picks of screens that are gone
  useEffect(() => {
    setPicked((prev) => {
      const keep = new Set(Array.from(prev).filter((k) => screens.some((s) => s.sync_key === k)));
      return keep.size === prev.size ? prev : keep;
    });
  }, [screens]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(''), 2500);
    return () => clearTimeout(id);
  }, [toast]);

  if (!ready) return <div className="min-h-screen bg-night" />;

  if (!licenseKey) {
    return (
      <KeyGate
        t={t}
        lang={lang}
        setLang={setLang}
        discordUser={discord.user}
        onDiscord={() => discord.login('/')}
        onOk={(k, data) => {
          try {
            localStorage.setItem(KEY_STORE, k);
          } catch {
            // ignore
          }
          setResp(data);
          if (data.now) setClockOffset(new Date(data.now).getTime() - Date.now());
          setLicenseKey(k);
        }}
      />
    );
  }

  const togglePick = (k: string) =>
    setPicked((prev) => {
      const n = new Set(prev);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });
  const pickMany = (keys: string[], on: boolean) =>
    setPicked((prev) => {
      const n = new Set(prev);
      for (const k of keys) {
        if (on) n.add(k);
        else n.delete(k);
      }
      return n;
    });
  const pickedOffline = offline.filter((s) => picked.has(s.sync_key)).map((s) => s.sync_key);

  const clearPickedLogs = () => {
    const next = { ...logCut };
    for (const s of screens) {
      if (!picked.has(s.sync_key)) continue;
      const lines = parseLogs(s);
      const newest = lines.reduce((m, l) => Math.max(m, l.t), 0);
      next[s.sync_key] = Math.max(newest, new Date(s.updated_at).getTime()) + 2000;
    }
    setLogCut(next);
    try {
      localStorage.setItem(LOGCUT_STORE, JSON.stringify(next));
    } catch {
      // ignore
    }
    setToast(t.logCleared);
  };

  const deletePicked = async () => {
    if (pickedOffline.length === 0 || !window.confirm(t.deleteConfirm(pickedOffline.length))) return;
    try {
      const r = await fetch('/api/screens/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: licenseKey, sync_keys: pickedOffline }),
      });
      const d = await r.json();
      if (d.ok) setToast(t.deleted(d.deleted || 0));
    } catch {
      // ignore
    }
    pickMany(pickedOffline, false);
    refresh(licenseKey);
  };

  const totalGems = online.reduce((a, s) => a + (Number(s.gems) || 0), 0);
  const totalRate = online.reduce((a, s) => a + (Number(s.gems_per_hour) || 0), 0);
  const secretCount = screens.filter((s) => s.has_secret).length;
  const secretGearCount = screens.filter((s) => (s.secret_gear || 0) > 0).length;
  const maxDevices = resp?.max_devices ?? 0;
  const selectedScreen = screens.find((s) => s.sync_key === selected) || null;

  return (
    <div className="min-h-screen">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-5 gap-y-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <img src="/logo.png" alt="" className="h-7 w-7 object-contain" />
            <span className="font-pixel text-lg text-ink">SENZY</span>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2 text-sm">
            <span className="hidden rounded-md border border-line px-2.5 py-1 text-mute sm:inline" title={licenseKey}>
              <KeyRound className="mr-1.5 inline h-3.5 w-3.5 -translate-y-px" />
              {maskKey(licenseKey)}
              {resp?.tier === 'premium' && <span className="ml-2 text-gold">Premium</span>}
              {resp?.tier === 'admin' && <span className="ml-2 text-gold">Admin</span>}
            </span>
            <button
              onClick={() => setNotifyOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-mute hover:bg-raised hover:text-ink"
            >
              <Bell className="h-4 w-4" />
              <span className="hidden sm:inline">{t.notify}</span>
            </button>
            <button
              onClick={() => {
                try {
                  localStorage.removeItem(KEY_STORE);
                } catch {
                  // ignore
                }
                setLicenseKey('');
                setResp(null);
                setSelected(null);
              }}
              className="rounded-md px-2.5 py-1 text-mute hover:bg-raised hover:text-ink"
            >
              {t.changeKey}
            </button>
            <LangSwitch lang={lang} setLang={setLang} />
            <Account t={t} d={discord} />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] px-4 pb-16 sm:px-6">
        {/* the one loud thing on the page: total gems, in the game's own pixel type */}
        <section className="flex flex-wrap items-end justify-between gap-6 border-b border-line py-8">
          <div>
            <div className="font-pixel num text-5xl leading-none text-gem sm:text-6xl">{fmt(totalGems)}</div>
            <div className="mt-3 text-sm text-mute">{t.gemsTotal}</div>
          </div>
          <dl className="flex flex-wrap gap-x-10 gap-y-3 text-sm">
            <Stat label={t.perHour} value={`+${fmt(totalRate)}`} tone="text-leaf" />
            <Stat
              label={t.online}
              value={maxDevices > 0 ? `${online.length} / ${maxDevices}` : String(online.length)}
            />
            {secretCount > 0 && <Stat label={t.secrets} value={String(secretCount)} tone="text-gold" />}
            {secretGearCount > 0 && (
              <Stat label={t.secretGear} value={String(secretGearCount)} tone="text-[#F29BE0]" />
            )}
            <div className="flex items-end gap-2">
              <button
                onClick={() => setGearOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-line px-2.5 py-1 text-mute hover:text-ink"
              >
                {t.gearSum}
              </button>
              <button
                onClick={() => refresh(licenseKey)}
                className="inline-flex items-center gap-1.5 rounded-md border border-line px-2.5 py-1 text-mute hover:text-ink"
                aria-label={t.refresh}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                {t.refresh}
              </button>
            </div>
          </dl>
        </section>

        <div className="grid gap-8 pt-6 lg:grid-cols-[minmax(0,1fr)_400px]">
          <section aria-label={t.screens}>
            <h2 className="mb-3 text-base font-semibold text-ink">
              {t.screens} <span className="font-normal text-mute">({online.length})</span>
            </h2>

            {online.length === 0 ? (
              <div className="rounded-lg border border-dashed border-line px-5 py-10">
                <p className="font-medium text-ink">{t.noScreens}</p>
                <p className="mt-1 text-sm text-mute">{t.noScreensHelp}</p>
              </div>
            ) : (
              <ScreenTable
                t={t}
                lang={lang}
                rows={online}
                nowMs={nowMs}
                onOpen={setSelected}
                selected={selected}
                picked={picked}
                onPick={togglePick}
                onPickAll={pickMany}
              />
            )}

            {offline.length > 0 && (
              <div className="mt-4">
                <button
                  onClick={() => setShowOffline((v) => !v)}
                  className="text-sm text-mute underline decoration-line underline-offset-4 hover:text-ink"
                >
                  {showOffline ? t.hideOffline : t.showOffline(offline.length)}
                </button>
                {showOffline && (
                  <div className="mt-3 opacity-70">
                    <ScreenTable
                      t={t}
                      lang={lang}
                      rows={offline}
                      nowMs={nowMs}
                      onOpen={setSelected}
                      selected={selected}
                      picked={picked}
                      onPick={togglePick}
                      onPickAll={pickMany}
                      dim
                    />
                  </div>
                )}
              </div>
            )}
          </section>

          <SharedLog t={t} screens={showOffline ? screens : online} logCut={logCut} />
        </div>
      </main>

      {picked.size > 0 && (
        <div className="fixed inset-x-0 bottom-4 z-30 flex justify-center px-4">
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-panel px-3 py-2 text-sm shadow-xl">
            <span className="px-1 font-medium text-ink">{t.selectedN(picked.size)}</span>
            <button
              onClick={clearPickedLogs}
              className="rounded-md border border-line px-2.5 py-1 text-mute hover:text-ink"
            >
              {t.clearLog}
            </button>
            <button
              onClick={deletePicked}
              disabled={pickedOffline.length === 0}
              title={pickedOffline.length === 0 ? t.deleteOnlyOffline : undefined}
              className="rounded-md border border-ember/50 px-2.5 py-1 text-ember hover:bg-ember/10 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {t.deleteN(pickedOffline.length)}
            </button>
            <button
              onClick={() => setPicked(new Set())}
              className="rounded-md px-2.5 py-1 text-mute hover:text-ink"
              aria-label={t.cancel}
            >
              {t.cancel}
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div role="status" className="fixed bottom-20 left-1/2 z-30 -translate-x-1/2 rounded-md bg-raised px-3 py-1.5 text-sm text-ink">
          {toast}
        </div>
      )}

      {selectedScreen && (
        <DetailPanel
          logCut={logCut[selectedScreen.sync_key] || 0}
          t={t}
          lang={lang}
          licenseKey={licenseKey}
          screen={selectedScreen}
          nowMs={nowMs}
          onClose={() => setSelected(null)}
        />
      )}

      {gearOpen && <GearSummaryPanel t={t} licenseKey={licenseKey} onClose={() => setGearOpen(false)} />}

      {notifyOpen && <NotifyDialog t={t} licenseKey={licenseKey} onClose={() => setNotifyOpen(false)} />}
    </div>
  );
}

function LangSwitch({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  return (
    <div className="inline-flex rounded-md border border-line p-0.5 text-xs">
      {(['th', 'en'] as Lang[]).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={`rounded px-2 py-0.5 ${lang === l ? 'bg-raised text-ink' : 'text-mute hover:text-ink'}`}
        >
          {l === 'th' ? 'ไทย' : 'EN'}
        </button>
      ))}
    </div>
  );
}

function Account({ t, d }: { t: Dict; d: ReturnType<typeof useDiscord> }) {
  const [open, setOpen] = useState(false);
  if (!d.checked) return null;
  if (!d.user) {
    return (
      <button
        onClick={() => d.login('/')}
        className="rounded-md px-2.5 py-1 text-mute hover:bg-raised hover:text-ink"
      >
        {t.login}
      </button>
    );
  }
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex items-center gap-2 rounded-md px-1.5 py-0.5 hover:bg-raised"
      >
        {d.user.avatar ? (
          <img src={d.user.avatar} alt="" className="h-6 w-6 rounded-full" />
        ) : (
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-raised text-xs">
            {d.user.name.slice(0, 1)}
          </span>
        )}
        <span className="hidden max-w-[120px] truncate text-ink md:inline">{d.user.name}</span>
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-44 rounded-md border border-line bg-panel py-1 text-sm shadow-lg">
          {d.isOwner && (
            <a href="/admin" className="block px-3 py-2 text-ink hover:bg-raised">
              {t.manageKeys}
            </a>
          )}
          <button
            onClick={() => {
              setOpen(false);
              d.logout();
            }}
            className="block w-full px-3 py-2 text-left text-mute hover:bg-raised hover:text-ink"
          >
            {t.logout}
          </button>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, tone = 'text-ink' }: { label: string; value: string; tone?: string }) {
  return (
    <div>
      <dt className="text-mute">{label}</dt>
      <dd className={`num mt-0.5 text-xl font-semibold ${tone}`}>{value}</dd>
    </div>
  );
}

function KeyGate({
  t,
  lang,
  setLang,
  discordUser,
  onDiscord,
  onOk,
}: {
  t: Dict;
  lang: Lang;
  setLang: (l: Lang) => void;
  discordUser: DiscordUser | null;
  onDiscord: () => void;
  onOk: (key: string, data: ScreensResponse) => void;
}) {
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const k = value.trim().toUpperCase();
    if (k.length < 6) {
      setErr(t.errInvalid);
      return;
    }
    setBusy(true);
    setErr('');
    try {
      const data = await loadScreens(k);
      if (data.ok) onOk(k, data);
      else setErr(data.error === 'disabled' ? t.errDisabled : t.errInvalid);
    } catch {
      setErr(t.errNet);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <div className="flex items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <img src="/logo.png" alt="" className="h-7 w-7 object-contain" />
          <span className="font-pixel text-lg">SENZY</span>
        </div>
        <LangSwitch lang={lang} setLang={setLang} />
      </div>
      <div className="flex flex-1 items-center px-4 pb-24 sm:px-6">
        <form onSubmit={submit} className="mx-auto w-full max-w-md">
          <h1 className="text-2xl font-semibold text-ink">{t.gateTitle}</h1>
          <p className="mt-2 text-sm leading-relaxed text-mute">{t.gateHelp}</p>
          <label htmlFor="key" className="sr-only">
            SENZY key
          </label>
          <input
            id="key"
            autoFocus
            autoComplete="off"
            spellCheck={false}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="SENZY-NORM-XXXX-XXXX"
            className="num mt-6 w-full rounded-md border border-line bg-panel px-3.5 py-3 text-base uppercase tracking-wide text-ink placeholder:normal-case placeholder:text-faint focus:border-gem focus:outline-none"
          />
          {err && (
            <p role="alert" className="mt-2 text-sm text-ember">
              {err}
            </p>
          )}
          <button
            type="submit"
            disabled={busy}
            className="mt-4 w-full rounded-md bg-gem px-4 py-3 font-semibold text-night hover:brightness-110 disabled:opacity-60"
          >
            {busy ? t.gateChecking : t.gateBtn}
          </button>
          {!discordUser && (
            <div className="mt-8 border-t border-line pt-6">
              <button
                type="button"
                onClick={onDiscord}
                className="w-full rounded-md border border-line px-4 py-2.5 text-sm font-medium text-ink hover:bg-raised"
              >
                {t.gateDiscord}
              </button>
              <p className="mt-2 text-xs text-mute">{t.gateDiscordHelp}</p>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

function ScreenTable({
  t,
  lang,
  rows,
  nowMs,
  onOpen,
  selected,
  picked,
  onPick,
  onPickAll,
  dim,
}: {
  t: Dict;
  lang: Lang;
  rows: Screen[];
  nowMs: number;
  onOpen: (k: string) => void;
  selected: string | null;
  picked: Set<string>;
  onPick: (k: string) => void;
  onPickAll: (keys: string[], on: boolean) => void;
  dim?: boolean;
}) {
  const keys = rows.map((r) => r.sync_key);
  const allOn = keys.length > 0 && keys.every((k) => picked.has(k));
  return (
    <div className="overflow-hidden rounded-lg border border-line">
      <table className="w-full text-sm">
        <thead className="hidden bg-panel text-left text-xs text-mute sm:table-header-group">
          <tr>
            <th className="w-10 py-2 pl-4">
              <input
                type="checkbox"
                aria-label={t.selectAll}
                checked={allOn}
                onChange={() => onPickAll(keys, !allOn)}
                className="h-4 w-4 cursor-pointer accent-[#58C4E8]"
              />
            </th>
            <th className="py-2 pl-2 pr-2 font-medium">{t.colName}</th>
            <th className="px-2 py-2 font-medium">{t.colDoing}</th>
            <th className="px-2 py-2 text-right font-medium">{t.colGems}</th>
            <th className="px-2 py-2 text-right font-medium">{t.colRate}</th>
            <th className="py-2 pl-2 pr-4 text-right font-medium">{t.colSeen}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => {
            const a = activity(s, lang);
            const isSel = selected === s.sync_key;
            return (
              <tr
                key={s.sync_key}
                tabIndex={0}
                onClick={() => onOpen(s.sync_key)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpen(s.sync_key);
                  }
                }}
                className={`cursor-pointer border-t border-line first:border-t-0 sm:first:border-t ${
                  isSel || picked.has(s.sync_key) ? 'bg-raised' : 'hover:bg-panel'
                }`}
              >
                <td className="w-10 py-2.5 pl-4 align-top" onClick={(e) => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    aria-label={s.username}
                    checked={picked.has(s.sync_key)}
                    onChange={() => onPick(s.sync_key)}
                    onKeyDown={(e) => e.stopPropagation()}
                    className="mt-0.5 h-4 w-4 cursor-pointer accent-[#58C4E8]"
                  />
                </td>
                <td className="py-2.5 pl-2 pr-2 align-top">
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden
                      className={`h-2 w-2 shrink-0 rounded-full ${dim ? 'bg-faint' : 'bg-leaf'}`}
                    />
                    <span className="truncate font-medium text-ink">{s.username}</span>
                    {s.has_secret && (
                      <span className="text-xs font-medium text-gold" title={t.secretGot}>
                        ★
                      </span>
                    )}
                    {(s.secret_gear || 0) > 0 && (
                      <span className="text-xs font-medium text-[#F29BE0]" title={t.secretGearTip(s.secret_gear || 0)}>
                        ◆{(s.secret_gear || 0) > 1 ? s.secret_gear : ''}
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 pl-4 text-xs text-faint">
                    Lv.{s.level}
                    <span className="sm:hidden">
                      , {a.what}
                      {a.where ? ` ${a.where}` : ''}
                    </span>
                  </div>
                </td>
                <td className="hidden max-w-[280px] px-2 py-2.5 align-top sm:table-cell">
                  <div className="truncate text-ink">{a.what}</div>
                  {a.where && <div className="truncate text-xs text-mute">{a.where}</div>}
                  {!dim && splitStatus(s).why && (
                    <div className="truncate text-xs text-faint" title={splitStatus(s).why}>
                      {splitStatus(s).why}
                    </div>
                  )}
                </td>
                <td className="num px-2 py-2.5 text-right align-top font-medium text-ink">{fmt(s.gems)}</td>
                <td className="num hidden px-2 py-2.5 text-right align-top text-leaf sm:table-cell">
                  {s.gems_per_hour > 0 ? `+${compact(s.gems_per_hour)}` : <span className="text-faint">0</span>}
                </td>
                <td className="hidden py-2.5 pl-2 pr-4 text-right align-top text-xs text-mute sm:table-cell">
                  {ago(s.updated_at, nowMs, lang)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function SharedLog({ t, screens, logCut }: { t: Dict; screens: Screen[]; logCut: Record<string, number> }) {
  const [filter, setFilter] = useState('all');
  const lines = useMemo(() => {
    const all: LogLine[] = [];
    for (const s of screens) {
      if (filter !== 'all' && s.sync_key !== filter) continue;
      const cut = logCut[s.sync_key] || 0;
      all.push(...parseLogs(s).filter((l) => l.t > cut));
    }
    all.sort((a, b) => b.t - a.t);
    return all.slice(0, 250);
  }, [screens, filter, logCut]);

  // filter pointing at a screen that went away -> back to all
  useEffect(() => {
    if (filter !== 'all' && !screens.some((s) => s.sync_key === filter)) setFilter('all');
  }, [screens, filter]);

  return (
    <section aria-label={t.log} className="lg:sticky lg:top-4 lg:self-start">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-ink">{t.log}</h2>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="max-w-[180px] rounded-md border border-line bg-panel px-2 py-1 text-xs text-ink focus:border-gem focus:outline-none"
        >
          <option value="all">{t.allScreens}</option>
          {screens.map((s) => (
            <option key={s.sync_key} value={s.sync_key}>
              {s.username}
            </option>
          ))}
        </select>
      </div>
      <div className="h-[420px] overflow-y-auto rounded-lg border border-line bg-panel px-3 py-2 text-[13px] leading-6 lg:h-[calc(100vh-120px)] lg:max-h-[720px]">
        {lines.length === 0 ? (
          <p className="py-2 text-mute">{t.noLog}</p>
        ) : (
          lines.map((l, i) => (
            <div key={`${l.key}-${l.t}-${i}`} className="flex gap-2">
              <span className="num shrink-0 text-faint">{l.clock}</span>
              {filter === 'all' && (
                <span className="w-24 shrink-0 truncate" style={{ color: screenHue(l.key) }} title={l.name}>
                  {l.name}
                </span>
              )}
              <span className="min-w-0 break-words text-ink/90">{l.text}</span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

function DetailPanel({
  logCut,
  t,
  lang,
  licenseKey,
  screen,
  nowMs,
  onClose,
}: {
  logCut: number;
  t: Dict;
  lang: Lang;
  licenseKey: string;
  screen: Screen;
  nowMs: number;
  onClose: () => void;
}) {
  const [detail, setDetail] = useState<ScreenDetail | null>(null);
  const [tab, setTab] = useState<'overview' | 'bag' | 'pets'>('overview');
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch(
        `/api/accounts?license_key=${encodeURIComponent(licenseKey)}&sync_key=${encodeURIComponent(screen.sync_key)}`,
        { cache: 'no-store' }
      )
        .then((r) => r.json())
        .then((d) => {
          if (alive && d.ok) setDetail(d.account as ScreenDetail);
        })
        .catch(() => {});
    setDetail(null);
    load();
    // details are heavier (unit icons), so refresh them less often than the list
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') load();
    }, 60_000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [licenseKey, screen.sync_key]);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // list data is fresher (30s) for the basics; detail adds team/gear/pulls
  const d: ScreenDetail = { ...(detail || {}), ...screen } as ScreenDetail;
  const on = isOnline(screen, nowMs);
  const a = activity(screen, lang);
  const pulls = [...(detail?.secret_units || []), ...(detail?.mythic_units || [])];
  const ownLog = parseLogs(screen)
    .filter((l) => l.t > logCut)
    .reverse();

  return (
    <div className="fixed inset-0 z-40 flex justify-end" role="dialog" aria-modal="true" aria-label={screen.username}>
      <button aria-label={t.close} onClick={onClose} className="absolute inset-0 bg-black/50" tabIndex={-1} />
      <aside className="relative flex h-full w-full max-w-[480px] flex-col border-l border-line bg-night">
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold text-ink">{screen.username}</h2>
            <p className="mt-0.5 text-sm">
              <span className={on ? 'text-leaf' : 'text-faint'}>{on ? a.what : t.offline}</span>
              {on && a.where && <span className="text-mute"> {a.where}</span>}
              <span className="text-faint"> ({ago(screen.updated_at, nowMs, lang)})</span>
            </p>
          </div>
          <button
            ref={closeRef}
            onClick={onClose}
            className="rounded-md p-1.5 text-mute hover:bg-raised hover:text-ink"
            aria-label={t.close}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex gap-1 border-b border-line px-5 text-sm" role="tablist">
          {(
            [
              ['overview', t.tabOverview],
              ['bag', t.tabBag],
              ['pets', t.tabPets],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`-mb-px border-b-2 px-3 py-2 ${
                tab === id ? 'border-gem text-ink' : 'border-transparent text-mute hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'bag' && (
          <div className="flex-1 overflow-y-auto px-5 py-5">
            <BagView t={t} lang={lang} bag={detail?.bag} loading={!detail} nowMs={nowMs} />
          </div>
        )}
        {tab === 'pets' && (
          <div className="flex-1 overflow-y-auto px-5 py-5">
            <PetsView t={t} lang={lang} pets={detail?.pets} loading={!detail} nowMs={nowMs} />
          </div>
        )}

        <div className={`flex-1 space-y-7 overflow-y-auto px-5 py-5 ${tab === 'overview' ? '' : 'hidden'}`}>
          {detail && (
            <div
              className={`rounded-md border px-3 py-2.5 ${
                (detail.secret_units || []).length > 0 ? 'border-gold/50 bg-gold/10' : 'border-line bg-panel'
              }`}
            >
              <p className="text-xs text-faint">{t.secretTitle}</p>
              {(detail.secret_units || []).length === 0 ? (
                <p className="mt-1 text-sm text-mute">{t.secretNone}</p>
              ) : (
                <>
                  <p className="mt-1 text-sm font-medium text-gold">{t.secretHave((detail.secret_units || []).length)}</p>
                  <ul className="mt-1 space-y-0.5 text-sm text-ink">
                    {(detail.secret_units || []).map((u, i) => (
                      <li key={i}>
                        {u.name}
                        {u.bag && <span className="ml-1 text-xs text-mute">({t.secretInBag})</span>}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
          {splitStatus(screen).why && (
            <div className="rounded-md border border-line bg-panel px-3 py-2.5">
              <p className="text-xs text-faint">{lang === 'th' ? 'ตอนนี้บอทกำลังทำอะไร' : 'What the bot is doing'}</p>
              <p className="mt-1 text-sm leading-relaxed text-ink">{splitStatus(screen).why}</p>
            </div>
          )}
          {splitStatus(screen).status && (
            <p className="text-sm leading-relaxed text-mute">{splitStatus(screen).status}</p>
          )}

          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
            <Fact label={t.gems} value={fmt(d.gems)} tone="text-gem" />
            <Fact label={t.rate} value={`+${fmt(d.gems_per_hour)}`} tone="text-leaf" />
            <Fact label={t.power} value={fmt(d.power)} />
            <Fact label={t.level} value={d.target_level ? `${d.level} / ${d.target_level}` : String(d.level)} />
            <Fact label={t.wave} value={fmt(d.wave)} />
            {detail && <Fact label={t.redStars} value={`${detail.red_stars || 0} / 4`} />}
            {detail?.guild_name ? <Fact label={t.guild} value={detail.guild_name} /> : null}
            {detail?.team_up ? <Fact label={t.teamUp} value={detail.team_up} /> : null}
          </dl>

          {!detail ? (
            <p className="text-sm text-mute">{t.loading}</p>
          ) : (
            <>
              <Block title={t.team}>
                {(detail.team || []).length === 0 ? (
                  <p className="text-sm text-faint">-</p>
                ) : (
                  <ul className="grid grid-cols-2 gap-2">
                    {(detail.team || []).map((u, i) => (
                      <UnitRow key={i} u={u} />
                    ))}
                  </ul>
                )}
              </Block>

              <Block
                title={t.gear}
                aside={
                  detail.gear?.cap ? (
                    <span className="num text-xs text-mute">
                      {t.bag} {detail.gear.used || 0}/{detail.gear.cap}
                    </span>
                  ) : null
                }
              >
                {!detail.gear ? (
                  <p className="text-sm text-faint">{t.noGear}</p>
                ) : (
                  <div className="space-y-4 text-sm">
                    <div>
                      <h4 className="mb-1.5 text-xs text-mute">{t.gearTeam}</h4>
                      <ul className="space-y-1.5">
                        {(detail.gear.team || []).map((row, i) => (
                          <li key={i} className="flex gap-3">
                            <span className="w-28 shrink-0 truncate text-mute">{row.unit}</span>
                            <span className="min-w-0 space-y-0.5">
                              {row.items.length === 0 ? (
                                <span className="text-faint">-</span>
                              ) : (
                                row.items.map((g, j) => <GearLine key={j} g={g} />)
                              )}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <GearList title={t.gearDrops} items={detail.gear.drops} />
                    <GearList title={t.gearSpare} items={detail.gear.best} />
                  </div>
                )}
              </Block>

              <Block title={t.pulls}>
                {pulls.length === 0 ? (
                  <p className="text-sm text-faint">{t.noPulls}</p>
                ) : (
                  <ul className="grid grid-cols-2 gap-2">
                    {pulls.map((u, i) => (
                      <UnitRow key={i} u={u} />
                    ))}
                  </ul>
                )}
              </Block>
            </>
          )}

          <Block title={t.screenLog}>
            <div className="max-h-64 overflow-y-auto rounded-md border border-line bg-panel px-3 py-2 text-[13px] leading-6">
              {ownLog.length === 0 ? (
                <p className="text-mute">{t.noLog}</p>
              ) : (
                ownLog.map((l, i) => (
                  <div key={i} className="flex gap-2">
                    <span className="num shrink-0 text-faint">{l.clock}</span>
                    <span className="min-w-0 break-words text-ink/90">{l.text}</span>
                  </div>
                ))
              )}
            </div>
          </Block>
        </div>
      </aside>
    </div>
  );
}

function BagView({
  t,
  lang,
  bag,
  loading,
  nowMs,
}: {
  t: Dict;
  lang: Lang;
  bag?: BagInfo | null;
  loading: boolean;
  nowMs: number;
}) {
  const [rarity, setRarity] = useState(0);
  const [q, setQ] = useState('');
  const [byUnit, setByUnit] = useState(false);
  if (loading) return <p className="text-sm text-mute">{t.loading}</p>;
  if (!bag || !Array.isArray(bag.items)) return <p className="text-sm text-faint">{t.noBag}</p>;
  const things = Array.isArray(bag.things) ? bag.things : [];
  const groups: Record<string, BagItem[]> = {};
  for (const it of bag.items) {
    const k = it[5] || '';
    (groups[k] = groups[k] || []).push(it);
  }
  const unitNames = Object.keys(groups)
    .filter((k) => k !== '')
    .sort((a, b) => groups[b].length - groups[a].length || a.localeCompare(b));
  const counts: Record<number, number> = {};
  for (const it of bag.items) counts[it[1]] = (counts[it[1]] || 0) + 1;
  const rarities = Object.keys(counts)
    .map(Number)
    .sort((a, b) => b - a);
  const needle = q.trim().toLowerCase();
  const rows = bag.items.filter(
    (it) => (rarity === 0 || it[1] === rarity) && (!needle || it[0].toLowerCase().includes(needle))
  );
  return (
    <div className="space-y-3 text-sm">
      {things.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs text-faint">{t.bagThings}</p>
          <ul className="divide-y divide-line rounded-md border border-line">
            {things.map((it, i) => {
              const top = /^(SECRET|DIVINE)$/i.test(it[4]);
              return (
                <li key={i} className="flex items-center justify-between gap-3 px-3 py-1.5">
                  <span className={`min-w-0 truncate ${top ? 'font-medium text-gold' : 'text-ink'}`}>
                    {it[1]}
                    {it[4] && <span className="ml-1.5 text-xs text-mute">{it[4]}</span>}
                  </span>
                  <span className="num shrink-0 text-mute">x{it[3]}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      <div className="flex gap-1.5">
        <Chip on={!byUnit} onClick={() => setByUnit(false)}>
          {t.viewList}
        </Chip>
        <Chip on={byUnit} onClick={() => setByUnit(true)}>
          {t.viewUnit}
        </Chip>
      </div>
      {byUnit ? (
        <div className="space-y-3">
          {unitNames.map((u) => (
            <div key={u} className="rounded-md border border-line">
              <p className="border-b border-line px-3 py-1.5 font-medium text-ink">
                {u} <span className="text-xs text-faint">{groups[u].length} {t.pieces}</span>
              </p>
              <ul className="divide-y divide-line">
                {groups[u].map((it, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 px-3 py-1">
                    <span className={`min-w-0 truncate ${GEAR_TONE[RARITY_NAMES[it[1]]] || 'text-ink'}`}>{it[0]}</span>
                    <span className="num shrink-0 text-right">
                      {it[2] && <b className="text-ink">{it[2]}</b>}
                      <span className="ml-1.5 text-xs text-faint">{it[3]}%</span>
                      {it[4] > 0 && <span className="ml-1.5 text-mute">+{it[4]}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="text-xs text-faint">
            {t.spare}: {(groups[''] || []).length} {t.pieces}
          </p>
        </div>
      ) : (
      <>
      <div className="flex items-baseline justify-between gap-3">
        <span className="num text-ink">
          {bag.items.length}
          {bag.cap ? ` / ${bag.cap}` : ''} <span className="text-mute">{t.pieces}</span>
        </span>
      </div>
      <p className="text-xs text-faint">{t.bagNote(ago(new Date(bag.at * 1000).toISOString(), nowMs, lang))}</p>
      <div className="flex flex-wrap gap-1.5">
        <Chip on={rarity === 0} onClick={() => setRarity(0)}>
          {t.allRarity} {bag.items.length}
        </Chip>
        {rarities.map((r) => (
          <Chip key={r} on={rarity === r} onClick={() => setRarity(r)}>
            <span className={GEAR_TONE[RARITY_NAMES[r]] || 'text-ink'}>{RARITY_NAMES[r] || r}</span> {counts[r]}
          </Chip>
        ))}
      </div>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t.searchGear}
        aria-label={t.searchGear}
        className="w-full rounded-md border border-line bg-panel px-3 py-1.5 text-sm text-ink placeholder:text-faint focus:border-gem focus:outline-none"
      />
      {rows.length === 0 ? (
        <p className="text-faint">{t.noMatch}</p>
      ) : (
        <ul className="divide-y divide-line rounded-md border border-line">
          {rows.map((it, i) => (
            <li key={i} className="flex items-center justify-between gap-3 px-3 py-1.5">
              <span className="min-w-0">
                <span className={`block truncate ${GEAR_TONE[RARITY_NAMES[it[1]]] || 'text-ink'}`}>{it[0]}</span>
                {it[5] && (
                  <span className="block truncate text-xs text-mute">
                    {t.wornBy}: {it[5]}
                  </span>
                )}
              </span>
              <span className="num shrink-0 text-right">
                {it[2] && <b className="text-ink">{it[2]}</b>}
                <span className="ml-1.5 text-xs text-faint">{it[3]}%</span>
                {it[4] > 0 && <span className="ml-1.5 text-mute">+{it[4]}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
      </>
      )}
    </div>
  );
}

function PetsView({
  t,
  lang,
  pets,
  loading,
  nowMs,
}: {
  t: Dict;
  lang: Lang;
  pets?: PetInfo | null;
  loading: boolean;
  nowMs: number;
}) {
  if (loading) return <p className="text-sm text-mute">{t.loading}</p>;
  if (!pets || !Array.isArray(pets.list)) return <p className="text-sm text-faint">{t.noPets}</p>;
  const list = [...pets.list].sort((a, b) => Number(!!b.e) - Number(!!a.e));
  return (
    <div className="space-y-4 text-sm">
      <p className="text-xs text-faint">{t.bagNote(ago(new Date(pets.at * 1000).toISOString(), nowMs, lang))}</p>
      <ul className="divide-y divide-line rounded-md border border-line">
        {list.map((p, i) => (
          <li key={i} className="flex items-center justify-between gap-3 px-3 py-1.5">
            <span className="min-w-0">
              <span className={`truncate ${GEAR_TONE[p.r || ''] || 'text-ink'}`}>{p.n}</span>
              {p.s && <span className="ml-2 text-xs text-gold">{t.shiny}</span>}
              {p.e && <span className="ml-2 text-xs text-leaf">{t.equipped}</span>}
            </span>
            <span className="num shrink-0 text-right">
              {p.g && <b className="text-ink">{p.g}</b>}
              {typeof p.q === 'number' && <span className="ml-1.5 text-xs text-faint">{p.q}%</span>}
              {typeof p.l === 'number' && <span className="ml-1.5 text-mute">Lv.{p.l}</span>}
              {p.c && p.c > 1 ? <span className="ml-1.5 text-mute">x{p.c}</span> : null}
            </span>
          </li>
        ))}
      </ul>
      {pets.eggs && pets.eggs.length > 0 && (
        <div>
          <h4 className="mb-1.5 text-xs text-mute">{t.eggs}</h4>
          <ul className="flex flex-wrap gap-1.5">
            {pets.eggs.map((e, i) => (
              <li key={i} className="rounded-md border border-line px-2 py-0.5 text-xs text-ink">
                {e.n} <span className="num text-mute">x{e.c}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      className={`num rounded-md border px-2 py-0.5 text-xs ${
        on ? 'border-gem bg-raised text-ink' : 'border-line text-mute hover:text-ink'
      }`}
    >
      {children}
    </button>
  );
}

function Fact({ label, value, tone = 'text-ink' }: { label: string; value: string; tone?: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-mute">{label}</dt>
      <dd className={`num truncate font-medium ${tone}`}>{value}</dd>
    </div>
  );
}

function Block({ title, aside, children }: { title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

function UnitRow({ u }: { u: UnitInfo }) {
  const special = u.rarity === 'Secret' || u.rarity === 'Divine';
  return (
    <li className="flex min-w-0 items-center gap-2 text-sm">
      {u.icon_url ? (
        <img src={u.icon_url} alt="" className="h-8 w-8 shrink-0 rounded border border-line object-cover" />
      ) : (
        <span className="h-8 w-8 shrink-0 rounded border border-line bg-panel" />
      )}
      <span className={`truncate ${special ? 'text-gold' : 'text-ink'}`}>{u.name}</span>
      {typeof u.count === 'number' && u.count > 1 && <span className="num text-xs text-mute">x{u.count}</span>}
    </li>
  );
}

function GearLine({ g }: { g: GearItem }) {
  return (
    <span className="block truncate">
      <span className={GEAR_TONE[g.r] || 'text-ink'}>{g.n}</span>
      {g.g ? <span className="ml-1.5 font-semibold text-ink">{g.g}</span> : null}
      {g.l ? <span className="num ml-1 text-mute">+{g.l}</span> : null}
      {typeof g.q === 'number' ? <span className="num ml-1.5 text-xs text-faint">{g.q}%</span> : null}
    </span>
  );
}

function GearList({ title, items }: { title: string; items?: GearItem[] }) {
  return (
    <div>
      <h4 className="mb-1.5 text-xs text-mute">{title}</h4>
      {!items || items.length === 0 ? (
        <p className="text-faint">-</p>
      ) : (
        <ul className="max-h-40 space-y-0.5 overflow-y-auto">
          {items.map((g, i) => (
            <li key={i} className="flex justify-between gap-3">
              <GearLine g={g} />
              {g.at ? <span className="num shrink-0 text-xs text-faint">{g.at}</span> : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface GearSumRow {
  n: string;
  r: number;
  total: number;
  accounts: number;
  worn: number;
  best: string;
  bestQ: number;
  who: { u: string; c: number }[];
}

function GearSummaryPanel({ t, licenseKey, onClose }: { t: Dict; licenseKey: string; onClose: () => void }) {
  const [data, setData] = useState<{ screens: number; gear: GearSumRow[] } | null>(null);
  const [err, setErr] = useState('');
  const [rarity, setRarity] = useState(0);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch(`/api/screens/gear?license_key=${encodeURIComponent(licenseKey)}`)
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return;
        if (d.ok) setData({ screens: d.screens || 0, gear: d.gear || [] });
        else setErr(String(d.error || 'error'));
      })
      .catch(() => alive && setErr('network'));
    return () => {
      alive = false;
    };
  }, [licenseKey]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const gear = data?.gear || [];
  const counts: Record<number, number> = {};
  for (const g of gear) counts[g.r] = (counts[g.r] || 0) + 1;
  const rarities = Object.keys(counts)
    .map(Number)
    .sort((a, b) => b - a);
  const needle = q.trim().toLowerCase();
  const rows = gear.filter((g) => (rarity === 0 || g.r === rarity) && (!needle || g.n.toLowerCase().includes(needle)));

  return (
    <div className="fixed inset-0 z-40 flex justify-end" role="dialog" aria-modal="true" aria-label={t.gearSumTitle}>
      <button aria-label={t.close} onClick={onClose} className="absolute inset-0 bg-black/50" tabIndex={-1} />
      <aside className="relative flex h-full w-full max-w-[560px] flex-col border-l border-line bg-night">
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold text-ink">{t.gearSumTitle}</h2>
            {data && <p className="mt-0.5 text-sm text-mute">{t.gearFrom(data.screens)}</p>}
          </div>
          <button onClick={onClose} aria-label={t.close} className="rounded-md p-1 text-mute hover:bg-raised hover:text-ink">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-5 text-sm">
          {err ? (
            <p className="text-faint">{err}</p>
          ) : !data ? (
            <p className="text-mute">{t.loading}</p>
          ) : gear.length === 0 ? (
            <p className="text-faint">{t.gearNone}</p>
          ) : (
            <>
              <div className="flex flex-wrap gap-1.5">
                <Chip on={rarity === 0} onClick={() => setRarity(0)}>
                  {t.allRarity} {gear.length}
                </Chip>
                {rarities.map((r) => (
                  <Chip key={r} on={rarity === r} onClick={() => setRarity(r)}>
                    <span className={GEAR_TONE[RARITY_NAMES[r]] || 'text-ink'}>{RARITY_NAMES[r] || r}</span> {counts[r]}
                  </Chip>
                ))}
              </div>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t.searchGear}
                aria-label={t.searchGear}
                className="w-full rounded-md border border-line bg-panel px-3 py-1.5 text-sm text-ink placeholder:text-faint focus:border-gem focus:outline-none"
              />
              <table className="w-full text-left">
                <thead className="text-xs text-faint">
                  <tr>
                    <th className="py-1.5 font-normal">{t.colGear}</th>
                    <th className="py-1.5 text-right font-normal">{t.colAccounts}</th>
                    <th className="py-1.5 text-right font-normal">{t.colTotal}</th>
                    <th className="py-1.5 text-right font-normal">{t.colBest}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-3 text-faint">
                        {t.noMatch}
                      </td>
                    </tr>
                  )}
                  {rows.map((g) => {
                    const k = `${g.n}|${g.r}`;
                    const isOpen = open === k;
                    return (
                      <React.Fragment key={k}>
                        <tr
                          className="cursor-pointer border-t border-line hover:bg-panel"
                          onClick={() => setOpen(isOpen ? null : k)}
                        >
                          <td className={`py-1.5 pr-2 ${GEAR_TONE[RARITY_NAMES[g.r]] || 'text-ink'}`}>{g.n}</td>
                          <td className="num py-1.5 text-right text-ink">{g.accounts}</td>
                          <td className="num py-1.5 text-right text-ink">
                            {g.total}
                            {g.worn > 0 && (
                              <span className="ml-1 text-xs text-faint">
                                ({t.wornBy} {g.worn})
                              </span>
                            )}
                          </td>
                          <td className="num py-1.5 text-right">
                            {g.best ? (
                              <>
                                <b className="text-ink">{g.best}</b> <span className="text-xs text-faint">{g.bestQ}%</span>
                              </>
                            ) : (
                              <span className="text-faint">-</span>
                            )}
                          </td>
                        </tr>
                        {isOpen && (
                          <tr>
                            <td colSpan={4} className="pb-2">
                              <ul className="rounded-md border border-line bg-panel px-3 py-1.5 text-xs">
                                {g.who.map((w) => (
                                  <li key={w.u} className="flex justify-between py-0.5">
                                    <span className="truncate text-mute">{w.u}</span>
                                    <span className="num text-ink">x{w.c}</span>
                                  </li>
                                ))}
                              </ul>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}

function NotifyDialog({ t, licenseKey, onClose }: { t: Dict; licenseKey: string; onClose: () => void }) {
  const [url, setUrl] = useState('');
  const [userId, setUserId] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch(`/api/webhook-config?license_key=${encodeURIComponent(licenseKey)}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (d.ok && d.config) {
          setUrl(d.config.webhook_url || '');
          setUserId(d.config.discord_user_id || '');
        }
      })
      .catch(() => {});
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [licenseKey, onClose]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch('/api/webhook-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ license_key: licenseKey, webhook_url: url, discord_user_id: userId }),
      });
      const d = await r.json();
      setMsg(d.ok ? { ok: true, text: t.saved } : { ok: false, text: t.saveFail });
    } catch {
      setMsg({ ok: false, text: t.saveFail });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <button aria-label={t.close} onClick={onClose} className="absolute inset-0 bg-black/60" tabIndex={-1} />
      <form onSubmit={save} className="relative w-full max-w-md rounded-lg border border-line bg-night p-5">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold text-ink">{t.notifyTitle}</h2>
          <button type="button" onClick={onClose} className="rounded p-1 text-mute hover:text-ink" aria-label={t.close}>
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="mt-1 text-sm leading-relaxed text-mute">{t.notifyHelp}</p>
        <label className="mt-5 block text-sm text-mute" htmlFor="wh">
          {t.webhook}
        </label>
        <input
          id="wh"
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://discord.com/api/webhooks/..."
          className="mt-1.5 w-full rounded-md border border-line bg-panel px-3 py-2 text-sm text-ink placeholder:text-faint focus:border-gem focus:outline-none"
        />
        <label className="mt-4 block text-sm text-mute" htmlFor="uid">
          {t.userId}
        </label>
        <input
          id="uid"
          inputMode="numeric"
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
          placeholder="123456789012345678"
          className="num mt-1.5 w-full rounded-md border border-line bg-panel px-3 py-2 text-sm text-ink placeholder:text-faint focus:border-gem focus:outline-none"
        />
        <div className="mt-5 flex items-center justify-end gap-3">
          {msg && <span className={`text-sm ${msg.ok ? 'text-leaf' : 'text-ember'}`}>{msg.text}</span>}
          <button
            type="submit"
            disabled={busy}
            className="rounded-md bg-gem px-4 py-2 text-sm font-semibold text-night hover:brightness-110 disabled:opacity-60"
          >
            {t.save}
          </button>
        </div>
      </form>
    </div>
  );
}
