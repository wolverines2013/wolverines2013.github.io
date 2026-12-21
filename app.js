const DATA_URL = "./data.json";
const ACCESS_CODE_STORAGE_KEY = "wolverines_access_code_v1";

const COLUMNS = {
  playerSeasonTotals: [
    { key: "player", label: "#" },
    { key: "gp", label: "GP" },
    { key: "g", label: "G" },
    { key: "a", label: "A" },
    { key: "pts", label: "PTS" },
    { key: "plusMinus", label: "+/-" },
    { key: "pim", label: "PIM" },
    { key: "sog", label: "SOG" },
    { key: "fow", label: "FOW" },
    { key: "fol", label: "FOL" },
    { key: "fot", label: "FOT" },
    { key: "foPct", label: "FO%" }
  ],
  gameDetails: [
    { key: "game", label: "GAME" },
    { key: "vs", label: "VS" },
    { key: "result", label: "RESULT" },
    { key: "score", label: "SCORE" },
    { key: "_spacer", label: "", spacer: true }
  ],
  goalsFor: [
    { key: "game", label: "GAME" },
    { key: "opponent", label: "OPPONENT" },
    { key: "goalType", label: "GOAL TYPE" },
    { key: "goal", label: "GOAL" },
    { key: "assist1", label: "ASSIST" },
    { key: "assist2", label: "ASSIST" },
    { key: "forward1", label: "FORWARD", iceGroup: true },
    { key: "forward2", label: "FORWARD", iceGroup: true },
    { key: "forward3", label: "FORWARD", iceGroup: true },
    { key: "defence1", label: "DEFENCE", iceGroup: true },
    { key: "defence2", label: "DEFENCE", iceGroup: true }
  ],
  goalsAgainst: [
    { key: "game", label: "GAME" },
    { key: "opponent", label: "OPPONENT" },
    { key: "goalType", label: "GOAL TYPE" },
    { key: "forward1", label: "FORWARD", iceGroup: true },
    { key: "forward2", label: "FORWARD", iceGroup: true },
    { key: "forward3", label: "FORWARD", iceGroup: true },
    { key: "defence1", label: "DEFENCE", iceGroup: true },
    { key: "defence2", label: "DEFENCE", iceGroup: true }
  ],
  goalieSeasonTotals: [
    { key: "goalie", label: "GOALIE" },
    { key: "gp", label: "GP" },
    { key: "svPct", label: "SV%" },
    { key: "sv", label: "SV" },
    { key: "ga", label: "GA" }
  ],
  goalieGameByGame: [
    { key: "game", label: "GAME" },
    { key: "opponent", label: "OPPONENT" },
    { key: "result", label: "RESULT" },
    { key: "score", label: "SCORE" },
    { key: "g30Sv", label: "SV", goalieGroup: "30" },
    { key: "g30Ga", label: "GA", goalieGroup: "30" },
    { key: "g30SvPct", label: "SV%", goalieGroup: "30" },
    { key: "g33Sv", label: "SV", goalieGroup: "33" },
    { key: "g33Ga", label: "GA", goalieGroup: "33" },
    { key: "g33SvPct", label: "SV%", goalieGroup: "33" }
  ],
  summary: [
    { key: "game", label: "Game" },
    { key: "opponent", label: "Opponent" },
    { key: "result", label: "Result" },
    { key: "shots", label: "Shots" },
    { key: "faceoffs", label: "Faceoffs" },
    { key: "shotsDiff", label: "SOG Diff" },
    { key: "foDiff", label: "FO Diff" }
  ],
};

const MOBILE_SCORING_LABELS = {
  game: "G#",
  opponent: "VS",
  goalType: "Type",
  goal: "G",
  assist1: "A",
  assist2: "A",
  forward1: "F",
  forward2: "F",
  forward3: "F",
  defence1: "D",
  defence2: "D"
};

const MOBILE_GOALIE_GAME_LABELS = {
  game: "G#",
  opponent: "VS"
};

const TEAM_LOGO_FILES = {
  devils: "duffield_devils.png",
  spitfires: "erindale_spitfires.png",
  titans: "george_bell_titans.webp",
  dragons: "heartland_dragons.png",
  sharks: "humber_valley_sharks.webp",
  wild: "lorne_park_wild.png",
  storm: "port_credit_storm.png",
  attack: "toronto_attack.png",
  eagles: "toronto_eagles.webp",
  wolverines: "toronto_wolverines.png",
  panthers: "vaughan_panthers.png",
  rangers: "vaughan_rangers.webp",
  lightning: "west_mall_lightning.png",
  wildcats: "whitby_wildcats.png",
  warriors: "stratford_warriors.png",
  bandits: "london_bandits.png",
  sabres: "flamborough_sabres.png",
  nt: "north_toronto_NT.webp",
  mustangs: "vv_mustangs.webp"
};

// Finds a team logo from an opponent name such as "TITANS" or "George Bell Titans".
function teamLogoSrc(name) {
  const words = String(name || "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  if (!words.length) return "";
  const last = words[words.length - 1];
  const key = TEAM_LOGO_FILES[last] ? last : words.find((w) => TEAM_LOGO_FILES[w]);
  return key ? `./images/${TEAM_LOGO_FILES[key]}` : "";
}

function teamLogoHtml(name) {
  const src = teamLogoSrc(name);
  return src
    ? `<img class="team-logo-inline" src="${src}" alt="${escapeHtml(name)}" onerror="this.replaceWith(document.createTextNode(this.alt))" />`
    : `<span class="team-logo-fallback">${escapeHtml(name)}</span>`;
}

function renderGameDrawerTitle(gameId, opponent) {
  return `<span class="gd-title-full">Game ${escapeHtml(gameId)} vs ${escapeHtml(opponent)} — Player Stats</span>
    <span class="gd-title-mobile">Player Stats — ${escapeHtml(gameId)}: ${teamLogoHtml("Wolverines")} vs ${teamLogoHtml(opponent)}</span>`;
}

function isMobileViewport() {
  return typeof window !== "undefined" && window.matchMedia("(max-width: 640px)").matches;
}

const GAME_PLAYER_COLS = [
  { key: "player", label: "#" },
  { key: "g", label: "G" },
  { key: "a", label: "A" },
  { key: "pts", label: "PTS" },
  { key: "plusMinus", label: "+/-" },
  { key: "pim", label: "PIM" },
  { key: "sog", label: "SOG" },
  { key: "fow", label: "FOW" },
  { key: "fol", label: "FOL" },
  { key: "fot", label: "FOT" },
  { key: "foPct", label: "FO%" },
  { key: "sog1st", label: "SOG", subLabel: "(1st)" },
  { key: "sog2nd", label: "SOG", subLabel: "(2nd)" },
  { key: "sog3rd", label: "SOG", subLabel: "(3rd)" },
  { key: "ppSog", label: "PP", subLabel: "(sog)" }
];

const SEASON_TOTALS_DESC_TIEBREAKERS = {
  gp: [
    { key: "pts", dir: "desc" },
    { key: "g", dir: "desc" },
    { key: "a", dir: "desc" },
    { key: "plusMinus", dir: "desc" },
    { key: "sog", dir: "asc" },
    { key: "pim", dir: "asc" },
    { key: "gp", dir: "asc" },
    { key: "player", dir: "asc" }
  ],
  g: [
    { key: "pts", dir: "desc" },
    { key: "a", dir: "desc" },
    { key: "plusMinus", dir: "desc" },
    { key: "sog", dir: "asc" },
    { key: "pim", dir: "asc" },
    { key: "gp", dir: "asc" },
    { key: "player", dir: "asc" }
  ],
  a: [
    { key: "pts", dir: "desc" },
    { key: "g", dir: "desc" },
    { key: "plusMinus", dir: "desc" },
    { key: "sog", dir: "asc" },
    { key: "pim", dir: "asc" },
    { key: "gp", dir: "asc" },
    { key: "player", dir: "asc" }
  ],
  pts: [
    { key: "g", dir: "desc" },
    { key: "a", dir: "desc" },
    { key: "plusMinus", dir: "desc" },
    { key: "sog", dir: "asc" },
    { key: "pim", dir: "asc" },
    { key: "gp", dir: "asc" },
    { key: "player", dir: "asc" }
  ],
  plusMinus: [
    { key: "pts", dir: "desc" },
    { key: "g", dir: "desc" },
    { key: "a", dir: "desc" },
    { key: "sog", dir: "asc" },
    { key: "pim", dir: "asc" },
    { key: "gp", dir: "asc" },
    { key: "player", dir: "asc" }
  ],
  pim: [
    { key: "pts", dir: "desc" },
    { key: "g", dir: "desc" },
    { key: "a", dir: "desc" },
    { key: "sog", dir: "asc" },
    { key: "gp", dir: "asc" },
    { key: "player", dir: "asc" }
  ],
  sog: [
    { key: "pts", dir: "desc" },
    { key: "g", dir: "desc" },
    { key: "a", dir: "desc" },
    { key: "pim", dir: "asc" },
    { key: "gp", dir: "asc" },
    { key: "player", dir: "asc" }
  ],
  fow: [
    { key: "pts", dir: "desc" },
    { key: "g", dir: "desc" },
    { key: "a", dir: "desc" },
    { key: "sog", dir: "asc" },
    { key: "pim", dir: "asc" },
    { key: "gp", dir: "asc" },
    { key: "player", dir: "asc" }
  ],
  fol: [
    { key: "pts", dir: "desc" },
    { key: "g", dir: "desc" },
    { key: "a", dir: "desc" },
    { key: "sog", dir: "asc" },
    { key: "pim", dir: "asc" },
    { key: "gp", dir: "asc" },
    { key: "player", dir: "asc" }
  ],
  fot: [
    { key: "pts", dir: "desc" },
    { key: "g", dir: "desc" },
    { key: "a", dir: "desc" },
    { key: "sog", dir: "asc" },
    { key: "pim", dir: "asc" },
    { key: "gp", dir: "asc" },
    { key: "player", dir: "asc" }
  ],
  foPct: [
    { key: "fot", dir: "desc" },
    { key: "fow", dir: "desc" },
    { key: "pts", dir: "desc" },
    { key: "g", dir: "desc" },
    { key: "a", dir: "desc" },
    { key: "sog", dir: "asc" },
    { key: "pim", dir: "asc" },
    { key: "gp", dir: "asc" },
    { key: "player", dir: "asc" }
  ]
};

const state = {
  rawData: null,
  data: null,
  toggles: {
    all: false,
    regular: true,
    tourneys: false,
    playoffs: false
  },
  activeTab: "playerSeasonTotals",
  search: "",
  scoringSearch: {
    goalsFor: "",
    goalsAgainst: ""
  },
  goaliesSearch: "",
  sortKey: null,
  sortAsc: true,
  gameLabels: new Map(),
  expandedGames: new Set(),
  gameSubSort: new Map()
};

const els = {
  title: document.getElementById("page-title"),
  subtitle: document.getElementById("page-subtitle"),
  summaryCards: document.getElementById("summary-cards"),
  scopeSwitches: Array.from(document.querySelectorAll(".scope-switch")),
  tabButtons: Array.from(document.querySelectorAll(".tab-btn")),
  controlsRow: document.querySelector(".controls-row"),
  searchInput: document.getElementById("search-input"),
  rowCount: document.getElementById("row-count"),
  statusBanner: document.getElementById("status-banner"),
  tableHead: document.getElementById("table-head"),
  tableBody: document.getElementById("table-body")
};

let scoringContainer = null;
let specialTeamsCard = null;
let goaliesContainer = null;
let coachesCornerContainer = null;
let accessGateOverlay = null;
let gameCardsContainer = null;
const MOBILE_CARD_TABS = ["gameDetails", "summary", "scoring", "goalies"];

function decorateCoachesCornerTabButton() {
  const ccBtn = els.tabButtons.find((b) => b.dataset.tab === "coachesCorner");
  if (!ccBtn) return;

  const labelText = (ccBtn.textContent || "Coach's Corner").trim();
  ccBtn.classList.add("cc-tab-btn");
  ccBtn.innerHTML = `
    <span class="cc-tab-inner">
      <img src="/images/glass-of-milk.png" alt="" class="cc-tab-icon cc-tab-icon-left" aria-hidden="true" />
      <span class="cc-tab-label">${escapeHtml(labelText)}</span>
      <img src="/images/honey-pot.png" alt="" class="cc-tab-icon cc-tab-icon-right" aria-hidden="true" />
    </span>`;
}

function base64ToBytes(b64) {
  const bin = atob(String(b64).trim());
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

function getSavedAccessCode() {
  try {
    return (window.sessionStorage.getItem(ACCESS_CODE_STORAGE_KEY) || "").trim();
  } catch (_) {
    return "";
  }
}

function saveAccessCode(code) {
  try {
    window.sessionStorage.setItem(ACCESS_CODE_STORAGE_KEY, code);
  } catch (_) {}
}

function clearSavedAccessCode() {
  try {
    window.sessionStorage.removeItem(ACCESS_CODE_STORAGE_KEY);
  } catch (_) {}
}

async function decryptEnvelope(envelope, accessCode) {
  if (!window.crypto || !window.crypto.subtle) {
    throw new Error("Web Crypto API is unavailable in this browser context.");
  }
  const code = String(accessCode || "").trim();
  if (!code) {
    throw new Error("Access code is required.");
  }

  const salt = base64ToBytes(envelope.salt);
  const iv = base64ToBytes(envelope.iv);
  const ciphertext = base64ToBytes(envelope.ciphertext);
  const iterations = Number(envelope.iter) || 250000;

  const enc = new TextEncoder();
  const baseKey = await window.crypto.subtle.importKey(
    "raw",
    enc.encode(code),
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  const aesKey = await window.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations,
      hash: "SHA-256"
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"]
  );

  const plainBuf = await window.crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    aesKey,
    ciphertext
  );

  const jsonText = new TextDecoder().decode(plainBuf);
  return JSON.parse(jsonText);
}

function setPageLocked(locked) {
  document.body.classList.toggle("gate-locked", locked);
}

function removeAccessGate() {
  setPageLocked(false);
  if (accessGateOverlay && accessGateOverlay.parentNode) {
    accessGateOverlay.parentNode.removeChild(accessGateOverlay);
  }
  accessGateOverlay = null;
}

function promptForAccessCode(envelope, onUnlocked) {
  setPageLocked(true);

  if (!accessGateOverlay) {
    accessGateOverlay = document.createElement("div");
    accessGateOverlay.id = "access-gate-overlay";
    accessGateOverlay.className = "access-gate-overlay";
    accessGateOverlay.setAttribute("role", "dialog");
    accessGateOverlay.setAttribute("aria-modal", "true");
    accessGateOverlay.setAttribute("aria-labelledby", "access-gate-title");
    document.body.appendChild(accessGateOverlay);
  }

  accessGateOverlay.innerHTML = `
    <div class="access-gate-card">
      <h2 id="access-gate-title" class="access-gate-title">Team Access Required</h2>
      <p class="access-gate-copy">Enter the team access code to unlock Wolverines stats.</p>
      <form id="access-gate-form" class="access-gate-form" novalidate>
        <input
          id="access-code-input"
          type="password"
          class="access-gate-input"
          placeholder="Enter access code"
          autocomplete="current-password"
          required
        />
        <button type="submit" id="access-code-submit" class="access-gate-btn">Unlock Stats</button>
      </form>
      <p id="access-gate-error" class="access-gate-error hidden" role="alert"></p>
    </div>
  `;

  const form = accessGateOverlay.querySelector("#access-gate-form");
  const input = accessGateOverlay.querySelector("#access-code-input");
  const submitBtn = accessGateOverlay.querySelector("#access-code-submit");
  const errEl = accessGateOverlay.querySelector("#access-gate-error");

  setTimeout(() => input && input.focus(), 20);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const entered = (input ? input.value : "").trim();
    if (!entered) {
      if (errEl) {
        errEl.textContent = "Please enter an access code.";
        errEl.classList.remove("hidden");
      }
      if (input) input.focus();
      return;
    }

    if (submitBtn) submitBtn.disabled = true;
    if (errEl) {
      errEl.textContent = "";
      errEl.classList.add("hidden");
    }

    try {
      const unlockedData = await decryptEnvelope(envelope, entered);
      saveAccessCode(entered);
      removeAccessGate();
      await onUnlocked(unlockedData);
    } catch (_) {
      clearSavedAccessCode();
      if (errEl) {
        errEl.textContent = "Invalid access code. Please try again.";
        errEl.classList.remove("hidden");
      }
      if (submitBtn) submitBtn.disabled = false;
      if (input) {
        input.select();
        input.focus();
      }
    }
  });
}

/* ==========================================================================
   Data layer
   data.json holds flat per-game rows (each tagged with its game id). The
   toggles pick which games are included and everything is added up here, so
   any combination of Regular / Tourneys / Playoffs (or All) just works.
   Game ids: G1.. = regular, T1-G1.. = tourneys, PO-G1.. = playoffs.
   ========================================================================== */
const SCOPE_KEYS = ["regular", "tourneys", "playoffs"];
const SCOPE_BLOCKS = { regular: ["regular"], tourneys: ["tourney1", "tourney2"], playoffs: ["playoffs"] };
const GOALIE_NUMBERS = ["30", "33"];

function scopeOfGame(id) {
  switch (String(id ?? "").trim().charAt(0).toUpperCase()) {
    case "G": return "regular";
    case "T": return "tourneys";
    case "P": return "playoffs";
    default: return null;
  }
}

function getActiveScopes(toggles) {
  if (toggles.all) return [...SCOPE_KEYS];
  const active = SCOPE_KEYS.filter((k) => toggles[k]);
  return active.length ? active : ["regular"];
}

function formatClock(totalSec) {
  const s = Math.round(totalSec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h}:${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function formatSvPct(sv, ga) {
  const shots = sv + ga;
  if (shots <= 0) return ".000";
  const pct = sv / shots;
  return pct >= 1 ? "1.000" : pct.toFixed(3).replace(/^0/, "");
}

function formatFoPct(fow, fot) {
  return fot > 0 ? `${((fow / fot) * 100).toFixed(1)}%` : "0.0%";
}

const SKATER_SUM_FIELDS = ["g", "a", "pts", "plusMinus", "pim", "sog", "fow", "fol", "fot"];

// Season totals per skater. GP = games played (not absent); FO% from total FOW / FOT.
function aggregatePlayers(skaterRows) {
  const byPlayer = new Map();
  for (const r of skaterRows) {
    if (!byPlayer.has(r.player)) {
      byPlayer.set(r.player, { player: r.player, gp: 0, ...Object.fromEntries(SKATER_SUM_FIELDS.map((f) => [f, 0])) });
    }
    if (r.absent) continue;
    const d = byPlayer.get(r.player);
    d.gp += 1;
    for (const f of SKATER_SUM_FIELDS) d[f] += Number(r[f]) || 0;
  }
  return [...byPlayer.values()]
    .map((d) => ({ ...d, foPct: formatFoPct(d.fow, d.fot) }))
    .sort(
      (a, b) =>
        b.pts - a.pts ||
        b.g - a.g ||
        b.a - a.a ||
        (parseSortableNumber(a.player) || 999) - (parseSortableNumber(b.player) || 999)
    );
}

// Season totals per goalie. SV% = SV / (SV + GA).
function aggregateGoalies(goalieRows) {
  return GOALIE_NUMBERS.map((num) => {
    const rows = goalieRows.filter((r) => r.goalie === num);
    const sv = rows.reduce((t, r) => t + (Number(r.sv) || 0), 0);
    const ga = rows.reduce((t, r) => t + (Number(r.ga) || 0), 0);
    return { goalie: num, gp: rows.length, sv, ga, svPct: formatSvPct(sv, ga) };
  });
}

// One row per game for the Goalies > Game by Game table.
function buildGoalieGameRows(games, goalieRows) {
  return games.map((g) => {
    const { result, score } = parseGameResultAndScore(g.result);
    const row = { game: g.game, opponent: g.opponent, result, score };
    for (const num of GOALIE_NUMBERS) {
      const played = goalieRows.find((r) => r.game === g.game && r.goalie === num);
      row[`g${num}Sv`] = played ? played.sv : "";
      row[`g${num}Ga`] = played ? played.ga : "";
      row[`g${num}SvPct`] = played ? played.svPct : "";
    }
    return row;
  });
}

// Absent players show "-" in the per-game table (they never count toward totals).
function formatSkaterGameRow(r) {
  if (!r.absent) return r;
  const dash = Object.fromEntries(
    [...SKATER_SUM_FIELDS, "foPct", "sog1st", "sog2nd", "sog3rd", "ppSog"].map((f) => [f, "-"])
  );
  return { ...r, ...dash };
}

function sumBlocks(blocks, scopes) {
  const names = scopes.flatMap((s) => SCOPE_BLOCKS[s]);
  const total = { w: 0, l: 0, t: 0, ppSec: 0, ppShots: 0, ppGoals: 0, pkSec: 0, pkGa: 0 };
  for (const n of names) {
    for (const k of Object.keys(total)) total[k] += Number(blocks?.[n]?.[k]) || 0;
  }
  return total;
}

// Goals for/against come from the TeamStats Result column (e.g. "W 3-1": left of the dash = for, right = against).
function sumGameScores(games) {
  let gf = 0;
  let ga = 0;
  for (const g of games) {
    const nums = String(parseGameResultAndScore(g?.result).score || g?.score || "").match(/\d+/g);
    if (!nums || nums.length < 2) continue;
    gf += Number(nums[0]);
    ga += Number(nums[1]);
  }
  return { gf, ga };
}

function buildKpis(t, games) {
  const { gf, ga } = sumGameScores(games);
  return {
    record: `${t.w}-${t.l}-${t.t}`,
    goalsScoredAgainst: `${gf} - ${ga}`,
    totalPowerPlayTime: formatClock(t.ppSec),
    powerPlayGoalsScored: String(t.ppGoals)
  };
}

function buildSpecialTeams(t) {
  const ppMin = t.ppSec / 60;
  const pkMin = t.pkSec / 60;
  return {
    powerPlay: [
      { label: "Power Play Minutes", value: formatClock(t.ppSec) },
      { label: "Power Play Shots", value: t.ppShots },
      { label: "Power Play Goals", value: t.ppGoals },
      { label: "Avg Minutes per PP Goal Scored", value: t.ppGoals > 0 ? formatClock(t.ppSec / t.ppGoals) : "-" },
      { label: "Power Play Shots per Minute", value: ppMin > 0 ? (t.ppShots / ppMin).toFixed(2) : "-" }
    ],
    penaltyKill: [
      { label: "Penalty Kill Minutes", value: formatClock(t.pkSec) },
      { label: "Penalty Kill Goals Against", value: t.pkGa },
      { label: "Avg Minutes per PK Goal Against", value: t.pkGa > 0 && pkMin > 0 ? formatClock(t.pkSec / t.pkGa) : "-" }
    ]
  };
}

function resolveDataForToggles(raw, toggles) {
  if (!raw) return null;
  if (!Array.isArray(raw.games) || !Array.isArray(raw.skaterGames)) {
    throw new Error("data.json is in the old format. Re-run build_data.py (push to GitHub) to regenerate it.");
  }

  const scopes = getActiveScopes(toggles);
  const inScope = (r) => scopes.includes(scopeOfGame(r?.game));
  const games = raw.games.filter(inScope);
  const skaterRows = raw.skaterGames.filter(inScope);
  const goalieRows = (raw.goalieGames || []).filter(inScope);
  const goalsFor = (raw.goalsFor || []).filter(inScope);
  const goalsAgainst = (raw.goalsAgainst || []).filter(inScope);
  const totals = sumBlocks(raw.teamBlocks, scopes);
  const cc = raw.coachesCorner || {};

  return {
    meta: raw.meta,
    kpis: buildKpis(totals, games),
    playerSeasonTotals: aggregatePlayers(skaterRows),
    gameDetails: skaterRows.map(formatSkaterGameRow),
    goalsFor,
    goalsAgainst,
    specialTeams: buildSpecialTeams(totals),
    goalieSeasonTotals: aggregateGoalies(goalieRows),
    goalieGameByGame: buildGoalieGameRows(games, goalieRows),
    summary: games,
    coachesCorner: {
      seasonAnalysis: (cc.seasons || {})[scopes.join("+")] || {},
      games: [...(cc.games || [])].filter(inScope).reverse() // newest first
    }
  };
}

// Short game ids (all screen sizes): G1..G34, P1..P29, T1..Tn.
// Tournament games are numbered in order across both tournaments (T1-G1..T1-Gn, then T2-G1..),
// counting only games that were actually played.
function buildGameLabels(games) {
  const labels = new Map();
  const num = (id, re) => Number((String(id).match(re) || [])[1]) || 0;
  const tourneys = games
    .filter((g) => scopeOfGame(g.game) === "tourneys")
    .sort((a, b) => num(a.game, /^T(\d+)/i) - num(b.game, /^T(\d+)/i) || num(a.game, /G(\d+)$/i) - num(b.game, /G(\d+)$/i));
  tourneys.forEach((g, i) => labels.set(g.game, `T${i + 1}`));
  for (const g of games) {
    const scope = scopeOfGame(g.game);
    if (scope === "playoffs") labels.set(g.game, `P${num(g.game, /(\d+)$/)}`);
    else if (scope === "regular") labels.set(g.game, g.game);
  }
  return labels;
}

function displayGameId(id) {
  return state.gameLabels?.get(id) || id;
}

// Game id cell content (HTML). When more than one game type is showing, the id becomes a
// coloured pill: Regular = blue, Tourneys = purple, Playoffs = orange.
function gameCellHtml(id) {
  const label = escapeHtml(displayGameId(id));
  if (getActiveScopes(state.toggles).length < 2) return label;
  const scope = scopeOfGame(id);
  return scope ? `<span class="game-pill game-pill-${scope}">${label}</span>` : label;
}

function syncScopeLegend() {
  const bar = document.querySelector(".scope-bar");
  if (!bar) return;
  let legend = document.getElementById("scope-legend");
  if (!legend) {
    legend = document.createElement("div");
    legend.id = "scope-legend";
    legend.className = "scope-legend";
    legend.setAttribute("aria-hidden", "true");
    bar.insertAdjacentElement("afterend", legend);
  }
  const active = getActiveScopes(state.toggles);
  const names = { regular: "Regular", tourneys: "Tourneys", playoffs: "Playoffs" };
  legend.innerHTML = active.map((k) => `<span class="legend-item"><i class="legend-dot game-pill-${k}"></i>${names[k]}</span>`).join("");
  const legendTabs = ["gameDetails", "scoring", "goalies", "summary"];
  legend.classList.toggle("hidden", active.length < 2 || !legendTabs.includes(state.activeTab));
}

function syncScopeSwitchUi() {
  syncScopeLegend();
  els.scopeSwitches.forEach((btn) => {
    const isOn = Boolean(state.toggles[btn.dataset.scope]);
    btn.classList.toggle("is-on", isOn);
    btn.setAttribute("aria-checked", String(isOn));
    const chip = btn.closest(".scope-toggle-item");
    if (chip) chip.classList.toggle("is-on", isOn);
  });
}

// Rules: Regular, Playoffs and Tourneys switch on and off independently, and any mix works.
// "All games" simply means all three are on. The last switch that is on can't be turned off;
// it gives a small wiggle instead, so there is always something to show.
function handleScopeSwitchClick(scopeKey) {
  if (!SCOPE_KEYS.includes(scopeKey)) return;
  const next = { ...state.toggles, [scopeKey]: !state.toggles[scopeKey] };
  if (!SCOPE_KEYS.some((k) => next[k])) {
    const btn = els.scopeSwitches.find((b) => b.dataset.scope === scopeKey);
    const item = btn ? btn.closest(".scope-toggle-item") || btn : null;
    if (item) {
      item.classList.remove("is-locked");
      void item.offsetWidth; // restart the animation
      item.classList.add("is-locked");
      setTimeout(() => item.classList.remove("is-locked"), 450);
    }
    return;
  }
  next.all = SCOPE_KEYS.every((k) => next[k]);
  state.toggles = next;

  state.expandedGames.clear();
  syncScopeSwitchUi();
  if (!state.rawData) return;
  state.data = resolveDataForToggles(state.rawData, state.toggles);
  renderSummary(state.data);
  renderTable();
}

function safeClipUrl(url) {
  const u = String(url || "");
  return u.startsWith("https://drive.google.com/") ? u : "";
}

function openGoalClip(url) {
  const safe = safeClipUrl(url);
  if (safe) window.open(safe, "_blank", "noopener,noreferrer");
}

function handleScoringClipClick(e) {
  const row = e.target && e.target.closest ? e.target.closest("tr.scoring-clip-row") : null;
  if (!row) return;
  if (e.target.closest("a")) return;
  const sel = window.getSelection ? String(window.getSelection()) : "";
  if (sel.length > 0) return;
  openGoalClip(row.dataset.clipUrl);
}

function handleScoringClipKeydown(e) {
  if (e.key !== "Enter" || !e.target || !e.target.matches || !e.target.matches("tr.scoring-clip-row")) return;
  openGoalClip(e.target.dataset.clipUrl);
}

function ensureScoringContainer() {
  if (scoringContainer) return scoringContainer;
  const tableWrap = els.tableBody ? els.tableBody.closest(".table-wrap") : null;
  if (!tableWrap || !tableWrap.parentNode) return null;

  scoringContainer = document.createElement("div");
  scoringContainer.id = "scoring-dual-tables";
  scoringContainer.className = "scoring-dual-tables hidden";
  tableWrap.parentNode.insertBefore(scoringContainer, tableWrap.nextSibling);
  scoringContainer.addEventListener("click", handleScoringClipClick);
  scoringContainer.addEventListener("keydown", handleScoringClipKeydown);
  return scoringContainer;
}

function ensureSpecialTeamsCard() {
  if (specialTeamsCard) return specialTeamsCard;
  const tableWrap = els.tableBody ? els.tableBody.closest(".table-wrap") : null;
  if (!tableWrap || !tableWrap.parentNode) return null;

  specialTeamsCard = document.createElement("div");
  specialTeamsCard.id = "special-teams-card";
  specialTeamsCard.className = "special-teams-card hidden";
  tableWrap.parentNode.insertBefore(specialTeamsCard, tableWrap.nextSibling);
  return specialTeamsCard;
}

function ensureGoaliesContainer() {
  if (goaliesContainer) return goaliesContainer;
  const tableWrap = els.tableBody ? els.tableBody.closest(".table-wrap") : null;
  if (!tableWrap || !tableWrap.parentNode) return null;

  goaliesContainer = document.createElement("div");
  goaliesContainer.id = "goalies-dual-tables";
  goaliesContainer.className = "goalies-dual-tables hidden";
  tableWrap.parentNode.insertBefore(goaliesContainer, tableWrap.nextSibling);
  return goaliesContainer;
}

function ensureCoachesCornerContainer() {
  if (coachesCornerContainer) return coachesCornerContainer;
  const tableWrap = els.tableBody ? els.tableBody.closest(".table-wrap") : null;
  if (!tableWrap || !tableWrap.parentNode) return null;

  coachesCornerContainer = document.createElement("div");
  coachesCornerContainer.id = "coaches-corner-view";
  coachesCornerContainer.className = "coaches-corner-view hidden";
  tableWrap.parentNode.insertBefore(coachesCornerContainer, tableWrap.nextSibling);
  return coachesCornerContainer;
}

function syncSpecialViewsVisibility() {
  const isGameCards = isMobileViewport() && MOBILE_CARD_TABS.includes(state.activeTab);
  const isScoring = state.activeTab === "scoring" && !isGameCards;
  const isSpecialTeams = state.activeTab === "specialTeams";
  const isGoalies = state.activeTab === "goalies" && !isGameCards;
  const isCoaches = state.activeTab === "coachesCorner";
  const hideStandard = isScoring || isSpecialTeams || isGoalies || isCoaches || isGameCards;
  const hideSeasonTotalsControlsOnMobile =
    isMobileViewport() && state.activeTab === "playerSeasonTotals";

  const tableWrap = els.tableBody ? els.tableBody.closest(".table-wrap") : null;
  if (els.controlsRow) {
    els.controlsRow.classList.toggle("hidden", hideStandard || hideSeasonTotalsControlsOnMobile);
  }
  if (tableWrap) tableWrap.classList.toggle("hidden", hideStandard);

  if (scoringContainer) {
    scoringContainer.classList.toggle("hidden", !isScoring);
    if (!isScoring) scoringContainer.innerHTML = "";
  }

  if (specialTeamsCard) {
    specialTeamsCard.classList.toggle("hidden", !isSpecialTeams);
    if (!isSpecialTeams) specialTeamsCard.innerHTML = "";
  }

  if (goaliesContainer) {
    goaliesContainer.classList.toggle("hidden", !isGoalies);
    if (!isGoalies) goaliesContainer.innerHTML = "";
  }

  if (gameCardsContainer) {
    gameCardsContainer.classList.toggle("hidden", !isGameCards);
    if (!isGameCards) gameCardsContainer.innerHTML = "";
  }

  if (coachesCornerContainer) {
    coachesCornerContainer.classList.toggle("hidden", !isCoaches);
    if (!isCoaches) coachesCornerContainer.innerHTML = "";
  }
}

function syncSearchPlaceholder() {
  if (!els.searchInput) return;
  if (state.activeTab === "summary") {
    els.searchInput.placeholder = "Search opponent...";
    els.searchInput.setAttribute("aria-label", "Search opponent");
  } else {
    els.searchInput.placeholder = "Filter rows..";
    els.searchInput.setAttribute("aria-label", "Filter rows");
  }
}

function escapeHtml(v) {
  return String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function showError(msg) {
  if (!els.statusBanner) return;
  els.statusBanner.textContent = msg;
  els.statusBanner.classList.remove("hidden");
}

function clearError() {
  if (!els.statusBanner) return;
  els.statusBanner.textContent = "";
  els.statusBanner.classList.add("hidden");
}

function parseSortableNumber(val) {
  if (typeof val === "number") return Number.isFinite(val) ? val : NaN;
  const cleaned = String(val ?? "").replace(/[^\d.-]/g, "").trim();
  if (!cleaned || cleaned === "-" || cleaned === ".") return NaN;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : NaN;
}

function compareVals(a, b, asc) {
  const numA = parseSortableNumber(a);
  const numB = parseSortableNumber(b);
  const bothNum = !Number.isNaN(numA) && !Number.isNaN(numB);
  if (bothNum) {
    if (numA === numB) return 0;
    return asc ? numA - numB : numB - numA;
  }
  const cmp = String(a ?? "").localeCompare(String(b ?? ""), undefined, { numeric: true });
  return asc ? cmp : -cmp;
}

function compareSeasonTotalsRows(a, b, primaryKey, sortAsc) {
  const primaryCmp = compareVals(a[primaryKey], b[primaryKey], sortAsc);
  if (primaryCmp !== 0) return primaryCmp;

  if (!sortAsc && SEASON_TOTALS_DESC_TIEBREAKERS[primaryKey]) {
    for (const rule of SEASON_TOTALS_DESC_TIEBREAKERS[primaryKey]) {
      const tieCmp = compareVals(a[rule.key], b[rule.key], rule.dir === "asc");
      if (tieCmp !== 0) return tieCmp;
    }
  }
  return 0;
}

function parseGameResultAndScore(rawResult) {
  const trimmed = String(rawResult ?? "").trim();
  if (!trimmed) return { result: "", score: "" };

  const prefixMatch = trimmed.match(/^([wlt])\s*[-:]?\s*(.+)$/i);
  if (prefixMatch) {
    const code = prefixMatch[1].toLowerCase();
    const score = prefixMatch[2].trim();
    const result = code === "w" ? "WIN" : code === "l" ? "LOSS" : "TIE";
    return { result, score };
  }

  const scoreMatch = trimmed.match(/^(\d+)\s*[-–]\s*(\d+)$/);
  if (scoreMatch) {
    const ours = Number(scoreMatch[1]);
    const theirs = Number(scoreMatch[2]);
    let result = "TIE";
    if (ours > theirs) result = "WIN";
    else if (ours < theirs) result = "LOSS";
    return { result, score: trimmed };
  }

  return { result: "", score: trimmed };
}

function parsePairOutcome(val) {
  const m = String(val ?? "").trim().match(/^(-?\d+)\s*[-–]\s*(-?\d+)$/);
  if (!m) return "";
  const left = Number(m[1]);
  const right = Number(m[2]);
  if (left > right) return "win";
  if (left < right) return "loss";
  return "tie";
}

function parseDiffOutcome(val) {
  const s = String(val ?? "").trim();
  if (!s) return "";
  if (s.startsWith("+")) return "pos";
  if (s.startsWith("-")) return "neg";
  const n = Number(s);
  if (!Number.isNaN(n)) {
    if (n > 0) return "pos";
    if (n < 0) return "neg";
    return "zero";
  }
  return "";
}

function getSummaryCellOutcome(colKey, row) {
  if (colKey === "result") {
    const code = String(row?.result ?? "").trim().toUpperCase();
    if (code === "WIN" || code === "W") return "win";
    if (code === "LOSS" || code === "L") return "loss";
    if (code === "TIE" || code === "T") return "tie";
    return parsePairOutcome(row?.result);
  }
  if (colKey === "shots") return parsePairOutcome(row?.shots);
  if (colKey === "faceoffs") return parsePairOutcome(row?.faceoffs);
  if (colKey === "shotsDiff") return parseDiffOutcome(row?.shotsDiff);
  if (colKey === "foDiff") return parseDiffOutcome(row?.foDiff);
  return "";
}

function isValidSummaryRow(row) {
  if (!row || typeof row !== "object") return false;
  return Boolean(
    String(row.game ?? "").trim() ||
      String(row.opponent ?? "").trim() ||
      String(row.result ?? "").trim()
  );
}

function buildGameDetailsRows(data) {
  return (Array.isArray(data?.summary) ? data.summary : [])
    .map((g) => {
      const { result, score } = parseGameResultAndScore(g.result);
      return { game: g.game, vs: g.opponent, result, score };
    })
    .filter((r) => r.vs && r.score);
}

function getGamePlayerRows(data, gameId) {
  const target = String(gameId ?? "").trim();
  return (Array.isArray(data?.gameDetails) ? data.gameDetails : []).filter(
    (r) => String(r?.game ?? "").trim() === target
  );
}

function sortGamePlayerRows(playerRows, sort) {
  if (!sort || !sort.key) return playerRows;
  const isBlank = (v) => String(v ?? "").trim() === "";
  return [...playerRows].sort((a, b) => {
    const av = a[sort.key];
    const bv = b[sort.key];
    const aBlank = isBlank(av);
    const bBlank = isBlank(bv);
    if (aBlank !== bBlank) return aBlank ? 1 : -1;
    const primary = aBlank ? 0 : compareVals(av, bv, sort.asc);
    if (primary !== 0) return primary;
    return compareVals(a.player, b.player, true);
  });
}

function renderGameSubtable(playerRows, gameId) {
  if (!playerRows.length) {
    return `<p class="subtable-empty">No player stats recorded for this game.</p>`;
  }

  const sort = state.gameSubSort.get(String(gameId ?? "")) || null;
  playerRows = sortGamePlayerRows(playerRows, sort);

  const headHtml = GAME_PLAYER_COLS.map((c) => {
    const sub = c.subLabel
      ? `<span class="th-sub">${escapeHtml(c.subLabel)}</span>`
      : "";
    const isSorted = Boolean(sort && sort.key === c.key);
    const arrow = isSorted ? (sort.asc ? "▲" : "▼") : "▼";
    const cls = isSorted ? ' class="sorted-col"' : "";
    const arrowStyle = isSorted ? "" : ' style="visibility: hidden;"';
    return `<th data-col="${escapeHtml(c.key)}" data-sort-key="${escapeHtml(c.key)}"${cls}><span class="th-row"><span class="th-stack">${escapeHtml(c.label)}${sub}</span><span class="sub-sort-arrow"${arrowStyle}>${arrow}</span></span></th>`;
  }).join("");

  const bodyHtml = playerRows
    .map((p) => {
      const num = p?.player != null ? String(p.player).trim().replace(/^#/, "") : "";
      const rowAttr = num ? ` data-player="${escapeHtml(num)}"` : "";
      const cells = GAME_PLAYER_COLS.map(
        (c) => `<td data-col="${escapeHtml(c.key)}">${escapeHtml(p[c.key] ?? "")}</td>`
      ).join("");
      return `<tr${rowAttr}>${cells}</tr>`;
    })
    .join("");

  return `
    <div class="game-subtable-wrap">
      <table class="game-subtable">
        <thead><tr>${headHtml}</tr></thead>
        <tbody>${bodyHtml}</tbody>
      </table>
    </div>`;
}

function getScoringSummaryForGame(data, gameId) {
  const games = Array.isArray(data?.coachesCorner?.games) ? data.coachesCorner.games : [];
  const target = String(gameId ?? "").trim();
  const match = games.find((g) => String(g?.game ?? "").trim() === target);
  return match && match.scoringSummary ? match.scoringSummary : null;
}

function getTabRows(data, tabKey) {
  if (!data) return [];
  if (tabKey === "gameDetails") {
    return buildGameDetailsRows(data);
  }
  if (tabKey === "summary") {
    return Array.isArray(data.summary) ? data.summary.filter(isValidSummaryRow) : [];
  }
  const list = data[tabKey];
  return Array.isArray(list) ? list : [];
}

function renderSummary(data) {
  if (!els.summaryCards) return;
  const kpis = data.kpis || {};
  const cards = [
    { label: "RECORD (W-L-T)", value: kpis.record ?? "-" },
    { label: "GOALS: FOR - AGAINST", value: kpis.goalsScoredAgainst ?? "-" },
    { label: "Total Power-Play Time", value: kpis.totalPowerPlayTime ?? "-" },
    { label: "POWER-PLAY GOALS FOR", value: kpis.powerPlayGoalsScored ?? "-" }
  ];

  els.summaryCards.innerHTML = cards
    .map(
      (c) => `
      <div class="card">
        <div class="card-label">${escapeHtml(c.label)}</div>
        <div class="card-value">${escapeHtml(c.value)}</div>
      </div>`
    )
    .join("");
}

function filterAndSortRows(rawRows, query) {
  const q = String(query ?? "").trim().toLowerCase();
  let rows = rawRows.filter((r) => {
    if (!q || !r || typeof r !== "object") return true;
    return Object.entries(r).some(([k, v]) => k !== "clipUrl" && String(v ?? "").toLowerCase().includes(q));
  });

  if (state.sortKey) {
    rows = [...rows].sort((a, b) =>
      state.activeTab === "playerSeasonTotals"
        ? compareSeasonTotalsRows(a, b, state.sortKey, state.sortAsc)
        : compareVals(a[state.sortKey], b[state.sortKey], state.sortAsc)
    );
  }
  return rows;
}

function buildSpecialTeamsMiniTable(title, rows, themeClass) {
  const list = Array.isArray(rows) ? rows : [];
  const bodyHtml = list.length
    ? list
        .map(
          (r) => `
          <tr>
            <td class="st-label-cell">${escapeHtml(r?.label ?? r?.metric ?? "")}</td>
            <td class="st-value-cell">${escapeHtml(r?.value ?? "")}</td>
          </tr>`
        )
        .join("")
    : `<tr><td colspan="2" class="st-empty-cell">No data available.</td></tr>`;

  return `
    <div class="special-teams-block ${themeClass}">
      <h3 class="special-teams-heading">${escapeHtml(title)}</h3>
      <table class="special-teams-mini-table ${themeClass}">
        <tbody>${bodyHtml}</tbody>
      </table>
    </div>`;
}

function renderSpecialTeamsView() {
  if (state.activeTab !== "specialTeams") {
    syncSpecialViewsVisibility();
    return;
  }

  const card = ensureSpecialTeamsCard();
  syncSpecialViewsVisibility();
  if (!card) return;

  const st = state.data?.specialTeams;
  let ppRows = [];
  let pkRows = [];

  if (st && typeof st === "object" && !Array.isArray(st)) {
    ppRows = Array.isArray(st.powerPlay) ? st.powerPlay : [];
    pkRows = Array.isArray(st.penaltyKill) ? st.penaltyKill : [];
  } else if (Array.isArray(st)) {
    ppRows = st.map((item) => ({
      label: item.label ?? item.metric ?? "",
      value: item.value ?? ""
    }));
  }

  card.innerHTML =
    buildSpecialTeamsMiniTable("TEAM POWER-PLAY STATS", ppRows, "goals-for-theme") +
    buildSpecialTeamsMiniTable("TEAM PENALTY KILL STATS", pkRows, "goals-against-theme");
}

function getColumnHeaderLabel(col, mobileLabelMap) {
  if (isMobileViewport() && mobileLabelMap && Object.prototype.hasOwnProperty.call(mobileLabelMap, col.key)) {
    return mobileLabelMap[col.key];
  }
  return col.label;
}

function buildScoringTableHtml({
  title,
  themeClass,
  tableAttr,
  filterKey,
  filterValue,
  cols,
  rawRows,
  rows,
  groupHeaderText,
  groupSpacerCols,
  groupSpanCols
}) {
  const iceBannerRow = groupHeaderText
    ? `<tr class="group-header-row">
         <th colspan="${groupSpacerCols}" class="group-spacer-th"></th>
         <th colspan="${groupSpanCols}" class="ice-group-th">${escapeHtml(groupHeaderText)}</th>
       </tr>`
    : "";

  const headHtml = cols
    .map((c) => {
      const label = getColumnHeaderLabel(c, MOBILE_SCORING_LABELS);
      const isSorted = state.sortKey === c.key;
      const arrow = isSorted ? (state.sortAsc ? "▲" : "▼") : "▼";
      const cls = isSorted ? ' class="sorted-col"' : "";
      const arrowStyle = isSorted ? "" : ' style="visibility: hidden;"';
      return `<th data-key="${escapeHtml(c.key)}" data-col="${escapeHtml(c.key)}"${cls}><span class="th-inner">${escapeHtml(label)}<span class="sort-arrow"${arrowStyle}>${arrow}</span></span></th>`;
    })
    .join("");

  const hasAnyClip = rawRows.some((r) => safeClipUrl(r && r.clipUrl));

  const bodyHtml = rows.length
    ? rows
        .map((r) => {
          const clipUrl = safeClipUrl(r && r.clipUrl);
          const cells = cols
            .map((c) => {
              const tdCls = state.sortKey === c.key ? ' class="sorted-col"' : "";
              let inner = c.key === "game" ? gameCellHtml(r.game) : escapeHtml(r[c.key] ?? "");
              if (c.key === "goalType" && hasAnyClip) {
                const btn = clipUrl
                  ? `<a class="scoring-clip-link" href="${escapeHtml(clipUrl)}" target="_blank" rel="noopener noreferrer" title="Watch goal clip" aria-label="Watch goal clip"><img class="cc-clip-img" src="./images/youtube-play-button.png" alt="" width="22" height="22" /></a>`
                  : `<span class="scoring-clip-spacer" aria-hidden="true"></span>`;
                inner = `<div class="scoring-goaltype"><span class="scoring-goaltype-text">${inner}</span>${btn}</div>`;
              }
              return `<td data-col="${escapeHtml(c.key)}"${tdCls}>${inner}</td>`;
            })
            .join("");
          const rowAttrs = clipUrl
            ? ` class="scoring-clip-row" data-clip-url="${escapeHtml(clipUrl)}" tabindex="0" title="Watch goal clip"`
            : "";
          return `<tr${rowAttrs}>${cells}</tr>`;
        })
        .join("")
    : `<tr><td colspan="${cols.length}">No matching rows.</td></tr>`;

  return `
    <section class="scoring-section ${themeClass}">
      <div class="scoring-section-bar">
        <h2 class="scoring-section-title">${escapeHtml(title)}</h2>
        <div class="scoring-section-controls">
          <input
            type="search"
            class="search-input scoring-filter-input"
            data-scoring-filter="${escapeHtml(filterKey)}"
            value="${escapeHtml(filterValue)}"
            placeholder="Filter ${escapeHtml(title.toLowerCase())}..."
            aria-label="Filter ${escapeHtml(title)}"
          />
          <div class="row-count">Showing ${rows.length} of ${rawRows.length} rows</div>
        </div>
      </div>
      <div class="table-wrap scoring-table-wrap">
        <table class="scoring-table ${themeClass}" ${tableAttr}>
          <thead>
            ${iceBannerRow}
            <tr>${headHtml}</tr>
          </thead>
          <tbody>${bodyHtml}</tbody>
        </table>
      </div>
    </section>`;
}

function captureScoringFocus() {
  const active = document.activeElement;
  if (!active || !active.matches || !active.matches("input.scoring-filter-input[data-scoring-filter]")) {
    return null;
  }
  return {
    filterKey: active.dataset.scoringFilter,
    selectionStart: active.selectionStart,
    selectionEnd: active.selectionEnd
  };
}

function restoreScoringFocus(focusInfo) {
  if (!focusInfo || !scoringContainer) return;
  const input = scoringContainer.querySelector(
    `input.scoring-filter-input[data-scoring-filter="${CSS.escape(focusInfo.filterKey)}"]`
  );
  if (!input) return;
  input.focus();
  if (typeof focusInfo.selectionStart === "number" && typeof focusInfo.selectionEnd === "number") {
    try {
      input.setSelectionRange(focusInfo.selectionStart, focusInfo.selectionEnd);
    } catch (_) {}
  }
}

function renderScoringView() {
  if (state.activeTab !== "scoring") {
    syncSpecialViewsVisibility();
    return;
  }

  const focusInfo = captureScoringFocus();
  const container = ensureScoringContainer();
  syncSpecialViewsVisibility();
  if (!container) return;

  const rawGoalsFor = Array.isArray(state.data?.goalsFor) ? state.data.goalsFor : [];
  const rawGoalsAgainst = Array.isArray(state.data?.goalsAgainst) ? state.data.goalsAgainst : [];

  const filteredGoalsFor = filterAndSortRows(rawGoalsFor, state.scoringSearch.goalsFor);
  const filteredGoalsAgainst = filterAndSortRows(rawGoalsAgainst, state.scoringSearch.goalsAgainst);

  container.innerHTML =
    buildScoringTableHtml({
      title: "Goals For",
      themeClass: "goals-for-theme",
      tableAttr: 'data-scoring-table="goalsFor"',
      filterKey: "goalsFor",
      filterValue: state.scoringSearch.goalsFor,
      cols: COLUMNS.goalsFor,
      rawRows: rawGoalsFor,
      rows: filteredGoalsFor,
      groupHeaderText: "Wolverines on the ice at the time of goal scored",
      groupSpacerCols: 6,
      groupSpanCols: 5
    }) +
    buildScoringTableHtml({
      title: "Goals Against",
      themeClass: "goals-against-theme",
      tableAttr: 'data-scoring-table="goalsAgainst"',
      filterKey: "goalsAgainst",
      filterValue: state.scoringSearch.goalsAgainst,
      cols: COLUMNS.goalsAgainst,
      rawRows: rawGoalsAgainst,
      rows: filteredGoalsAgainst,
      groupHeaderText: "Wolverines on the ice at the time of goal against",
      groupSpacerCols: 3,
      groupSpanCols: 5
    });

  restoreScoringFocus(focusInfo);
}

function buildGoalieSeasonTableHtml(cols, rows) {
  const headHtml = cols
    .map((c) => {
      const isSorted = state.sortKey === c.key;
      const arrow = isSorted ? (state.sortAsc ? "▲" : "▼") : "▼";
      const cls = isSorted ? ' class="sorted-col"' : "";
      const arrowStyle = isSorted ? "" : ' style="visibility: hidden;"';
      return `<th data-key="${escapeHtml(c.key)}" data-col="${escapeHtml(c.key)}"${cls}><span class="th-inner">${escapeHtml(c.label)}<span class="sort-arrow"${arrowStyle}>${arrow}</span></span></th>`;
    })
    .join("");

  const bodyHtml = rows.length
    ? rows
        .map((r) => {
          const cells = cols
            .map((c) => {
              const tdCls = state.sortKey === c.key ? ' class="sorted-col"' : "";
              return `<td data-col="${escapeHtml(c.key)}"${tdCls}>${escapeHtml(r[c.key] ?? "")}</td>`;
            })
            .join("");
          return `<tr>${cells}</tr>`;
        })
        .join("")
    : `<tr><td colspan="${cols.length}">No rows available.</td></tr>`;

  return `
    <section class="goalies-section goalies-season-section">
      <div class="goalies-section-bar">
        <h2 class="goalies-section-title">Season Totals</h2>
      </div>
      <div class="table-wrap goalies-season-table-wrap">
        <table class="goalies-season-table">
          <thead><tr>${headHtml}</tr></thead>
          <tbody>${bodyHtml}</tbody>
        </table>
      </div>
    </section>`;
}

function buildGoalieGameByGameTableHtml(cols, rawRows, rows) {
  const groupRowHtml = `
    <tr class="group-header-row">
      <th colspan="4" class="group-spacer-th"></th>
      <th colspan="3" class="ice-group-th">GOALIE #30</th>
      <th colspan="3" class="ice-group-th">GOALIE #33</th>
    </tr>`;

  const headHtml = cols
    .map((c) => {
      const label = getColumnHeaderLabel(c, MOBILE_GOALIE_GAME_LABELS);
      const isSorted = state.sortKey === c.key;
      const arrow = isSorted ? (state.sortAsc ? "▲" : "▼") : "▼";
      const cls = isSorted ? ' class="sorted-col"' : "";
      const arrowStyle = isSorted ? "" : ' style="visibility: hidden;"';
      const groupAttr = c.goalieGroup ? ` data-goalie-group="${escapeHtml(c.goalieGroup)}"` : "";
      return `<th data-key="${escapeHtml(c.key)}" data-col="${escapeHtml(c.key)}"${groupAttr}${cls}><span class="th-inner">${escapeHtml(label)}<span class="sort-arrow"${arrowStyle}>${arrow}</span></span></th>`;
    })
    .join("");

  const bodyHtml = rows.length
    ? rows
        .map((r) => {
          const rawResult = String(r?.result ?? r?.results ?? "").trim();
          const rawScore = String(r?.score ?? "").trim();

          const parsedFromResult = parseGameResultAndScore(rawResult);
          const parsedFromScore = parseGameResultAndScore(rawScore);

          const resultCode = (
            parsedFromResult.result ||
            parsedFromScore.result ||
            rawResult
          )
            .trim()
            .toUpperCase();

          const scoreText =
            parsedFromScore.score ||
            rawScore ||
            parsedFromResult.score ||
            "";

          const normalizedRow = {
            ...r,
            result: resultCode,
            score: scoreText
          };
          const rowAttr = resultCode ? ` data-result="${escapeHtml(resultCode)}"` : "";

          const cells = cols
            .map((c) => {
              const tdCls = state.sortKey === c.key ? ' class="sorted-col"' : "";
              const groupAttr = c.goalieGroup ? ` data-goalie-group="${escapeHtml(c.goalieGroup)}"` : "";
              return `<td data-col="${escapeHtml(c.key)}"${groupAttr}${tdCls}>${c.key === "game" ? gameCellHtml(normalizedRow.game) : escapeHtml(normalizedRow[c.key] ?? "")}</td>`;
            })
            .join("");
          return `<tr${rowAttr}>${cells}</tr>`;
        })
        .join("")
    : `<tr><td colspan="${cols.length}">No matching rows.</td></tr>`;

  return `
    <section class="goalies-section goalies-game-section">
      <div class="goalies-section-bar">
        <h2 class="goalies-section-title">Game by Game</h2>
        <div class="scoring-section-controls">
          <input
            type="search"
            class="search-input goalie-filter-input"
            value="${escapeHtml(state.goaliesSearch)}"
            placeholder="Filter game by game..."
            aria-label="Filter Game by Game"
          />
          <div class="row-count">Showing ${rows.length} of ${rawRows.length} rows</div>
        </div>
      </div>
      <div class="table-wrap goalies-game-table-wrap">
        <table class="goalies-game-table">
          <thead>
            ${groupRowHtml}
            <tr>${headHtml}</tr>
          </thead>
          <tbody>${bodyHtml}</tbody>
        </table>
      </div>
    </section>`;
}

function renderGoaliesView() {
  if (state.activeTab !== "goalies") {
    syncSpecialViewsVisibility();
    return;
  }

  const active = document.activeElement;
  const hadFilterFocus = Boolean(active && active.matches && active.matches("input.goalie-filter-input"));
  const selStart = hadFilterFocus ? active.selectionStart : null;
  const selEnd = hadFilterFocus ? active.selectionEnd : null;

  const container = ensureGoaliesContainer();
  syncSpecialViewsVisibility();
  if (!container) return;

  const seasonRows = Array.isArray(state.data?.goalieSeasonTotals)
    ? filterAndSortRows(state.data.goalieSeasonTotals, "")
    : [];
  const rawGameRows = Array.isArray(state.data?.goalieGameByGame) ? state.data.goalieGameByGame : [];
  const filteredGameRows = filterAndSortRows(rawGameRows, state.goaliesSearch);

  container.innerHTML =
    buildGoalieSeasonTableHtml(COLUMNS.goalieSeasonTotals, seasonRows) +
    buildGoalieGameByGameTableHtml(COLUMNS.goalieGameByGame, rawGameRows, filteredGameRows);

  if (hadFilterFocus) {
    const input = container.querySelector("input.goalie-filter-input");
    if (input) {
      input.focus();
      if (typeof selStart === "number" && typeof selEnd === "number") {
        try {
          input.setSelectionRange(selStart, selEnd);
        } catch (_) {}
      }
    }
  }
}

function renderBulletList(items) {
  const arr = Array.isArray(items) ? items : [];
  if (!arr.length) return `<p class="cc-empty">No notes recorded.</p>`;
  return `<ul class="cc-list">${arr.map((txt) => `<li>${escapeHtml(txt)}</li>`).join("")}</ul>`;
}

function renderCoachesCornerSectionTitle(titleText) {
  return `
    <div class="cc-section-title-wrap">
      <img src="/images/glass-of-milk.png" alt="" class="cc-title-icon cc-title-icon-left" aria-hidden="true" />
      <h2 class="cc-section-title">${escapeHtml(titleText)}</h2>
      <img src="/images/honey-pot.png" alt="" class="cc-title-icon cc-title-icon-right" aria-hidden="true" />
    </div>`;
}

function stripHash(v) {
  return String(v ?? "").replace(/#/g, "");
}

function wrapGoalClipLink(innerHtml, clipUrl) {
  const url = String(clipUrl || "");
  if (!url.startsWith("https://drive.google.com/")) return innerHtml;
  return `<a class="cc-goal-link" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" title="Watch goal clip" aria-label="Watch goal clip">${innerHtml}<img class="cc-clip-img" src="./images/youtube-play-button.png" alt="" width="22" height="22" /></a>`;
}

function renderGameScoringSummary(scoringSummary) {
  const gf = Array.isArray(scoringSummary?.goalsFor) ? scoringSummary.goalsFor : [];
  const ga = Array.isArray(scoringSummary?.goalsAgainst) ? scoringSummary.goalsAgainst : [];

  const gfHtml = gf.length
    ? `<ul class="cc-goal-list">${gf
        .map((g) => {
          const assists = Array.isArray(g.assists) && g.assists.length ? ` (${g.assists.map(stripHash).join(", ")})` : "";
          const onIce = Array.isArray(g.onIce) && g.onIce.length ? `On Ice: ${g.onIce.map(stripHash).join(", ")}` : "On Ice: -";
          const lineHtml = `
            <span class="cc-badge cc-badge-gf">${escapeHtml(g.goalType || "EV")}</span>
            <strong>${escapeHtml(stripHash(g.goal) || "Goal")}</strong>${escapeHtml(assists)}
            <span class="cc-on-ice">— ${escapeHtml(onIce)}</span>`;
          return `<li>${wrapGoalClipLink(lineHtml, g.clipUrl)}</li>`;
        })
        .join("")}</ul>`
    : `<p class="cc-empty">No goals for recorded.</p>`;

  const gaHtml = ga.length
    ? `<ul class="cc-goal-list">${ga
        .map((g) => {
          const onIce = Array.isArray(g.onIce) && g.onIce.length ? `On Ice: ${g.onIce.map(stripHash).join(", ")}` : "On Ice: -";
          const lineHtml = `
            <span class="cc-badge cc-badge-ga">${escapeHtml(g.goalType || "EV")}</span>
            <span class="cc-on-ice">${escapeHtml(onIce)}</span>`;
          return `<li>${wrapGoalClipLink(lineHtml, g.clipUrl)}</li>`;
        })
        .join("")}</ul>`
    : `<p class="cc-empty">No goals against recorded.</p>`;

  return `
    <div class="cc-scoring-summary">
      <h4 class="cc-sub-heading">Scoring Summary</h4>
      <div class="cc-scoring-grid">
        <div class="cc-scoring-col cc-gf-col">
          <div class="cc-scoring-col-title">Goals For (${gf.length})</div>
          ${gfHtml}
        </div>
        <div class="cc-scoring-col cc-ga-col">
          <div class="cc-scoring-col-title">Goals Against (${ga.length})</div>
          ${gaHtml}
        </div>
      </div>
    </div>`;
}

function renderCoachesCornerView() {
  if (state.activeTab !== "coachesCorner") {
    syncSpecialViewsVisibility();
    return;
  }

  const container = ensureCoachesCornerContainer();
  syncSpecialViewsVisibility();
  if (!container) return;

  const cc = state.data?.coachesCorner || {};
  const season = cc.seasonAnalysis || {};
  const allGames = Array.isArray(cc.games) ? cc.games : [];

  const seasonHtml = `
    <section class="cc-season-panel">
      <div class="cc-panel-header">
        ${renderCoachesCornerSectionTitle("Season Analysis")}
      </div>
      <div class="cc-two-col">
        <div class="cc-box cc-highlights-box">
          <h3 class="cc-box-heading cc-heading-pos">Key Highlights</h3>
          ${renderBulletList(season.keyHighlights)}
        </div>
        <div class="cc-box cc-improvements-box">
          <h3 class="cc-box-heading cc-heading-focus">Points of Improvement</h3>
          ${renderBulletList(season.pointsOfImprovement)}
        </div>
      </div>
    </section>`;

  const gamesHtml = allGames.length
    ? allGames
        .map((g) => {
          const resUpper = String(g.result || "").trim().toUpperCase();
          const resCls =
            resUpper === "WIN"
              ? "cc-res-win"
              : resUpper === "LOSS"
              ? "cc-res-loss"
              : resUpper === "TIE"
              ? "cc-res-tie"
              : "";
          return `
          <article class="cc-game-card">
            <div class="cc-game-card-header">
              <div class="cc-game-title">
                <span class="cc-game-num">Game ${escapeHtml(g.game)}</span>
                <span class="cc-game-vs">vs ${escapeHtml(g.opponent)}</span>
                ${teamLogoSrc(g.opponent) ? teamLogoHtml(g.opponent) : ""}
              </div>
              <div class="cc-game-meta">
                <span class="cc-game-result ${resCls}">${escapeHtml(g.result || "")}</span>
                <span class="cc-game-score">${escapeHtml(g.score || "")}</span>
              </div>
            </div>
            ${renderGameScoringSummary(g.scoringSummary)}
            <div class="cc-two-col cc-game-sections">
              <div class="cc-box cc-takeaways-box">
                <h4 class="cc-box-heading cc-heading-takeaways">Key Points &amp; Coaching Takeaways</h4>
                ${renderBulletList(g.keyPointsAndTakeaways)}
              </div>
              <div class="cc-box cc-practice-box">
                <h4 class="cc-box-heading cc-heading-practice">Practice &amp; Tactical Focus</h4>
                ${renderBulletList(g.practiceAndTacticalFocus)}
              </div>
            </div>
          </article>`;
        })
        .join("")
    : `<p class="cc-empty">No game analyses available.</p>`;

  container.innerHTML = `
    ${seasonHtml}
    <section class="cc-games-panel">
      <div class="cc-games-bar">
        ${renderCoachesCornerSectionTitle("Game-by-Game Analysis")}
      </div>
      <div class="cc-games-list">${gamesHtml}</div>
    </section>`;
}

function renderTable() {
  if (!state.data || !els.tableHead || !els.tableBody) return;

  if (isMobileViewport() && MOBILE_CARD_TABS.includes(state.activeTab)) {
    renderGameCardsView();
    return;
  }

  if (state.activeTab === "scoring") {
    renderScoringView();
    return;
  }

  if (state.activeTab === "specialTeams") {
    renderSpecialTeamsView();
    return;
  }

  if (state.activeTab === "goalies") {
    renderGoaliesView();
    return;
  }

  if (state.activeTab === "coachesCorner") {
    renderCoachesCornerView();
    return;
  }


  syncSpecialViewsVisibility();
  syncSearchPlaceholder();

  const q = (els.searchInput ? els.searchInput.value : state.search).trim().toLowerCase();
  const cols = COLUMNS[state.activeTab] || [];
  const raw = getTabRows(state.data, state.activeTab);

  const tableEl = els.tableHead.closest("table");
  if (tableEl) {
    tableEl.dataset.tab = state.activeTab;
    tableEl.classList.toggle("is-sorted", Boolean(state.sortKey));
  }

  const rows = filterAndSortRows(raw, q);

  els.tableHead.innerHTML = `
    <tr>
      ${cols
        .map((c) => {
          if (c.spacer) {
            return `<th data-col="${escapeHtml(c.key)}" data-spacer="true"><span class="th-inner"></span></th>`;
          }
          const isSorted = state.sortKey === c.key;
          const arrow = isSorted ? (state.sortAsc ? "▲" : "▼") : "▼";
          const cls = isSorted ? ' class="sorted-col"' : "";
          const arrowStyle = isSorted ? "" : ' style="visibility: hidden;"';
          return `<th data-key="${escapeHtml(c.key)}" data-col="${escapeHtml(c.key)}"${cls}><span class="th-inner">${escapeHtml(c.label)}<span class="sort-arrow"${arrowStyle}>${arrow}</span></span></th>`;
        })
        .join("")}
    </tr>`;

  els.tableBody.innerHTML = rows.length
    ? rows
        .map((r) => {
          const isGameTab = state.activeTab === "gameDetails";
          const gameId = isGameTab ? String(r.game ?? "").trim() : "";
          const resultCode = isGameTab ? String(r.result ?? "").trim().toUpperCase() : "";
          const isExpanded = isGameTab && state.expandedGames.has(gameId);

          const playerNum =
            state.activeTab === "playerSeasonTotals" && r && r.player != null
              ? String(r.player).trim().replace(/^#/, "")
              : "";
          const rowClasses = [
            isGameTab ? "game-row" : "",
            isExpanded ? "is-open" : ""
          ]
            .filter(Boolean)
            .join(" ");
          const rowAttr = [
            playerNum ? ` data-player="${escapeHtml(playerNum)}"` : "",
            isGameTab
              ? ` data-game="${escapeHtml(gameId)}" data-result="${escapeHtml(resultCode)}" aria-expanded="${String(isExpanded)}"`
              : "",
            rowClasses ? ` class="${rowClasses}"` : ""
          ].join("");

          const mainRowHtml = `
          <tr${rowAttr}>
            ${cols
              .map((c) => {
                if (c.spacer) {
                  return `<td data-col="${escapeHtml(c.key)}" data-spacer="true"></td>`;
                }
                const tdCls = state.sortKey === c.key ? ' class="sorted-col"' : "";
                const outcome =
                  state.activeTab === "summary" ? getSummaryCellOutcome(c.key, r) : "";
                const outcomeAttr = outcome
                  ? ` data-outcome="${escapeHtml(outcome)}"`
                  : "";
                const indicator =
                  isGameTab && c.key === "game"
                    ? `<span class="expand-indicator expand-indicator-${scopeOfGame(r.game) || "regular"}">${isExpanded ? "▲" : "▼"}</span>`
                    : "";
                return `<td data-col="${escapeHtml(c.key)}"${outcomeAttr}${tdCls}>${indicator}${c.key === "game" ? gameCellHtml(r.game) : escapeHtml(r[c.key] ?? "")}</td>`;
              })
              .join("")}
          </tr>`;

          if (!isGameTab) return mainRowHtml;

          const playerRows = getGamePlayerRows(state.data, gameId);
          const gameScoring = getScoringSummaryForGame(state.data, gameId);
          const scoringSummaryHtml = gameScoring ? renderGameScoringSummary(gameScoring) : "";
          return `${mainRowHtml}
          <tr class="game-expand-row${isExpanded ? " is-open" : ""}" data-game-drawer="${escapeHtml(gameId)}">
            <td colspan="${cols.length}" class="game-expand-cell">
              <div class="game-drawer">
                <div class="game-drawer-inner">
                  <div class="game-drawer-content">
                    <div class="game-drawer-header">
                      <span class="game-drawer-title">${renderGameDrawerTitle(gameId, r.vs)}</span>
                    </div>
                    ${renderGameSubtable(playerRows, gameId)}
                    ${scoringSummaryHtml}
                  </div>
                </div>
              </div>
            </td>
          </tr>`;
        })
        .join("")
    : `<tr><td colspan="${cols.length}">No matching rows.</td></tr>`;

  if (els.rowCount) {
    els.rowCount.textContent = `Showing ${rows.length} of ${raw.length} rows`;
  }
}

function handleSortHeaderClick(e) {
  const th = e.target.closest("th[data-key]");
  if (!th) return;
  const key = th.dataset.key;
  if (state.sortKey === key) {
    state.sortAsc = !state.sortAsc;
  } else {
    state.sortKey = key;
    state.sortAsc = state.activeTab === "playerSeasonTotals" ? false : true;
  }
  renderTable();
}

function applyUnlockedData(data) {
  state.rawData = data;
  state.gameLabels = buildGameLabels(Array.isArray(data.games) ? data.games : []);
  try {
    state.data = resolveDataForToggles(data, state.toggles);
  } catch (err) {
    showError(err.message);
    return;
  }

  if (els.title) {
    els.title.textContent = `${data.meta?.team || "Wolverines"} Stats`;
  }
  if (data.meta?.subtitle && els.subtitle) {
    els.subtitle.textContent = data.meta.subtitle;
  }
  syncScopeSwitchUi();
  renderSummary(state.data);
  renderTable();
}

async function load() {
  clearError();
  syncScopeSwitchUi();

  if (window.location.protocol === "file:") {
    showError(
      "Opened via file:// — browsers block fetch() on local files. Run `python -m http.server 8000` in C:\\wolverines2013 and open http://localhost:8000"
    );
    return;
  }

  try {
    const res = await fetch(`${DATA_URL}?t=${Date.now()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status} loading ${DATA_URL}`);
    const rawData = await res.json();

    if (rawData && rawData.encrypted === true) {
      const savedCode = getSavedAccessCode();
      if (savedCode) {
        try {
          const unlocked = await decryptEnvelope(rawData, savedCode);
          removeAccessGate();
          applyUnlockedData(unlocked);
          return;
        } catch (_) {
          clearSavedAccessCode();
        }
      }

      promptForAccessCode(rawData, async (unlockedData) => {
        applyUnlockedData(unlockedData);
      });
      return;
    }

    removeAccessGate();
    applyUnlockedData(rawData);
  } catch (err) {
    removeAccessGate();
    showError(`Could not load data.json: ${err.message}`);
  }
}

els.scopeSwitches.forEach((btn) => {
  btn.addEventListener("click", () => {
    handleScopeSwitchClick(btn.dataset.scope);
  });
});

els.tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    state.activeTab = btn.dataset.tab;
    state.sortKey = null;
    state.sortAsc = true;
    els.tabButtons.forEach((b) => {
      const active = b === btn;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", String(active));
    });
    syncSpecialViewsVisibility();
    renderTable();
    syncMenuState();
    syncScopeLegend();
  });
});

const menuBtn = document.getElementById("menu-btn");
const menuPanel = document.getElementById("menu-panel");
const menuBackdrop = document.getElementById("menu-backdrop");
const viewTitleEl = document.getElementById("view-title");
const menuItems = menuPanel ? Array.from(menuPanel.querySelectorAll(".menu-item")) : [];

function syncMenuState() {
  menuItems.forEach((it) => it.classList.toggle("active", it.dataset.tab === state.activeTab));
  const activeBtn = els.tabButtons.find((b) => b.dataset.tab === state.activeTab);
  const item = menuItems.find((it) => it.dataset.tab === state.activeTab);
  if (viewTitleEl && item) viewTitleEl.textContent = item.textContent.trim();
  syncTabbar();
  void activeBtn;
}

function setMenuOpen(open) {
  if (!menuPanel || !menuBtn) return;
  menuPanel.hidden = !open;
  if (menuBackdrop) menuBackdrop.hidden = !open;
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.classList.toggle("is-open", open);
}

if (menuBtn && menuPanel) {
  menuBtn.addEventListener("click", () => setMenuOpen(menuPanel.hidden));
  if (menuBackdrop) menuBackdrop.addEventListener("click", () => setMenuOpen(false));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setMenuOpen(false);
  });
  menuItems.forEach((it) => {
    it.addEventListener("click", () => {
      const btn = els.tabButtons.find((b) => b.dataset.tab === it.dataset.tab);
      if (btn) btn.click();
      setMenuOpen(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });
  window.addEventListener("resize", () => {
    if (!isMobileViewport()) setMenuOpen(false);
  });
}

if (els.tableHead) {
  els.tableHead.addEventListener("click", handleSortHeaderClick);
}

document.addEventListener("click", (e) => {
  const inScoring = state.activeTab === "scoring" && scoringContainer && scoringContainer.contains(e.target);
  const inGoalies = state.activeTab === "goalies" && goaliesContainer && goaliesContainer.contains(e.target);
  if (!inScoring && !inGoalies) return;
  handleSortHeaderClick(e);
});

document.addEventListener("input", (e) => {
  const target = e.target;
  if (!target || !target.matches) return;

  if (state.activeTab === "scoring" && target.matches("input.scoring-filter-input[data-scoring-filter]")) {
    const filterKey = target.dataset.scoringFilter;
    if (filterKey === "goalsFor" || filterKey === "goalsAgainst") {
      state.scoringSearch[filterKey] = target.value;
      renderScoringView();
    }
    return;
  }

  if (state.activeTab === "goalies" && target.matches("input.goalie-filter-input")) {
    state.goaliesSearch = target.value;
    renderGoaliesView();
  }
});

if (els.tableBody) {
  els.tableBody.addEventListener("click", (e) => {
    if (state.activeTab !== "gameDetails") return;
    const gameRow = e.target.closest("tr.game-row[data-game]");
    if (!gameRow) return;
    const gameId = gameRow.dataset.game;
    if (!gameId) return;

    const nowOpen = !state.expandedGames.has(gameId);
    if (nowOpen) state.expandedGames.add(gameId);
    else state.expandedGames.delete(gameId);

    gameRow.classList.toggle("is-open", nowOpen);
    gameRow.setAttribute("aria-expanded", String(nowOpen));
    const indicator = gameRow.querySelector(".expand-indicator");
    if (indicator) indicator.textContent = nowOpen ? "▲" : "▼";

    const expandRow = els.tableBody.querySelector(
      `tr.game-expand-row[data-game-drawer="${CSS.escape(gameId)}"]`
    );
    if (expandRow) {
      expandRow.classList.toggle("is-open", nowOpen);
    }
  });
}

if (els.tableBody) {
  els.tableBody.addEventListener("click", (e) => {
    if (state.activeTab !== "gameDetails") return;
    const th = e.target.closest("table.game-subtable th[data-sort-key]");
    if (!th) return;
    const drawerRow = th.closest("tr.game-expand-row[data-game-drawer]");
    if (!drawerRow) return;

    const gameId = drawerRow.dataset.gameDrawer;
    const key = th.dataset.sortKey;
    const cur = state.gameSubSort.get(gameId);
    if (cur && cur.key === key) {
      state.gameSubSort.set(gameId, { key, asc: !cur.asc });
    } else {
      state.gameSubSort.set(gameId, { key, asc: key === "player" });
    }

    const oldWrap = drawerRow.querySelector(".game-subtable-wrap");
    const scrollLeft = oldWrap ? oldWrap.scrollLeft : 0;
    const html = renderGameSubtable(getGamePlayerRows(state.data, gameId), gameId);
    if (oldWrap) oldWrap.outerHTML = html;
    const newWrap = drawerRow.querySelector(".game-subtable-wrap");
    if (newWrap) newWrap.scrollLeft = scrollLeft;
  });
}

if (els.searchInput) {
  els.searchInput.addEventListener("input", (e) => {
    state.search = e.target.value;
    renderTable();
  });
}

window.addEventListener("resize", () => {
  if (!state.data) return;
  syncSpecialViewsVisibility();
  renderTable();
});

/* ==========================================================================
   Mobile "scroll sideways" hints: edge fade + chevron on any wide table that has more
   columns off-screen, and a one-time nudge the first time each view appears.
   ========================================================================== */
const SCROLLER_SELECTOR = ".table-wrap, .game-subtable-wrap";
const nudgedViews = new Set();
let scrollHintTimer = null;

function updateScrollHint(sc) {
  const max = sc.scrollWidth - sc.clientWidth;
  const canScroll = max > 8 && sc.offsetHeight > 12;
  const more = { right: canScroll && sc.scrollLeft < max - 4, left: canScroll && sc.scrollLeft > 4 };
  sc.classList.toggle("has-more-right", more.right);
  sc.classList.toggle("has-more-left", more.left);
  for (const side of ["left", "right"]) {
    const chev = sc._scrollChevrons && sc._scrollChevrons[side];
    if (!chev) continue;
    chev.classList.toggle("is-visible", more[side]);
    chev.hidden = !more[side];
    if (more[side]) positionScrollChevron(sc, side);
  }
}

// Width of the pinned first column, so the left arrow can sit just after it and never cover it.
function frozenColumnWidth(sc) {
  const cell = sc.querySelector("tbody tr:not(.game-expand-row) td") || sc.querySelector("thead th");
  return cell ? Math.round(cell.getBoundingClientRect().width) : 0;
}

// Keep each arrow vertically centred on the part of the table that is actually on screen.
function positionScrollChevron(sc, side) {
  const chev = sc._scrollChevrons && sc._scrollChevrons[side];
  const parent = sc.parentElement;
  if (!chev || !parent) return;
  const r = sc.getBoundingClientRect();
  const visTop = Math.max(r.top, 0);
  const visBottom = Math.min(r.bottom, window.innerHeight);
  const center = visBottom > visTop ? (visTop + visBottom) / 2 : r.top + r.height / 2;
  const pr = parent.getBoundingClientRect();
  chev.style.top = `${center - pr.top - chev.offsetHeight / 2}px`;
  chev.style.left = side === "right"
    ? `${sc.offsetLeft + sc.offsetWidth - chev.offsetWidth - 8}px`
    : `${sc.offsetLeft + frozenColumnWidth(sc) + 8}px`;
}

function nudgeScroller(sc) {
  const key = state.activeTab + ":" + (sc.className || "");
  if (nudgedViews.has(key)) return;
  const max = sc.scrollWidth - sc.clientWidth;
  if (max < 24 || sc.offsetHeight < 40 || sc.scrollLeft > 0) return;
  nudgedViews.add(key);
  const dist = Math.min(48, max);
  const start = performance.now();
  const dur = 1100;
  const step = (now) => {
    const t = Math.min((now - start) / dur, 1);
    const wave = Math.sin(Math.PI * t); // 0 -> 1 -> 0 (slides right, then springs back)
    sc.scrollLeft = dist * wave * wave;
    if (t < 1 && sc.scrollLeft <= dist + 1) requestAnimationFrame(step);
    else sc.scrollLeft = 0;
  };
  setTimeout(() => requestAnimationFrame(step), 500);
}

function enhanceScrollers() {
  const mobile = isMobileViewport();
  document.querySelectorAll(SCROLLER_SELECTOR).forEach((sc) => {
    if (!sc._scrollHintReady) {
      sc._scrollHintReady = true;
      const parent = sc.parentElement;
      if (parent && getComputedStyle(parent).position === "static") parent.style.position = "relative";
      sc._scrollChevrons = {};
      for (const side of ["left", "right"]) {
        const chev = document.createElement("span");
        chev.className = `scroll-chevron scroll-chevron-${side}`;
        chev.setAttribute("aria-hidden", "true");
        chev.hidden = true;
        chev.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="${side === "right" ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7"}" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
        parent.appendChild(chev);
        sc._scrollChevrons[side] = chev;
      }
      sc.addEventListener("scroll", () => updateScrollHint(sc), { passive: true });
    }
    if (!mobile) {
      sc.classList.remove("has-more-right", "has-more-left");
      if (sc._scrollChevrons) Object.values(sc._scrollChevrons).forEach((c) => { c.classList.remove("is-visible"); c.hidden = true; });
      return;
    }
    updateScrollHint(sc);
    nudgeScroller(sc);
  });
}

function scheduleScrollHints(delay = 60) {
  clearTimeout(scrollHintTimer);
  scrollHintTimer = setTimeout(enhanceScrollers, delay);
}

new MutationObserver(() => scheduleScrollHints()).observe(document.body, { childList: true, subtree: true });
window.addEventListener("resize", () => scheduleScrollHints(150));
let chevronRaf = 0;
window.addEventListener("scroll", () => {
  if (chevronRaf) return;
  chevronRaf = requestAnimationFrame(() => {
    chevronRaf = 0;
    document.querySelectorAll(SCROLLER_SELECTOR).forEach((s) => {
      if (!s._scrollChevrons) return;
      for (const side of ["left", "right"]) {
        if (s._scrollChevrons[side].classList.contains("is-visible")) positionScrollChevron(s, side);
      }
    });
  });
}, { passive: true });
document.addEventListener("click", (e) => {
  if (e.target.closest && e.target.closest("tr.game-row")) scheduleScrollHints(340);
});


/* ==========================================================================
   App-style layer (mobile first): bottom tab bar, filter chips, game cards,
   game sheet (Goals / Players / Notes), in-site goal clip player, player profiles.
   ========================================================================== */
const DEFENCE_NUMBERS = ["9", "16", "26", "50", "73", "91"];
const layerStack = [];

const ICONS = {
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  play: '<img class="yt-play" src="./images/youtube-play-button.png" alt="" aria-hidden="true" />',
  prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};

function teamName() {
  return state.rawData?.meta?.team || "Wolverines";
}

function cleanNum(v) {
  return String(v ?? "").replace(/#/g, "").trim();
}

function titleCase(v) {
  const s = String(v ?? "").trim();
  if (s.length <= 3) return s.toUpperCase();
  return s.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
}

function plural(n, word) {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

function goalTypeAbbr(t) {
  const s = String(t || "").toLowerCase().replace(/[^a-z]/g, "");
  if (s.startsWith("pow") || s === "pp") return "PP";
  if (s.startsWith("short") || s === "sh") return "SH";
  if (s.startsWith("empty") || s === "en") return "EN";
  if (s.startsWith("penalty") || s === "ps") return "PS";
  return "EV";
}

// Google Drive "view" link -> embeddable player link.
function drivePreviewUrl(url) {
  const u = safeClipUrl(url);
  const m = u.match(/\/d\/([\w-]+)/) || u.match(/[?&]id=([\w-]+)/);
  return m ? `https://drive.google.com/file/d/${m[1]}/preview` : "";
}

function scoreParts(score) {
  const n = String(score || "").match(/\d+/g) || [];
  return n.length >= 2 ? [n[0], n[1]] : ["-", "-"];
}

function bigLogoHtml(name, size = "", noFallback = false) {
  const src = teamLogoSrc(name);
  if (noFallback) {
    return src ? `<img class="app-logo ${size}" src="${src}" alt="" onerror="this.remove()" />` : "";
  }
  const initials = String(name || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase() || "?";
  return src
    ? `<img class="app-logo ${size}" src="${src}" alt="" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'app-logo app-logo-fallback ${size}',textContent:'${initials}'}))" />`
    : `<span class="app-logo app-logo-fallback ${size}">${initials}</span>`;
}

/* ---- Layers (sheets and the clip player) with phone back-button support ---- */
function pushLayer(el, onClose) {
  layerStack.push({ el, onClose });
  document.documentElement.classList.add("layer-open");
  try {
    history.pushState({ appLayer: layerStack.length }, "");
  } catch (_) {}
}

function popLayer() {
  const top = layerStack.pop();
  if (top && top.onClose) top.onClose();
  if (!layerStack.length) document.documentElement.classList.remove("layer-open");
}

function requestCloseTop() {
  if (!layerStack.length) return;
  if (history.state && history.state.appLayer) history.back();
  else popLayer();
}

function isTopLayer(el) {
  return layerStack.length > 0 && layerStack[layerStack.length - 1].el === el;
}

window.addEventListener("popstate", () => {
  if (layerStack.length) popLayer();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && layerStack.length) requestCloseTop();
});

function enableSwipeDown(handle, panel, onClose) {
  let y0 = null;
  let dy = 0;
  handle.addEventListener("touchstart", (e) => {
    y0 = e.touches[0].clientY;
    dy = 0;
    panel.style.transition = "none";
  }, { passive: true });
  handle.addEventListener("touchmove", (e) => {
    if (y0 == null) return;
    dy = Math.max(0, e.touches[0].clientY - y0);
    panel.style.transform = `translateY(${dy}px)`;
  }, { passive: true });
  handle.addEventListener("touchend", () => {
    panel.style.transition = "";
    panel.style.transform = "";
    if (dy > 90) onClose();
    y0 = null;
  });
}

// Bottom sheet (full-height card on phones, centred dialog on desktop).
function openSheet({ title, body, onSeg }) {
  const layer = document.createElement("div");
  layer.className = "app-sheet-layer";
  layer.innerHTML = `
    <div class="app-sheet-backdrop"></div>
    <section class="app-sheet" role="dialog" aria-modal="true">
      <header class="app-sheet-head">
        <span class="app-sheet-handle" aria-hidden="true"></span>
        <div class="app-sheet-title">${title}</div>
        <button type="button" class="app-sheet-close" aria-label="Close">${ICONS.x}</button>
      </header>
      <div class="app-sheet-body">${body}</div>
    </section>`;
  document.body.appendChild(layer);
  const close = () => requestCloseTop();
  layer.querySelector(".app-sheet-backdrop").addEventListener("click", close);
  layer.querySelector(".app-sheet-close").addEventListener("click", close);
  enableSwipeDown(layer.querySelector(".app-sheet-head"), layer.querySelector(".app-sheet"), close);

  layer.addEventListener("click", (e) => {
    const segBtn = e.target.closest(".app-seg-btn");
    if (segBtn) {
      const seg = segBtn.closest(".app-seg");
      seg.querySelectorAll(".app-seg-btn").forEach((b) => b.classList.toggle("is-active", b === segBtn));
      if (onSeg) onSeg(seg.dataset.seg, segBtn.dataset.segKey, layer);
      return;
    }
    if (e.target.closest(".play-all")) {
      openClipViewer(layer._clips || [], 0);
      return;
    }
    const clipEl = e.target.closest("[data-clip-idx]");
    if (clipEl) openClipViewer(layer._clips || [], Number(clipEl.dataset.clipIdx));
  });

  pushLayer(layer, () => {
    layer.classList.remove("is-open");
    setTimeout(() => layer.remove(), 300);
  });
  requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add("is-open")));
  return layer;
}

function segmentedHtml(name, items, active) {
  return `<div class="app-seg" role="tablist" data-seg="${name}">${items
    .map(([k, label]) => `<button type="button" role="tab" class="app-seg-btn${k === active ? " is-active" : ""}" data-seg-key="${k}">${label}</button>`)
    .join("")}</div>`;
}

/* ---- Goals ---- */
function goalItemFromRow(r, side) {
  // Goal number within this game for this side (the Nth GoalsFor / GoalsAgainst row of the game).
  const sameGame = ((side === "for" ? state.data?.goalsFor : state.data?.goalsAgainst) || []).filter((x) => x.game === r.game);
  const goalNo = sameGame.indexOf(r) + 1 || null;
  const byNum = (a, b) => (Number(a) || 999) - (Number(b) || 999) || a.localeCompare(b);
  const fwd = ["forward1", "forward2", "forward3"].map((k) => cleanNum(r[k])).filter(Boolean).sort(byNum);
  const def = ["defence1", "defence2"].map((k) => cleanNum(r[k])).filter(Boolean).sort(byNum);
  const onIce = [...fwd, ...def];
  return {
    side,
    game: r.game,
    opp: r.opponent || "",
    type: goalTypeAbbr(r.goalType),
    typeFull: r.goalType || "",
    scorer: side === "for" ? cleanNum(r.goal) : "",
    assists: side === "for" ? [r.assist1, r.assist2].map(cleanNum).filter(Boolean) : [],
    onIce,
    goalNo,
    onIceF: fwd,
    onIceD: def,
    clipUrl: safeClipUrl(r.clipUrl)
  };
}

function gameGoalItems(gameId) {
  const f = (state.data?.goalsFor || []).filter((r) => r.game === gameId).map((r) => goalItemFromRow(r, "for"));
  const a = (state.data?.goalsAgainst || []).filter((r) => r.game === gameId).map((r) => goalItemFromRow(r, "against"));
  return { f, a };
}

function goalWho(g) {
  return g.side === "for" ? (g.scorer ? `#${g.scorer}` : "Goal") : `${titleCase(g.opp)} goal`;
}

function goalAssists(g) {
  if (g.side !== "for") return "Against";
  return g.assists.length ? `Assists: ${g.assists.map((n) => `#${n}`).join(", ")}` : "Unassisted";
}

const GOAL_TYPE_LONG = {
  PP: "Power-<br>Play",
  EV: "Even-<br>Strength",
  SH: "Short-<br>Handed",
  EN: "Empty-<br>Net",
  PS: "Penalty-<br>Shot"
};

function goalCardHtml(g, clipIdx, opts = {}) {
  const hasClip = clipIdx >= 0;
  const meta = opts.showGame
    ? `<div class="goal-meta">${escapeHtml(displayGameId(g.game))} · vs ${escapeHtml(titleCase(g.opp))}${opts.role ? ` · <b>${escapeHtml(opts.role(g))}</b>` : ""}</div>`
    : "";
  // On ice: forwards (F, F, F) then defence (D, D), each in number order.
  // Everyone on the ice gets a grey pill; players who got an assist get a pink pill.
  const assisters = new Set(g.assists);
  const chip = (n) => `<span class="ice-chip${assisters.has(n) ? " is-assist" : ""}">${escapeHtml(n)}</span>`;
  const chips = g.onIce.length
    ? `<div class="goal-ice${opts.circleAssists ? " circle-assists" : ""}">${g.onIceF.map((n) => chip(n, false)).join("")}${
        g.onIceF.length && g.onIceD.length ? '<span class="ice-sep" aria-hidden="true"></span>' : ""
      }${g.onIceD.map((n) => chip(n, true)).join("")}</div>`
    : "";
  const play = hasClip
    ? `<span class="goal-play" aria-hidden="true">${ICONS.play}</span>`
    : `<span class="goal-noclip">No clip</span>`;
  return `
    <div class="goal-card goal-${g.side}${hasClip ? " has-clip" : ""}"${hasClip ? ` data-clip-idx="${clipIdx}" role="button" tabindex="0" aria-label="Play goal clip"` : ""}>
      <span class="goal-badge badge-${g.type.toLowerCase()}${opts.longType ? " is-long" : ""}" title="${escapeHtml(g.typeFull)}">${opts.longType ? GOAL_TYPE_LONG[g.type] || g.type : g.type}</span>
      <div class="goal-info">
        <div class="goal-who">${escapeHtml(goalWho(g))}</div>
        <div class="goal-ast">${escapeHtml(goalAssists(g))}</div>
        ${meta}${chips}
      </div>
      ${play}
    </div>`;
}

function playAllHtml(clips) {
  return clips.length
    ? `<button type="button" class="play-all">${ICONS.play}<span>Play all ${plural(clips.length, "clip")}</span></button>`
    : "";
}

/* ---- Game cards (mobile Game Details) ---- */
function ensureGameCardsContainer() {
  if (gameCardsContainer) return gameCardsContainer;
  const tableWrap = els.tableBody ? els.tableBody.closest(".table-wrap") : null;
  if (!tableWrap || !tableWrap.parentNode) return null;
  gameCardsContainer = document.createElement("div");
  gameCardsContainer.id = "game-cards";
  gameCardsContainer.className = "game-cards hidden";
  tableWrap.parentNode.insertBefore(gameCardsContainer, tableWrap.nextSibling);
  gameCardsContainer.addEventListener("click", (e) => {
    const c = gameCardsContainer;
    const segBtn = e.target.closest(".app-seg-btn, .chip-btn");
    if (segBtn) {
      const group = segBtn.closest("[data-seg]");
      const key = group.dataset.seg;
      if (key === "scoringSide") state.mobileScoringSide = segBtn.dataset.segKey;
      if (key === "goalieFilter") state.mobileGoalie = segBtn.dataset.segKey;
      renderGameCardsView();
      return;
    }
    if (e.target.closest(".play-all")) {
      openClipViewer(c._clips || [], 0);
      return;
    }
    const clipEl = e.target.closest("[data-clip-idx]");
    if (clipEl) {
      openClipViewer(c._clips || [], Number(clipEl.dataset.clipIdx));
      return;
    }
    const card = e.target.closest("[data-open-game]");
    if (card) openGameSheet(card.dataset.openGame);
  });
  return gameCardsContainer;
}

function resultChipHtml(res) {
  const r = String(res || "").toUpperCase();
  return `<span class="res-chip res-${r.toLowerCase() || "none"}">${escapeHtml(r || "-")}</span>`;
}

function renderGameCardsView() {
  const c = ensureGameCardsContainer();
  syncSpecialViewsVisibility();
  if (!c) return;
  c._clips = [];
  c.dataset.view = state.activeTab;
  if (state.activeTab === "summary") return renderSummaryCards(c);
  if (state.activeTab === "scoring") return renderScoringCards(c);
  if (state.activeTab === "goalies") return renderGoalieCards(c);
  const rows = buildGameDetailsRows(state.data).slice().reverse(); // newest first
  if (!rows.length) {
    c.innerHTML = `<p class="app-empty">No games played yet.</p>`;
    return;
  }
  c.innerHTML = rows
    .map((r) => {
      const [us, them] = scoreParts(r.score);
      const { f, a } = gameGoalItems(r.game);
      const clips = [...f, ...a].filter((g) => g.clipUrl).length;
      return `
      <button type="button" class="gcard" data-game="${escapeHtml(r.game)}" data-open-game="${escapeHtml(r.game)}" aria-label="Game ${escapeHtml(displayGameId(r.game))} versus ${escapeHtml(r.vs)}, ${escapeHtml(r.result)} ${escapeHtml(r.score)}">
        <div class="gcard-top"><span class="gcard-id">${gameCellHtml(r.game)}</span>${resultChipHtml(r.result)}</div>
        <div class="gcard-main">
          <div class="gcard-team">${bigLogoHtml(teamName())}<span>${escapeHtml(teamName())}</span></div>
          <div class="gcard-score"><b>${us}</b><i>–</i><b>${them}</b></div>
          <div class="gcard-team">${bigLogoHtml(r.vs)}<span>${escapeHtml(titleCase(r.vs))}</span></div>
        </div>
        <div class="gcard-foot">
          ${clips ? `<span class="gcard-clips">${ICONS.play}${plural(clips, "goal clip")}</span>` : `<span>No goal clips</span>`}
          <span class="gcard-chev">${ICONS.next}</span>
        </div>
      </button>`;
    })
    .join("");
}


/* ---- Mobile card views: Summary, Scoring, Goalies ---- */
function pairNums(v) {
  const n = String(v ?? "").match(/\d+/g) || [];
  return n.length >= 2 ? [Number(n[0]), Number(n[1])] : null;
}

function diffChipHtml(v) {
  const s = String(v ?? "").trim();
  if (!s) return "";
  const n = Number(s.replace("+", ""));
  const cls = n > 0 ? "pos" : n < 0 ? "neg" : "zero";
  return `<span class="diff-chip diff-${cls}">${escapeHtml(n > 0 && !s.startsWith("+") ? `+${s}` : s)}</span>`;
}

function compareBarHtml(label, pair, diff) {
  if (!pair) return "";
  const [us, them] = pair;
  const pct = us + them > 0 ? Math.round((us / (us + them)) * 100) : 50;
  return `
    <div class="cmp">
      <div class="cmp-head"><span>${label}</span>${diffChipHtml(diff)}</div>
      <div class="cmp-row">
        <b class="cmp-us">${us}</b>
        <div class="cmp-bar"><i style="width:${pct}%"></i></div>
        <b class="cmp-them">${them}</b>
      </div>
    </div>`;
}

function statTile(value, label) {
  return `<div class="pp-tile"><b>${escapeHtml(value)}</b><span>${escapeHtml(label)}</span></div>`;
}

function renderSummaryCards(c) {
  const games = (Array.isArray(state.data?.summary) ? state.data.summary : []).filter(isValidSummaryRow);
  if (!games.length) {
    c.innerHTML = `<p class="app-empty">No games played yet.</p>`;
    return;
  }
  let sf = 0, sa = 0, fw = 0, fl = 0, n = 0;
  for (const g of games) {
    const s = pairNums(g.shots);
    const f = pairNums(g.faceoffs);
    if (s) { sf += s[0]; sa += s[1]; n += 1; }
    if (f) { fw += f[0]; fl += f[1]; }
  }
  const avg = (x) => (n ? (x / n).toFixed(1) : "-");
  const foPct = fw + fl > 0 ? `${((fw / (fw + fl)) * 100).toFixed(1)}%` : "-";
  const header = `
    <div class="sum-head">
      <div class="sum-title">Per game averages</div>
      <div class="pp-tiles three">${statTile(avg(sf), "Shots for")}${statTile(avg(sa), "Shots against")}${statTile(foPct, "Faceoff %")}</div>
    </div>`;
  const cards = games
    .slice()
    .reverse()
    .map((g) => {
      const { result, score } = parseGameResultAndScore(g.result);
      return `
      <button type="button" class="sum-card" data-open-game="${escapeHtml(g.game)}">
        <div class="sum-top">
          <span class="gcard-id">${gameCellHtml(g.game)}</span>
          <span class="sum-opp"><span>vs ${escapeHtml(titleCase(g.opponent))}</span>${bigLogoHtml(g.opponent, "sm", true)}</span>
          <span class="sum-res">${resultChipHtml(result)}<b>${escapeHtml(score)}</b></span>
        </div>
        ${compareBarHtml("Shots", pairNums(g.shots), g.shotsDiff)}
        ${compareBarHtml("Faceoffs", pairNums(g.faceoffs), g.foDiff)}
      </button>`;
    })
    .join("");
  c.innerHTML = `${header}<div class="cmp-legend"><span><i class="lg-us"></i>${escapeHtml(teamName())}</span><span><i class="lg-them"></i>Opponent</span></div>${cards}`;
}

function renderScoringCards(c) {
  const side = state.mobileScoringSide === "against" ? "against" : "for";
  const rowsFor = state.data?.goalsFor || [];
  const rowsAg = state.data?.goalsAgainst || [];
  const rows = side === "for" ? rowsFor : rowsAg;
  const items = rows.map((r) => goalItemFromRow(r, side));
  const clips = items.filter((g) => g.clipUrl);
  c._clips = clips;

  const types = {};
  for (const g of items) types[g.type] = (types[g.type] || 0) + 1;
  const typeChips = ["EV", "PP", "SH", "EN", "PS"]
    .filter((t) => types[t])
    .map((t) => `<span class="type-count"><span class="goal-badge badge-${t.toLowerCase()}">${t}</span>${types[t]}</span>`)
    .join("");

  const byGame = new Map();
  for (const g of items) {
    if (!byGame.has(g.game)) byGame.set(g.game, []);
    byGame.get(g.game).push(g);
  }
  const groups = [...byGame.entries()]
    .reverse()
    .map(([gameId, list]) => {
      const opp = list[0].opp;
      return `
      <div class="goal-group">
        <button type="button" class="goal-group-head" data-open-game="${escapeHtml(gameId)}">
          <span class="gcard-id">${gameCellHtml(gameId)}</span>
          <span class="ggh-opp">vs ${escapeHtml(titleCase(opp))}</span>${bigLogoHtml(opp, "sm", true)}
          <span class="ggh-count">${plural(list.length, "goal")}</span>${ICONS.next}
        </button>
        ${list.map((g) => goalCardHtml(g, clips.indexOf(g), { longType: true })).join("")}
      </div>`;
    })
    .join("");

  c.innerHTML = `
    ${segmentedHtml("scoringSide", [["for", `Goals For · ${rowsFor.length}`], ["against", `Goals Against · ${rowsAg.length}`]], side)}
    ${typeChips ? `<div class="type-counts">${typeChips}</div>` : ""}
    ${playAllHtml(clips)}
    ${groups || `<p class="app-empty">No goals ${side === "for" ? "scored" : "against"} yet.</p>`}`;
}

function svBarHtml(sv, ga) {
  const shots = (Number(sv) || 0) + (Number(ga) || 0);
  const pct = shots ? (Number(sv) || 0) / shots : 0;
  return `<div class="sv-bar"><i style="width:${Math.round(pct * 100)}%"></i></div>`;
}

function renderGoalieCards(c) {
  const filter = GOALIE_NUMBERS.includes(state.mobileGoalie) ? state.mobileGoalie : "all";
  const season = state.data?.goalieSeasonTotals || [];
  const tiles = season
    .map(
      (g) => `
      <div class="gk-card">
        <span class="pp-num gk-num">${escapeHtml(g.goalie)}</span>
        <div class="gk-main"><b>${escapeHtml(g.svPct)}</b><span>Save %</span></div>
        <div class="gk-stats"><span><b>${g.gp}</b> GP</span><span><b>${g.sv}</b> SV</span><span><b>${g.ga}</b> GA</span></div>
      </div>`
    )
    .join("");

  const games = (state.data?.goalieGameByGame || [])
    .filter((r) => (filter === "all" ? true : String(r[`g${filter}Sv`] ?? "") !== ""))
    .slice()
    .reverse();

  const cards = games
    .map((r) => {
      const lines = GOALIE_NUMBERS.filter((num) => (filter === "all" || filter === num) && String(r[`g${num}Sv`] ?? "") !== "")
        .map(
          (num) => `
          <div class="gk-line">
            <span class="gk-chip">#${escapeHtml(num)}</span>
            <div class="gk-line-main">
              <div class="gk-line-nums"><span><b>${escapeHtml(r[`g${num}Sv`])}</b> saves</span><span><b>${escapeHtml(r[`g${num}Ga`])}</b> GA</span><b class="gk-pct">${escapeHtml(r[`g${num}SvPct`])}</b></div>
              ${svBarHtml(r[`g${num}Sv`], r[`g${num}Ga`])}
            </div>
          </div>`
        )
        .join("");
      return `
      <button type="button" class="sum-card" data-open-game="${escapeHtml(r.game)}">
        <div class="sum-top">
          <span class="gcard-id">${gameCellHtml(r.game)}</span>
          <span class="sum-opp"><span>vs ${escapeHtml(titleCase(r.opponent))}</span>${bigLogoHtml(r.opponent, "sm", true)}</span>
          <span class="sum-res">${resultChipHtml(r.result)}<b>${escapeHtml(r.score)}</b></span>
        </div>
        ${lines || `<p class="app-empty sm">No goalie stats recorded.</p>`}
      </button>`;
    })
    .join("");

  const chips = `<div class="chip-row" data-seg="goalieFilter">${[["all", "All goalies"], ...GOALIE_NUMBERS.map((n) => [n, `#${n}`])]
    .map(([k, l]) => `<button type="button" class="chip-btn${k === filter ? " is-active" : ""}" data-seg-key="${k}">${l}</button>`)
    .join("")}</div>`;

  c.innerHTML = `
    <h3 class="app-h3">Season totals</h3>
    <div class="gk-season">${tiles}</div>
    <h3 class="app-h3">Game by game</h3>
    ${chips}
    ${cards || `<p class="app-empty">No games for this goalie yet.</p>`}`;
}

/* ---- Game sheet ---- */
function ccGameEntry(gameId) {
  return (state.data?.coachesCorner?.games || []).find((g) => g.game === gameId) || null;
}

const PLAYER_VIEWS = {
  scoring: { cols: [["g", "G"], ["a", "A"], ["pts", "PTS"], ["plusMinus", "+/-"], ["pim", "PIM"]], sort: "pts" },
  shots: { cols: [["sog", "SOG"], ["sog1st", "1st"], ["sog2nd", "2nd"], ["sog3rd", "3rd"], ["ppSog", "PP"]], sort: "sog" },
  faceoffs: { cols: [["fow", "FOW"], ["fol", "FOL"], ["fot", "FOT"], ["foPct", "FO%"]], sort: "fow" }
};

// Compact per-game player table. Every column header sorts (tap again to flip the order).
// Faceoffs only lists players who took at least one faceoff.
function miniTableHtml(rows, view, sortKey, asc) {
  const v = PLAYER_VIEWS[view] || PLAYER_VIEWS.scoring;
  const key = sortKey || v.sort;
  const dirAsc = typeof asc === "boolean" ? asc : key === "player";
  const val = (r, k) => {
    const n = parseSortableNumber(k === "player" ? cleanNum(r[k]) : r[k]);
    return Number.isNaN(n) ? -Infinity : n;
  };
  let list = [...rows];
  if (view === "faceoffs") list = list.filter((r) => !r.absent && (Number(r.fot) || 0) > 0);
  // Scoring / Shots: if every number in the table is 0 (or blank), show a message instead.
  const allZero = view !== "faceoffs" && list.every((r) => v.cols.every(([k]) => !(Number(String(r[k] ?? "").replace("%", "")) || 0)));
  if (list.length && allZero) return `<p class="app-empty">No stats recorded for this game.</p>`;
  if (!list.length) {
    return `<p class="app-empty">${view === "faceoffs" ? "No stats recorded for this game." : "No player stats recorded."}</p>`;
  }
  list.sort((a, b) => {
    if (a.absent !== b.absent) return a.absent ? 1 : -1;
    const d = dirAsc ? val(a, key) - val(b, key) : val(b, key) - val(a, key);
    return d || val(b, "pts") - val(a, "pts") || val(a, "player") - val(b, "player");
  });
  const cols = [["player", "#"], ...v.cols];
  const head = cols
    .map(([k, l]) => {
      const on = k === key;
      return `<th data-mini-sort="${k}"${on ? ' class="sorted-col"' : ""}>${l}${on ? `<span class="mini-arrow">${dirAsc ? "▲" : "▼"}</span>` : ""}</th>`;
    })
    .join("");
  return `
    <div class="app-mini-wrap">
      <table class="game-subtable app-mini-table" data-view="${view}" data-sort="${key}" data-asc="${dirAsc}">
        <thead><tr>${head}</tr></thead>
        <tbody>${list
          .map((r) => {
            const n = cleanNum(r.player);
            return `<tr data-player="${escapeHtml(n)}"${r.absent ? ' class="is-absent"' : ""}>${cols
              .map(([k]) => `<td${k === key ? ' class="sorted-col"' : ""}>${escapeHtml(k === "player" ? n : r[k] ?? "")}</td>`)
              .join("")}</tr>`;
          })
          .join("")}</tbody>
      </table>
    </div>`;
}

function leaderHtml(label, r, value, sub) {
  if (!r) return "";
  return `<div class="leader"><span class="leader-label">${label}</span><span class="leader-num">#${escapeHtml(cleanNum(r.player))}</span><span class="leader-val">${escapeHtml(value)}</span>${sub ? `<span class="leader-sub">${escapeHtml(sub)}</span>` : ""}</div>`;
}

function gamePlayersHtml(gameId) {
  const rows = getGamePlayerRows(state.data, gameId);
  if (!rows.length) return `<p class="app-empty">No player stats recorded for this game.</p>`;
  const played = rows.filter((r) => !r.absent);
  const num = (x) => Number(x) || 0;
  const top = (key, filt = () => true) =>
    played.filter((r) => filt(r) && num(r[key]) > 0).sort((a, b) => num(b[key]) - num(a[key]) || num(b.g) - num(a.g))[0];
  const p = top("pts");
  const s = top("sog");
  const fo = top("fow", (r) => num(r.fot) > 0);
  const leaders = [
    leaderHtml("Points", p, p ? `${p.pts} PTS` : "", p ? `${p.g} G · ${p.a} A` : ""),
    leaderHtml("Shots", s, s ? `${s.sog} SOG` : ""),
    leaderHtml("Faceoffs", fo, fo ? `${fo.fow} won` : "", fo ? `${fo.foPct}` : "")
  ].join("");
  return `
    ${leaders ? `<div class="leaders">${leaders}</div>` : ""}
    ${segmentedHtml("pview", [["scoring", "Scoring"], ["shots", "Shots"], ["faceoffs", "Faceoffs"]], "scoring")}
    <div class="pv-table" data-game="${escapeHtml(gameId)}">${miniTableHtml(rows, "scoring")}</div>`;
}

function gameNotesHtml(gameId) {
  const g = ccGameEntry(gameId);
  if (!g) return `<p class="app-empty">No coach's notes for this game yet.</p>`;
  return `
    <div class="cc-box app-note"><h4 class="cc-box-heading cc-heading-takeaways">Key Points &amp; Coaching Takeaways</h4>${renderBulletList(g.keyPointsAndTakeaways)}</div>
    <div class="cc-box app-note"><h4 class="cc-box-heading cc-heading-practice">Practice &amp; Tactical Focus</h4>${renderBulletList(g.practiceAndTacticalFocus)}</div>`;
}

function gameGoalsHtml(items, opp, clips) {
  const { f, a } = items;
  if (!f.length && !a.length) return `<p class="app-empty">No stats recorded for this game.</p>`;
  const card = (g) => goalCardHtml(g, clips.indexOf(g));
  return `
    ${playAllHtml(clips)}
    <h3 class="app-h3">${escapeHtml(teamName())} goals <span>${f.length}</span></h3>
    ${f.map(card).join("") || `<p class="app-empty sm">None</p>`}
    <h3 class="app-h3">${escapeHtml(titleCase(opp))} goals <span>${a.length}</span></h3>
    ${a.map(card).join("") || `<p class="app-empty sm">None</p>`}`;
}

function openGameSheet(gameId) {
  const row = buildGameDetailsRows(state.data).find((r) => r.game === gameId);
  if (!row) return;
  const [us, them] = scoreParts(row.score);
  const items = gameGoalItems(gameId);
  const clips = [...items.f, ...items.a].filter((g) => g.clipUrl);

  const paneHtml = (key) =>
    key === "players" ? gamePlayersHtml(gameId) : key === "notes" ? gameNotesHtml(gameId) : gameGoalsHtml(items, row.vs, clips);

  const body = `
    <div class="gs-score">
      <div class="gs-team">${bigLogoHtml(teamName(), "lg")}<span>${escapeHtml(teamName())}</span></div>
      <div class="gs-mid"><div class="gs-nums">${us}<i>–</i>${them}</div>${resultChipHtml(row.result)}</div>
      <div class="gs-team">${bigLogoHtml(row.vs, "lg")}<span>${escapeHtml(titleCase(row.vs))}</span></div>
    </div>
    ${segmentedHtml("game", [["goals", "Goals"], ["players", "Players"], ["notes", "Notes"]], "goals")}
    <div class="gs-pane">${paneHtml("goals")}</div>`;

  const layer = openSheet({
    title: `${escapeHtml(displayGameId(gameId))} · vs ${escapeHtml(titleCase(row.vs))}`,
    body,
    onSeg: (seg, key, lyr) => {
      if (seg === "game") {
        lyr.querySelector(".gs-pane").innerHTML = paneHtml(key);
      } else if (seg === "pview") {
        const box = lyr.querySelector(".pv-table");
        if (box) box.innerHTML = miniTableHtml(getGamePlayerRows(state.data, gameId), key);
      }
    }
  });
  layer._clips = clips;

  // Sort the Players tables by tapping a column header.
  layer.addEventListener("click", (e) => {
    const th = e.target.closest("th[data-mini-sort]");
    if (!th) return;
    const table = th.closest("table.app-mini-table");
    const box = th.closest(".pv-table");
    if (!table || !box) return;
    const key = th.dataset.miniSort;
    const asc = table.dataset.sort === key ? table.dataset.asc !== "true" : key === "player";
    box.innerHTML = miniTableHtml(getGamePlayerRows(state.data, gameId), table.dataset.view, key, asc);
  });
}

/* ---- In-site goal clip player ---- */
function openClipViewer(clips, start = 0) {
  if (!clips || !clips.length) return;
  let i = Math.max(0, Math.min(Number(start) || 0, clips.length - 1));
  const layer = document.createElement("div");
  layer.className = "clip-viewer";
  layer.setAttribute("role", "dialog");
  layer.setAttribute("aria-modal", "true");
  layer.innerHTML = `
    <div class="cv-top">
      <span class="cv-count"></span>
      <button type="button" class="cv-close" aria-label="Close">${ICONS.x}</button>
    </div>
    <div class="cv-stage"></div>
    <div class="cv-caption"></div>
    <div class="cv-dots"></div>
    <div class="cv-nav">
      <button type="button" class="cv-prev" aria-label="Previous goal">${ICONS.prev}</button>
      <a class="cv-open" target="_blank" rel="noopener noreferrer">Open in Drive</a>
      <button type="button" class="cv-next" aria-label="Next goal">${ICONS.next}</button>
    </div>`;
  const stage = layer.querySelector(".cv-stage");
  const caption = layer.querySelector(".cv-caption");
  const count = layer.querySelector(".cv-count");
  const dots = layer.querySelector(".cv-dots");
  const prev = layer.querySelector(".cv-prev");
  const next = layer.querySelector(".cv-next");
  const open = layer.querySelector(".cv-open");

  const show = () => {
    const g = clips[i];
    // A fresh iframe per clip, so switching clips never adds browser history entries
    // (the phone's Back button should close the player, not step through videos).
    const frame = document.createElement("iframe");
    frame.className = "cv-frame";
    frame.title = "Goal clip";
    frame.allow = "autoplay; fullscreen";
    frame.allowFullscreen = true;
    frame.src = drivePreviewUrl(g.clipUrl) || "about:blank";
    stage.replaceChildren(frame);
    open.href = g.clipUrl;
    count.textContent = clips.length > 1 ? `Goal ${i + 1} of ${clips.length}` : "Goal clip";
    const no = g.goalNo ? ` ${g.goalNo}` : "";
    const gameLine = `${escapeHtml(displayGameId(g.game))} vs ${escapeHtml(titleCase(g.opp))}`;
    caption.innerHTML =
      g.side === "for"
        ? `
      <div class="cv-line"><span class="goal-badge badge-${g.type.toLowerCase()}">${g.type}</span><strong>${escapeHtml(goalWho(g))}</strong><span class="cv-goalno">(${escapeHtml(teamName())} goal${no})</span></div>
      <div class="cv-sub">${escapeHtml(goalAssists(g))}</div>
      <div class="cv-sub">${gameLine}</div>`
        : `
      <div class="cv-line"><span class="goal-badge badge-${g.type.toLowerCase()}">${g.type}</span><strong>${escapeHtml(titleCase(g.opp))} goal${no}</strong></div>
      <div class="cv-sub">Against · ${gameLine}</div>`;
    prev.disabled = i === 0;
    next.disabled = i === clips.length - 1;
    dots.innerHTML = clips.length > 1 ? clips.map((_, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("") : "";
  };
  const go = (d) => {
    const n = i + d;
    if (n < 0 || n >= clips.length) return;
    i = n;
    show();
  };

  prev.addEventListener("click", () => go(-1));
  next.addEventListener("click", () => go(1));
  layer.querySelector(".cv-close").addEventListener("click", () => requestCloseTop());

  // Swipe left/right anywhere outside the video itself.
  let x0 = null;
  layer.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  layer.addEventListener("touchend", (e) => {
    if (x0 == null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
    x0 = null;
  });
  const onKey = (e) => {
    if (!isTopLayer(layer)) return;
    if (e.key === "ArrowRight") go(1);
    if (e.key === "ArrowLeft") go(-1);
  };
  document.addEventListener("keydown", onKey);

  document.body.appendChild(layer);
  pushLayer(layer, () => {
    stage.replaceChildren();
    document.removeEventListener("keydown", onKey);
    layer.classList.remove("is-open");
    setTimeout(() => layer.remove(), 250);
  });
  show();
  requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add("is-open")));
}

/* ---- Player profile ---- */
function pointsChartHtml(games) {
  if (!games.length) return `<p class="app-empty sm">No games played.</p>`;
  const bw = 22;
  const gap = 9;
  const h = 120;
  const top = 18;
  const bottom = 22;
  const num = (x) => Number(x) || 0;
  const max = Math.max(3, ...games.map((r) => num(r.g) + num(r.a)));
  const unit = (h - top - bottom) / max;
  const base = h - bottom;
  const W = games.length * (bw + gap) + gap;
  const bars = games
    .map((r, i) => {
      const x = gap + i * (bw + gap);
      const gh = num(r.g) * unit;
      const ah = num(r.a) * unit;
      const tot = num(r.g) + num(r.a);
      return `<g>
        ${gh ? `<rect class="bar-g" x="${x}" y="${base - gh}" width="${bw}" height="${gh}" rx="3"/>` : ""}
        ${ah ? `<rect class="bar-a" x="${x}" y="${base - gh - ah}" width="${bw}" height="${ah}" rx="3"/>` : ""}
        ${tot ? `<text class="bar-val" x="${x + bw / 2}" y="${base - gh - ah - 4}">${tot}</text>` : `<rect class="bar-zero" x="${x}" y="${base - 2}" width="${bw}" height="2" rx="1"/>`}
        <text class="bar-lbl" x="${x + bw / 2}" y="${h - 6}">${escapeHtml(displayGameId(r.game))}</text>
      </g>`;
    })
    .join("");
  return `
    <div class="pp-chart-wrap"><svg class="pp-chart" viewBox="0 0 ${W} ${h}" width="${W}" height="${h}" role="img" aria-label="Points by game">
      <line class="bar-base" x1="0" y1="${base}" x2="${W}" y2="${base}"/>${bars}</svg></div>
    <div class="pp-legend"><span><i class="lg-g"></i>Goals</span><span><i class="lg-a"></i>Assists</span></div>`;
}

function openPlayerSheet(rawNum) {
  const num = cleanNum(rawNum);
  const tot = (state.data?.playerSeasonTotals || []).find((p) => cleanNum(p.player) === num);
  if (!tot) return;
  const games = (state.data?.gameDetails || []).filter((r) => cleanNum(r.player) === num && !r.absent);
  const isD = DEFENCE_NUMBERS.includes(num);

  const involved = (state.data?.goalsFor || [])
    .filter((r) => [r.goal, r.assist1, r.assist2].map(cleanNum).includes(num))
    .map((r) => goalItemFromRow(r, "for"));
  const clips = involved.filter((g) => g.clipUrl);
  const role = (g) => (g.scorer === num ? "Goal" : "Assist");

  const tiles = [["G", tot.g], ["A", tot.a], ["PTS", tot.pts], ["+/-", tot.plusMinus], ["PIM", tot.pim], ["SOG", tot.sog], ["FOT", tot.fot], ["FO%", tot.foPct]];
  const body = `
    <div class="pp-hero">
      <span class="pp-num${isD ? " is-d" : ""}">${escapeHtml(num)}</span>
      <div><div class="pp-pos">${isD ? "Defence" : "Forward"}</div><div class="pp-sub">${plural(Number(tot.gp) || 0, "game")} played</div></div>
    </div>
    <div class="pp-tiles">${tiles.map(([l, v]) => `<div class="pp-tile"><b>${escapeHtml(v)}</b><span>${l}</span></div>`).join("")}</div>
    ${isMobileViewport() ? "" : `<h3 class="app-h3">Points by game</h3>${pointsChartHtml(games)}`}
    <h3 class="app-h3">Goals &amp; assists <span>${involved.length}</span></h3>
    ${playAllHtml(clips)}
    ${involved.length ? involved.map((g) => goalCardHtml(g, clips.indexOf(g), { showGame: true, role, longType: true, circleAssists: true })).join("") : `<p class="app-empty sm">No points yet.</p>`}`;

  const layer = openSheet({ title: `Player #${escapeHtml(num)}`, body });
  layer._clips = clips;
}

/* ---- Bottom tab bar, tap hint ---- */
const appTabbar = document.getElementById("app-tabbar");
const tapHintEl = document.getElementById("tap-hint");
const MORE_TABS = ["specialTeams", "summary", "coachesCorner"];

function syncTabbar() {
  if (appTabbar) {
    appTabbar.querySelectorAll(".app-tab").forEach((b) => {
      const t = b.dataset.tab;
      const on = t === "more" ? MORE_TABS.includes(state.activeTab) : t === state.activeTab;
      b.classList.toggle("is-active", on);
      if (on) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });
  }
  if (tapHintEl) tapHintEl.classList.toggle("hidden", state.activeTab !== "playerSeasonTotals");
}

if (appTabbar) {
  appTabbar.addEventListener("click", (e) => {
    const b = e.target.closest(".app-tab");
    if (!b) return;
    if (b.dataset.tab === "more") {
      setMenuOpen(menuPanel ? menuPanel.hidden : false);
      return;
    }
    setMenuOpen(false);
    const btn = els.tabButtons.find((t) => t.dataset.tab === b.dataset.tab);
    if (btn) btn.click();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

// Tap a player in Season Totals to open their profile.
if (els.tableBody) {
  els.tableBody.addEventListener("click", (e) => {
    if (state.activeTab !== "playerSeasonTotals") return;
    const tr = e.target.closest("tr[data-player]");
    if (tr) openPlayerSheet(tr.dataset.player);
  });
}

syncTabbar();

// Tapping a toggle's label (or anywhere in its column) flips the switch too.
document.querySelectorAll(".scope-toggle-item").forEach((item) => {
  item.addEventListener("click", (e) => {
    if (e.target.closest(".scope-switch")) return;
    const sw = item.querySelector(".scope-switch");
    if (sw) sw.click();
  });
});

decorateCoachesCornerTabButton();
load();