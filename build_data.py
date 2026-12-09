"""
Builds data.json for the Wolverines stats site from the Google Sheet.

Sheet layout (see README notes in the chat / project docs):
  PlayerStats  : A=Sheet (game id), C=Opponent (blank = game not played), E=#, F=Pos (F/D/G),
                 G..U skater stats, L='x' = absent, V=Saves, W=GA, X=SV% (goalies)
  TeamStats    : A=Sheet (game id), rows 2-76, C non-blank = game played.
                 B79:B82 records (regular, tourney1, tourney2, playoffs)
                 Power Play / Penalty Kill blocks in column D (see BLOCK_ROWS)
  GoalsFor / GoalsAgainst : A=Game id

Game ids: G1.. = Regular, T1-G1.. = Tourneys, PO-G1.. = Playoffs.

The payload is deliberately "flat": per-game rows tagged with their game id.
The website decides which games to include (toggles) and adds everything up,
so there is a single source of truth and nothing is computed twice.
"""
import base64
import hashlib
import itertools
import json
import os
import re
import time

from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from google.oauth2 import service_account
from googleapiclient.discovery import build

try:
    from google import genai
    from google.genai import types
except ImportError:  # Gemini is optional - fallback text is generated without it
    genai = None
    types = None

# --- Configuration ----------------------------------------------------------
TEAM_NAME = "Wolverines"
SUBTITLE = "U14A (2013)"
DEFAULT_SPREADSHEET_ID = "1nphcd9x5l2sfj-qkDfNCkHUD4QWWeIhLTtjixmUGe1M"
DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite"
ENCRYPTION_ITERATIONS = 250000

SHEETS_SCOPES = ["https://www.googleapis.com/auth/spreadsheets.readonly"]
DRIVE_SCOPES = ["https://www.googleapis.com/auth/drive.metadata.readonly"]
TAB_NAMES = ["PlayerStats", "TeamStats", "GoalsFor", "GoalsAgainst"]

GOALIE_NUMBERS = ("30", "33")
SCOPE_ORDER = ("regular", "tourneys", "playoffs")
SCOPE_LABELS = {"regular": "Regular Season", "tourneys": "Tournaments", "playoffs": "Playoffs"}
TEAMSTATS_LAST_ROW = 76  # game rows live on sheet rows 2..76

# TeamStats blocks: record cell (col B), first Power Play row (col D), first Penalty Kill row (col D)
#   PP rows: minutes, shots, goals, avg min/goal, shots/min     PK rows: minutes, goals against, avg
BLOCK_ROWS = {
    "regular":  {"record": 79, "pp": 85,  "pk": 93},
    "tourney1": {"record": 80, "pp": 99,  "pk": 107},
    "tourney2": {"record": 81, "pp": 113, "pk": 121},
    "playoffs": {"record": 82, "pp": 127, "pk": 135},
}
SCOPE_BLOCKS = {
    "regular": ("regular",),
    "tourneys": ("tourney1", "tourney2"),
    "playoffs": ("playoffs",),
}

# Google Drive goal clips: <root> / GAME01 - ... / goals / a-Wolverines-goal-1.mp4
DEFAULT_DRIVE_FOLDER_NAME = "Wolverines U14A"
CLIP_TEAM_NAME = "Wolverines"
DRIVE_FOLDER_MIME = "application/vnd.google-apps.folder"
GAME_FOLDER_RE = re.compile(r"^\s*GAME\s*0*(\d+)\b", re.IGNORECASE)
CLIP_FILE_RE = re.compile(r"^[a-z]+\s*-\s*(.+?)\s*-\s*goal\s*-\s*(\d+)\.[A-Za-z0-9]+$", re.IGNORECASE)


# --- Small helpers ----------------------------------------------------------
def to_int(val):
    try:
        s = str(val).strip().replace("+", "")
        return int(float(s)) if s else 0
    except (ValueError, TypeError):
        return 0


def col_idx(letter):
    idx = 0
    for ch in letter:
        idx = idx * 26 + (ord(ch.upper()) - ord("A") + 1)
    return idx - 1


def get_col(row, letter):
    i = col_idx(letter)
    return str(row[i]).strip() if i < len(row) else ""


def get_cell(rows, sheet_row, letter):
    i = sheet_row - 1
    return get_col(rows[i], letter) if 0 <= i < len(rows) else ""


def header_index(headers, names, default_letter=None):
    """Column index of the first header matching `names` (case-insensitive), else the default letter."""
    for i, h in enumerate(headers):
        if h.strip().lower() in names:
            return i
    return col_idx(default_letter) if default_letter else None


def cell_at(row, idx):
    return str(row[idx]).strip() if idx is not None and idx < len(row) else ""


def game_id(val):
    """Canonical game id: 'g1' -> 'G1', 't2, g6' -> 'T2-G6', 'po-g1' -> 'PO-G1'."""
    return re.sub(r"\s+", "", str(val or "")).replace(",", "-").upper()


def scope_of(gid):
    return {"G": "regular", "T": "tourneys", "P": "playoffs"}.get(gid[:1])


def parse_wlt(raw):
    nums = [int(n) for n in re.findall(r"\d+", str(raw or ""))]
    if len(nums) >= 3:
        return nums[0], nums[1], nums[2]
    if len(nums) == 2:
        return nums[0], nums[1], 0
    return 0, 0, 0


def parse_seconds(raw):
    """'h:mm:ss' or 'm:ss' -> seconds (a bare number is taken as seconds)."""
    s = str(raw or "").strip()
    if not s:
        return 0
    try:
        parts = [float(p) for p in s.split(":")]
    except ValueError:
        return 0
    total = 0.0
    for p in parts:
        total = total * 60 + p
    return int(round(total))


def format_sv_pct(sv, ga):
    shots = sv + ga
    if shots <= 0:
        return ".000"
    pct = sv / shots
    return "1.000" if pct >= 1 else f"{pct:.3f}".lstrip("0")


def format_fo_pct(fow, fot):
    return f"{fow / fot * 100:.1f}%" if fot > 0 else "0.0%"


def parse_result_and_score(raw):
    s = str(raw or "").strip()
    if not s:
        return "", ""
    m = re.match(r"^([wlt])\s*[-:]?\s*(.+)$", s, re.IGNORECASE)
    if m:
        return {"w": "WIN", "l": "LOSS", "t": "TIE"}[m.group(1).lower()], m.group(2).strip()
    m = re.match(r"^(\d+)\s*[-–]\s*(\d+)$", s)
    if m:
        a, b = int(m.group(1)), int(m.group(2))
        return ("WIN" if a > b else "LOSS" if a < b else "TIE"), s
    return "", s


# --- Encryption -------------------------------------------------------------
def _derive_key(access_code, salt, iterations):
    return hashlib.pbkdf2_hmac("sha256", access_code.encode("utf-8"), salt, iterations, dklen=32)


def encrypt_payload(payload, access_code):
    salt, iv = os.urandom(16), os.urandom(12)
    key = _derive_key(access_code, salt, ENCRYPTION_ITERATIONS)
    ct = AESGCM(key).encrypt(iv, json.dumps(payload, ensure_ascii=False).encode("utf-8"), None)
    return {
        "encrypted": True, "v": 1, "kdf": "PBKDF2-SHA256", "iter": ENCRYPTION_ITERATIONS,
        "salt": base64.b64encode(salt).decode("ascii"),
        "iv": base64.b64encode(iv).decode("ascii"),
        "ciphertext": base64.b64encode(ct).decode("ascii"),
    }


def decrypt_payload(envelope, access_code):
    key = _derive_key(access_code, base64.b64decode(envelope["salt"]), int(envelope.get("iter") or ENCRYPTION_ITERATIONS))
    pt = AESGCM(key).decrypt(base64.b64decode(envelope["iv"]), base64.b64decode(envelope["ciphertext"]), None)
    return json.loads(pt.decode("utf-8"))


# --- Google Sheets ----------------------------------------------------------
def load_credentials(scopes):
    creds_json = os.environ.get("GOOGLE_SERVICE_ACCOUNT_JSON")
    creds_file = os.environ.get("GOOGLE_APPLICATION_CREDENTIALS", "service_account.json")
    if creds_json:
        return service_account.Credentials.from_service_account_info(json.loads(creds_json), scopes=scopes)
    if os.path.exists(creds_file):
        return service_account.Credentials.from_service_account_file(creds_file, scopes=scopes)
    raise RuntimeError("Missing Google credentials: set GOOGLE_SERVICE_ACCOUNT_JSON or provide service_account.json.")


def fetch_all_tabs(spreadsheet_id):
    service = build("sheets", "v4", credentials=load_credentials(SHEETS_SCOPES), cache_discovery=False)
    res = service.spreadsheets().values().batchGet(
        spreadsheetId=spreadsheet_id, ranges=[f"{name}!A1:AZ2000" for name in TAB_NAMES]
    ).execute()
    tabs = {name: [] for name in TAB_NAMES}
    # batchGet returns ranges in request order
    for name, vr in zip(TAB_NAMES, res.get("valueRanges", [])):
        tabs[name] = vr.get("values", [])
    return tabs


# --- Parsers (one function per sheet) ---------------------------------------
def parse_player_stats(rows):
    """Returns (skater_games, goalie_games). Only games that were played (col C filled) are kept."""
    skaters, goalies = [], []
    for r in rows[1:]:
        gid = game_id(get_col(r, "A"))
        if not scope_of(gid) or not get_col(r, "C"):
            continue
        num = get_col(r, "E").lstrip("#").strip()
        pos = get_col(r, "F").upper()
        if not num:
            continue

        is_goalie = pos in ("G", "GOALIE") or (pos == "" and num in GOALIE_NUMBERS)
        if is_goalie:
            sv_raw, ga_raw, pct_raw = get_col(r, "V"), get_col(r, "W"), get_col(r, "X")
            played = bool(sv_raw or ga_raw or (pct_raw and not pct_raw.startswith("#")))
            if played:
                sv, ga = to_int(sv_raw), to_int(ga_raw)
                goalies.append({"game": gid, "goalie": num, "sv": sv, "ga": ga, "svPct": format_sv_pct(sv, ga)})
        elif pos in ("F", "D"):
            skaters.append({
                "game": gid,
                "opponent": get_col(r, "C"),
                "player": num,
                "absent": get_col(r, "L").lower() == "x",
                "g": to_int(get_col(r, "G")), "a": to_int(get_col(r, "H")), "pts": to_int(get_col(r, "I")),
                "plusMinus": to_int(get_col(r, "J")), "pim": to_int(get_col(r, "K")),
                "sog": to_int(get_col(r, "M")),
                "fow": to_int(get_col(r, "N")), "fol": to_int(get_col(r, "O")), "fot": to_int(get_col(r, "P")),
                "foPct": get_col(r, "Q"),
                "sog1st": to_int(get_col(r, "R")), "sog2nd": to_int(get_col(r, "S")), "sog3rd": to_int(get_col(r, "T")),
                "ppSog": to_int(get_col(r, "U")),
            })
    return skaters, goalies


def parse_team_games(rows):
    """One entry per played game (TeamStats rows 2-76, col C filled)."""
    if not rows:
        return []
    headers = [str(h).strip() for h in rows[0]]
    opp_i = header_index(headers, {"opponent", "opp", "vs"}, "C")
    res_i = header_index(headers, {"result", "score", "final", "final score"})
    shots_i = header_index(headers, {"shots"}, "D")

    games = []
    for r in rows[1:TEAMSTATS_LAST_ROW]:
        gid = game_id(get_col(r, "A"))
        if not scope_of(gid) or not get_col(r, "C"):
            continue
        games.append({
            "game": gid,
            "scope": scope_of(gid),
            "opponent": cell_at(r, opp_i),
            "result": cell_at(r, res_i),
            "shots": cell_at(r, shots_i),
            "faceoffs": get_col(r, "F"),
            "shotsDiff": get_col(r, "G"),
            "foDiff": get_col(r, "H"),
        })
    return games


def parse_team_blocks(rows):
    """Record + Power Play + Penalty Kill numbers for each block (regular, tourney1, tourney2, playoffs)."""
    blocks = {}
    for name, pos in BLOCK_ROWS.items():
        w, l, t = parse_wlt(get_cell(rows, pos["record"], "B"))
        blocks[name] = {
            "w": w, "l": l, "t": t,
            "ppSec": parse_seconds(get_cell(rows, pos["pp"], "D")),
            "ppShots": to_int(get_cell(rows, pos["pp"] + 1, "D")),
            "ppGoals": to_int(get_cell(rows, pos["pp"] + 2, "D")),
            "pkSec": parse_seconds(get_cell(rows, pos["pk"], "D")),
            "pkGa": to_int(get_cell(rows, pos["pk"] + 1, "D")),
        }
    return blocks


def parse_goals(rows, against=False):
    out = []
    for r in rows[1:]:
        gid = game_id(get_col(r, "A"))
        if not scope_of(gid):
            continue
        item = {
            "game": gid,
            "opponent": get_col(r, "B"),
            "goalType": get_col(r, "C"),
            "forward1": get_col(r, "G"), "forward2": get_col(r, "H"), "forward3": get_col(r, "I"),
            "defence1": get_col(r, "J"), "defence2": get_col(r, "K"),
        }
        if not against:
            item.update({"goal": get_col(r, "D"), "assist1": get_col(r, "E"), "assist2": get_col(r, "F")})
        if any(v for k, v in item.items() if k != "game"):
            out.append(item)
    return out


# --- Aggregation (used for the AI text; the website does its own for the toggles) ---
def aggregate_players(skater_rows):
    agg = {}
    for r in skater_rows:
        d = agg.setdefault(r["player"], {"player": r["player"], "gp": 0, "g": 0, "a": 0, "pts": 0, "plusMinus": 0,
                                         "pim": 0, "sog": 0, "fow": 0, "fol": 0, "fot": 0})
        if r["absent"]:
            continue
        d["gp"] += 1
        for k in ("g", "a", "pts", "plusMinus", "pim", "sog", "fow", "fol", "fot"):
            d[k] += r[k]
    return sorted(agg.values(), key=lambda d: (-d["pts"], -d["g"], -d["a"], int(d["player"]) if d["player"].isdigit() else 999))


def kpis_for(scopes, blocks, goals_for, goals_against):
    names = [b for s in scopes for b in SCOPE_BLOCKS[s]]
    w = sum(blocks[n]["w"] for n in names)
    l = sum(blocks[n]["l"] for n in names)
    t = sum(blocks[n]["t"] for n in names)
    pp_sec = sum(blocks[n]["ppSec"] for n in names)
    h, rem = divmod(pp_sec, 3600)
    return {
        "record": f"{w}-{l}-{t}",
        "goalsScoredAgainst": f"{len(goals_for)} - {len(goals_against)}",
        "totalPowerPlayTime": f"{h}:{rem // 60:02d}:{rem % 60:02d}",
        "powerPlayGoalsScored": str(sum(blocks[n]["ppGoals"] for n in names)),
    }


# --- Coach's Corner text ----------------------------------------------------
def signed_int(val):
    s = str(val or "").strip().replace("+", "")
    try:
        return int(float(s)) if s else None
    except ValueError:
        return None


def sum_period_shots(rows, field):
    vals = [r[field] for r in rows if not r["absent"]]
    return sum(vals) if vals else None


def skater_label(num):
    s = str(num or "").strip()
    return "" if not s else (s if s.startswith("#") else f"#{s}")


def on_ice(row):
    return [skater_label(row[k]) for k in ("forward1", "forward2", "forward3", "defence1", "defence2") if row.get(k)]


def scoring_summary_for_game(gf_rows, ga_rows):
    return {
        "goalsFor": [{
            "goalType": r.get("goalType") or "EV",
            "goal": skater_label(r.get("goal")),
            "assists": [a for a in (skater_label(r.get("assist1")), skater_label(r.get("assist2"))) if a],
            "onIce": on_ice(r),
        } for r in gf_rows],
        "goalsAgainst": [{"goalType": r.get("goalType") or "EV", "onIce": on_ice(r)} for r in ga_rows],
    }


def count_type(rows, token):
    return sum(1 for r in rows if token in str(r.get("goalType", "")).lower())


def game_signals_and_fallback(ctx):
    sog_diff, fo_diff = ctx["sogDiff"], ctx["foDiff"]
    p1, p2, p3 = ctx["sog1st"], ctx["sog2nd"], ctx["sog3rd"]
    pp_gf, sh_gf, pp_ga = ctx["ppGoalsFor"], ctx["shGoalsFor"], ctx["ppGoalsAgainst"]
    result, score, shots, fo = ctx["result"], ctx["score"], ctx["shots"], ctx["faceoffs"]

    def edge(v, limit):
        return "strong_for" if (v is not None and v >= limit) else "strong_against" if (v is not None and v <= -limit) else "even_or_tight"

    signals = {
        "result": result, "score": score, "shots": shots, "sogDiff": sog_diff, "sogEdge": edge(sog_diff, 6),
        "faceoffs": fo, "foDiff": fo_diff, "foEdge": edge(fo_diff, 5),
        "periodShots": {"p1": p1, "p2": p2, "p3": p3},
        "goalsForCount": ctx["goalsForCount"], "goalsAgainstCount": ctx["goalsAgainstCount"],
        "ppGoalsFor": pp_gf, "shGoalsFor": sh_gf, "ppGoalsAgainst": pp_ga, "goalies": ctx["goaliesActive"],
    }

    points, practice = [], []
    if sog_diff is not None:
        if sog_diff >= 6:
            points.append(f"Generated a decisive shot advantage ({shots or 'N/A'}, {sog_diff:+d} SOG diff) in a {result or 'game'} ({score}).")
        elif sog_diff <= -6:
            points.append(f"Absorbed a heavy shot deficit ({shots or 'N/A'}, {sog_diff:+d} SOG diff) in a {score} {result or 'result'}.")
        else:
            points.append(f"Contested an even shot battle ({shots or 'N/A'}, {sog_diff:+d} SOG diff) resulting in a {score} {result or 'game'}.")
    else:
        points.append(f"Finished Game {ctx['game']} vs {ctx['opponent']} ({result or 'Result'} {score}).")

    if fo_diff is not None and fo:
        if fo_diff >= 5:
            points.append(f"Controlled faceoffs ({fo}, {fo_diff:+d} FO diff) to support cleaner puck possession.")
        elif fo_diff <= -5:
            points.append(f"Dropped the faceoff battle ({fo}, {fo_diff:+d} FO diff), forcing extra puck pursuit.")
            practice.append("Run faceoff-win & support-wing breakout drills from both offensive and defensive circles.")

    if pp_gf or sh_gf:
        bits = []
        if pp_gf:
            bits.append(f"{pp_gf} PP goal{'s' if pp_gf != 1 else ''}")
        if sh_gf:
            bits.append(f"{sh_gf} SH goal{'s' if sh_gf != 1 else ''}")
        points.append(f"Special teams contributed {', '.join(bits)} for.")

    for g in ctx["goaliesActive"]:
        pct = f" ({g['svPct']} SV%)" if g.get("svPct") else ""
        points.append(f"Goalie #{g['goalie']} stopped {g['sv']} of {g['sv'] + g['ga']} shots ({g['ga']} GA){pct}.")

    if None not in (p1, p2, p3):
        if p1 < min(p2, p3):
            practice.append(f"Address slow starts—1st-period shots ({p1}) trailed later periods ({p2} in 2nd, {p3} in 3rd); focus on early pace and first-shift execution.")
        elif p3 > max(p1, p2):
            points.append(f"Finished strong on the shot clock in the 3rd period ({p3} SOG vs. {p1} in 1st and {p2} in 2nd).")

    if pp_ga:
        practice.append(f"Review penalty-kill structure, lane discipline, and first clears after allowing {pp_ga} PP goal{'s' if pp_ga != 1 else ''}.")
    if ctx["goalsAgainstCount"] >= 4 or (sog_diff is not None and sog_diff <= -6):
        practice.append("Emphasize defensive-zone coverage, net-front boxing out, and controlled exits under pressure.")
    if not practice:
        practice.append("Reinforce puck support, crisp tape-to-tape transitions, and net-front traffic on 5v5 entries.")
    return signals, points, practice


def season_signals_and_fallback(scope_label, games_ctx, kpis, player_totals):
    sog_diffs = [g["sogDiff"] for g in games_ctx if g["sogDiff"] is not None]
    fo_diffs = [g["foDiff"] for g in games_ctx if g["foDiff"] is not None]
    avg_sog = round(sum(sog_diffs) / len(sog_diffs), 1) if sog_diffs else None
    avg_fo = round(sum(fo_diffs) / len(fo_diffs), 1) if fo_diffs else None
    slow = sum(1 for g in games_ctx if None not in (g["sog1st"], g["sog2nd"], g["sog3rd"]) and g["sog1st"] < min(g["sog2nd"], g["sog3rd"]))
    high_ga = sum(1 for g in games_ctx if g["goalsAgainstCount"] >= 4)
    pp_ga = sum(g["ppGoalsAgainst"] for g in games_ctx)
    top = [f"#{p['player']} ({p['pts']} PTS: {p['g']}G, {p['a']}A)" for p in player_totals[:3]]

    signals = {
        "scope": scope_label, "gamesTracked": len(games_ctx),
        "record": kpis["record"], "goalsScoredAgainst": kpis["goalsScoredAgainst"],
        "totalPowerPlayTime": kpis["totalPowerPlayTime"], "powerPlayGoalsScored": kpis["powerPlayGoalsScored"],
        "avgSogDiff": avg_sog, "avgFoDiff": avg_fo, "slowStartGames": slow, "highGaGames": high_ga,
        "totalPpGoalsFor": sum(g["ppGoalsFor"] for g in games_ctx), "totalPpGoalsAgainst": pp_ga, "topScorers": top,
    }

    highlights = [
        f"{scope_label}: record {kpis['record']} with {kpis['goalsScoredAgainst']} (GF - GA) across {len(games_ctx)} tracked games.",
        f"Power-play unit has logged {kpis['totalPowerPlayTime']} of PP time with {kpis['powerPlayGoalsScored']} PP goals for.",
    ]
    if top:
        highlights.append("Top offensive producers so far: " + ", ".join(top) + ".")
    if avg_sog is not None and avg_sog > 0:
        highlights.append(f"Averaging a {avg_sog:+.1f} shot differential per game.")
    if avg_fo is not None and avg_fo > 0:
        highlights.append(f"Averaging a {avg_fo:+.1f} faceoff differential per game.")

    improvements = []
    if avg_sog is not None and avg_sog < 0:
        improvements.append(f"Average shot differential sits at {avg_sog:+.1f} per game—prioritize shot volume and territorial control.")
    if avg_fo is not None and avg_fo < 0:
        improvements.append(f"Average faceoff differential sits at {avg_fo:+.1f} per game—sharpen draw execution and support timing.")
    if slow:
        improvements.append(f"Slow starts appeared in {slow} game{'s' if slow != 1 else ''} (lowest shot output in the 1st period).")
    if high_ga or pp_ga:
        improvements.append(f"Cut down defensive leaks ({high_ga} game{'s' if high_ga != 1 else ''} with 4+ GA; {pp_ga} PP goal{'s' if pp_ga != 1 else ''} against).")
    if not improvements:
        improvements.append("Maintain consistent 60-minute effort, disciplined puck management, and net-front execution.")
    return signals, highlights, improvements


def payload_hash(obj):
    return hashlib.sha256(json.dumps(obj, sort_keys=True, ensure_ascii=False).encode("utf-8")).hexdigest()


def make_gemini_client():
    api_key = (os.environ.get("GEMINI_API_KEY") or "").strip()
    if not (api_key and genai):
        return None
    try:
        return genai.Client(api_key=api_key)
    except Exception as exc:
        print(f"[CoachesCorner] Could not initialise Gemini client: {exc}")
        return None


def ask_gemini(client, model, prompt, attempts=4):
    """Ask Gemini for JSON. Retries busy-server (503) errors and malformed JSON with a short pause."""
    kwargs = {"response_mime_type": "application/json", "temperature": 0.35}
    config = types.GenerateContentConfig(**kwargs) if types else kwargs
    last_exc = None
    for attempt in range(attempts):
        try:
            resp = client.models.generate_content(model=model, contents=prompt, config=config)
            text = (getattr(resp, "text", None) or "").strip()
            if not text:
                raise ValueError("Empty response from Gemini")
            return json.loads(re.sub(r"^```(?:json)?\s*|\s*```$", "", text, flags=re.IGNORECASE | re.DOTALL).strip())
        except Exception as exc:
            last_exc = exc
            if attempt < attempts - 1:
                time.sleep(3 * (attempt + 1))
    raise last_exc


def non_empty(parsed, *keys):
    lists = [[str(x).strip() for x in (parsed.get(k) or []) if str(x).strip()] for k in keys]
    return lists if all(lists) else None


def scope_combos():
    """('regular',), ('regular','tourneys'), ... every non-empty combination in canonical order."""
    for n in range(1, len(SCOPE_ORDER) + 1):
        yield from itertools.combinations(SCOPE_ORDER, n)


def combo_key(scopes):
    return "+".join(scopes)


def build_coaches_corner(games, skaters, goalies, goals_for, goals_against, blocks, clips, prev, gemini, model):
    prev_games, prev_seasons = prev
    by_game = lambda rows: {gid: [r for r in rows if r["game"] == gid] for gid in {r["game"] for r in rows}}
    gf_by, ga_by, sk_by, gl_by = by_game(goals_for), by_game(goals_against), by_game(skaters), by_game(goalies)

    contexts = []
    for g in games:
        gid = g["game"]
        result, score = parse_result_and_score(g["result"])
        gf, ga = gf_by.get(gid, []), ga_by.get(gid, [])
        players = sk_by.get(gid, [])
        contexts.append({
            "game": gid, "scope": g["scope"], "opponent": g["opponent"], "result": result, "score": score,
            "shots": g["shots"], "faceoffs": g["faceoffs"],
            "sogDiff": signed_int(g["shotsDiff"]), "foDiff": signed_int(g["foDiff"]),
            "sog1st": sum_period_shots(players, "sog1st"), "sog2nd": sum_period_shots(players, "sog2nd"),
            "sog3rd": sum_period_shots(players, "sog3rd"),
            "goalsForCount": len(gf), "goalsAgainstCount": len(ga),
            "ppGoalsFor": count_type(gf, "pp"), "shGoalsFor": count_type(gf, "sh"), "ppGoalsAgainst": count_type(ga, "pp"),
            "goaliesActive": [{"goalie": r["goalie"], "sv": r["sv"], "ga": r["ga"], "svPct": r["svPct"]} for r in gl_by.get(gid, [])],
            "scoringSummary": scoring_summary_for_game(gf, ga),
        })

    games_out = []
    for ctx in contexts:
        gid = ctx["game"]
        signals, points, practice = game_signals_and_fallback(ctx)
        h = payload_hash({"signals": signals, "scoringSummary": ctx["scoringSummary"], "model": model})
        cached = prev_games.get(gid)
        ai_text = False
        # Reuse cached text only if it was AI-written (or there is no Gemini key); computed fallback text is retried.
        if (cached and cached.get("_hash") == h and cached.get("keyPointsAndTakeaways")
                and cached.get("practiceAndTacticalFocus") and (cached.get("ai") or not gemini)):
            points, practice, ai_text = cached["keyPointsAndTakeaways"], cached["practiceAndTacticalFocus"], bool(cached.get("ai"))
        elif gemini:
            prompt = (
                f"You are a youth {SUBTITLE} ice hockey coaching assistant for the {TEAM_NAME}. "
                "Using ONLY the computed game signals and scoring facts below, write concise, practical coaching bullets. "
                "Do not invent statistics not present in the input.\n"
                "Return strict JSON matching this schema:\n"
                '{"keyPointsAndTakeaways": ["..."], "practiceAndTacticalFocus": ["..."]}\n'
                "Keep each array to 2-4 crisp, actionable bullets.\n\n"
                f"Game: {gid} vs {ctx['opponent']}\n"
                f"Signals: {json.dumps(signals, ensure_ascii=False)}\n"
                f"Scoring Summary: {json.dumps(ctx['scoringSummary'], ensure_ascii=False)}"
            )
            try:
                got = non_empty(ask_gemini(gemini, model, prompt), "keyPointsAndTakeaways", "practiceAndTacticalFocus")
                if got:
                    points, practice, ai_text = got[0], got[1], True
            except Exception as exc:
                print(f"[CoachesCorner] Game {gid} fell back to computed text: {exc}")

        games_out.append({
            "game": gid, "opponent": ctx["opponent"], "result": ctx["result"], "score": ctx["score"],
            "scoringSummary": with_clip_urls(ctx["scoringSummary"], clips.get(gid), gid),
            "keyPointsAndTakeaways": points, "practiceAndTacticalFocus": practice, "_hash": h, "ai": ai_text,
        })

    seasons = {}
    for scopes in scope_combos():
        ctxs = [c for c in contexts if c["scope"] in scopes]
        if not ctxs:
            continue
        label = " + ".join(SCOPE_LABELS[s] for s in scopes)
        kpis = kpis_for(scopes, blocks,
                        [r for r in goals_for if scope_of(r["game"]) in scopes],
                        [r for r in goals_against if scope_of(r["game"]) in scopes])
        totals = aggregate_players([r for r in skaters if scope_of(r["game"]) in scopes])
        signals, highlights, improvements = season_signals_and_fallback(label, ctxs, kpis, totals)
        h = payload_hash({"seasonSignals": signals, "model": model})
        key = combo_key(scopes)
        cached = prev_seasons.get(key) or {}
        ai_text = False
        if (cached.get("_hash") == h and cached.get("keyHighlights") and cached.get("pointsOfImprovement")
                and (cached.get("ai") or not gemini)):
            highlights, improvements, ai_text = cached["keyHighlights"], cached["pointsOfImprovement"], bool(cached.get("ai"))
        elif gemini:
            prompt = (
                f"You are a youth {SUBTITLE} ice hockey coaching assistant for the {TEAM_NAME}. "
                "Using ONLY the season summary signals below, write two concise coaching sections:\n"
                "1. keyHighlights: What's working well (record, scoring, special teams, shot/faceoff trends, top contributors).\n"
                "2. pointsOfImprovement: Where to focus (defensive/faceoff/period/special-team trends).\n"
                "Do not invent numbers or facts not in the input.\n"
                "Return strict JSON matching this schema:\n"
                '{"keyHighlights": ["..."], "pointsOfImprovement": ["..."]}\n'
                "Keep each array to 3-5 clear, concise bullets.\n\n"
                f"Season Signals: {json.dumps(signals, ensure_ascii=False)}"
            )
            try:
                got = non_empty(ask_gemini(gemini, model, prompt), "keyHighlights", "pointsOfImprovement")
                if got:
                    highlights, improvements, ai_text = got[0], got[1], True
            except Exception as exc:
                print(f"[CoachesCorner] Season '{key}' fell back to computed text: {exc}")
        seasons[key] = {"keyHighlights": highlights, "pointsOfImprovement": improvements, "_hash": h, "ai": ai_text}

    return {"games": games_out, "seasons": seasons}


# --- Google Drive goal clips ------------------------------------------------
def drive_list(service, query):
    files, token = [], None
    while True:
        resp = service.files().list(
            q=query, fields="nextPageToken, files(id, name)", pageSize=1000, pageToken=token,
            supportsAllDrives=True, includeItemsFromAllDrives=True,
        ).execute()
        files.extend(resp.get("files", []))
        token = resp.get("nextPageToken")
        if not token:
            return files


def norm_name(text):
    return re.sub(r"[^a-z0-9]+", "", str(text).lower())


def game_score_pair(game):
    """Final score as a sorted tuple (order-independent, so 'WIN (3-1)' and 'LOSS (4-1)' folders both compare)."""
    nums = re.findall(r"\d+", parse_result_and_score(game.get("result"))[1])
    return tuple(sorted(int(n) for n in nums[:2])) if len(nums) >= 2 else None


def match_tourney_game(folder_name, tourney_games, claimed):
    """Pick the (unclaimed) tournament game whose opponent name appears in the folder name."""
    folder = norm_name(folder_name)
    folder_words = {w for w in re.findall(r"[a-z0-9]+", folder_name.lower()) if len(w) >= 4}
    m = re.search(r"\((\d+)\s*-\s*(\d+)\)", folder_name)
    folder_score = tuple(sorted((int(m.group(1)), int(m.group(2))))) if m else None
    best, best_score = None, 0
    for g in tourney_games:
        if g["game"] in claimed or not g["opponent"]:
            continue
        opp = norm_name(g["opponent"])
        opp_words = {w for w in re.findall(r"[a-z0-9]+", g["opponent"].lower()) if len(w) >= 4}
        score = 100 if opp and opp in folder else len(opp_words & folder_words) * 10
        if score and folder_score and folder_score == game_score_pair(g):
            score += 5  # folder name ends with the final score, e.g. "WIN (3-1)" - breaks ties (same opponent twice)
        if score > best_score:  # ties keep the earliest game in the sheet
            best, best_score = g, score
    return best


def read_clip_folder(service, folder_id, gid):
    """Clips for one game: from its 'goals' subfolder (or the folder itself if there is none)."""
    subs = drive_list(service, f"'{folder_id}' in parents and mimeType = '{DRIVE_FOLDER_MIME}' and trashed = false")
    goals_dir = next((x for x in subs if x["name"].strip().lower() == "goals"), None)
    files = drive_list(service, f"'{(goals_dir or {'id': folder_id})['id']}' in parents and mimeType != '{DRIVE_FOLDER_MIME}' and trashed = false")
    entry = {"for": {}, "against": {}}
    for f in sorted(files, key=lambda x: x["name"]):
        fm = CLIP_FILE_RE.match(f["name"].strip())
        if not fm:
            print(f"[Drive] {gid}: ignoring file with unexpected name: {f['name']}")
            continue
        side = "for" if fm.group(1).strip().lower() == CLIP_TEAM_NAME.lower() else "against"
        entry[side].setdefault(int(fm.group(2)), f"https://drive.google.com/file/d/{f['id']}/view")
    return entry


def fetch_goal_clips(games=None):
    """{game_id: {"for": {n: url}, "against": {n: url}}}.

    Root folder layout:
      GAME01 - ... / goals / a-Wolverines-goal-1.mp4        -> G1
      <Any other folder, e.g. 'Dan Pulham Tourney (London)'> / <folder named with the opponent> / goals / ...
          -> matched to the tournament game by opponent name
    """
    try:
        service = build("drive", "v3", credentials=load_credentials(DRIVE_SCOPES), cache_discovery=False)
        root_id = (os.environ.get("DRIVE_FOLDER_ID") or "").strip()
        if not root_id:
            name = (os.environ.get("DRIVE_FOLDER_NAME") or DEFAULT_DRIVE_FOLDER_NAME).replace("'", "\\'")
            found = drive_list(service, f"name = '{name}' and mimeType = '{DRIVE_FOLDER_MIME}' and trashed = false")
            if not found:
                print(f"[Drive] Folder '{name}' not found (is it shared with the service account?). No clip links.")
                return {}
            root_id = found[0]["id"]

        clips = {}
        tourney_games = [g for g in (games or []) if g["scope"] == "tourneys"]
        claimed = set()
        folders = drive_list(service, f"'{root_id}' in parents and mimeType = '{DRIVE_FOLDER_MIME}' and trashed = false")
        for folder in sorted(folders, key=lambda f: f["name"]):
            m = GAME_FOLDER_RE.match(folder["name"])
            if m:  # regular season
                gid = f"G{int(m.group(1))}"
                clips[gid] = read_clip_folder(service, folder["id"], gid)
                print(f"[Drive] {gid}: {len(clips[gid]['for'])} clip(s) for, {len(clips[gid]['against'])} against")
                continue

            # Any other folder = a tournament; each sub-folder is one game named after the opponent
            sub_games = sorted(
                drive_list(service, f"'{folder['id']}' in parents and mimeType = '{DRIVE_FOLDER_MIME}' and trashed = false"),
                key=lambda f: f["name"],
            )
            if not sub_games:
                continue
            for sg in sub_games:
                game = match_tourney_game(sg["name"], tourney_games, claimed)
                if not game:
                    print(f"[Drive] '{folder['name']}' / '{sg['name']}': no tournament game with a matching opponent - skipped.")
                    continue
                claimed.add(game["game"])
                clips[game["game"]] = read_clip_folder(service, sg["id"], game["game"])
                c = clips[game["game"]]
                print(f"[Drive] '{folder['name']}' / '{sg['name']}' -> {game['game']} (vs {game['opponent']}): "
                      f"{len(c['for'])} clip(s) for, {len(c['against'])} against")
        unmatched = [g["game"] + " vs " + g["opponent"] for g in tourney_games if g["game"] not in claimed]
        if unmatched:
            print(f"[Drive] Tournament games with no clip folder: {', '.join(unmatched)}")
        if not clips:
            print("[Drive] No clip folders found. No clip links.")
        return clips
    except Exception as exc:
        print(f"[Drive] Could not load goal clips (site built without them): {exc}")
        return {}


def with_clip_urls(summary, game_clips, gid=""):
    """Attach clipUrl to the Nth goal of a game's scoring summary."""
    if not game_clips:
        return summary
    out = dict(summary)
    for side, key in (("for", "goalsFor"), ("against", "goalsAgainst")):
        clips = game_clips.get(side, {})
        out[key] = [{**item, **({"clipUrl": clips[i]} if clips.get(i) else {})} for i, item in enumerate(summary.get(key, []), 1)]
        extra = sorted(n for n in clips if n > len(summary.get(key, [])))
        if extra:
            print(f"[Drive] {gid}: clip(s) {extra} ({side}) have no matching goal in the sheet.")
    return out


def rows_with_clip_urls(rows, side, clips):
    """Attach clipUrl to each GoalsFor/GoalsAgainst row (Nth row of a game = goal N)."""
    if not clips:
        return rows
    counters, out = {}, []
    for row in rows:
        counters[row["game"]] = counters.get(row["game"], 0) + 1
        url = (clips.get(row["game"]) or {}).get(side, {}).get(counters[row["game"]])
        out.append({**row, "clipUrl": url} if url else row)
    return out


# --- Previous build (Coach's Corner cache) ----------------------------------
def load_previous_cache(access_code):
    """(games_by_id, seasons_by_combo) from the last data.json so unchanged text isn't regenerated."""
    try:
        with open("data.json", "r", encoding="utf-8") as f:
            obj = json.load(f)
        if isinstance(obj, dict) and obj.get("encrypted"):
            if not access_code:
                return {}, {}
            obj = decrypt_payload(obj, access_code)
        cc = obj.get("coachesCorner") or {}
        games = {game_id(g.get("game")): g for g in cc.get("games") or [] if g.get("_hash")}
        return games, cc.get("seasons") or {}
    except Exception:
        return {}, {}


# --- Build ------------------------------------------------------------------
def print_diagnostics(tabs, games, skaters, goalies, blocks):
    print(f"[Check] PlayerStats headers: {tabs['PlayerStats'][0] if tabs['PlayerStats'] else '(empty)'}")
    print(f"[Check] TeamStats headers:   {tabs['TeamStats'][0] if tabs['TeamStats'] else '(empty)'}")
    for scope in SCOPE_ORDER:
        team_games = {g["game"] for g in games if g["scope"] == scope}
        player_games = {r["game"] for r in skaters if scope_of(r["game"]) == scope}
        record_games = sum(b["w"] + b["l"] + b["t"] for n in SCOPE_BLOCKS[scope] for b in [blocks[n]])
        print(f"[Check] {scope:9s} TeamStats games={len(team_games)}  PlayerStats games={len(player_games)}  record total={record_games}")
        if team_games != player_games:
            print(f"[Check]   !! game lists differ. Only in TeamStats: {sorted(team_games - player_games)} | only in PlayerStats: {sorted(player_games - team_games)}")
    goalie_counts = [f"#{n}={sum(1 for r in goalies if r['goalie'] == n)}" for n in GOALIE_NUMBERS]
    print(f"[Check] goalie game rows: {', '.join(goalie_counts)}")


def build_payload(tabs, clips, prev, gemini, model):
    games = parse_team_games(tabs["TeamStats"])
    skaters, goalies = parse_player_stats(tabs["PlayerStats"])
    goals_for = parse_goals(tabs["GoalsFor"])
    goals_against = parse_goals(tabs["GoalsAgainst"], against=True)
    blocks = parse_team_blocks(tabs["TeamStats"])
    print_diagnostics(tabs, games, skaters, goalies, blocks)

    return {
        "meta": {"team": TEAM_NAME, "subtitle": SUBTITLE},
        "games": games,
        "skaterGames": skaters,
        "goalieGames": goalies,
        "goalsFor": rows_with_clip_urls(goals_for, "for", clips),
        "goalsAgainst": rows_with_clip_urls(goals_against, "against", clips),
        "teamBlocks": blocks,
        "coachesCorner": build_coaches_corner(games, skaters, goalies, goals_for, goals_against, blocks, clips, prev, gemini, model),
    }


def main():
    spreadsheet_id = os.environ.get("SPREADSHEET_ID") or DEFAULT_SPREADSHEET_ID
    access_code = (os.environ.get("SITE_ACCESS_CODE") or "").strip()
    model = (os.environ.get("GEMINI_MODEL") or DEFAULT_GEMINI_MODEL).strip()

    tabs = fetch_all_tabs(spreadsheet_id)
    clips = fetch_goal_clips(parse_team_games(tabs["TeamStats"]))
    payload = build_payload(tabs, clips, load_previous_cache(access_code), make_gemini_client(), model)

    output = encrypt_payload(payload, access_code) if access_code else payload
    with open("data.json", "w", encoding="utf-8") as f:
        json.dump(output, f, indent=2)
    print(
        f"Wrote data.json ({'encrypted' if access_code else 'unencrypted'}): {len(payload['games'])} games, "
        f"{len(payload['skaterGames'])} skater rows, {len(payload['goalieGames'])} goalie rows, "
        f"{len(payload['goalsFor'])} goals for, {len(payload['goalsAgainst'])} goals against."
    )


if __name__ == "__main__":
    main()
