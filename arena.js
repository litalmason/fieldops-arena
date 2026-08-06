/* ============================================================
   Dispatch Rush · Arena — shared backend helpers (ES module)
   ------------------------------------------------------------
   Works in two modes:
     • LIVE  — Supabase (shared across all devices) when config.js
               has SUPABASE_URL + SUPABASE_ANON_KEY.
     • LOCAL — falls back to this browser's localStorage so the
               app is fully usable without any setup.
============================================================ */

const SUPA_CDN = "https://esm.sh/@supabase/supabase-js@2";
const LS_SCORES = "arena_scores_v1";

export function cfg() {
  return window.ARENA_CONFIG || {};
}

export function isLive() {
  const c = cfg();
  return Boolean(c.SUPABASE_URL && c.SUPABASE_ANON_KEY);
}

export function eventName() {
  return cfg().EVENT_NAME || "Dispatch Rush · Arena";
}

let _clientPromise = null;
export function getClient() {
  if (!isLive()) return Promise.resolve(null);
  if (!_clientPromise) {
    _clientPromise = import(SUPA_CDN).then(({ createClient }) =>
      createClient(cfg().SUPABASE_URL, cfg().SUPABASE_ANON_KEY, {
        realtime: { params: { eventsPerSecond: 5 } },
      })
    );
  }
  return _clientPromise;
}

/* ---- Name sanitising (defence in depth; SQL also constrains) ---- */
export function cleanName(raw) {
  return String(raw || "")
    .replace(/[\u0000-\u001f\u007f]/g, "") // strip control chars
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 24);
}

/* ---- Leaderboard ---- */
export async function submitScore(entry) {
  const row = {
    name: cleanName(entry.name) || "Anonymous",
    score: clampInt(entry.score, 0, 100000),
    jobs: clampInt(entry.jobs, 0, 1000),
    efficiency: clampInt(entry.efficiency, 0, 100),
  };
  if (isLive()) {
    try {
      const supa = await getClient();
      const { error } = await supa.from("scores").insert(row);
      if (error) throw error;
      return { ok: true, mode: "live" };
    } catch (e) {
      console.warn("[arena] live submit failed, saving locally:", e.message || e);
    }
  }
  saveLocal(row);
  return { ok: true, mode: "local" };
}

export async function fetchLeaderboard(limit) {
  const n = limit || cfg().LEADERBOARD_SIZE || 25;
  if (isLive()) {
    try {
      const supa = await getClient();
      const { data, error } = await supa
        .from("scores")
        .select("name,score,jobs,efficiency,created_at")
        .order("score", { ascending: false })
        .order("created_at", { ascending: true })
        .limit(n);
      if (error) throw error;
      return data || [];
    } catch (e) {
      console.warn("[arena] live leaderboard failed, using local:", e.message || e);
    }
  }
  return readLocal()
    .sort((a, b) => b.score - a.score || a.created_at.localeCompare(b.created_at))
    .slice(0, n);
}

/* Live leaderboard updates (LIVE mode only). Returns an unsubscribe fn. */
export async function onLeaderboardChange(cb) {
  if (!isLive()) return () => {};
  const supa = await getClient();
  const ch = supa
    .channel("scores-feed")
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "scores" }, cb)
    .subscribe();
  return () => supa.removeChannel(ch);
}

/* ---- Presence: "who's playing right now" ---- */
/* Returns { update(state), leave() }. onSync receives an array of players. */
export async function joinPresence(initialState, onSync) {
  if (!isLive()) {
    // Local mode: only ourselves, no cross-device presence.
    onSync([{ ...initialState, self: true }]);
    return { update() {}, leave() {} };
  }
  const supa = await getClient();
  const key = "p_" + Math.random().toString(36).slice(2);
  const channel = supa.channel("arena-presence", { config: { presence: { key } } });

  const emit = () => {
    const state = channel.presenceState();
    const players = [];
    for (const k of Object.keys(state)) {
      for (const meta of state[k]) players.push(meta);
    }
    onSync(players);
  };

  channel.on("presence", { event: "sync" }, emit);
  await channel.subscribe(async (status) => {
    if (status === "SUBSCRIBED") await channel.track(initialState);
  });

  return {
    update: (patch) => channel.track({ ...initialState, ...patch }),
    leave: () => supa.removeChannel(channel),
  };
}

/* ---- helpers ---- */
function clampInt(v, min, max) {
  v = Math.round(Number(v) || 0);
  return Math.max(min, Math.min(max, v));
}
function readLocal() {
  try {
    return JSON.parse(localStorage.getItem(LS_SCORES) || "[]");
  } catch {
    return [];
  }
}
function saveLocal(row) {
  const list = readLocal();
  list.push({ ...row, created_at: new Date().toISOString() });
  list.sort((a, b) => b.score - a.score);
  localStorage.setItem(LS_SCORES, JSON.stringify(list.slice(0, 200)));
}
