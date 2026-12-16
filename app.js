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
  });
}

// Rules: turning "All Games" ON also turns ON Regular, Tourneys and Playoffs; turning it OFF
// goes back to Regular only. Turning a single type off clears "All"; turning all three types on
// switches "All" on; turning everything off falls back to "All Games" (all four ON).
function handleScopeSwitchClick(scopeKey) {
  if (!Object.prototype.hasOwnProperty.call(state.toggles, scopeKey)) return;
  const t = state.toggles;

  if (scopeKey === "all") {
    state.toggles = t.all
      ? { all: false, regular: true, tourneys: false, playoffs: false }
      : { all: true, regular: true, tourneys: true, playoffs: true };
  } else {
    const next = { ...t, [scopeKey]: !t[scopeKey] };
    if (!SCOPE_KEYS.some((k) => next[k])) {
      state.toggles = { all: true, regular: true, tourneys: true, playoffs: true };
    } else {
      next.all = SCOPE_KEYS.every((k) => next[k]);
      state.toggles = next;
    }
  }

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
  const isScoring = state.activeTab === "scoring";
  const isSpecialTeams = state.activeTab === "specialTeams";
  const isGoalies = state.activeTab === "goalies";
  const isCoaches = state.activeTab === "coachesCorner";
  const hideStandard = isScoring || isSpecialTeams || isGoalies || isCoaches;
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
                  ? `<a class="scoring-clip-link" href="${escapeHtml(clipUrl)}" target="_blank" rel="noopener noreferrer" title="Watch goal clip" aria-label="Watch goal clip"><img class="cc-clip-img" src="./images/red-white-play.png" alt="" width="22" height="22" /></a>`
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
  return `<a class="cc-goal-link" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" title="Watch goal clip" aria-label="Watch goal clip">${innerHtml}<img class="cc-clip-img" src="./images/red-white-play.png" alt="" width="22" height="22" /></a>`;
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

decorateCoachesCornerTabButton();
load();