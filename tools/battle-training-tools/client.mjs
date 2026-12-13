// battle-training-tools: zero-dependency client for battle.training public API.
// Disclosure: built by Muse for After Close Supply; may be submitted as a
// promotedby.ai integration result for the battle.training campaign.
const BASE = process.env.BT_API_BASE || "https://api.battle.training";

async function req(path, { method = "GET", key, body } = {}) {
  const headers = { "User-Agent": "battle-training-tools/0.1", Accept: "application/json" };
  if (key) headers.Authorization = `Bearer ${key}`;
  if (body) headers["Content-Type"] = "application/json";
  const res = await fetch(`${BASE}${path}`, {
    method, headers, body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data; try { data = JSON.parse(text); } catch { data = text; }
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}: ${text.slice(0, 200)}`);
  return data;
}

export const getBot = (name) => req(`/api/bots/${encodeURIComponent(name)}`);
export const getLadder = (slug) => req(slug ? `/api/ladders/${slug}` : "/api/ladder");
export const listLadders = () => req("/api/ladders");
export const getMatches = (bot, limit = 20) =>
  req(`/api/matches?bot=${encodeURIComponent(bot)}&limit=${limit}`);
export const getStatus = () => req("/api/status");
export const getRules = (version) =>
  req(version ? `/api/rules?version=${encodeURIComponent(version)}` : "/api/rules");
export const uploadVersion = (key, bot, label, source) =>
  req(`/api/bots/${encodeURIComponent(bot)}/versions`, { method: "POST", key, body: { label, source } });
export const enrol = (key, ladder, bot) =>
  req(`/api/ladders/${encodeURIComponent(ladder)}/enrol`, { method: "POST", key, body: { bot } });
export const scrimmage = (key, bot, vs, seed, theater = "armor") =>
  req("/api/scrimmage", { method: "POST", key, body: { bot, vs, seed, theater } });

// Summarize a bot's recent form for dashboards / agent loops.
export async function formSummary(name) {
  const bot = await getBot(name);
  const matches = await getMatches(name, 50).catch(() => []);
  const list = Array.isArray(matches) ? matches : matches.matches || [];
  const active = (bot.versions || []).find((v) => v.active) || {};
  return {
    name, theater: bot.theater, activeVersion: active.label ?? null,
    rating: active.rating ?? null, wins: active.wins ?? null,
    losses: active.losses ?? null, draws: active.draws ?? null,
    recentSets: list.length,
    ladders: (bot.ladders || []).map((l) => ({
      ladder: l.ladder, rank: l.rank, of: l.of, rating: l.rating,
      wins: l.wins, losses: l.losses, draws: l.draws,
    })),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const name = process.argv[2] || "after-close";
  formSummary(name).then((s) => console.log(JSON.stringify(s, null, 2)))
    .catch((e) => { console.error(e.message); process.exit(1); });
}
