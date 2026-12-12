// Синхронизация прогресса с аккаунтом Supabase: вход на любом устройстве подтягивает прогресс.
import {supabase} from './supabase';
import {useProgress} from '../store';
import {useIelts} from '../features/ielts/store';
import {CONFIG} from '../config';

const KEYS = {progress: CONFIG.storageKey, ielts: 'englishquest-ielts-v1'} as const;
type Snapshot = {progress: unknown; ielts: unknown};
let userId: string | null = null;
let applying = false;
let timer: ReturnType<typeof setTimeout> | null = null;
let started = false;

const read = (key: string) => { try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return null; } };
const snapshot = (): Snapshot => ({progress: read(KEYS.progress), ielts: read(KEYS.ielts)});
const localXp = () => useProgress.getState().xp ?? 0;

async function upload() {
  if (!supabase || !userId) return;
  const data = snapshot();
  if (!data.progress) return;
  await supabase.from('user_progress').upsert({user_id: userId, data, xp: localXp(), updated_at: new Date().toISOString()});
}

function schedule() {
  if (applying || !userId) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => { timer = null; void upload(); }, 4000);
}

async function apply(data: Snapshot) {
  applying = true;
  try {
    if (data.progress) localStorage.setItem(KEYS.progress, JSON.stringify(data.progress));
    if (data.ielts) localStorage.setItem(KEYS.ielts, JSON.stringify(data.ielts));
    await useProgress.persist.rehydrate();
    await useIelts.persist.rehydrate();
    useProgress.getState().ensureDay();
  } finally {
    applying = false;
  }
}

/** Remote wins when it has more XP (e.g. new device); otherwise this device's progress is saved. */
async function pull() {
  if (!supabase || !userId) return;
  const {data, error} = await supabase.from('user_progress').select('data, xp').maybeSingle();
  if (error) return;
  if (data && data.xp > localXp()) await apply(data.data as Snapshot);
  else await upload();
}

export function startSync() {
  if (started || !supabase) return;
  started = true;
  useProgress.subscribe(schedule);
  useIelts.subscribe(schedule);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && timer) { clearTimeout(timer); timer = null; void upload(); } });
  supabase.auth.onAuthStateChange((event, session) => {
    const next = session?.user.id ?? null;
    if (next && next !== userId) { userId = next; void pull(); }
    if (!next) userId = null;
  });
}

export const isSyncing = () => !!userId;
