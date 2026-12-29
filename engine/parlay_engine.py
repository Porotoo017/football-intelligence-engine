#!/usr/bin/env python3
"""
Football Intelligence Pro — Live Multi-League Quant Engine & Self-Growing SQLite History
Queries ESPN Public Soccer API across Argentina (LPF, Primera Nacional, Copa, Supercopa),
Brazil (Brasileirao Serie A & B), ALL UEFA competitions, ALL National Team competitions
(FIFA World Cup & Qualifiers, Friendlies, Copa America, Concacaf, AFCON, Nations League),
CONMEBOL (Libertadores, Sudamericana, Recopa), and Top European Leagues.
"""

from __future__ import annotations

import json
import math
import os
import re
import sqlite3
import threading
import unicodedata
import urllib.parse
import urllib.request
from collections import Counter
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_PATH = os.environ.get("QUANT_DB_PATH", os.path.join(REPO_ROOT, "data", "quant_master.db"))
OUTPUT_JSON_PATH = os.environ.get("OUTPUT_JSON_PATH", os.path.join(REPO_ROOT, "data", "parlay_engine_output.json"))
LEGACY_OUTPUT_PATH = os.path.join(REPO_ROOT, "parlay_engine_output.json")
TEAMS_HISTORY_PATH = os.path.join(REPO_ROOT, "data", "teams_history.json")
REPORT_MD_PATH = os.path.join(REPO_ROOT, "REPORT_ACTUAL.md")

ESPN_BASE = "https://site.api.espn.com/apis/site/v2/sports/soccer"
ESPN_STANDINGS_BASE = "https://site.api.espn.com/apis/v2/sports/soccer"
USER_AGENT = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36"

TARGET_LEAGUES: List[Dict[str, str]] = [
    # PRIORIDAD 1: Fútbol Argentino (LPF, Primera Nacional, Copa, Supercopa, Amistosos)
    {"slug": "arg.1", "name": "Liga Profesional Argentina", "group": "arg"},
    {"slug": "arg.2", "name": "Primera Nacional (Argentina)", "group": "arg"},
    {"slug": "arg.copa", "name": "Copa Argentina", "group": "arg"},
    {"slug": "arg.supercopa", "name": "Supercopa Argentina", "group": "arg"},
    # PRIORIDAD 2: Copas Sudamericanas CONMEBOL
    {"slug": "conmebol.libertadores", "name": "Copa Libertadores", "group": "conmebol"},
    {"slug": "conmebol.sudamericana", "name": "Copa Sudamericana", "group": "conmebol"},
    {"slug": "conmebol.recopa", "name": "Recopa Sudamericana", "group": "conmebol"},
    # PRIORIDAD 3: Próximo Mundial, Eliminatorias y Amistosos Internacionales
    {"slug": "fifa.world", "name": "Próximo Mundial FIFA", "group": "nat"},
    {"slug": "fifa.worldq.conmebol", "name": "Eliminatorias CONMEBOL", "group": "nat"},
    {"slug": "fifa.worldq.uefa", "name": "Eliminatorias Mundial UEFA", "group": "uefa_nat"},
    {"slug": "fifa.worldq.concacaf", "name": "Eliminatorias Concacaf", "group": "nat"},
    {"slug": "fifa.worldq.afc", "name": "Eliminatorias Asia (AFC)", "group": "nat"},
    {"slug": "fifa.worldq.caf", "name": "Eliminatorias África (CAF)", "group": "nat"},
    {"slug": "fifa.worldq.ofc", "name": "Eliminatorias Oceanía (OFC)", "group": "nat"},
    {"slug": "fifa.friendly", "name": "Amistosos Internacionales", "group": "nat"},
    {"slug": "conmebol.america", "name": "Copa América", "group": "nat"},
    {"slug": "concacaf.nations.league", "name": "Concacaf Nations League", "group": "nat"},
    {"slug": "concacaf.gold", "name": "Concacaf Gold Cup", "group": "nat"},
    {"slug": "caf.nations", "name": "Copa Africana de Naciones", "group": "nat"},
    {"slug": "fifa.cwc", "name": "Mundial de Clubes FIFA", "group": "conmebol"},
    {"slug": "fifa.olympics", "name": "JJ.OO. Fútbol", "group": "nat"},
    {"slug": "fifa.w.olympics", "name": "JJ.OO. Fútbol Fem.", "group": "nat"},
    {"slug": "fifa.wwc", "name": "Mundial Femenino FIFA", "group": "nat"},
    # PRIORIDAD 4: Todos los Campeonatos UEFA
    {"slug": "uefa.champions", "name": "UEFA Champions League", "group": "uefa"},
    {"slug": "uefa.europa", "name": "UEFA Europa League", "group": "uefa"},
    {"slug": "uefa.europa.conf", "name": "UEFA Conference League", "group": "uefa"},
    {"slug": "uefa.nations", "name": "UEFA Nations League", "group": "uefa_nat"},
    {"slug": "uefa.euro", "name": "UEFA Eurocopa", "group": "uefa_nat"},
    {"slug": "uefa.super_cup", "name": "Supercopa UEFA", "group": "uefa"},
    {"slug": "uefa.wchampions", "name": "UEFA Champions Femenina", "group": "uefa"},
    # PRIORIDAD 5: Todas las Ligas de Europa + Liga Portuguesa
    {"slug": "por.1", "name": "Liga Portugal (Primeira Liga)", "group": "euro_dom"},
    {"slug": "por.taca.portugal", "name": "Taça de Portugal", "group": "euro_dom"},
    {"slug": "eng.1", "name": "Premier League (Inglaterra)", "group": "euro_dom"},
    {"slug": "eng.fa", "name": "FA Cup (Inglaterra)", "group": "euro_dom"},
    {"slug": "eng.league_cup", "name": "Carabao Cup (Inglaterra)", "group": "euro_dom"},
    {"slug": "eng.charity", "name": "Community Shield", "group": "euro_dom"},
    {"slug": "esp.1", "name": "LaLiga (España)", "group": "euro_dom"},
    {"slug": "esp.copa_del_rey", "name": "Copa del Rey (España)", "group": "euro_dom"},
    {"slug": "esp.super_cup", "name": "Supercopa de España", "group": "euro_dom"},
    {"slug": "ita.1", "name": "Serie A (Italia)", "group": "euro_dom"},
    {"slug": "ita.super_cup", "name": "Supercoppa Italiana", "group": "euro_dom"},
    {"slug": "ita.coppa_italia", "name": "Coppa Italia", "group": "euro_dom"},
    {"slug": "ger.1", "name": "Bundesliga (Alemania)", "group": "euro_dom"},
    {"slug": "ger.dfb_pokal", "name": "DFB-Pokal (Alemania)", "group": "euro_dom"},
    {"slug": "ger.super_cup", "name": "Supercopa de Alemania", "group": "euro_dom"},
    {"slug": "fra.1", "name": "Ligue 1 (Francia)", "group": "euro_dom"},
    {"slug": "fra.coupe_de_france", "name": "Coupe de France", "group": "euro_dom"},
    {"slug": "ned.1", "name": "Eredivisie (Países Bajos)", "group": "euro_dom"},
    {"slug": "ned.cup", "name": "KNVB Beker (Países Bajos)", "group": "euro_dom"},
    {"slug": "bel.1", "name": "Liga Bélgica (Pro League)", "group": "euro_dom"},
    {"slug": "tur.1", "name": "Süper Lig (Turquía)", "group": "euro_dom"},
    {"slug": "sco.1", "name": "Premiership (Escocia)", "group": "euro_dom"},
    {"slug": "sco.cis", "name": "Scottish League Cup", "group": "euro_dom"},
    {"slug": "gre.1", "name": "Super League (Grecia)", "group": "euro_dom"},
    {"slug": "sui.1", "name": "Super League (Suiza)", "group": "euro_dom"},
    {"slug": "aut.1", "name": "Bundesliga (Austria)", "group": "euro_dom"},
    {"slug": "den.1", "name": "Superliga (Dinamarca)", "group": "euro_dom"},
    {"slug": "nor.1", "name": "Eliteserien (Noruega)", "group": "euro_dom"},
    {"slug": "swe.1", "name": "Allsvenskan (Suecia)", "group": "euro_dom"},
    {"slug": "rou.1", "name": "SuperLiga (Rumania)", "group": "euro_dom"},
    {"slug": "eng.2", "name": "Championship (Inglaterra)", "group": "euro_dom"},
    {"slug": "esp.2", "name": "LaLiga 2 (España)", "group": "euro_dom"},
    {"slug": "ita.2", "name": "Serie B (Italia)", "group": "euro_dom"},
    {"slug": "ger.2", "name": "2. Bundesliga (Alemania)", "group": "euro_dom"},
    {"slug": "fra.2", "name": "Ligue 2 (Francia)", "group": "euro_dom"},
    # PRIORIDAD 6: Brasileirão y Todo el Fútbol de Latinoamérica
    {"slug": "bra.1", "name": "Brasileirão Série A", "group": "latam"},
    {"slug": "bra.2", "name": "Brasileirão Série B", "group": "latam"},
    {"slug": "mex.1", "name": "Liga MX (México)", "group": "latam"},
    {"slug": "mex.copa_mx", "name": "Copa MX (México)", "group": "latam"},
    {"slug": "col.1", "name": "Liga BetPlay (Colombia)", "group": "latam"},
    {"slug": "col.copa", "name": "Copa Colombia", "group": "latam"},
    {"slug": "uru.1", "name": "Liga AUF (Uruguay)", "group": "latam"},
    {"slug": "chi.1", "name": "Primera División (Chile)", "group": "latam"},
    {"slug": "par.1", "name": "Primera División (Paraguay)", "group": "latam"},
    {"slug": "ecu.1", "name": "LigaPro (Ecuador)", "group": "latam"},
    {"slug": "per.1", "name": "Liga 1 (Perú)", "group": "latam"},
    {"slug": "bol.1", "name": "División Profesional (Bolivia)", "group": "latam"},
    {"slug": "ven.1", "name": "Liga FUTVE (Venezuela)", "group": "latam"},
    {"slug": "crc.1", "name": "Primera División (Costa Rica)", "group": "latam"},
    {"slug": "concacaf.champions", "name": "Concacaf Champions Cup", "group": "latam"},
    # PRIORIDAD 7: MLS
    {"slug": "usa.1", "name": "MLS (EE.UU.)", "group": "mls"},
    {"slug": "ksa.1", "name": "Saudi Pro League", "group": "euro_dom"},
    {"slug": "afc.champions", "name": "AFC Champions League Elite", "group": "uefa"},
    # Amistosos de Clubes (detecta amistosos argentinos y principales cruces)
    {"slug": "club.friendly", "name": "Amistosos de Clubes", "group": "friendly"},
]

CLUB_DIRECTORY_LEAGUES: List[Dict[str, str]] = [lg for lg in TARGET_LEAGUES if lg["slug"] != "club.friendly"]

DOMESTIC_PRIORITY = {
    "arg.1": 1, "arg.2": 2, "arg.copa": 3, "arg.supercopa": 4, "arg.friendly": 5,
    "conmebol.libertadores": 10, "conmebol.sudamericana": 11, "conmebol.recopa": 12,
    "fifa.world": 20, "fifa.worldq.conmebol": 21, "fifa.worldq.uefa": 22,
    "fifa.worldq.concacaf": 23, "fifa.worldq.afc": 24, "fifa.worldq.caf": 25,
    "fifa.worldq.ofc": 26, "fifa.friendly": 27, "conmebol.america": 28,
    "concacaf.nations.league": 29, "concacaf.gold": 30, "caf.nations": 31, "fifa.cwc": 32,
    "uefa.champions": 40, "uefa.europa": 41, "uefa.europa.conf": 42,
    "uefa.nations": 43, "uefa.euro": 44, "uefa.super_cup": 45, "uefa.wchampions": 46,
    "por.1": 50, "por.taca.portugal": 56, "eng.1": 51, "eng.fa": 55, "eng.league_cup": 55, "eng.charity": 55, "esp.1": 52, "esp.copa_del_rey": 55, "esp.super_cup": 52, "ita.1": 53, "ita.super_cup": 53, "ita.coppa_italia": 56, "ger.1": 54, "ger.dfb_pokal": 56, "ger.super_cup": 54, "fra.coupe_de_france": 57, "ned.cup": 58, "sco.cis": 61, "ksa.1": 62, "afc.champions": 47, "col.copa": 74, "mex.copa_mx": 74,
    "fra.1": 55, "ned.1": 56, "bel.1": 57, "tur.1": 58, "sco.1": 59,
    "gre.1": 60, "sui.1": 61, "aut.1": 62, "den.1": 63, "nor.1": 63, "swe.1": 63, "rou.1": 63,
    "eng.2": 64, "esp.2": 65, "ita.2": 66, "ger.2": 67, "fra.2": 68,
    "bra.1": 70, "bra.2": 71, "mex.1": 72, "col.1": 73, "uru.1": 74,
    "chi.1": 75, "par.1": 76, "ecu.1": 77, "per.1": 78, "bol.1": 79,
    "ven.1": 80, "crc.1": 81, "concacaf.champions": 82,
    "usa.1": 85, "club.friendly": 90,
}

ARG_CLUB_KEYWORDS = {
    "boca juniors", "river plate", "racing club", "independiente", "san lorenzo",
    "huracan", "velez sarsfield", "estudiantes", "gimnasia la plata", "rosario central",
    "newell", "talleres", "belgrano", "instituto", "lanus", "banfield",
    "argentinos juniors", "defensa y justicia", "tigre", "platense", "godoy cruz",
    "atletico tucuman", "central cordoba", "sarmiento", "barracas central",
    "deportivo riestra", "union santa fe", "independiente rivadavia", "aldosivi",
    "san martin", "colon", "ferro carril oeste", "chacarita", "quilmes",
    "atlanta", "nueva chicago", "temperley", "almirante brown", "moron",
    "san telmo", "tristan suarez", "all boys", "arsenal sarandi", "patronato",
    "agropecuario", "almagro", "deportivo maipu", "mitre", "guemes",
}

GENERIC_TOKENS = {
    "fc", "cf", "ca", "cd", "ac", "sc", "rc", "ud", "sd", "fk", "sk",
    "club", "atletico", "deportivo", "real", "sporting", "racing",
    "independiente", "central", "united", "city", "de", "la", "el", "del",
}

GOALKEEPER_CODES = {"G", "GK", "ARQ", "POR", "GOALKEEPER", "ARQUERO", "PORTERO"}
FORWARD_CODES = {"F", "FW", "ST", "CF", "LF", "RF", "LW", "RW", "SS", "ST-L", "ST-R", "F-L", "F-R", "F-C", "DEL"}
ATT_MID_CODES = {"AM", "CAM", "AM-L", "AM-R", "AM-C", "LM", "RM", "W", "MF-A"}
DEFENDER_CODES = {"D", "DF", "CD", "CD-L", "CD-R", "CD-C", "CB", "LB", "RB", "LWB", "RWB", "DEF"}

_ROSTER_CACHE: Dict[Tuple[str, str], List[Dict[str, Any]]] = {}
_ROSTER_LOCK = threading.Lock()


WOMEN_LEAGUES = {
    "uefa.wchampions", "fifa.wwc", "fifa.w.olympics", "fifa.shebelieves",
    "uefa.w.euro", "conmebol.libertadores_w",
}

NEUTRAL_LEAGUES = {
    "fifa.world", "conmebol.america", "uefa.euro", "caf.nations", "concacaf.gold",
    "uefa.super_cup", "arg.supercopa", "ita.super_cup", "esp.super_cup",
    "ger.super_cup", "eng.charity", "conmebol.recopa",
}

TEAM_ALIASES = {
    "inter milan": "internazionale",
    "inter de milan": "internazionale",
    "inter": "internazionale",
    "ac milan": "milan",
    "man utd": "manchester united",
    "man city": "manchester city",
    "psg": "paris saint germain",
    "spurs": "tottenham hotspur",
    "wolves": "wolverhampton wanderers",
    "inter miami": "inter miami cf",
    "atletico": "atletico madrid",
    "sporting lisbon": "sporting cp",
    "fc porto": "porto",
    "fc bayern munich": "bayern munich",
    "bayern munchen": "bayern munich",
    "bayer 04 leverkusen": "bayer leverkusen",
}

ESPN_LEAGUE_ID_MAP: Dict[str, str] = {
    "8103": "ita.super_cup", "3956": "ita.coppa_italia", "3918": "eng.fa", "3920": "eng.league_cup",
    "5329": "eng.charity", "3951": "esp.copa_del_rey", "8102": "esp.super_cup", "3954": "ger.dfb_pokal",
    "8101": "ger.super_cup", "3952": "fra.coupe_de_france", "20922": "por.taca.portugal", "3957": "ned.cup",
    "5330": "sco.cis", "21231": "ksa.1", "3902": "afc.champions", "8313": "col.copa", "8206": "mex.copa_mx",
    "700": "eng.1", "740": "esp.1", "730": "ita.1", "720": "ger.1", "710": "fra.1", "715": "por.1",
    "725": "ned.1", "3901": "bel.1", "3946": "tur.1", "735": "sco.1", "3914": "eng.2", "3921": "esp.2",
    "3931": "ita.2", "3927": "ger.2", "3926": "fra.2", "745": "arg.1", "3903": "arg.2", "8107": "arg.copa",
    "8346": "arg.supercopa", "630": "bra.1", "4007": "bra.2", "760": "mex.1", "770": "usa.1",
    "775": "uefa.champions", "776": "uefa.europa", "20296": "uefa.europa.conf",
    "19834": "club.friendly", "19835": "fifa.friendly",
}


def canonical_team_key(name: str) -> str:
    k = clean_wiki_key(name)
    return TEAM_ALIASES.get(k, k)


def scoped_team_key(league_slug: str, name: str) -> str:
    base = canonical_team_key(name)
    return f"{base}::w" if league_slug in WOMEN_LEAGUES else base


def norm_name(s: str) -> str:
    txt = unicodedata.normalize("NFD", (s or "").lower())
    txt = "".join(ch for ch in txt if unicodedata.category(ch) != "Mn")
    out = []
    for ch in txt:
        out.append(ch if ch.isalnum() else " ")
    return " ".join("".join(out).split())


def fetch_json(url: str, timeout: int = 8) -> Optional[Dict[str, Any]]:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            if resp.status != 200:
                return None
            return json.loads(resp.read().decode("utf-8", errors="replace"))
    except Exception:
        return None


def init_and_migrate_db(db_path: str) -> None:
    os.makedirs(os.path.dirname(db_path) or ".", exist_ok=True)
    with sqlite3.connect(db_path) as conn:
        conn.execute("PRAGMA journal_mode = WAL;")
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS historial_equipos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                equipo TEXT NOT NULL,
                liga TEXT NOT NULL,
                temporada TEXT NOT NULL,
                gf INTEGER,
                gc INTEGER,
                xg REAL,
                xga REAL,
                possession REAL,
                fuente TEXT,
                UNIQUE(equipo, liga, temporada)
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS cache_xg (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                equipo TEXT UNIQUE NOT NULL,
                xg REAL NOT NULL,
                xga REAL NOT NULL,
                actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS match_history_log (
                event_id TEXT PRIMARY KEY,
                league_slug TEXT NOT NULL,
                league_name TEXT NOT NULL,
                match_date_utc TEXT NOT NULL,
                home_team TEXT NOT NULL,
                away_team TEXT NOT NULL,
                home_score INTEGER NOT NULL,
                away_score INTEGER NOT NULL,
                home_corners REAL,
                away_corners REAL,
                home_shots_on_target REAL,
                away_shots_on_target REAL,
                home_yellow_cards REAL,
                away_yellow_cards REAL,
                venue TEXT,
                recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS team_rosters (
                team_id TEXT NOT NULL,
                team_name TEXT NOT NULL,
                league_slug TEXT NOT NULL,
                league_name TEXT DEFAULT '',
                crest_url TEXT,
                stadium TEXT DEFAULT '',
                stadium_city TEXT DEFAULT '',
                roster_json TEXT NOT NULL,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (team_id, league_slug)
            )
            """
        )
        cols = {r[1] for r in conn.execute("PRAGMA table_info(team_rosters)")}
        for col, ddl in [
            ("league_name", "TEXT DEFAULT ''"),
            ("stadium", "TEXT DEFAULT ''"),
            ("stadium_city", "TEXT DEFAULT ''"),
        ]:
            if col not in cols:
                conn.execute(f"ALTER TABLE team_rosters ADD COLUMN {col} {ddl}")
        conn.commit()


def load_xg_index(conn: sqlite3.Connection) -> Dict[str, Tuple[float, float, str]]:
    idx: Dict[str, Tuple[float, float, str]] = {}
    for row in conn.execute("SELECT equipo, xg, xga FROM cache_xg"):
        raw_name, xg, xga = str(row[0]), float(row[1]), float(row[2])
        idx[raw_name.lower().strip()] = (xg, xga, raw_name)
        n = norm_name(raw_name)
        if n and n not in idx:
            idx[n] = (xg, xga, raw_name)
    return idx


def lookup_team_xg(team_name: str, xg_index: Dict[str, Tuple[float, float, str]]) -> Tuple[float, float, str]:
    lower = (team_name or "").lower().strip()
    if lower in xg_index:
        xg, xga, src = xg_index[lower]
        return xg, xga, f"quant_master.db ({src})"
    n = norm_name(team_name)
    if n in xg_index:
        xg, xga, src = xg_index[n]
        return xg, xga, f"quant_master.db ({src})"

    n_tokens = [t for t in n.split() if len(t) >= 4 and t not in GENERIC_TOKENS]
    for k, val in xg_index.items():
        k_tokens = [t for t in norm_name(k).split() if len(t) >= 4 and t not in GENERIC_TOKENS]
        if n_tokens and k_tokens and (all(t in k_tokens for t in n_tokens) or all(t in n_tokens for t in k_tokens)):
            return val[0], val[1], f"quant_master.db ({val[2]})"
    return 1.35, 1.25, "baseline_league_prior"


DIXON_COLES_RHO = -0.06
DEFAULT_HOME_GOALS = 1.68
DEFAULT_AWAY_GOALS = 1.40
# v7.7 Ensemble + Full-Season Standings + De-Vigged 3-Way Market Consensus
ELO_WEIGHT = 0.35
ELO_HOME_ADV = 55.0
ELO_K_BASE = 22.0
ELO_PRIOR_SCALE = 90.0
STANDINGS_ANCHOR_WEIGHT = 0.55
MARKET_BLEND_WEIGHT = 0.78
GOALS_DAMP = 0.85
PROB_TEMP = 1.00
SOT_XG_BLEND = 0.30
BAYES_SHRINK = 5.0
SGD_WEIGHT = 0.65
SGD_LR = 0.14
SGD_REG = 0.04
SGD_DAMP = 0.85
SGD_PRIOR_SCALE = 0.60
# Decoupled total damping: keeps sharper 1X2 ratio while lowering O/U & BTTS variance
TOTAL_GOALS_DAMP = 0.55
TOTAL_EWMA_BLEND = 0.50

# Empirical Bayes prop priors (measured on match_history_log: var/mean ~ 0.95-0.99 => Poisson)
PROP_DECAY = 0.18
CORNERS_GLOBAL_PRIOR = 10.08
CORNERS_LG_SHRINK = 14.0
CORNERS_TM_SHRINK = 10.0
CARDS_GLOBAL_PRIOR = 4.08
CARDS_LG_SHRINK = 10.0
CARDS_TM_SHRINK = 8.0
CARDS_CLOSENESS_WEIGHT = 0.35
SOT_GLOBAL_PRIOR = 10.18
SOT_LG_SHRINK = 10.0
SOT_TM_SHRINK = 8.0
SOT_XG_LINK_WEIGHT = 0.35
SOT_PER_GOAL = 3.30
POSTPONED_KEYWORDS = ("postergado", "cancelado", "suspendido", "postponed", "canceled", "cancelled", "suspended", "abandoned")


def poisson_pmf(k: int, lam: float) -> float:
    lam = max(0.05, min(lam, 6.0))
    return (lam ** k * math.exp(-lam)) / math.factorial(k)


def dixon_coles_tau(x: int, y: int, lam_h: float, lam_a: float, rho: float = DIXON_COLES_RHO) -> float:
    if x == 0 and y == 0:
        return max(0.05, 1.0 - lam_h * lam_a * rho)
    if x == 0 and y == 1:
        return max(0.05, 1.0 + lam_h * rho)
    if x == 1 and y == 0:
        return max(0.05, 1.0 + lam_a * rho)
    if x == 1 and y == 1:
        return max(0.05, 1.0 - rho)
    return 1.0


def _fair_odds(prob: float) -> float:
    return round(max(1.01, min(25.0, 1.0 / max(0.04, prob))), 2)


def poisson_over_prob(lam: float, line: float) -> float:
    """Return P(X > line) for Poisson(lam), e.g., line=8.5 -> P(X >= 9)."""
    lam = max(0.15, min(25.0, float(lam)))
    k_max = int(math.floor(line))
    cdf = 0.0
    p = math.exp(-lam)
    for k in range(k_max + 1):
        if k > 0:
            p *= lam / k
        cdf += p
    return max(0.01, min(0.99, 1.0 - cdf))


def apply_decoupled_total_damping(
    lh_ewma: float,
    la_ewma: float,
    lh_sgd: float,
    la_sgd: float,
    bh_eff: float,
    ba_eff: float,
) -> Tuple[float, float]:
    """Blend EWMA & SGD while damping noisy total-goal variance without shifting 1X2 ratio."""
    lh = (1.0 - SGD_WEIGHT) * lh_ewma + SGD_WEIGHT * lh_sgd
    la = (1.0 - SGD_WEIGHT) * la_ewma + SGD_WEIGHT * la_sgd
    tot_base = bh_eff + ba_eff
    tot_cur = max(0.10, lh + la)
    tot_ref = (1.0 - TOTAL_EWMA_BLEND) * tot_cur + TOTAL_EWMA_BLEND * (lh_ewma + la_ewma)
    tot_new = tot_base + TOTAL_GOALS_DAMP * (tot_ref - tot_base)
    scale = tot_new / tot_cur
    return (
        max(0.32, min(3.70, lh * scale)),
        max(0.28, min(3.30, la * scale)),
    )


def compute_poisson_markets(lam_home: float, lam_away: float, rho: float = DIXON_COLES_RHO) -> Dict[str, Any]:
    p_home, p_draw, p_away = 0.0, 0.0, 0.0
    p_o15, p_o25, p_o35, p_o45, p_u35, p_btts = 0.0, 0.0, 0.0, 0.0, 0.0, 0.0
    score_probs: List[Tuple[float, int, int]] = []
    for h in range(8):
        ph = poisson_pmf(h, lam_home)
        for a in range(8):
            p_raw = max(0.0, ph * poisson_pmf(a, lam_away))
            tau = dixon_coles_tau(h, a, lam_home, lam_away, rho) if (h <= 1 and a <= 1 and rho != 0.0) else 1.0
            p = max(0.0, p_raw * tau)
            score_probs.append((p, h, a))
            if h > a:
                p_home += p
            elif h == a:
                p_draw += p
            else:
                p_away += p
            if h + a >= 2:
                p_o15 += p
            if h + a >= 3:
                p_o25 += p
            if h + a >= 4:
                p_o35 += p
            else:
                p_u35 += p
            if h + a >= 5:
                p_o45 += p
            if h >= 1 and a >= 1:
                p_btts += p
    total = max(1e-9, p_home + p_draw + p_away)
    p_home /= total
    p_draw /= total
    p_away /= total
    p_o15 /= total
    p_o25 /= total
    p_o35 /= total
    p_o45 /= total
    p_u35 /= total
    p_btts /= total
    score_probs.sort(reverse=True, key=lambda t: t[0])
    top_scores = [
        {"score": f"{h}-{a}", "prob": round(sp / total, 4)}
        for sp, h, a in score_probs[:3]
    ]
    best_score = f"{score_probs[0][1]}-{score_probs[0][2]}" if score_probs else smart_projected_score(lam_home, lam_away)
    ent = -sum(p * math.log(max(1e-9, p)) for p in (p_home, p_draw, p_away)) / math.log(3.0)
    return {
        "probHome": round(p_home, 4),
        "probDraw": round(p_draw, 4),
        "probAway": round(p_away, 4),
        "prob1X": round(p_home + p_draw, 4),
        "probX2": round(p_draw + p_away, 4),
        "prob12": round(p_home + p_away, 4),
        "probOver15": round(p_o15, 4),
        "probUnder15": round(1.0 - p_o15, 4),
        "probOver25": round(p_o25, 4),
        "probUnder25": round(1.0 - p_o25, 4),
        "probOver35": round(p_o35, 4),
        "probUnder35": round(p_u35, 4),
        "probOver45": round(p_o45, 4),
        "probUnder45": round(1.0 - p_o45, 4),
        "probBtts": round(p_btts, 4),
        "probBttsNo": round(1.0 - p_btts, 4),
        "likelyScore": best_score,
        "topScores": top_scores,
        "expectedTotalGoals": round(lam_home + lam_away, 2),
        "goalDiff": round(lam_home - lam_away, 2),
        "fairOddsHome": _fair_odds(p_home),
        "fairOddsDraw": _fair_odds(p_draw),
        "fairOddsAway": _fair_odds(p_away),
        "fairOdds1X": _fair_odds(p_home + p_draw),
        "fairOddsX2": _fair_odds(p_draw + p_away),
        "fairOdds12": _fair_odds(p_home + p_away),
        "fairOddsOver15": _fair_odds(p_o15),
        "fairOddsOver25": _fair_odds(p_o25),
        "fairOddsUnder25": _fair_odds(1.0 - p_o25),
        "fairOddsUnder35": _fair_odds(p_u35),
        "fairOddsUnder45": _fair_odds(1.0 - p_o45),
        "fairOddsBtts": _fair_odds(p_btts),
        "fairOddsBttsNo": _fair_odds(1.0 - p_btts),
        "entropy": round(ent, 3),
        "model": "dixon-coles-elo-sgd-v7.5",
        "rho": rho,
    }


def load_league_baselines(conn: sqlite3.Connection) -> Tuple[Dict[str, Tuple[float, float, int]], float, float]:
    """Compute empirical Bayes league-level home/away goal baselines from real finished matches."""
    rows = conn.execute(
        """
        SELECT league_slug, home_score, away_score
        FROM match_history_log
        WHERE match_date_utc <= ?
        """,
        (datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%MZ"),),
    ).fetchall()
    if not rows:
        return {}, DEFAULT_HOME_GOALS, DEFAULT_AWAY_GOALS
    g_h = sum(float(r[1]) for r in rows) / len(rows)
    g_a = sum(float(r[2]) for r in rows) / len(rows)
    g_h = max(1.2, min(2.1, g_h))
    g_a = max(0.95, min(1.8, g_a))
    buckets: Dict[str, List[Tuple[float, float]]] = {}
    for slug, hs, aws in rows:
        buckets.setdefault(str(slug), []).append((float(hs), float(aws)))
    out: Dict[str, Tuple[float, float, int]] = {}
    prior_n = 15.0
    for slug, vals in buckets.items():
        n = len(vals)
        lh = (prior_n * g_h + sum(v[0] for v in vals)) / (prior_n + n)
        la = (prior_n * g_a + sum(v[1] for v in vals)) / (prior_n + n)
        out[slug] = (round(lh, 3), round(la, 3), n)
    return out, round(g_h, 3), round(g_a, 3)


def compute_form_points_ratio(form_str: str) -> Optional[float]:
    cleaned = [c for c in str(form_str or "").upper() if c in ("W", "D", "L")]
    if not cleaned:
        return None
    # Most recent match is usually last in ESPN form string
    weights = [0.65 + 0.12 * i for i in range(len(cleaned))]
    pts = [3.0 if c == "W" else (1.0 if c == "D" else 0.0) for c in cleaned]
    return sum(w * pt for w, pt in zip(weights, pts)) / (3.0 * sum(weights))


def parse_market_odds_edge(
    raw_odds: Optional[str],
    home_abbr: str,
    away_abbr: str,
    home_name: str,
    away_name: str,
    markets: Dict[str, Any],
) -> Optional[Dict[str, Any]]:
    if not raw_odds:
        return None
    s = str(raw_odds).strip()
    m = re.match(r"^([A-Za-z0-9.]+)\s+([+-]\d+|EVEN|EV)$", s, re.I)
    if not m:
        return None
    fav_code, price_str = m.group(1).upper(), m.group(2).upper()
    if price_str in ("EVEN", "EV"):
        implied = 0.5
        dec_odds = 2.0
    else:
        val = int(price_str)
        if val < 0:
            implied = (-val) / (-val + 100.0)
            dec_odds = 1.0 + 100.0 / (-val)
        else:
            implied = 100.0 / (val + 100.0)
            dec_odds = 1.0 + val / 100.0
    hn = (home_abbr or "").upper()
    an = (away_abbr or "").upper()
    if fav_code == hn or (len(fav_code) >= 2 and norm_name(home_name).startswith(fav_code.lower())):
        side = "home"
        model_p = markets["probHome"]
    elif fav_code == an or (len(fav_code) >= 2 and norm_name(away_name).startswith(fav_code.lower())):
        side = "away"
        model_p = markets["probAway"]
    else:
        return None
    edge_pct = round((model_p - implied) * 100.0, 1)
    return {
        "raw": s,
        "side": side,
        "decimalOdds": round(dec_odds, 2),
        "impliedProb": round(implied, 4),
        "modelProb": round(model_p, 4),
        "edgePct": edge_pct,
        "hasValue": edge_pct >= 3.5,
    }


FRIENDLY_LEAGUES = {"club.friendly", "arg.friendly", "fifa.friendly"}


def is_friendly_league(slug: str) -> bool:
    return (slug or "") in FRIENDLY_LEAGUES


def dampen_friendly_markets(markets: Dict[str, Any], shrink: float = 0.30) -> Dict[str, Any]:
    """Pull extreme probabilities toward balanced priors for high-variance friendly matches."""
    out = dict(markets)
    p1 = float(out.get("probHome", 0.38))
    px = float(out.get("probDraw", 0.28))
    p2 = float(out.get("probAway", 0.34))
    p1 = (1.0 - shrink) * p1 + shrink * 0.36
    px = (1.0 - shrink) * px + shrink * 0.30
    p2 = (1.0 - shrink) * p2 + shrink * 0.34
    s = max(1e-9, p1 + px + p2)
    p1, px, p2 = p1 / s, px / s, p2 / s
    out["probHome"] = round(p1, 4)
    out["probDraw"] = round(px, 4)
    out["probAway"] = round(p2, 4)
    out["prob1X"] = round(p1 + px, 4)
    out["probX2"] = round(px + p2, 4)
    out["prob12"] = round(p1 + p2, 4)
    out["fairOddsHome"] = _fair_odds(p1)
    out["fairOddsDraw"] = _fair_odds(px)
    out["fairOddsAway"] = _fair_odds(p2)
    out["fairOdds1X"] = _fair_odds(p1 + px)
    out["fairOddsX2"] = _fair_odds(px + p2)
    out["fairOdds12"] = _fair_odds(p1 + p2)
    for k, prior in (("probOver15", 0.66), ("probOver25", 0.48), ("probOver35", 0.26), ("probUnder35", 0.72), ("probBtts", 0.48)):
        if k in out:
            v = (1.0 - shrink) * float(out[k]) + shrink * prior
            out[k] = round(v, 4)
    if "probOver15" in out:
        out["fairOddsOver15"] = _fair_odds(out["probOver15"])
    if "probOver25" in out:
        out["fairOddsOver25"] = _fair_odds(out["probOver25"])
    if "probUnder35" in out:
        out["fairOddsUnder35"] = _fair_odds(out["probUnder35"])
    if "probBtts" in out:
        out["fairOddsBtts"] = _fair_odds(out["probBtts"])
    return out


def _american_to_decimal(raw: Any) -> Optional[float]:
    if raw is None:
        return None
    s = str(raw).strip().upper()
    if not s or s in ("OFF", "N/A", "-", "NONE"):
        return None
    if s in ("EVEN", "EV"):
        return 2.0
    try:
        val = int(float(s))
    except Exception:
        return None
    if val == 0:
        return None
    if val < 0:
        return 1.0 + 100.0 / (-val)
    return 1.0 + val / 100.0


def _nested_odds_str(obj: Any, *keys: str) -> Any:
    cur = obj
    for k in keys:
        if not isinstance(cur, dict):
            return None
        cur = cur.get(k)
    return cur


def extract_espn_market_bundle(odds_obj: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    """Extract de-vigged 3-way moneyline + O/U probabilities from ESPN/DraftKings odds payload."""
    out: Dict[str, Any] = {
        "details": None,
        "over_under": None,
        "market_3way": None,
        "market_over_prob": None,
    }
    if not isinstance(odds_obj, dict) or not odds_obj:
        return out
    out["details"] = odds_obj.get("details")
    out["over_under"] = odds_obj.get("overUnder")

    h_raw = (
        _nested_odds_str(odds_obj, "moneyline", "home", "close", "odds")
        or _nested_odds_str(odds_obj, "moneyline", "home", "open", "odds")
        or _nested_odds_str(odds_obj, "homeTeamOdds", "moneyLine")
    )
    d_raw = (
        _nested_odds_str(odds_obj, "moneyline", "draw", "close", "odds")
        or _nested_odds_str(odds_obj, "moneyline", "draw", "open", "odds")
        or _nested_odds_str(odds_obj, "drawOdds", "moneyLine")
    )
    a_raw = (
        _nested_odds_str(odds_obj, "moneyline", "away", "close", "odds")
        or _nested_odds_str(odds_obj, "moneyline", "away", "open", "odds")
        or _nested_odds_str(odds_obj, "awayTeamOdds", "moneyLine")
    )
    dh, dd, da = _american_to_decimal(h_raw), _american_to_decimal(d_raw), _american_to_decimal(a_raw)
    if dh and dd and da and min(dh, dd, da) > 1.01:
        ih, id_, ia = 1.0 / dh, 1.0 / dd, 1.0 / da
        overround = ih + id_ + ia
        if 0.96 <= overround <= 1.25:
            ph, pd_, pa = ih / overround, id_ / overround, ia / overround
            if min(ph, pd_, pa) >= 0.008 and max(ph, pd_, pa) <= 0.985:
                out["market_3way"] = {
                    "home": round(ph, 4),
                    "draw": round(pd_, 4),
                    "away": round(pa, 4),
                    "vigPct": round((overround - 1.0) * 100.0, 2),
                    "homeDec": round(dh, 2),
                    "drawDec": round(dd, 2),
                    "awayDec": round(da, 2),
                }

    o_raw = (
        _nested_odds_str(odds_obj, "total", "over", "close", "odds")
        or _nested_odds_str(odds_obj, "total", "over", "open", "odds")
    )
    u_raw = (
        _nested_odds_str(odds_obj, "total", "under", "close", "odds")
        or _nested_odds_str(odds_obj, "total", "under", "open", "odds")
    )
    do_, du_ = _american_to_decimal(o_raw), _american_to_decimal(u_raw)
    if do_ and du_ and min(do_, du_) > 1.01:
        io_, iu_ = 1.0 / do_, 1.0 / du_
        s_ou = io_ + iu_
        if 0.96 <= s_ou <= 1.20:
            out["market_over_prob"] = round(io_ / s_ou, 4)
    return out


def fetch_league_standings_map(slug: str) -> Dict[str, Any]:
    """Fetch full-season ESPN standings for one league slug."""
    if not slug or slug in FRIENDLY_LEAGUES or slug in WOMEN_LEAGUES:
        return {"teams": {}, "avg_g": 1.35}
    data = fetch_json(f"{ESPN_STANDINGS_BASE}/{slug}/standings", timeout=9)
    if not data:
        return {"teams": {}, "avg_g": 1.35}
    entries: List[Dict[str, Any]] = []
    for ch in data.get("children") or []:
        entries.extend(((ch.get("standings") or {}).get("entries") or []))
    if not entries:
        return {"teams": {}, "avg_g": 1.35}
    raw_teams: Dict[str, Dict[str, Any]] = {}
    tot_g = 0.0
    tot_gp = 0.0
    for e in entries:
        t = e.get("team") or {}
        name = str(t.get("displayName") or t.get("name") or "").strip()
        tid = str(t.get("id") or "").strip()
        if not name:
            continue
        stats = {s.get("name"): s.get("value") for s in (e.get("stats") or []) if s.get("name")}
        gp = float(stats.get("gamesPlayed") or 0.0)
        gf = float(stats.get("pointsFor") or 0.0)
        ga = float(stats.get("pointsAgainst") or 0.0)
        pts = float(stats.get("points") or 0.0)
        rank = int(float(stats.get("rank") or 0.0))
        if gp < 1:
            continue
        tot_g += gf
        tot_gp += gp
        raw_teams[norm_name(name)] = {
            "id": tid,
            "name": name,
            "rank": rank,
            "gp": int(gp),
            "gf": int(gf),
            "ga": int(ga),
            "pts": int(pts),
            "ppg": pts / gp,
            "gf_pg": gf / gp,
            "ga_pg": ga / gp,
        }
    avg_g = max(0.85, min(2.0, (tot_g / tot_gp) if tot_gp >= 20 else 1.35))
    k_shrink = 5.0
    teams_out: Dict[str, Dict[str, Any]] = {}
    for nk, info in raw_teams.items():
        gp = float(info["gp"])
        s_att = (info["gf"] + k_shrink * avg_g) / (gp + k_shrink)
        s_def = (info["ga"] + k_shrink * avg_g) / (gp + k_shrink)
        elo_season = 1500.0 + 210.0 * (s_att - s_def) + 55.0 * (info["ppg"] - 1.37)
        info["s_att"] = round(s_att, 3)
        info["s_def"] = round(s_def, 3)
        info["elo_season"] = round(max(1220.0, min(1850.0, elo_season)), 1)
        teams_out[nk] = info
        if info["id"]:
            teams_out[f"id:{info['id']}"] = info
    return {"teams": teams_out, "avg_g": round(avg_g, 3)}


def lookup_standing_entry(standings_bucket: Dict[str, Any], team_id: str, team_name: str) -> Optional[Dict[str, Any]]:
    teams = (standings_bucket or {}).get("teams") or {}
    if not teams:
        return None
    if team_id and f"id:{team_id}" in teams:
        return teams[f"id:{team_id}"]
    nk = norm_name(team_name)
    if nk in teams:
        return teams[nk]
    n_tokens = [t for t in nk.split() if len(t) >= 4]
    if n_tokens:
        for k, v in teams.items():
            if k.startswith("id:"):
                continue
            if all(tok in k for tok in n_tokens):
                return v
    return None


def _fit_lambdas_to_1x2_and_total(
    target_ph: float,
    target_pa: float,
    target_total: float,
    rho: float = DIXON_COLES_RHO,
) -> Tuple[float, float]:
    """Quickly fit (lam_home, lam_away) so Dixon-Coles matches calibrated 1X2 & expected total goals."""
    t = max(1.30, min(4.20, target_total))
    ratio = max(0.08, min(12.0, target_ph / max(0.015, target_pa)))
    # Closed-form initial guess based on log-odds ratio
    diff = math.log(ratio) * 0.42
    lh = max(0.28, min(3.80, (t / 2.0) * math.exp(diff)))
    la = max(0.24, min(3.40, t - lh))
    target_diff = target_ph - target_pa
    for _ in range(16):
        mk = compute_poisson_markets(lh, la, rho)
        err = target_diff - (mk["probHome"] - mk["probAway"])
        if abs(err) < 0.008:
            break
        step = max(-0.22, min(0.22, err * 1.15))
        lh = max(0.25, min(3.90, lh + step))
        la = max(0.22, min(3.50, t - lh))
        tot_now = lh + la
        if tot_now > 0.1:
            scale = t / tot_now
            lh = max(0.25, min(3.90, lh * scale))
            la = max(0.22, min(3.50, la * scale))
    return round(lh, 2), round(la, 2)


def calibrate_markets_with_3way_odds(
    stat_markets: Dict[str, Any],
    lam_home: float,
    lam_away: float,
    market_3way: Dict[str, Any],
    ou_line: Optional[Any],
    ou_over_prob: Optional[float],
    w_mkt: float = MARKET_BLEND_WEIGHT,
) -> Tuple[Dict[str, Any], float, float, float]:
    """Log-linear pool of stat model with de-vigged 3-way odds + consistent Poisson score/OU matrix."""
    w_stat = 1.0 - w_mkt
    pm = [float(market_3way["home"]), float(market_3way["draw"]), float(market_3way["away"])]
    ps = [float(stat_markets["probHome"]), float(stat_markets["probDraw"]), float(stat_markets["probAway"])]
    logs = [w_mkt * math.log(max(1e-6, m)) + w_stat * math.log(max(1e-6, s)) for m, s in zip(pm, ps)]
    mx = max(logs)
    es = [math.exp(x - mx) for x in logs]
    s_es = sum(es)
    ph, pd_, pa = es[0] / s_es, es[1] / s_es, es[2] / s_es

    base_total = lam_home + lam_away
    target_total = base_total
    try:
        if ou_line is not None:
            line_f = float(ou_line)
            if 1.5 <= line_f <= 4.5:
                # Approximate implied expected total goals from bookmaker O/U line & de-vigged over probability
                over_p = float(ou_over_prob) if ou_over_prob is not None else 0.50
                mkt_total = line_f + 0.12 + (over_p - 0.50) * 1.90
                target_total = 0.72 * mkt_total + 0.28 * base_total
    except Exception:
        pass

    cal_lh, cal_la = _fit_lambdas_to_1x2_and_total(ph, pa, target_total, DIXON_COLES_RHO)
    out = compute_poisson_markets(cal_lh, cal_la, DIXON_COLES_RHO)
    out["probHome"] = round(ph, 4)
    out["probDraw"] = round(pd_, 4)
    out["probAway"] = round(pa, 4)
    out["prob1X"] = round(ph + pd_, 4)
    out["probX2"] = round(pd_ + pa, 4)
    out["prob12"] = round(ph + pa, 4)
    out["fairOddsHome"] = _fair_odds(ph)
    out["fairOddsDraw"] = _fair_odds(pd_)
    out["fairOddsAway"] = _fair_odds(pa)
    out["fairOdds1X"] = _fair_odds(ph + pd_)
    out["fairOddsX2"] = _fair_odds(pd_ + pa)
    out["fairOdds12"] = _fair_odds(ph + pa)
    out["goalDiff"] = round(cal_lh - cal_la, 2)
    ent = -sum(p * math.log(max(1e-9, p)) for p in (ph, pd_, pa)) / math.log(3.0)
    out["entropy"] = round(ent, 3)
    out["model"] = "dixon-coles-elo-standings-market-v7.7"
    out["marketCalibrated"] = True
    out["market3Way"] = market_3way

    max_gap = max(abs(pm[i] - ps[i]) for i in range(3))
    return out, cal_lh, cal_la, round(max_gap, 4)


def classify_confidence(
    dc_prob: float,
    markets: Dict[str, Any],
    sources: List[str],
    is_friendly: bool = False,
    market_calibrated: bool = False,
    market_divergence: float = 0.0,
) -> Tuple[str, int]:
    clarity = 1.0 - float(markets.get("entropy", 0.7))  # higher when 1X2 is decisive
    db_bonus = 0.08 if all("quant_master.db" in s for s in sources) else (0.04 if any("quant_master.db" in s for s in sources) else 0.0)
    mkt_bonus = 5.0 if market_calibrated else -4.0
    div_penalty = 8.0 if (market_calibrated and market_divergence >= 0.22) else 0.0
    raw_score = (dc_prob * 68.0) + (clarity * 24.0) + (db_bonus * 100.0) + mkt_bonus - div_penalty
    if is_friendly:
        score = int(max(30, min(58, round(raw_score * 0.78))))
        return "Ajustada", score
    score = int(max(30, min(98, round(raw_score))))
    if dc_prob >= 0.76 and score >= 74:
        return "Alta", score
    if dc_prob >= 0.66 and score >= 62:
        return "Media", score
    return "Ajustada", score


def date_key_and_bucket(iso_utc: str, status: str, now_art: datetime) -> Tuple[str, str, str]:
    try:
        dt_art = datetime.fromisoformat(iso_utc.replace("Z", "+00:00")).astimezone(timezone(timedelta(hours=-3)))
    except Exception:
        return "", "", "past" if status == "finished" else "upcoming"
    dkey = dt_art.strftime("%Y-%m-%d")
    tlabel = dt_art.strftime("%H:%M")
    if status == "postponed":
        return dkey, tlabel, "postponed"
    if status == "live":
        return dkey, tlabel, "live"
    today_d = now_art.date()
    delta = (dt_art.date() - today_d).days
    if status == "finished":
        return dkey, tlabel, "yesterday" if delta == -1 else ("today_finished" if delta == 0 else "past")
    if delta <= 0:
        return dkey, tlabel, "today"
    if delta == 1:
        return dkey, tlabel, "tomorrow"
    return dkey, tlabel, "upcoming"


def _blend_elo_and_calibrate(
    markets: Dict[str, Any],
    home_elo: float,
    away_elo: float,
    elo_w: float = ELO_WEIGHT,
    home_adv: float = ELO_HOME_ADV,
    temp: float = PROB_TEMP,
) -> Dict[str, Any]:
    """Blend Dixon-Coles 1X2 probabilities with dynamic soccer Elo + temperature scaling."""
    eh = home_elo + home_adv
    ea = away_elo
    pe = 1.0 / (1.0 + 10.0 ** ((ea - eh) / 400.0))
    p_d_elo = 0.22 + 0.08 * (1.0 - abs(2.0 * pe - 1.0))
    p_h_elo = pe * (1.0 - p_d_elo)
    p_a_elo = (1.0 - pe) * (1.0 - p_d_elo)

    ph = (1.0 - elo_w) * markets["probHome"] + elo_w * p_h_elo
    pd_ = (1.0 - elo_w) * markets["probDraw"] + elo_w * p_d_elo
    pa = (1.0 - elo_w) * markets["probAway"] + elo_w * p_a_elo

    # Temperature scaling on log-probabilities for sharper calibration
    if temp != 1.0:
        ls = [math.log(max(1e-6, p)) / temp for p in (ph, pd_, pa)]
        mx = max(ls)
        es = [math.exp(x - mx) for x in ls]
        s_es = sum(es)
        ph, pd_, pa = es[0] / s_es, es[1] / s_es, es[2] / s_es

    out = dict(markets)
    out["probHome"] = round(ph, 4)
    out["probDraw"] = round(pd_, 4)
    out["probAway"] = round(pa, 4)
    out["prob1X"] = round(ph + pd_, 4)
    out["probX2"] = round(pd_ + pa, 4)
    out["prob12"] = round(ph + pa, 4)
    out["fairOddsHome"] = _fair_odds(ph)
    out["fairOddsDraw"] = _fair_odds(pd_)
    out["fairOddsAway"] = _fair_odds(pa)
    out["fairOdds1X"] = _fair_odds(ph + pd_)
    out["fairOddsX2"] = _fair_odds(pd_ + pa)
    ent = -sum(p * math.log(max(1e-9, p)) for p in (ph, pd_, pa)) / math.log(3.0)
    out["entropy"] = round(ent, 3)
    return out


def select_best_market_pick(markets: Dict[str, Any], home_name: str, away_name: str) -> Dict[str, Any]:
    """Select the single highest-probability calibrated core market among 1X, X2, O1.5, U3.5."""
    cands = [
        {"code": "1X", "label": f"{home_name} o Empate (1X)", "prob": float(markets["prob1X"])},
        {"code": "X2", "label": f"Empate o {away_name} (X2)", "prob": float(markets["probX2"])},
        {"code": "O1.5", "label": "Más de 1.5 Goles", "prob": float(markets["probOver15"])},
        {"code": "U3.5", "label": "Menos de 3.5 Goles", "prob": float(markets.get("probUnder35", 0.58))},
    ]
    best = max(cands, key=lambda c: c["prob"])
    best["odds"] = _fair_odds(best["prob"])
    best["prob"] = round(best["prob"], 4)
    return best


def compute_current_elo_and_sot_ratings(
    conn: sqlite3.Connection,
) -> Tuple[Dict[str, float], Dict[str, Tuple[float, float]], Dict[str, float], Dict[str, float], float]:
    """Chronologically fit gender-scoped dynamic Elo + SoT-EWMA + opponent-adjusted Poisson SGD ratings."""
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%MZ")
    rows = conn.execute(
        """
        SELECT league_slug, match_date_utc, home_team, away_team, home_score, away_score,
               home_shots_on_target, away_shots_on_target
        FROM match_history_log
        WHERE match_date_utc <= ?
        ORDER BY match_date_utc ASC
        """,
        (now_iso,),
    ).fetchall()

    dom_priors = load_clean_domestic_priors(conn)
    cache_fb: Dict[str, Tuple[float, float]] = {}
    for eq, xg, xga in conn.execute("SELECT equipo, xg, xga FROM cache_xg"):
        xf, xaf = float(xg or 0.0), float(xga or 0.0)
        if xf == 0.8 and xaf == 0.8:
            continue
        ck = canonical_team_key(str(eq))
        if ck and ck not in dom_priors:
            cache_fb[ck] = (max(0.45, xf), max(0.45, xaf))

    def get_prior(lg: str, name: str, b_avg: float = 1.50) -> Tuple[float, float]:
        if lg in WOMEN_LEAGUES:
            return (b_avg, b_avg)
        ck = canonical_team_key(name)
        if ck in dom_priors:
            return dom_priors[ck]
        raw_ck = clean_wiki_key(name)
        if raw_ck in dom_priors:
            return dom_priors[raw_ck]
        if ck in cache_fb:
            return cache_fb[ck]
        return (b_avg, b_avg)

    from collections import defaultdict
    elo_map: Dict[str, float] = {}
    gf_map: Dict[str, List[float]] = defaultdict(list)
    ga_map: Dict[str, List[float]] = defaultdict(list)
    lg_h: Dict[str, List[float]] = defaultdict(list)
    lg_a: Dict[str, List[float]] = defaultdict(list)
    all_h: List[float] = []
    all_a: List[float] = []
    sgd_att: Dict[str, float] = {}
    sgd_def: Dict[str, float] = {}
    last_prior: Dict[str, Tuple[float, float]] = {}
    sot_goals = 0.0
    sot_shots = 0.0

    def get_elo(lg: str, raw: str, b_avg: float = 1.50) -> float:
        k = scoped_team_key(lg, raw)
        if k not in elo_map:
            pa, pd_ = get_prior(lg, raw, b_avg)
            elo_map[k] = max(1380.0, min(1620.0, 1500.0 + ELO_PRIOR_SCALE * (pa - pd_)))
        return elo_map[k]

    for lg, _dt, ht, at, hs, aws, hsot, asot in rows:
        hk, ak = scoped_team_key(lg, ht), scoped_team_key(lg, at)
        hs_f, aws_f = float(hs), float(aws)
        g_h = sum(all_h) / len(all_h) if len(all_h) >= 30 else DEFAULT_HOME_GOALS
        g_a = sum(all_a) / len(all_a) if len(all_a) >= 30 else DEFAULT_AWAY_GOALS
        if lg_h[lg]:
            w = len(lg_h[lg]) / (len(lg_h[lg]) + 12.0)
            bh = w * (sum(lg_h[lg]) / len(lg_h[lg])) + (1.0 - w) * g_h
            ba = w * (sum(lg_a[lg]) / len(lg_a[lg])) + (1.0 - w) * g_a
        else:
            bh, ba = g_h, g_a
        b_avg = max(0.85, (bh + ba) / 2.0)
        neut = lg in NEUTRAL_LEAGUES
        ha_eff = 0.0 if neut else ELO_HOME_ADV
        bh_e, ba_e = (b_avg, b_avg) if neut else (bh, ba)

        if hk not in sgd_att:
            pa, pd_ = get_prior(lg, ht, b_avg)
            sgd_att[hk] = max(-0.8, min(0.8, math.log(max(0.45, pa) / b_avg) * SGD_PRIOR_SCALE))
            sgd_def[hk] = max(-0.8, min(0.8, math.log(max(0.45, pd_) / b_avg) * SGD_PRIOR_SCALE))
            last_prior[hk] = (pa, pd_)
        if ak not in sgd_att:
            pa, pd_ = get_prior(lg, at, b_avg)
            sgd_att[ak] = max(-0.8, min(0.8, math.log(max(0.45, pa) / b_avg) * SGD_PRIOR_SCALE))
            sgd_def[ak] = max(-0.8, min(0.8, math.log(max(0.45, pd_) / b_avg) * SGD_PRIOR_SCALE))
            last_prior[ak] = (pa, pd_)

        eh_cur = get_elo(lg, ht, b_avg)
        ea_cur = get_elo(lg, at, b_avg)
        pe = 1.0 / (1.0 + 10.0 ** ((ea_cur - (eh_cur + ha_eff)) / 400.0))
        res_h = 1.0 if hs_f > aws_f else (0.5 if hs_f == aws_f else 0.0)
        gd = abs(hs_f - aws_f)
        mov = 1.0 if gd <= 1 else (1.5 if gd == 2 else (1.75 + (gd - 3.0) / 8.0))
        K = ELO_K_BASE * mov
        elo_map[hk] = eh_cur + K * (res_h - pe)
        elo_map[ak] = ea_cur + K * ((1.0 - res_h) - (1.0 - pe))

        # Causal online goals-per-SoT conversion (zero leakage)
        g_per_sot = (sot_goals / sot_shots) if sot_shots >= 40 else 0.335
        if hsot is not None and asot is not None and (float(hsot) + float(asot)) > 0:
            sot_goals += hs_f + aws_f
            sot_shots += float(hsot) + float(asot)
            oh = (1.0 - SOT_XG_BLEND) * hs_f + SOT_XG_BLEND * (float(hsot) * g_per_sot)
            oa = (1.0 - SOT_XG_BLEND) * aws_f + SOT_XG_BLEND * (float(asot) * g_per_sot)
        else:
            oh, oa = hs_f, aws_f

        # Online opponent-adjusted Poisson SGD update
        lh_u = max(0.25, bh_e * math.exp(max(-0.95, min(0.95, sgd_att[hk] + sgd_def[ak]))))
        la_u = max(0.25, ba_e * math.exp(max(-0.95, min(0.95, sgd_att[ak] + sgd_def[hk]))))
        eh_err = max(-2.5, min(2.5, oh - lh_u))
        ea_err = max(-2.5, min(2.5, oa - la_u))
        sgd_att[hk] = max(-0.95, min(0.95, sgd_att[hk] + SGD_LR * (eh_err - SGD_REG * sgd_att[hk])))
        sgd_def[ak] = max(-0.95, min(0.95, sgd_def[ak] + SGD_LR * (eh_err - SGD_REG * sgd_def[ak])))
        sgd_att[ak] = max(-0.95, min(0.95, sgd_att[ak] + SGD_LR * (ea_err - SGD_REG * sgd_att[ak])))
        sgd_def[hk] = max(-0.95, min(0.95, sgd_def[hk] + SGD_LR * (ea_err - SGD_REG * sgd_def[hk])))

        gf_map[hk].append(oh)
        ga_map[hk].append(oa)
        gf_map[ak].append(oa)
        ga_map[ak].append(oh)
        lg_h[lg].append(hs_f)
        lg_a[lg].append(aws_f)
        all_h.append(hs_f)
        all_a.append(aws_f)

    sot_ratings: Dict[str, Tuple[float, float]] = {}
    for k, gfs in gf_map.items():
        gas = ga_map[k]
        pa, pd_ = last_prior.get(k, (1.45, 1.45))
        mn = len(gfs)
        ws = [math.exp(-0.20 * (mn - 1 - i)) for i in range(mn)]
        wsum = sum(ws)
        ra = sum(w * g for w, g in zip(ws, gfs)) / wsum
        rd = sum(w * g for w, g in zip(ws, gas)) / wsum
        sot_ratings[k] = (
            round((BAYES_SHRINK * pa + mn * ra) / (BAYES_SHRINK + mn), 3),
            round((BAYES_SHRINK * pd_ + mn * rd) / (BAYES_SHRINK + mn), 3),
        )
    final_gps = (sot_goals / sot_shots) if sot_shots >= 40 else 0.335
    return elo_map, sot_ratings, sgd_att, sgd_def, round(final_gps, 3)


def lookup_team_elo(team_name: str, elo_map: Dict[str, float], fallback_xg: float, fallback_xga: float) -> float:
    k = clean_wiki_key(team_name)
    if k in elo_map:
        return round(elo_map[k], 1)
    return round(max(1380.0, min(1620.0, 1500.0 + ELO_PRIOR_SCALE * (fallback_xg - fallback_xga))), 1)


CUP_LEAGUE_NAMES = {
    "Champions-League", "Europa-League", "Conference-League",
    "Copa-Sudamericana", "Copa-Libertadores",
}
_WIKI_PREFIXES = {"f", "c", "fc", "cf", "sc", "ac", "fk", "club", "rcd", "rc", "sd", "ud", "cd"}
_WIKI_SUFFIXES = {"c", "d", "r", "o", "w", "q", "p", "f", "fc", "cf", "sc", "ac"}


def clean_wiki_key(s: str) -> str:
    """Strip Wikipedia champion/relegated/club flags (e.g. 'f c barcelona c' -> 'barcelona')."""
    raw = unicodedata.normalize("NFKD", str(s or "").lower())
    raw = "".join(ch for ch in raw if not unicodedata.combining(ch))
    toks = [t for t in re.sub(r"[^a-z0-9]+", " ", raw).strip().split() if t]
    while toks and toks[0] in _WIKI_PREFIXES:
        toks = toks[1:]
    while toks and toks[-1] in _WIKI_SUFFIXES:
        toks = toks[:-1]
    return " ".join(toks)


def load_clean_domestic_priors(conn: sqlite3.Connection) -> Dict[str, Tuple[float, float]]:
    """Build clean domestic-only season priors (excludes poisoned 0.8/0.8 cup rows and rescues short-season leagues)."""
    from collections import defaultdict
    he_rows = conn.execute(
        "SELECT equipo, liga, temporada, gf, gc, xg, xga FROM historial_equipos"
    ).fetchall()
    lg_gf: Dict[str, List[Tuple[float, float]]] = defaultdict(list)
    for _eq, lg, _temp, gf, gc, _xg, _xga in he_rows:
        if lg in CUP_LEAGUE_NAMES:
            continue
        if gf is not None and gc is not None and (float(gf) + float(gc)) > 0:
            lg_gf[str(lg)].append((float(gf), float(gc)))
    lg_means = {
        lg: (sum(v[0] for v in vs) / len(vs), sum(v[1] for v in vs) / len(vs))
        for lg, vs in lg_gf.items()
    }
    by_team: Dict[str, List[Tuple[int, float, float]]] = defaultdict(list)
    for eq, lg, temp, gf, gc, xg, xga in he_rows:
        if lg in CUP_LEAGUE_NAMES:
            continue
        ck = clean_wiki_key(str(eq))
        if not ck:
            continue
        yr = int(str(temp)[:4]) if str(temp)[:4].isdigit() else 2020
        xf, xaf = float(xg or 0.0), float(xga or 0.0)
        if xf == 0.8 and xaf == 0.8 and gf is not None and gc is not None and str(lg) in lg_means:
            mgf, mgc = lg_means[str(lg)]
            scale = 1.18 if str(lg) == "Primera-Division" else 1.32
            xf = max(0.55, min(2.6, scale * (float(gf) / max(1.0, mgf))))
            xaf = max(0.55, min(2.4, scale * (float(gc) / max(1.0, mgc))))
        elif xf <= 0.8 and xaf <= 0.8:
            continue
        by_team[ck].append((yr, xf, xaf))
    priors: Dict[str, Tuple[float, float]] = {}
    for ck, vs in by_team.items():
        vs.sort(reverse=True, key=lambda x: x[0])
        top = vs[:3]
        ws = [0.55, 0.30, 0.15][:len(top)]
        wsum = sum(ws)
        priors[ck] = (
            round(sum(w * v[1] for w, v in zip(ws, top)) / wsum, 3),
            round(sum(w * v[2] for w, v in zip(ws, top)) / wsum, 3),
        )
    return priors


def smart_projected_score(lam_home: float, lam_away: float) -> str:
    """Realistic rounded xG projection without the artificial Poisson 1-1 mode bias."""
    rh, ra = round(lam_home), round(lam_away)
    if rh == ra and abs(lam_home - lam_away) >= 0.40:
        if lam_home > lam_away:
            if (lam_home - rh) >= (ra - lam_away):
                rh += 1
            else:
                ra = max(0, ra - 1)
        else:
            if (lam_away - ra) >= (rh - lam_home):
                ra += 1
            else:
                rh = max(0, rh - 1)
    return f"{rh}-{ra}"


def _weighted_stat(vals: List[float], decay: float = PROP_DECAY) -> Tuple[Optional[float], float]:
    if not vals:
        return None, 0.0
    n = len(vals)
    ws = [math.exp(-decay * (n - 1 - i)) for i in range(n)]
    sw = sum(ws)
    return sum(w * v for w, v in zip(ws, vals)) / sw, sw


def compute_prop_ratings(conn: sqlite3.Connection) -> Dict[str, Any]:
    """Compute Empirical Bayes league & team rates for corners, yellow cards, and shots on target."""
    from collections import defaultdict
    rows = conn.execute(
        """
        SELECT league_slug, home_team, away_team,
               home_corners, away_corners,
               home_yellow_cards, away_yellow_cards,
               home_shots_on_target, away_shots_on_target
        FROM match_history_log
        ORDER BY match_date_utc ASC, event_id ASC
        """
    ).fetchall()

    def build_bucket(idx_h: int, idx_a: int, prior_mean: float, k_lg: float, k_tm: float) -> Dict[str, Any]:
        all_tot: List[float] = []
        lg_tot: Dict[str, List[float]] = defaultdict(list)
        tm_for: Dict[str, List[float]] = defaultdict(list)
        tm_ag: Dict[str, List[float]] = defaultdict(list)
        for r in rows:
            vh, va = r[idx_h], r[idx_a]
            if vh is None or va is None or (float(vh) + float(va)) <= 0:
                continue
            vh_f, va_f = float(vh), float(va)
            lg = str(r[0])
            hk, ak = scoped_team_key(lg, str(r[1])), scoped_team_key(lg, str(r[2]))
            all_tot.append(vh_f + va_f)
            lg_tot[lg].append(vh_f + va_f)
            tm_for[hk].append(vh_f)
            tm_ag[hk].append(va_f)
            tm_for[ak].append(va_f)
            tm_ag[ak].append(vh_f)
        g_mean = (sum(all_tot) / len(all_tot)) if len(all_tot) >= 20 else prior_mean
        lg_means: Dict[str, float] = {}
        lg_counts: Dict[str, int] = {}
        for lg, arr in lg_tot.items():
            lg_means[lg] = (k_lg * g_mean + sum(arr)) / (k_lg + len(arr))
            lg_counts[lg] = len(arr)
        return {
            "globalMean": g_mean,
            "lgMeans": lg_means,
            "lgCounts": lg_counts,
            "tmFor": dict(tm_for),
            "tmAg": dict(tm_ag),
            "kTm": k_tm,
        }

    return {
        "corners": build_bucket(3, 4, CORNERS_GLOBAL_PRIOR, CORNERS_LG_SHRINK, CORNERS_TM_SHRINK),
        "cards": build_bucket(5, 6, CARDS_GLOBAL_PRIOR, CARDS_LG_SHRINK, CARDS_TM_SHRINK),
        "sot": build_bucket(7, 8, SOT_GLOBAL_PRIOR, SOT_LG_SHRINK, SOT_TM_SHRINK),
    }


def _predict_bucket(
    bucket: Dict[str, Any],
    lg: str,
    hk: str,
    ak: str,
    default_mean: float,
) -> Tuple[float, float, float, float, int]:
    lg_m = float(bucket["lgMeans"].get(lg, bucket["globalMean"] or default_mean))
    half = lg_m / 2.0
    k_tm = float(bucket["kTm"])
    hf_arr = bucket["tmFor"].get(hk, [])
    ha_arr = bucket["tmAg"].get(hk, [])
    af_arr = bucket["tmFor"].get(ak, [])
    aa_arr = bucket["tmAg"].get(ak, [])
    hf, hfw = _weighted_stat(hf_arr)
    ha, haw = _weighted_stat(ha_arr)
    af, afw = _weighted_stat(af_arr)
    aa, aaw = _weighted_stat(aa_arr)
    def shrink(val: Optional[float], w: float) -> float:
        return half if val is None else (k_tm * half + w * val) / (k_tm + w)
    eh = 0.55 * shrink(hf, hfw) + 0.45 * shrink(aa, aaw)
    ea = 0.55 * shrink(af, afw) + 0.45 * shrink(ha, haw)
    return eh, ea, eh + ea, lg_m, len(hf_arr) + len(af_arr)


def predict_match_props(
    prop_ratings: Dict[str, Any],
    lg: str,
    hk: str,
    ak: str,
    lam_home: float,
    lam_away: float,
) -> Tuple[Dict[str, Any], Dict[str, Any], Dict[str, Any]]:
    ch, ca, c_exp, c_lg, c_n = _predict_bucket(prop_ratings["corners"], lg, hk, ak, CORNERS_GLOBAL_PRIOR)
    c_exp = max(6.5, min(14.5, c_exp))
    c_o75 = poisson_over_prob(c_exp, 7.5)
    c_o85 = poisson_over_prob(c_exp, 8.5)
    c_o95 = poisson_over_prob(c_exp, 9.5)
    c_u105 = 1.0 - poisson_over_prob(c_exp, 10.5)
    c_u115 = 1.0 - poisson_over_prob(c_exp, 11.5)
    c_cands = [
        {"code": "COR_O7.5", "label": "Más de 7.5 Córners", "prob": round(c_o75, 4), "odds": _fair_odds(c_o75)},
        {"code": "COR_O8.5", "label": "Más de 8.5 Córners", "prob": round(c_o85, 4), "odds": _fair_odds(c_o85)},
        {"code": "COR_U11.5", "label": "Menos de 11.5 Córners", "prob": round(c_u115, 4), "odds": _fair_odds(c_u115)},
        {"code": "COR_U10.5", "label": "Menos de 10.5 Córners", "prob": round(c_u105, 4), "odds": _fair_odds(c_u105)},
    ]
    c_rec = max(c_cands, key=lambda x: x["prob"])
    corners_data = {
        "expected": round(c_exp, 1),
        "homeExp": round(ch, 1),
        "awayExp": round(ca, 1),
        "leagueAvg": round(c_lg, 1),
        "teamSamples": c_n,
        "probOver75": round(c_o75, 4),
        "probOver85": round(c_o85, 4),
        "probOver95": round(c_o95, 4),
        "probUnder105": round(c_u105, 4),
        "probUnder115": round(c_u115, 4),
        "recommended": c_rec,
    }

    yh, ya, y_raw, y_lg, y_n = _predict_bucket(prop_ratings["cards"], lg, hk, ak, CARDS_GLOBAL_PRIOR)
    closeness = max(0.0, 1.0 - abs(lam_home - lam_away) / 1.2)
    y_adj = CARDS_CLOSENESS_WEIGHT * (closeness - 0.5)
    y_exp = max(1.8, min(7.5, y_raw + y_adj))
    y_scale = y_exp / max(0.1, y_raw)
    y_o25 = poisson_over_prob(y_exp, 2.5)
    y_o35 = poisson_over_prob(y_exp, 3.5)
    y_o45 = poisson_over_prob(y_exp, 4.5)
    y_u45 = 1.0 - y_o45
    y_u55 = 1.0 - poisson_over_prob(y_exp, 5.5)
    y_cands = [
        {"code": "YC_O2.5", "label": "Más de 2.5 Tarjetas", "prob": round(y_o25, 4), "odds": _fair_odds(y_o25)},
        {"code": "YC_O3.5", "label": "Más de 3.5 Tarjetas", "prob": round(y_o35, 4), "odds": _fair_odds(y_o35)},
        {"code": "YC_U5.5", "label": "Menos de 5.5 Tarjetas", "prob": round(y_u55, 4), "odds": _fair_odds(y_u55)},
        {"code": "YC_U4.5", "label": "Menos de 4.5 Tarjetas", "prob": round(y_u45, 4), "odds": _fair_odds(y_u45)},
    ]
    y_rec = max(y_cands, key=lambda x: x["prob"])
    cards_data = {
        "expected": round(y_exp, 1),
        "homeExp": round(yh * y_scale, 1),
        "awayExp": round(ya * y_scale, 1),
        "leagueAvg": round(y_lg, 1),
        "teamSamples": y_n,
        "closeness": round(closeness, 2),
        "probOver25": round(y_o25, 4),
        "probOver35": round(y_o35, 4),
        "probOver45": round(y_o45, 4),
        "probUnder45": round(y_u45, 4),
        "probUnder55": round(y_u55, 4),
        "recommended": y_rec,
    }

    sh, sa, s_eb, s_lg, s_n = _predict_bucket(prop_ratings["sot"], lg, hk, ak, SOT_GLOBAL_PRIOR)
    s_xg = SOT_PER_GOAL * (lam_home + lam_away)
    s_exp = max(5.5, min(16.0, (1.0 - SOT_XG_LINK_WEIGHT) * s_eb + SOT_XG_LINK_WEIGHT * s_xg))
    s_o75 = poisson_over_prob(s_exp, 7.5)
    s_o85 = poisson_over_prob(s_exp, 8.5)
    s_o95 = poisson_over_prob(s_exp, 9.5)
    s_u115 = 1.0 - poisson_over_prob(s_exp, 11.5)
    s_cands = [
        {"code": "SOT_O7.5", "label": "Más de 7.5 al Arco", "prob": round(s_o75, 4), "odds": _fair_odds(s_o75)},
        {"code": "SOT_O8.5", "label": "Más de 8.5 al Arco", "prob": round(s_o85, 4), "odds": _fair_odds(s_o85)},
        {"code": "SOT_U11.5", "label": "Menos de 11.5 al Arco", "prob": round(s_u115, 4), "odds": _fair_odds(s_u115)},
    ]
    s_rec = max(s_cands, key=lambda x: x["prob"])
    shots_data = {
        "expected": round(s_exp, 1),
        "leagueAvg": round(s_lg, 1),
        "teamSamples": s_n,
        "probOver75": round(s_o75, 4),
        "probOver85": round(s_o85, 4),
        "probOver95": round(s_o95, 4),
        "probUnder115": round(s_u115, 4),
        "recommended": s_rec,
    }
    return corners_data, cards_data, shots_data


def build_combo_markets(
    markets: Dict[str, Any],
    h_name: str,
    a_name: str,
    corners_data: Dict[str, Any],
    cards_data: Dict[str, Any],
    shots_data: Dict[str, Any],
    home_shooters: List[Dict[str, Any]],
    away_shooters: List[Dict[str, Any]],
) -> List[Dict[str, Any]]:
    def opt(code: str, cat: str, label: str, short_lbl: str, prob: float) -> Dict[str, Any]:
        p = max(0.04, min(0.95, float(prob)))
        return {
            "code": code,
            "category": cat,
            "label": label,
            "shortLabel": short_lbl,
            "prob": round(p, 4),
            "odds": _fair_odds(p),
        }

    out = [
        opt("1", "1X2", f"Gana {h_name} (1)", "Local (1)", markets["probHome"]),
        opt("X", "1X2", "Empate (X)", "Empate (X)", markets["probDraw"]),
        opt("2", "1X2", f"Gana {a_name} (2)", "Visit. (2)", markets["probAway"]),
        opt("1X", "Doble Op.", f"{h_name} o Empate (1X)", "1X", markets["prob1X"]),
        opt("X2", "Doble Op.", f"Empate o {a_name} (X2)", "X2", markets["probX2"]),
        opt("12", "Doble Op.", f"{h_name} o {a_name} (12)", "12", markets["prob12"]),
        opt("O1.5", "Goles", "Más de 1.5 Goles", "Más 1.5", markets["probOver15"]),
        opt("O2.5", "Goles", "Más de 2.5 Goles", "Más 2.5", markets["probOver25"]),
        opt("U2.5", "Goles", "Menos de 2.5 Goles", "Menos 2.5", markets["probUnder25"]),
        opt("U3.5", "Goles", "Menos de 3.5 Goles", "Menos 3.5", markets["probUnder35"]),
        opt("U4.5", "Goles", "Menos de 4.5 Goles", "Menos 4.5", markets.get("probUnder45", 0.80)),
        opt("BTTS_Y", "BTTS", "Ambos Anotan: Sí", "BTTS Sí", markets["probBtts"]),
        opt("BTTS_N", "BTTS", "Ambos Anotan: No", "BTTS No", markets["probBttsNo"]),
        opt("COR_O7.5", "Córners", "Más de 7.5 Córners", "+7.5 Cór.", corners_data["probOver75"]),
        opt("COR_O8.5", "Córners", "Más de 8.5 Córners", "+8.5 Cór.", corners_data["probOver85"]),
        opt("COR_O9.5", "Córners", "Más de 9.5 Córners", "+9.5 Cór.", corners_data["probOver95"]),
        opt("COR_U10.5", "Córners", "Menos de 10.5 Córners", "-10.5 Cór.", corners_data["probUnder105"]),
        opt("COR_U11.5", "Córners", "Menos de 11.5 Córners", "-11.5 Cór.", corners_data["probUnder115"]),
        opt("YC_O2.5", "Tarjetas", "Más de 2.5 Tarjetas", "+2.5 Tarj.", cards_data["probOver25"]),
        opt("YC_O3.5", "Tarjetas", "Más de 3.5 Tarjetas", "+3.5 Tarj.", cards_data["probOver35"]),
        opt("YC_O4.5", "Tarjetas", "Más de 4.5 Tarjetas", "+4.5 Tarj.", cards_data["probOver45"]),
        opt("YC_U4.5", "Tarjetas", "Menos de 4.5 Tarjetas", "-4.5 Tarj.", cards_data["probUnder45"]),
        opt("YC_U5.5", "Tarjetas", "Menos de 5.5 Tarjetas", "-5.5 Tarj.", cards_data["probUnder55"]),
        opt("SOT_O7.5", "Remates", "Más de 7.5 Remates al Arco", "+7.5 Arco", shots_data["probOver75"]),
        opt("SOT_O8.5", "Remates", "Más de 8.5 Remates al Arco", "+8.5 Arco", shots_data["probOver85"]),
        opt("SOT_O9.5", "Remates", "Más de 9.5 Remates al Arco", "+9.5 Arco", shots_data["probOver95"]),
        opt("SOT_U11.5", "Remates", "Menos de 11.5 Remates al Arco", "-11.5 Arco", shots_data["probUnder115"]),
    ]

    for side_tag, arr in (("H", home_shooters), ("A", away_shooters)):
        if arr:
            s = arr[0]
            if int(s.get("appearances") or 0) >= 3 and int(s.get("totalShots") or 0) >= 2:
                sp = float(s.get("prob1PlusSot") or 0.5)
                if 0.30 <= sp <= 0.92:
                    sname = str(s.get("name") or "Jugador")
                    steam = str(s.get("team") or "")
                    out.append(opt(f"SH_{side_tag}_1SOT", "Jugador", f"{sname} ({steam}): 1+ al Arco", f"{sname.split()[-1]} 1+ Arco", sp))
    return out


def run_walk_forward_calibration(conn: sqlite3.Connection) -> Dict[str, Any]:
    """Honest out-of-sample chronological walk-forward backtest for Dixon-Coles + Elo + Opp-Adj Poisson SGD v7.5."""
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%MZ")
    rows = conn.execute(
        """
        SELECT league_slug, match_date_utc, home_team, away_team, home_score, away_score,
               home_shots_on_target, away_shots_on_target
        FROM match_history_log
        WHERE match_date_utc <= ?
        ORDER BY match_date_utc ASC
        """,
        (now_iso,),
    ).fetchall()
    if len(rows) < 20:
        return {"sampleSize": len(rows), "model": "dixon-coles-elo-sgd-v7.5"}

    dom_priors = load_clean_domestic_priors(conn)

    def get_prior(lg: str, name: str, b_avg: float) -> Tuple[float, float]:
        if lg in WOMEN_LEAGUES:
            return (b_avg, b_avg)
        ck = canonical_team_key(name)
        if ck in dom_priors:
            return dom_priors[ck]
        raw_ck = clean_wiki_key(name)
        if raw_ck in dom_priors:
            return dom_priors[raw_ck]
        return (b_avg, b_avg)

    from collections import defaultdict
    team_gf: Dict[str, List[float]] = defaultdict(list)
    team_ga: Dict[str, List[float]] = defaultdict(list)
    lg_h: Dict[str, List[float]] = defaultdict(list)
    lg_a: Dict[str, List[float]] = defaultdict(list)
    all_h: List[float] = []
    all_a: List[float] = []
    elo: Dict[str, float] = {}
    att: Dict[str, float] = {}
    dfn: Dict[str, float] = {}
    sot_goals = 0.0
    sot_shots = 0.0

    def get_elo(lg: str, raw: str, b_avg: float) -> float:
        k = scoped_team_key(lg, raw)
        if k not in elo:
            pa, pd_ = get_prior(lg, raw, b_avg)
            elo[k] = max(1380.0, min(1620.0, 1500.0 + ELO_PRIOR_SCALE * (pa - pd_)))
        return elo[k]

    n = 0
    ll_sum = 0.0
    brier_sum = 0.0
    brier_o25 = 0.0
    hit_1x2 = 0
    hit_dc = 0
    hit_o25 = 0
    hit_btts = 0
    hit_best = 0
    last450_start = max(0, len(rows) - 450)
    l_n = l_hit_1x2 = l_hit_dc = l_hit_best = 0
    l_ll = 0.0
    buckets = {"alta": [0, 0], "media": [0, 0], "ajustada": [0, 0]}

    for idx, (lg, _dt, ht, at, hs, aws, hsot, asot) in enumerate(rows):
        hk, ak = scoped_team_key(lg, ht), scoped_team_key(lg, at)
        g_h = sum(all_h) / len(all_h) if len(all_h) >= 30 else DEFAULT_HOME_GOALS
        g_a = sum(all_a) / len(all_a) if len(all_a) >= 30 else DEFAULT_AWAY_GOALS
        if len(lg_h[lg]) >= 1:
            w = len(lg_h[lg]) / (len(lg_h[lg]) + 12.0)
            bh = w * (sum(lg_h[lg]) / len(lg_h[lg])) + (1.0 - w) * g_h
            ba = w * (sum(lg_a[lg]) / len(lg_a[lg])) + (1.0 - w) * g_a
        else:
            bh, ba = g_h, g_a
        b_avg = max(0.85, (bh + ba) / 2.0)
        neut = lg in NEUTRAL_LEAGUES
        ha_eff = 0.0 if neut else ELO_HOME_ADV
        bh_e, ba_e = (b_avg, b_avg) if neut else (bh, ba)

        if hk not in att:
            pa, pd_ = get_prior(lg, ht, b_avg)
            att[hk] = max(-0.8, min(0.8, math.log(max(0.45, pa) / b_avg) * SGD_PRIOR_SCALE))
            dfn[hk] = max(-0.8, min(0.8, math.log(max(0.45, pd_) / b_avg) * SGD_PRIOR_SCALE))
        if ak not in att:
            pa, pd_ = get_prior(lg, at, b_avg)
            att[ak] = max(-0.8, min(0.8, math.log(max(0.45, pa) / b_avg) * SGD_PRIOR_SCALE))
            dfn[ak] = max(-0.8, min(0.8, math.log(max(0.45, pd_) / b_avg) * SGD_PRIOR_SCALE))

        def est(k: str, raw: str) -> Tuple[float, float]:
            pa, pd_ = get_prior(lg, raw, b_avg)
            gfs, gas = team_gf[k], team_ga[k]
            if not gfs:
                return pa, pd_
            mn = len(gfs)
            ws = [math.exp(-0.20 * (mn - 1 - i)) for i in range(mn)]
            wsum = sum(ws)
            ra = sum(w * g for w, g in zip(ws, gfs)) / wsum
            rd = sum(w * g for w, g in zip(ws, gas)) / wsum
            return (BAYES_SHRINK * pa + mn * ra) / (BAYES_SHRINK + mn), (BAYES_SHRINK * pd_ + mn * rd) / (BAYES_SHRINK + mn)

        h_att, h_def = est(hk, ht)
        a_att, a_def = est(ak, at)
        lh_e = bh_e * (((max(0.35, h_att) / b_avg) ** 0.55) * ((max(0.35, a_def) / b_avg) ** 0.45)) ** GOALS_DAMP
        la_e = ba_e * (((max(0.35, a_att) / b_avg) ** 0.55) * ((max(0.35, h_def) / b_avg) ** 0.45)) ** GOALS_DAMP
        lh_s = bh_e * math.exp(max(-0.95, min(0.95, SGD_DAMP * (att[hk] + dfn[ak]))))
        la_s = ba_e * math.exp(max(-0.95, min(0.95, SGD_DAMP * (att[ak] + dfn[hk]))))
        lh, la = apply_decoupled_total_damping(lh_e, la_e, lh_s, la_s, bh_e, ba_e)

        mk = compute_poisson_markets(lh, la, DIXON_COLES_RHO)
        mk = _blend_elo_and_calibrate(mk, get_elo(lg, ht, b_avg), get_elo(lg, at, b_avg), elo_w=ELO_WEIGHT, home_adv=ha_eff)

        ph, pd_, pa_ = mk["probHome"], mk["probDraw"], mk["probAway"]
        if hs > aws:
            y = (1.0, 0.0, 0.0); pt = ph; tcls = 0
        elif hs == aws:
            y = (0.0, 1.0, 0.0); pt = pd_; tcls = 1
        else:
            y = (0.0, 0.0, 1.0); pt = pa_; tcls = 2

        ll_val = -math.log(max(1e-6, pt))
        ll_sum += ll_val
        brier_sum += (ph - y[0]) ** 2 + (pd_ - y[1]) ** 2 + (pa_ - y[2]) ** 2
        pcls = 0 if (ph >= pd_ and ph >= pa_) else (1 if pd_ >= pa_ else 2)
        ok_1x2 = int(pcls == tcls)
        hit_1x2 += ok_1x2
        dc_ok = (hs >= aws) if (mk["prob1X"] >= mk["probX2"]) else (aws >= hs)
        hit_dc += int(dc_ok)
        dc_p = max(mk["prob1X"], mk["probX2"])
        b_key = "alta" if dc_p >= 0.78 else ("media" if dc_p >= 0.70 else "ajustada")
        buckets[b_key][1] += 1
        if dc_ok:
            buckets[b_key][0] += 1

        yo25 = 1.0 if (hs + aws) >= 3 else 0.0
        brier_o25 += (mk["probOver25"] - yo25) ** 2
        if (mk["probOver25"] >= 0.5) == bool(yo25):
            hit_o25 += 1
        if (mk["probBtts"] >= 0.5) == (hs >= 1 and aws >= 1):
            hit_btts += 1

        bp = select_best_market_pick(mk, ht, at)
        bp_ok = (
            (hs >= aws) if bp["code"] == "1X"
            else (aws >= hs) if bp["code"] == "X2"
            else ((hs + aws) >= 2) if bp["code"] == "O1.5"
            else ((hs + aws) <= 3)
        )
        hit_best += int(bp_ok)
        n += 1

        if idx >= last450_start:
            l_n += 1; l_ll += ll_val; l_hit_1x2 += ok_1x2; l_hit_dc += int(dc_ok); l_hit_best += int(bp_ok)

        # Update STRICTLY AFTER predicting (causal g_per_sot + opponent-adjusted SGD)
        hs_f, aws_f = float(hs), float(aws)
        g_per_sot = (sot_goals / sot_shots) if sot_shots >= 40 else 0.335
        if hsot is not None and asot is not None and (float(hsot) + float(asot)) > 0:
            sot_goals += hs_f + aws_f
            sot_shots += float(hsot) + float(asot)
            oh = (1.0 - SOT_XG_BLEND) * hs_f + SOT_XG_BLEND * (float(hsot) * g_per_sot)
            oa = (1.0 - SOT_XG_BLEND) * aws_f + SOT_XG_BLEND * (float(asot) * g_per_sot)
        else:
            oh, oa = hs_f, aws_f

        lh_u = max(0.25, bh_e * math.exp(max(-0.95, min(0.95, att[hk] + dfn[ak]))))
        la_u = max(0.25, ba_e * math.exp(max(-0.95, min(0.95, att[ak] + dfn[hk]))))
        eh_err = max(-2.5, min(2.5, oh - lh_u))
        ea_err = max(-2.5, min(2.5, oa - la_u))
        att[hk] = max(-0.95, min(0.95, att[hk] + SGD_LR * (eh_err - SGD_REG * att[hk])))
        dfn[ak] = max(-0.95, min(0.95, dfn[ak] + SGD_LR * (eh_err - SGD_REG * dfn[ak])))
        att[ak] = max(-0.95, min(0.95, att[ak] + SGD_LR * (ea_err - SGD_REG * att[ak])))
        dfn[hk] = max(-0.95, min(0.95, dfn[hk] + SGD_LR * (ea_err - SGD_REG * dfn[hk])))

        team_gf[hk].append(oh); team_ga[hk].append(oa)
        team_gf[ak].append(oa); team_ga[ak].append(oh)
        lg_h[lg].append(hs_f); lg_a[lg].append(aws_f)
        all_h.append(hs_f); all_a.append(aws_f)

        eh_cur = get_elo(lg, ht, b_avg)
        ea_cur = get_elo(lg, at, b_avg)
        pe = 1.0 / (1.0 + 10.0 ** ((ea_cur - (eh_cur + ha_eff)) / 400.0))
        rh = 1.0 if hs_f > aws_f else (0.5 if hs_f == aws_f else 0.0)
        gd = abs(hs_f - aws_f)
        mov = 1.0 if gd <= 1 else (1.5 if gd == 2 else (1.75 + (gd - 3.0) / 8.0))
        K = ELO_K_BASE * mov
        elo[hk] = eh_cur + K * (rh - pe)
        elo[ak] = ea_cur + K * ((1.0 - rh) - (1.0 - pe))

    from collections import defaultdict as _dd
    p_rows = conn.execute(
        """
        SELECT league_slug, home_team, away_team, home_score, away_score,
               home_corners, away_corners, home_yellow_cards, away_yellow_cards,
               home_shots_on_target, away_shots_on_target
        FROM match_history_log
        WHERE home_score IS NOT NULL AND away_score IS NOT NULL
        ORDER BY match_date_utc ASC, event_id ASC
        """
    ).fetchall()
    def _eval_prop(idx_h: int, idx_a: int, prior_m: float, k_lg: float, k_tm: float, thresh: float, old_fn, extra: str = "") -> Dict[str, Any]:
        all_v: List[float] = []; lg_v = _dd(list); tf = _dd(list); ta = _dd(list)
        om = nm = ob = nb = oh = nh = 0.0; cnt = 0
        for r in p_rows:
            vh, va = r[idx_h], r[idx_a]
            if vh is None or va is None or (float(vh) + float(va)) <= 0:
                continue
            vh_f, va_f = float(vh), float(va); actual = vh_f + va_f
            lg = str(r[0]); hk, ak = scoped_team_key(lg, str(r[1])), scoped_team_key(lg, str(r[2]))
            gm = (sum(all_v) / len(all_v)) if len(all_v) >= 20 else prior_m
            lv = lg_v[lg]
            lm = (k_lg * gm + sum(lv)) / (k_lg + len(lv)) if lv else gm
            half = lm / 2.0
            hf, hfw = _weighted_stat(tf[hk]); ha, haw = _weighted_stat(ta[hk])
            af, afw = _weighted_stat(tf[ak]); aa, aaw = _weighted_stat(ta[ak])
            sh_r = lambda v, w: half if v is None else (k_tm * half + w * v) / (k_tm + w)
            pred = (0.55 * sh_r(hf, hfw) + 0.45 * sh_r(aa, aaw)) + (0.55 * sh_r(af, afw) + 0.45 * sh_r(ha, haw))
            hs_r, as_r = float(r[3]), float(r[4])
            if extra == "cards":
                cl = max(0.0, 1.0 - abs(hs_r - as_r) / 2.0)
                pred = max(1.8, min(7.5, pred + CARDS_CLOSENESS_WEIGHT * (cl - 0.5)))
            old_p = float(old_fn(hs_r, as_r))
            om += abs(old_p - actual); nm += abs(pred - actual)
            po = poisson_over_prob(old_p, thresh); pn = poisson_over_prob(pred, thresh)
            y = 1.0 if actual > thresh else 0.0
            ob += (po - y) ** 2; nb += (pn - y) ** 2
            if (po >= 0.5) == bool(y): oh += 1.0
            if (pn >= 0.5) == bool(y): nh += 1.0
            cnt += 1
            all_v.append(actual); lg_v[lg].append(actual)
            tf[hk].append(vh_f); ta[hk].append(va_f); tf[ak].append(va_f); ta[ak].append(vh_f)
        cnt = max(1, cnt)
        return {
            "sampleSize": cnt,
            "oldMae": round(om / cnt, 2),
            "newMae": round(nm / cnt, 2),
            "maeGainPct": round(100.0 * (om - nm) / max(0.01, om), 1),
            "oldBrier": round(ob / cnt, 4),
            "newBrier": round(nb / cnt, 4),
            "newHitRate": round(100.0 * nh / cnt, 1),
            "line": thresh,
        }
    prop_cal = {
        "corners": _eval_prop(5, 6, CORNERS_GLOBAL_PRIOR, CORNERS_LG_SHRINK, CORNERS_TM_SHRINK, 9.5, lambda hs, aw: 7.2 + 1.15 * (hs + aw)),
        "cards": _eval_prop(7, 8, CARDS_GLOBAL_PRIOR, CARDS_LG_SHRINK, CARDS_TM_SHRINK, 3.5, lambda hs, aw: 3.4 + 0.55 * abs(hs - aw) + 0.45 * (hs + aw), extra="cards"),
        "sot": _eval_prop(9, 10, SOT_GLOBAL_PRIOR, SOT_LG_SHRINK, SOT_TM_SHRINK, 9.5, lambda hs, aw: 3.1 * (hs + aw)),
    }

    return {
        "model": "Dixon-Coles + Elo + Tabla + Mercado v7.7",
        "methodology": "Walk-forward cronológico estricto + Empirical Bayes Córners/Tarjetas/SoT",
        "sampleSize": n,
        "sotMatches": sum(1 for r in rows if r[6] is not None and r[7] is not None),
        "logLoss": round(ll_sum / max(1, n), 4),
        "brier1x2": round(brier_sum / max(1, n), 4),
        "brierOver25": round(brier_o25 / max(1, n), 4),
        "acc1x2": round(100.0 * hit_1x2 / max(1, n), 1),
        "accDoubleChance": round(100.0 * hit_dc / max(1, n), 1),
        "accBestPick": round(100.0 * hit_best / max(1, n), 1),
        "accOver25": round(100.0 * hit_o25 / max(1, n), 1),
        "accBtts": round(100.0 * hit_btts / max(1, n), 1),
        "avgHomeGoals": round(sum(all_h) / max(1, len(all_h)), 2),
        "avgAwayGoals": round(sum(all_a) / max(1, len(all_a)), 2),
        "recent450": {
            "sampleSize": l_n,
            "logLoss": round(l_ll / max(1, l_n), 4),
            "acc1x2": round(100.0 * l_hit_1x2 / max(1, l_n), 1),
            "accDoubleChance": round(100.0 * l_hit_dc / max(1, l_n), 1),
            "accBestPick": round(100.0 * l_hit_best / max(1, l_n), 1),
        },
        "confidenceBuckets": {
            k: {
                "hits": v[0],
                "total": v[1],
                "rate": round(100.0 * v[0] / max(1, v[1]), 1),
            }
            for k, v in buckets.items()
        },
        "propCalibration": prop_cal,
        "baselineComparison": {
            "v53LogLoss": 1.1203,
            "v60LogLoss": 1.0655,
            "v65LogLoss": 1.0451,
            "v70LogLoss": 1.0452,
            "v75LogLoss": round(ll_sum / max(1, n), 4),
            "v60Acc1x2": 44.7,
            "v60AccDC": 70.4,
            "v60AccBest": 75.9,
        },
    }

def extract_boxscore_stat(stats_list: List[Dict[str, Any]], keys: List[str]) -> Optional[float]:
    for s in stats_list or []:
        name = str(s.get("name") or s.get("label") or "").lower()
        if any(k in name for k in keys):
            try:
                return float(str(s.get("displayValue", "")).replace("%", "").strip())
            except Exception:
                pass
    return None


def translate_status_text(raw: str, status: str) -> str:
    txt = str(raw or "").strip()
    low = txt.lower()
    if not txt:
        if status == "live":
            return "En Vivo"
        if status == "finished":
            return "Finalizado"
        return "Próximo"
    if re.match(r"^(scheduled|pre|programado|tbd)$", low):
        return "Próximo"
    if re.match(r"^(ft|full time|final|finished)$", low):
        return "Finalizado"
    if re.match(r"^(ft-pens|final/pen|pen|pens|after penalties)$", low):
        return "Final (Pen.)"
    if re.match(r"^(aet|final/ot|after extra time|final/et)$", low):
        return "Final (T.E.)"
    if re.match(r"^(ht|halftime|half time|entretiempo)$", low):
        return "Entretiempo"
    if re.match(r"^(1st half|first half|1h)$", low):
        return "1.º Tiempo"
    if re.match(r"^(2nd half|second half|2h)$", low):
        return "2.º Tiempo"
    if re.match(r"^(extra time|et)$", low):
        return "Tiempo Extra"
    if re.match(r"^(postponed|pst|ppd)$", low):
        return "Postergado"
    if re.match(r"^(canceled|cancelled|canc)$", low):
        return "Cancelado"
    if re.match(r"^(suspended|susp|abandoned|abd)$", low):
        return "Suspendido"
    if re.match(r"^(delayed|delay)$", low):
        return "Demorado"
    if re.match(r"^(live|in|in progress)$", low):
        return "En Vivo"
    if status == "scheduled":
        return "Próximo"
    return txt


def to_arg_time(iso_utc: str) -> str:
    try:
        dt = datetime.fromisoformat(iso_utc.replace("Z", "+00:00"))
        art = dt.astimezone(timezone(timedelta(hours=-3)))
        return art.strftime("%d/%m/%Y %H:%M ART")
    except Exception:
        return iso_utc


def parse_utc_dt(iso_utc: str) -> Optional[datetime]:
    try:
        return datetime.fromisoformat(iso_utc.replace("Z", "+00:00"))
    except Exception:
        return None


def extract_athlete_stats(athlete: Dict[str, Any]) -> Dict[str, float]:
    out = {"appearances": 0.0, "totalShots": 0.0, "shotsOnTarget": 0.0, "totalGoals": 0.0, "goalAssists": 0.0}
    cats = ((athlete.get("statistics") or {}).get("splits") or {}).get("categories") or []
    for c in cats:
        for s in c.get("stats") or []:
            nm = s.get("name")
            if nm in out:
                try:
                    out[nm] = float(s.get("value") or 0.0)
                except Exception:
                    pass
    if out["appearances"] <= 0.0:
        starts = 0.0
        subs = 0.0
        for c in cats:
            for s in c.get("stats") or []:
                if s.get("name") == "starts":
                    starts = float(s.get("value") or 0.0)
                elif s.get("name") == "subIns":
                    subs = float(s.get("value") or 0.0)
        if starts + subs > 0:
            out["appearances"] = starts + subs
    return out


def fetch_team_roster_cached(slug: str, tid: str) -> List[Dict[str, Any]]:
    if not tid:
        return []
    key = (slug, tid)
    with _ROSTER_LOCK:
        if key in _ROSTER_CACHE:
            return _ROSTER_CACHE[key]

    def parse_roster(target_slug: str) -> List[Dict[str, Any]]:
        rdata = fetch_json(f"{ESPN_BASE}/{target_slug}/teams/{urllib.parse.quote(tid)}/roster", timeout=7)
        athletes = (rdata or {}).get("athletes") or []
        squad: List[Dict[str, Any]] = []
        for a in athletes:
            nm = str(a.get("displayName") or a.get("fullName") or "").strip()
            if not nm:
                continue
            pos = str((a.get("position") or {}).get("abbreviation") or "").strip()
            st = extract_athlete_stats(a)
            squad.append(
                {
                    "id": str(a.get("id") or ""),
                    "number": str(a.get("jersey") or "-"),
                    "position": pos,
                    "name": nm,
                    "appearances": int(round(st["appearances"])),
                    "totalShots": int(round(st["totalShots"])),
                    "shotsOnTarget": int(round(st["shotsOnTarget"])),
                    "totalGoals": int(round(st["totalGoals"])),
                    "goalAssists": int(round(st["goalAssists"])),
                }
            )
        return squad

    squad = parse_roster(slug)
    total_shots_sum = sum(p.get("totalShots", 0) for p in squad)

    if total_shots_sum == 0 and slug in ("arg.copa", "arg.supercopa"):
        fallback = parse_roster("arg.1")
        if sum(p.get("totalShots", 0) for p in fallback) > 0:
            squad = fallback

    with _ROSTER_LOCK:
        _ROSTER_CACHE[key] = squad
    return squad


def is_goalkeeper(pos: str) -> bool:
    p = (pos or "").upper().strip()
    if p in GOALKEEPER_CODES:
        return True
    return p.startswith("GK") or "GOALKEEP" in p or "ARQUERO" in p


def position_bonus(pos: str) -> float:
    p = (pos or "").upper().strip()
    if p in FORWARD_CODES or p.startswith(("ST", "CF", "LW", "RW", "LF", "RF", "F-")):
        return 0.55
    if p in ATT_MID_CODES or p.startswith(("AM", "CAM")):
        return 0.22
    if p in DEFENDER_CODES or p.startswith(("CD", "CB", "LB", "RB", "D-")):
        return -0.85
    return 0.0


def compute_top_shooters(
    squad: List[Dict[str, Any]],
    team_label: str,
    team_lam: float,
    lineup_confirmed: bool,
    limit: int = 3,
) -> List[Dict[str, Any]]:
    if not squad:
        return []

    candidates: List[Tuple[int, float, Dict[str, Any]]] = []
    scale = max(0.78, min(1.32, team_lam / 1.35))

    for p in squad:
        pos = str(p.get("position") or "").strip()
        if is_goalkeeper(pos):
            continue

        app = float(p.get("appearances") or 0.0)
        tot_shots = float(p.get("totalShots") or 0.0)
        sot = float(p.get("shotsOnTarget") or 0.0)
        goals = float(p.get("totalGoals") or 0.0)
        starter = bool(p.get("starter"))
        in_match_squad = bool(p.get("inMatchSquad"))

        shots_pg = round(tot_shots / app, 2) if app >= 1.0 else 0.0
        sot_pg = round(sot / app, 2) if app >= 1.0 else 0.0

        adj_shots_pg = (tot_shots + 0.65) / (app + 2.5)
        adj_sot_pg = (sot + 0.22) / (app + 2.5)
        adj_goals_pg = (goals + 0.12) / (app + 3.0)

        p_bonus = position_bonus(pos)
        reg_bonus = min(0.55, app * 0.04)

        avail_bonus = 0.0
        if lineup_confirmed:
            if starter:
                avail_bonus = 2.6
            elif in_match_squad:
                avail_bonus = -1.6
            else:
                avail_bonus = -4.5

        role_factor = 1.06 if (starter or not lineup_confirmed) else 0.36
        score = (
            (adj_sot_pg * 3.4 + adj_shots_pg * 1.5 + adj_goals_pg * 1.8) * (1.0 if (starter or not lineup_confirmed) else 0.45)
            + p_bonus
            + reg_bonus
            + avail_bonus
        )

        exp_sot = max(0.08, adj_sot_pg * scale * role_factor)
        exp_shots = max(0.20, adj_shots_pg * scale * role_factor)
        prob_1plus_sot = min(0.91, max(0.08, 1.0 - math.exp(-exp_sot)))
        prob_2plus_shots = min(0.92, max(0.08, 1.0 - math.exp(-exp_shots) * (1.0 + exp_shots)))

        tier = 2 if (tot_shots > 0 or starter) else 1 if app > 0 else 0
        candidates.append(
            (
                tier,
                score,
                {
                    "name": p["name"],
                    "team": team_label,
                    "position": pos or "-",
                    "number": str(p.get("number") or "-"),
                    "starter": starter,
                    "appearances": int(app),
                    "totalShots": int(tot_shots),
                    "shotsOnTarget": int(sot),
                    "goals": int(goals),
                    "shotsPerGame": shots_pg,
                    "sotPerGame": sot_pg,
                    "prob1PlusSot": round(prob_1plus_sot, 3),
                    "prob2PlusShots": round(prob_2plus_shots, 3),
                    "shotScore": round(score, 2),
                    "propLabel": f"1+ al Arco ({round(prob_1plus_sot * 100)}%)",
                },
            )
        )

    candidates.sort(key=lambda item: (item[0], item[1]), reverse=True)
    return [c[2] for c in candidates[:limit]]


def _extract_score_str(comp_entry: Dict[str, Any]) -> str:
    sc = comp_entry.get("score")
    if isinstance(sc, dict):
        return str(sc.get("displayValue") if sc.get("displayValue") is not None else int(float(sc.get("value") or 0)))
    if sc is None or sc == "":
        return "0"
    return str(sc)


def _extract_team_crest(team_obj: Dict[str, Any]) -> str:
    if team_obj.get("logo"):
        return str(team_obj["logo"])
    logos = team_obj.get("logos") or []
    if logos and isinstance(logos, list) and logos[0].get("href"):
        return str(logos[0]["href"])
    tid = str(team_obj.get("id") or "")
    return f"https://a.espncdn.com/i/teamlogos/soccer/500/{tid}.png" if tid else ""


def fetch_espn_scoreboard(league: Dict[str, str], now_utc: datetime) -> List[Dict[str, Any]]:
    slug = league["slug"]
    url = f"{ESPN_BASE}/{slug}/scoreboard"
    data = fetch_json(url, timeout=8)
    raw_events = list((data or {}).get("events") or [])

    # Augment club/international friendlies & key cups with explicit yesterday/today/tomorrow date queries
    # so matches that just finished never vanish on midnight rollover or /all/scoreboard truncation.
    if slug in ("club.friendly", "fifa.friendly", "arg.1", "arg.2", "arg.copa"):
        for offset in (-2, -1, 0, 1):
            ds = (now_utc + timedelta(days=offset)).strftime("%Y%m%d")
            d_data = fetch_json(f"{ESPN_BASE}/{slug}/scoreboard?dates={ds}", timeout=8)
            if isinstance(d_data, dict):
                raw_events.extend(d_data.get("events") or [])

    # MLS playoffs span multiple weeks where default scoreboard shows only 1 matchday: augment via team schedules
    if slug == "usa.1":
        t_data = fetch_json(f"{ESPN_BASE}/usa.1/teams?limit=100", timeout=8) or {}
        t_ids = []
        for sp in t_data.get("sports") or []:
            for lg_obj in sp.get("leagues") or []:
                for item in lg_obj.get("teams") or []:
                    tid = str((item.get("team") or {}).get("id") or "")
                    if tid:
                        t_ids.append(tid)
        if t_ids:
            with ThreadPoolExecutor(max_workers=10) as pool:
                scheds = list(pool.map(lambda tid: fetch_json(f"{ESPN_BASE}/usa.1/teams/{tid}/schedule", timeout=8), t_ids))
            for sd in scheds:
                if isinstance(sd, dict):
                    raw_events.extend(sd.get("events") or [])

    out: List[Dict[str, Any]] = []
    seen_ev: set = set()
    past_days = 24 if slug == "usa.1" else 10
    cutoff_past = now_utc - timedelta(days=past_days)
    cutoff_future = now_utc + timedelta(days=28)

    for ev in raw_events:
        eid = str(ev.get("id") or "")
        if not eid or eid in seen_ev:
            continue
        comp = (ev.get("competitions") or [{}])[0]
        competitors = comp.get("competitors") or []
        home_c = next((c for c in competitors if c.get("homeAway") == "home"), competitors[0] if len(competitors) > 0 else None)
        away_c = next((c for c in competitors if c.get("homeAway") == "away"), competitors[1] if len(competitors) > 1 else None)
        if not home_c or not away_c:
            continue

        st_type = ((ev.get("status") or comp.get("status") or {}).get("type") or {})
        state = str(st_type.get("state") or "pre").lower()
        completed = bool(st_type.get("completed"))
        if state == "post" or completed:
            status = "finished"
        elif state == "in":
            status = "live"
        else:
            status = "scheduled"

        ev_dt = parse_utc_dt(str(ev.get("date") or ""))
        if status == "finished" and ev_dt is not None and ev_dt < cutoff_past:
            continue
        if status == "scheduled" and ev_dt is not None and ev_dt > cutoff_future:
            continue

        seen_ev.add(eid)
        out.append({"league": league, "event": ev, "comp": comp, "home_c": home_c, "away_c": away_c, "status": status})
    return out


def _resolve_league_for_catchall(ev: Dict[str, Any], lg_by_slug: Dict[str, Dict[str, str]]) -> Optional[Dict[str, str]]:
    """Map an event from ESPN /all/scoreboard back to a TARGET_LEAGUES entry using numeric league id, link, or season slug."""
    uid = str(ev.get("uid") or "")
    m_lid = re.search(r"~l:(\d+)~", uid)
    if m_lid:
        slug = ESPN_LEAGUE_ID_MAP.get(m_lid.group(1))
        if slug and slug in lg_by_slug:
            return lg_by_slug[slug]
    for lnk in (ev.get("links") or []):
        href = str(lnk.get("href") or "")
        m_sl = re.search(r"/league/([a-z0-9._-]+)", href)
        if m_sl:
            sl = m_sl.group(1)
            if sl in lg_by_slug:
                return lg_by_slug[sl]
    sslug = str((ev.get("season") or {}).get("slug") or "").lower()
    if "italian-supercoppa" in sslug or "supercoppa-italiana" in sslug:
        return lg_by_slug.get("ita.super_cup")
    if "coppa-italia" in sslug:
        return lg_by_slug.get("ita.coppa_italia")
    if "spanish-supercopa" in sslug or "supercopa-de-espana" in sslug:
        return lg_by_slug.get("esp.super_cup")
    if "copa-del-rey" in sslug:
        return lg_by_slug.get("esp.copa_del_rey")
    if "carabao" in sslug or "efl-cup" in sslug:
        return lg_by_slug.get("eng.league_cup")
    if "fa-cup" in sslug:
        return lg_by_slug.get("eng.fa")
    if "dfb-pokal" in sslug or "german-cup" in sslug:
        return lg_by_slug.get("ger.dfb_pokal")
    if "coupe-de-france" in sslug:
        return lg_by_slug.get("fra.coupe_de_france")
    if "taca-de-portugal" in sslug:
        return lg_by_slug.get("por.taca.portugal")
    if "club-friendly" in sslug:
        return lg_by_slug.get("club.friendly")
    if "international-friendly" in sslug or "fifa-friendly" in sslug:
        return lg_by_slug.get("fifa.friendly")
    return None


def fetch_espn_daily_catchall(now_utc: datetime) -> List[Dict[str, Any]]:
    """Fetch ESPN /all/scoreboard day-by-day across [-4..+7] days so NO matchday, cup, or supercup is ever missed."""
    lg_by_slug = {lg["slug"]: lg for lg in TARGET_LEAGUES}
    dates = [(now_utc + timedelta(days=offset)).strftime("%Y%m%d") for offset in range(-4, 8)]

    def fetch_day(ds: str) -> List[Dict[str, Any]]:
        data = fetch_json(f"{ESPN_BASE}/all/scoreboard?dates={ds}&limit=200", timeout=10)
        return list((data or {}).get("events") or [])

    raw_events: List[Dict[str, Any]] = []
    with ThreadPoolExecutor(max_workers=6) as pool:
        for evs in pool.map(fetch_day, dates):
            raw_events.extend(evs)

    out: List[Dict[str, Any]] = []
    seen_ev: set = set()
    for ev in raw_events:
        eid = str(ev.get("id") or "")
        if not eid or eid in seen_ev:
            continue
        lg = _resolve_league_for_catchall(ev, lg_by_slug)
        if not lg:
            continue
        comp = (ev.get("competitions") or [{}])[0]
        competitors = comp.get("competitors") or []
        home_c = next((c for c in competitors if c.get("homeAway") == "home"), competitors[0] if len(competitors) > 0 else None)
        away_c = next((c for c in competitors if c.get("homeAway") == "away"), competitors[1] if len(competitors) > 1 else None)
        if not home_c or not away_c:
            continue
        st_type = ((ev.get("status") or comp.get("status") or {}).get("type") or {})
        state = str(st_type.get("state") or "pre").lower()
        completed = bool(st_type.get("completed"))
        status = "finished" if (state == "post" or completed) else ("live" if state == "in" else "scheduled")
        seen_ev.add(eid)
        out.append({"league": lg, "event": ev, "comp": comp, "home_c": home_c, "away_c": away_c, "status": status})
    return out


def fetch_espn_summary_and_roster(slug: str, event_id: str, home_id: str, away_id: str) -> Dict[str, Any]:
    sum_url = f"{ESPN_BASE}/{slug}/summary?event={urllib.parse.quote(event_id)}"
    sum_data = fetch_json(sum_url, timeout=7) or {}

    home_season = fetch_team_roster_cached(slug, home_id)
    away_season = fetch_team_roster_cached(slug, away_id)

    def build_merged_squad(side: str, season_list: List[Dict[str, Any]]) -> Tuple[List[Dict[str, Any]], bool]:
        by_id = {p["id"]: dict(p) for p in season_list if p.get("id")}
        by_name = {norm_name(p["name"]): dict(p) for p in season_list if p.get("name")}

        match_roster: List[Dict[str, Any]] = []
        starter_count = 0
        for r in sum_data.get("rosters") or []:
            if str(r.get("homeAway", "")).lower() != side:
                continue
            for p in r.get("roster") or []:
                ath = p.get("athlete") or {}
                aid = str(ath.get("id") or "")
                nm = str(ath.get("displayName") or ath.get("fullName") or "").strip()
                if not nm:
                    continue
                is_starter = bool(p.get("starter"))
                if is_starter:
                    starter_count += 1
                base = by_id.get(aid) or by_name.get(norm_name(nm)) or {}
                raw_pos = str((p.get("position") or {}).get("abbreviation") or "").strip()
                pos = str(base.get("position") or raw_pos) if raw_pos.upper() in ("", "SUB", "S") else raw_pos
                match_roster.append(
                    {
                        "id": aid or base.get("id") or "",
                        "number": str(p.get("jersey") or base.get("number") or "-"),
                        "position": pos,
                        "name": nm,
                        "starter": is_starter,
                        "inMatchSquad": True,
                        "appearances": base.get("appearances", 0),
                        "totalShots": base.get("totalShots", 0),
                        "shotsOnTarget": base.get("shotsOnTarget", 0),
                        "totalGoals": base.get("totalGoals", 0),
                        "goalAssists": base.get("goalAssists", 0),
                    }
                )

        if starter_count >= 7:
            seen_keys = {p.get("id") or norm_name(p["name"]) for p in match_roster}
            for sp in season_list:
                k = sp.get("id") or norm_name(sp["name"])
                if k not in seen_keys:
                    match_roster.append({**sp, "starter": False, "inMatchSquad": False})
            return match_roster[:36], True

        ranked_season = sorted(
            season_list,
            key=lambda x: (
                0 if is_goalkeeper(x.get("position", "")) else 1,
                x.get("shotsOnTarget", 0),
                x.get("totalShots", 0),
                x.get("appearances", 0),
            ),
            reverse=True,
        )
        return ranked_season[:36], False

    home_squad, home_confirmed = build_merged_squad("home", home_season)
    away_squad, away_confirmed = build_merged_squad("away", away_season)

    home_stats = None
    away_stats = None
    for bt in (sum_data.get("boxscore") or {}).get("teams") or []:
        if str(bt.get("homeAway", "")).lower() == "home":
            home_stats = bt.get("statistics") or []
        else:
            away_stats = bt.get("statistics") or []

    first_odds = ((sum_data.get("odds") or [None])[0]) or {}
    return {
        "home_squad": home_squad,
        "away_squad": away_squad,
        "home_confirmed": home_confirmed,
        "away_confirmed": away_confirmed,
        "lineup_confirmed": home_confirmed and away_confirmed,
        "home_corners": extract_boxscore_stat(home_stats, ["corner"]),
        "away_corners": extract_boxscore_stat(away_stats, ["corner"]),
        "home_sot": extract_boxscore_stat(home_stats, ["shots on target", "shotson"]),
        "away_sot": extract_boxscore_stat(away_stats, ["shots on target", "shotson"]),
        "home_yellow": extract_boxscore_stat(home_stats, ["yellow"]),
        "away_yellow": extract_boxscore_stat(away_stats, ["yellow"]),
        "odds_details": first_odds.get("details"),
        "over_under": first_odds.get("overUnder"),
        "odds_raw": first_odds,
    }



def fetch_team_home_stadium(slug: str, tid: str) -> Tuple[str, str]:
    if not tid:
        return "", ""
    sched = fetch_json(f"{ESPN_BASE}/{slug}/teams/{urllib.parse.quote(tid)}/schedule", timeout=8)
    venue_counts: Counter = Counter()
    for ev in (sched or {}).get("events") or []:
        comp = (ev.get("competitions") or [{}])[0]
        comps = comp.get("competitors") or []
        hc = next((c for c in comps if c.get("homeAway") == "home"), {})
        if str((hc.get("team") or {}).get("id") or "") == str(tid):
            v = comp.get("venue") or {}
            vname = str(v.get("fullName") or "").strip()
            vcity = str((v.get("address") or {}).get("city") or "").strip()
            if vname:
                venue_counts[(vname, vcity)] += 1
    if venue_counts:
        return venue_counts.most_common(1)[0][0]
    core = fetch_json(f"https://sports.core.api.espn.com/v2/sports/soccer/leagues/{slug}/teams/{urllib.parse.quote(tid)}?lang=en&region=us", timeout=8)
    v = (core or {}).get("venue") or {}
    if "$ref" in v and not v.get("fullName"):
        v = fetch_json(v["$ref"], timeout=7) or {}
    return str(v.get("fullName") or "").strip(), str((v.get("address") or {}).get("city") or "").strip()


def fetch_league_teams_directory(league: Dict[str, str]) -> List[Dict[str, str]]:
    slug = league["slug"]
    data = fetch_json(f"{ESPN_BASE}/{slug}/teams?limit=500", timeout=12)
    teams_raw = ((((data or {}).get("sports") or [{}])[0].get("leagues") or [{}])[0].get("teams") or [])
    out: List[Dict[str, str]] = []
    for tw in teams_raw:
        t = tw.get("team") or {}
        tid = str(t.get("id") or "").strip()
        name = str(t.get("displayName") or t.get("name") or "").strip()
        if not tid or not name:
            continue
        logos = t.get("logos") or []
        crest = str((logos[0] or {}).get("href") or "") if logos else f"https://a.espncdn.com/i/teamlogos/soccer/500/{tid}.png"
        out.append({
            "team_id": tid,
            "team_name": name,
            "league_slug": slug,
            "league_name": league["name"],
            "crest_url": crest,
        })
    return out


def sync_all_club_directories(conn: sqlite3.Connection, now_utc: datetime) -> int:
    existing: Dict[Tuple[str, str], Tuple[str, str, str, str]] = {}
    best_by_tid: Dict[str, Tuple[str, str, str]] = {}
    for row in conn.execute("SELECT team_id, league_slug, stadium, roster_json, updated_at, league_name, stadium_city FROM team_rosters"):
        tid_r = str(row[0])
        slug_r = str(row[1])
        st_r = str(row[2] or "")
        rj_r = str(row[3] or "[]")
        upd_r = str(row[4] or "")
        ln_r = str(row[5] or "")
        sc_r = str(row[6] or "")
        existing[(tid_r, slug_r)] = (st_r, rj_r, upd_r, ln_r)
        if tid_r not in best_by_tid or (len(rj_r) > len(best_by_tid[tid_r][1])):
            best_by_tid[tid_r] = (st_r, rj_r, sc_r)

    all_entries: List[Dict[str, str]] = []
    with ThreadPoolExecutor(max_workers=12) as pool:
        futs = [pool.submit(fetch_league_teams_directory, lg) for lg in CLUB_DIRECTORY_LEAGUES]
        for f in as_completed(futs):
            try:
                all_entries.extend(f.result())
            except Exception:
                pass

    force = os.environ.get("FORCE_CLUB_SYNC") == "1"
    entries_sorted = sorted(all_entries, key=lambda e: DOMESTIC_PRIORITY.get(e["league_slug"], 99))

    # Determine which unique team_ids actually need a fresh ESPN roster/stadium fetch
    fetch_candidates: Dict[str, Dict[str, str]] = {}
    rows_to_upsert: List[Dict[str, str]] = []
    for entry in entries_sorted:
        tid = entry["team_id"]
        slug = entry["league_slug"]
        ex = existing.get((tid, slug))
        best = best_by_tid.get(tid)
        needs_fetch = force
        if ex is None:
            # New (team_id, league_slug) link: only hit ESPN if we don't already have good cached roster/stadium for this team_id
            if not best or len(best[1]) < 10:
                needs_fetch = True
        else:
            stadium, rjson, upd_str, lname = ex
            if len(rjson) < 10:
                needs_fetch = True
            else:
                try:
                    upd_dt = datetime.strptime(upd_str[:19], "%Y-%m-%d %H:%M:%S").replace(tzinfo=timezone.utc)
                    if (now_utc - upd_dt) > timedelta(hours=72):
                        needs_fetch = True
                except Exception:
                    needs_fetch = True
        if needs_fetch and tid not in fetch_candidates:
            fetch_candidates[tid] = entry
        rows_to_upsert.append(entry)

    fetched_by_tid: Dict[str, Tuple[str, str, str]] = {}
    if fetch_candidates:
        def fetch_club_bundle(entry: Dict[str, str]) -> Tuple[str, List[Dict[str, Any]], str, str]:
            tid = entry["team_id"]
            slug = entry["league_slug"]
            squad = fetch_team_roster_cached(slug, tid)
            stadium, city = fetch_team_home_stadium(slug, tid)
            return tid, squad[:45], stadium, city

        with ThreadPoolExecutor(max_workers=20) as pool:
            for tid, squad, stadium, city in pool.map(fetch_club_bundle, fetch_candidates.values()):
                rjson = json.dumps(squad, ensure_ascii=False) if squad else "[]"
                fetched_by_tid[tid] = (stadium, rjson, city)

    synced = 0
    for entry in rows_to_upsert:
        tid = entry["team_id"]
        slug = entry["league_slug"]
        ex = existing.get((tid, slug))
        fetched = fetched_by_tid.get(tid)
        best = best_by_tid.get(tid)
        final_stadium = (fetched[0] if fetched and fetched[0] else "") or (ex[0] if ex and ex[0] else "") or (best[0] if best else "")
        final_city = (fetched[2] if fetched and fetched[2] else "") or (best[2] if best else "")
        final_squad_json = (fetched[1] if fetched and len(fetched[1]) > 5 else "") or (ex[1] if ex and len(ex[1]) > 5 else "") or (best[1] if best and len(best[1]) > 5 else "[]")

        # Always upsert so every (team_id, league_slug) pair is guaranteed present in DB
        if ex is None or fetched is not None or ex[3] != entry["league_name"] or len(ex[1]) < len(final_squad_json):
            conn.execute(
                """
                INSERT INTO team_rosters (team_id, team_name, league_slug, league_name, crest_url, stadium, stadium_city, roster_json, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
                ON CONFLICT(team_id, league_slug) DO UPDATE SET
                    team_name = excluded.team_name,
                    league_name = excluded.league_name,
                    crest_url = CASE WHEN excluded.crest_url != '' THEN excluded.crest_url ELSE team_rosters.crest_url END,
                    stadium = CASE WHEN excluded.stadium != '' THEN excluded.stadium ELSE team_rosters.stadium END,
                    stadium_city = CASE WHEN excluded.stadium_city != '' THEN excluded.stadium_city ELSE team_rosters.stadium_city END,
                    roster_json = CASE WHEN length(excluded.roster_json) > 5 THEN excluded.roster_json ELSE team_rosters.roster_json END,
                    updated_at = CURRENT_TIMESTAMP
                """,
                (
                    tid,
                    entry["team_name"],
                    slug,
                    entry["league_name"],
                    entry["crest_url"],
                    final_stadium,
                    final_city,
                    final_squad_json,
                ),
            )
            synced += 1
    conn.commit()
    return synced

def main() -> None:
    init_and_migrate_db(DB_PATH)
    now_utc = datetime.now(timezone.utc)

    raw_items: List[Dict[str, Any]] = []
    with ThreadPoolExecutor(max_workers=10) as pool:
        futs = [pool.submit(fetch_espn_scoreboard, lg, now_utc) for lg in TARGET_LEAGUES]
        catchall_fut = pool.submit(fetch_espn_daily_catchall, now_utc)
        for fut in as_completed(futs):
            raw_items.extend(fut.result())
        raw_items.extend(catchall_fut.result())

    by_id: Dict[str, Dict[str, Any]] = {}
    for item in raw_items:
        eid = str(item["event"].get("id") or "")
        if eid and eid not in by_id:
            by_id[eid] = item
    items = list(by_id.values())

    prio = {"live": 0, "scheduled": 1, "finished": 2}
    items.sort(key=lambda x: (prio[x["status"]], DOMESTIC_PRIORITY.get(x["league"]["slug"], 88), x["event"].get("date", "")))
    mls_items = [x for x in items if x["league"]["slug"] == "usa.1"]
    seen_et = set()
    enrich_targets = []
    for x in (items[:140] + mls_items[:20]):
        eid = str(x["event"].get("id") or "")
        if eid and eid not in seen_et:
            seen_et.add(eid)
            enrich_targets.append(x)

    details_by_eid: Dict[str, Dict[str, Any]] = {}
    with ThreadPoolExecutor(max_workers=10) as pool:
        fut_map = {}
        for it in enrich_targets:
            eid = str(it["event"].get("id"))
            slug = it["league"]["slug"]
            hid = str((it["home_c"].get("team") or {}).get("id") or "")
            aid = str((it["away_c"].get("team") or {}).get("id") or "")
            fut_map[pool.submit(fetch_espn_summary_and_roster, slug, eid, hid, aid)] = eid
        for fut in as_completed(fut_map):
            eid = fut_map[fut]
            try:
                details_by_eid[eid] = fut.result()
            except Exception:
                pass

    active_slugs = sorted({
        x["league"]["slug"] for x in items
        if x["league"]["slug"] not in FRIENDLY_LEAGUES and x["league"]["slug"] not in WOMEN_LEAGUES
    })
    standings_by_league: Dict[str, Dict[str, Any]] = {}
    if active_slugs:
        with ThreadPoolExecutor(max_workers=8) as pool:
            sfuts = {pool.submit(fetch_league_standings_map, sl): sl for sl in active_slugs}
            for fut in as_completed(sfuts):
                sl = sfuts[fut]
                try:
                    standings_by_league[sl] = fut.result()
                except Exception:
                    standings_by_league[sl] = {"teams": {}, "avg_g": 1.35}

    new_history_rows = 0
    matches_out: List[Dict[str, Any]] = []

    now_art = datetime.now(timezone(timedelta(hours=-3)))
    with sqlite3.connect(DB_PATH) as conn:
        xg_index = load_xg_index(conn)
        league_baselines, global_avg_h, global_avg_a = load_league_baselines(conn)
        elo_map, sot_ratings, sgd_att, sgd_def, _g_per_sot = compute_current_elo_and_sot_ratings(conn)
        prop_ratings = compute_prop_ratings(conn)

        for it in items:
            ev = it["event"]
            comp = it["comp"]
            lg = dict(it["league"])
            hc = it["home_c"]
            ac = it["away_c"]
            eid = str(ev.get("id") or "")
            ht = hc.get("team") or {}
            at = ac.get("team") or {}
            h_name = str(ht.get("displayName") or ht.get("name") or "Local")
            a_name = str(at.get("displayName") or at.get("name") or "Visitante")
            h_short = str(ht.get("shortDisplayName") or ht.get("abbreviation") or h_name[:12])
            a_short = str(at.get("shortDisplayName") or at.get("abbreviation") or a_name[:12])
            h_id = str(ht.get("id") or "")
            a_id = str(at.get("id") or "")
            h_crest = _extract_team_crest(ht)
            a_crest = _extract_team_crest(at)
            h_score_str = _extract_score_str(hc)
            a_score_str = _extract_score_str(ac)
            det = details_by_eid.get(eid, {})

            raw_status_detail = str((ev.get("status") or comp.get("status") or {}).get("type", {}).get("shortDetail") or "")
            translated_status = translate_status_text(raw_status_detail, it["status"])
            ev_date_utc = str(ev.get("date") or "")
            is_postponed = any(k in translated_status.lower() for k in POSTPONED_KEYWORDS)
            effective_status = "postponed" if is_postponed else it["status"]

            # Predict STRICTLY BEFORE ingesting finished score into DB (zero data leakage)
            h_xg, h_xga, h_src = lookup_team_xg(h_name, xg_index)
            a_xg, a_xga, a_src = lookup_team_xg(a_name, xg_index)
            base_h, base_a, _lg_n = league_baselines.get(lg["slug"], (global_avg_h, global_avg_a, 0))
            b_avg = max(0.85, (base_h + base_a) / 2.0)

            # Gender-scoped, canonicalized ratings (prevents Women's matches polluting Men's clubs)
            hk_norm = scoped_team_key(lg["slug"], h_name)
            ak_norm = scoped_team_key(lg["slug"], a_name)
            is_neutral = lg["slug"] in NEUTRAL_LEAGUES
            ha_eff = 0.0 if is_neutral else ELO_HOME_ADV
            bh_eff, ba_eff = (b_avg, b_avg) if is_neutral else (base_h, base_a)

            if hk_norm in sot_ratings:
                h_att_eff, h_def_eff = sot_ratings[hk_norm]
                h_src = f"{h_src} + SoT-xG"
            else:
                h_att_eff, h_def_eff = (b_avg, b_avg) if lg["slug"] in WOMEN_LEAGUES else (h_xg, h_xga)
            if ak_norm in sot_ratings:
                a_att_eff, a_def_eff = sot_ratings[ak_norm]
                a_src = f"{a_src} + SoT-xG"
            else:
                a_att_eff, a_def_eff = (b_avg, b_avg) if lg["slug"] in WOMEN_LEAGUES else (a_xg, a_xga)

            # Anchor attack/defense and Elo with full-season ESPN standings (eliminates short-window fluke spikes)
            st_bucket = standings_by_league.get(lg["slug"], {})
            h_st = lookup_standing_entry(st_bucket, h_id, h_name)
            a_st = lookup_standing_entry(st_bucket, a_id, a_name)
            has_both_standings = bool(h_st and a_st and h_st.get("gp", 0) >= 4 and a_st.get("gp", 0) >= 4)
            if has_both_standings:
                w_st = STANDINGS_ANCHOR_WEIGHT
                h_att_eff = w_st * float(h_st["s_att"]) + (1.0 - w_st) * h_att_eff
                h_def_eff = w_st * float(h_st["s_def"]) + (1.0 - w_st) * h_def_eff
                a_att_eff = w_st * float(a_st["s_att"]) + (1.0 - w_st) * a_att_eff
                a_def_eff = w_st * float(a_st["s_def"]) + (1.0 - w_st) * a_def_eff
                h_src = f"{h_src} + Tabla({h_st['rank']}°)"
                a_src = f"{a_src} + Tabla({a_st['rank']}°)"

            lh_ewma = bh_eff * (((max(0.35, h_att_eff) / b_avg) ** 0.55) * ((max(0.35, a_def_eff) / b_avg) ** 0.45)) ** GOALS_DAMP
            la_ewma = ba_eff * (((max(0.35, a_att_eff) / b_avg) ** 0.55) * ((max(0.35, h_def_eff) / b_avg) ** 0.45)) ** GOALS_DAMP

            h_s_att = sgd_att.get(hk_norm, max(-0.8, min(0.8, math.log(max(0.45, h_att_eff) / b_avg) * SGD_PRIOR_SCALE)))
            h_s_def = sgd_def.get(hk_norm, max(-0.8, min(0.8, math.log(max(0.45, h_def_eff) / b_avg) * SGD_PRIOR_SCALE)))
            a_s_att = sgd_att.get(ak_norm, max(-0.8, min(0.8, math.log(max(0.45, a_att_eff) / b_avg) * SGD_PRIOR_SCALE)))
            a_s_def = sgd_def.get(ak_norm, max(-0.8, min(0.8, math.log(max(0.45, a_def_eff) / b_avg) * SGD_PRIOR_SCALE)))
            lh_sgd = bh_eff * math.exp(max(-0.95, min(0.95, SGD_DAMP * (h_s_att + a_s_def))))
            la_sgd = ba_eff * math.exp(max(-0.95, min(0.95, SGD_DAMP * (a_s_att + h_s_def))))

            lam_home, lam_away = apply_decoupled_total_damping(lh_ewma, la_ewma, lh_sgd, la_sgd, bh_eff, ba_eff)

            h_form_ratio = compute_form_points_ratio(str(hc.get("form") or ""))
            a_form_ratio = compute_form_points_ratio(str(ac.get("form") or ""))
            if h_form_ratio is not None and a_form_ratio is not None:
                f_diff = h_form_ratio - a_form_ratio
                lam_home *= (1.0 + 0.03 * f_diff)
                lam_away *= (1.0 - 0.03 * f_diff)

            lam_home = round(max(0.32, min(3.7, lam_home)), 2)
            lam_away = round(max(0.28, min(3.3, lam_away)), 2)
            raw_h_elo = elo_map.get(hk_norm, max(1380.0, min(1620.0, 1500.0 + ELO_PRIOR_SCALE * (h_att_eff - h_def_eff))))
            raw_a_elo = elo_map.get(ak_norm, max(1380.0, min(1620.0, 1500.0 + ELO_PRIOR_SCALE * (a_att_eff - a_def_eff))))
            if has_both_standings:
                home_elo = round(STANDINGS_ANCHOR_WEIGHT * float(h_st["elo_season"]) + (1.0 - STANDINGS_ANCHOR_WEIGHT) * raw_h_elo, 1)
                away_elo = round(STANDINGS_ANCHOR_WEIGHT * float(a_st["elo_season"]) + (1.0 - STANDINGS_ANCHOR_WEIGHT) * raw_a_elo, 1)
            else:
                home_elo = round(raw_h_elo, 1)
                away_elo = round(raw_a_elo, 1)

            is_friendly_match = is_friendly_league(lg["slug"])
            stat_markets = compute_poisson_markets(lam_home, lam_away, DIXON_COLES_RHO)
            stat_markets = _blend_elo_and_calibrate(stat_markets, home_elo, away_elo, elo_w=ELO_WEIGHT, home_adv=ha_eff)

            # Extract de-vigged 3-way odds from summary OR scoreboard fallback (covers ALL matches)
            odds_payload = det.get("odds_raw") or ((comp.get("odds") or [None])[0]) or {}
            mkt_bundle = extract_espn_market_bundle(odds_payload)
            eff_odds_details = mkt_bundle.get("details") or det.get("odds_details")
            eff_over_under = mkt_bundle.get("over_under") if mkt_bundle.get("over_under") is not None else det.get("over_under")
            market_3way = mkt_bundle.get("market_3way")

            h_abbr = str(ht.get("abbreviation") or "")
            a_abbr = str(at.get("abbreviation") or "")
            odds_edge = parse_market_odds_edge(eff_odds_details, h_abbr, a_abbr, h_name, a_name, stat_markets)

            market_calibrated = False
            market_divergence = 0.0
            if market_3way is not None:
                markets, lam_home, lam_away, market_divergence = calibrate_markets_with_3way_odds(
                    stat_markets,
                    lam_home,
                    lam_away,
                    market_3way,
                    eff_over_under,
                    mkt_bundle.get("market_over_prob"),
                    w_mkt=MARKET_BLEND_WEIGHT,
                )
                market_calibrated = True
                if is_friendly_match:
                    markets = dampen_friendly_markets(markets, shrink=0.12)
            else:
                markets = dict(stat_markets)
                markets["model"] = "dixon-coles-elo-standings-v7.7"
                if is_friendly_match:
                    markets = dampen_friendly_markets(markets, shrink=0.32)

            best_pick = select_best_market_pick(markets, h_name, a_name)

            if markets["prob1X"] >= markets["probX2"]:
                dc_pick = f"Doble Oportunidad: {h_name} o Empate (1X)"
                dc_short = "1X"
                dc_prob = markets["prob1X"]
            else:
                dc_pick = f"Doble Oportunidad: Empate o {a_name} (X2)"
                dc_short = "X2"
                dc_prob = markets["probX2"]
            dc_odds = _fair_odds(dc_prob)
            confidence_tier, confidence_score = classify_confidence(
                dc_prob,
                markets,
                [h_src, a_src],
                is_friendly=is_friendly_match,
                market_calibrated=market_calibrated,
                market_divergence=market_divergence,
            )

            # Determine honest outcome check for valid finished matches
            pick_outcome = None
            if effective_status == "finished":
                try:
                    hs = int(float(h_score_str))
                    aws = int(float(a_score_str))
                    pick_outcome = "hit" if ((dc_short == "1X" and hs >= aws) or (dc_short == "X2" and aws >= hs)) else "miss"
                    best_pick["outcome"] = "hit" if (
                        (hs >= aws) if best_pick["code"] == "1X"
                        else (aws >= hs) if best_pick["code"] == "X2"
                        else ((hs + aws) >= 2) if best_pick["code"] == "O1.5"
                        else ((hs + aws) <= 3)
                    ) else "miss"
                except Exception:
                    hs, aws = 0, 0
                exists = conn.execute("SELECT 1 FROM match_history_log WHERE event_id = ?", (eid,)).fetchone()
                is_future_date = ev_date_utc > datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%MZ")
                if not exists and not is_future_date:
                    conn.execute(
                        """
                        INSERT OR IGNORE INTO match_history_log
                        (event_id, league_slug, league_name, match_date_utc, home_team, away_team, home_score, away_score,
                         home_corners, away_corners, home_shots_on_target, away_shots_on_target, home_yellow_cards, away_yellow_cards, venue)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            eid,
                            lg["slug"],
                            lg["name"],
                            ev_date_utc,
                            h_name,
                            a_name,
                            hs,
                            aws,
                            det.get("home_corners"),
                            det.get("away_corners"),
                            det.get("home_sot"),
                            det.get("away_sot"),
                            det.get("home_yellow"),
                            det.get("away_yellow"),
                            str((comp.get("venue") or {}).get("fullName") or ""),
                        ),
                    )
                    new_history_rows += 1
                    xg_targets = [] if lg["slug"] in WOMEN_LEAGUES else [(h_name, hs, aws), (a_name, aws, hs)]
                    for t_name, gf, ga in xg_targets:
                        cur_xg, cur_xga, _ = lookup_team_xg(t_name, xg_index)
                        new_xg = round(0.86 * cur_xg + 0.14 * float(gf), 2)
                        new_xga = round(0.86 * cur_xga + 0.14 * float(ga), 2)
                        key_db = t_name.lower().strip()
                        conn.execute(
                            """
                            INSERT INTO cache_xg (equipo, xg, xga, actualizado_en)
                            VALUES (?, ?, ?, CURRENT_TIMESTAMP)
                            ON CONFLICT(equipo) DO UPDATE SET xg = excluded.xg, xga = excluded.xga, actualizado_en = CURRENT_TIMESTAMP
                            """,
                            (key_db, new_xg, new_xga),
                        )

            for tid, tname, tcrest, tsquad in [
                (h_id, h_name, h_crest, det.get("home_squad")),
                (a_id, a_name, a_crest, det.get("away_squad")),
            ]:
                if tid and tsquad:
                    conn.execute(
                        """
                        INSERT INTO team_rosters (team_id, team_name, league_slug, league_name, crest_url, roster_json, updated_at)
                        VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
                        ON CONFLICT(team_id, league_slug) DO UPDATE SET
                            team_name = excluded.team_name,
                            league_name = COALESCE(NULLIF(excluded.league_name, ''), team_rosters.league_name),
                            crest_url = CASE WHEN excluded.crest_url != '' THEN excluded.crest_url ELSE team_rosters.crest_url END,
                            roster_json = excluded.roster_json,
                            updated_at = CURRENT_TIMESTAMP
                        """,
                        (tid, tname, lg["slug"], lg["name"], tcrest, json.dumps(tsquad, ensure_ascii=False)),
                    )

            corners_data, cards_data, shots_data = predict_match_props(
                prop_ratings, lg["slug"], hk_norm, ak_norm, lam_home, lam_away
            )
            expected_corners = corners_data["expected"]
            corners_pick = f"{corners_data['recommended']['label']} ({round(corners_data['recommended']['prob']*100)}%)"
            expected_cards = cards_data["expected"]
            cards_pick = f"{cards_data['recommended']['label']} ({round(cards_data['recommended']['prob']*100)}%)"
            expected_sot = shots_data["expected"]
            sot_pick = f"{shots_data['recommended']['label']} ({round(shots_data['recommended']['prob']*100)}%)"
            goals_pick = (
                f"Más de 2.5 Goles ({round(markets['probOver25']*100)}%)"
                if markets["probOver25"] >= 0.54
                else f"Más de 1.5 Goles ({round(markets['probOver15']*100)}%)"
            )
            home_top_shooters = compute_top_shooters(
                det.get("home_squad") or [], h_short, lam_home, bool(det.get("home_confirmed")), limit=3
            )
            away_top_shooters = compute_top_shooters(
                det.get("away_squad") or [], a_short, lam_away, bool(det.get("away_confirmed")), limit=3
            )
            combo_markets = build_combo_markets(
                markets, h_name, a_name, corners_data, cards_data, shots_data, home_top_shooters, away_top_shooters
            )

            def fmt_shooter_lead(s: Dict[str, Any]) -> str:
                if s.get("totalShots", 0) > 0 and s.get("appearances", 0) > 0:
                    return f"{s['name']} ({s['team']}, {s['shotsPerGame']} rem/pj · {round(s['prob1PlusSot']*100)}% prob. 1+ arco)"
                return f"{s['name']} ({s['team']}, {s['position']} · {round(s['prob1PlusSot']*100)}% prob. 1+ arco)"

            lead_parts = []
            if home_top_shooters:
                lead_parts.append(fmt_shooter_lead(home_top_shooters[0]))
            if away_top_shooters:
                lead_parts.append(fmt_shooter_lead(away_top_shooters[0]))
            top_shooter_text = " / ".join(lead_parts) if lead_parts else "Ver rematadores en Alineación y Plantel"

            if lg["slug"] == "club.friendly":
                hn, an = norm_name(h_name), norm_name(a_name)
                if any(k in hn or k in an for k in ARG_CLUB_KEYWORDS):
                    lg["slug"] = "arg.friendly"
                    lg["name"] = "Amistosos Fútbol Argentino"
                    lg["group"] = "arg"

            matches_out.append(
                {
                    "id": eid,
                    "leagueSlug": lg["slug"],
                    "league": lg["name"],
                    "leagueGroup": lg.get("group", "other"),
                    "dateUtc": ev_date_utc,
                    "date": to_arg_time(ev_date_utc),
                    "dateKey": date_key_and_bucket(ev_date_utc, effective_status, now_art)[0],
                    "timeLabel": date_key_and_bucket(ev_date_utc, effective_status, now_art)[1],
                    "timeBucket": date_key_and_bucket(ev_date_utc, effective_status, now_art)[2],
                    "status": effective_status,
                    "statusText": translated_status,
                    "pickShort": dc_short,
                    "pickOutcome": pick_outcome,
                    "bestPick": best_pick,
                    "elo": {"home": home_elo, "away": away_elo, "diff": round(home_elo - away_elo, 1)},
                    "confidenceTier": confidence_tier,
                    "confidenceScore": confidence_score,
                    "isFriendly": is_friendly_match,
                    "oddsEdge": odds_edge,
                    "venue": str((comp.get("venue") or {}).get("fullName") or ""),
                    "home": h_name,
                    "away": a_name,
                    "homeId": h_id,
                    "awayId": a_id,
                    "homeCrest": h_crest,
                    "awayCrest": a_crest,
                    "homeScore": h_score_str,
                    "awayScore": a_score_str,
                    "homeForm": str(hc.get("form") or ""),
                    "awayForm": str(ac.get("form") or ""),
                    "lineupConfirmed": bool(det.get("lineup_confirmed")),
                    "homeSquad": det.get("home_squad") or [],
                    "awaySquad": det.get("away_squad") or [],
                    "topShooters": {
                        "home": home_top_shooters,
                        "away": away_top_shooters,
                    },
                    "xgModel": {
                        "homeXg": h_xg,
                        "awayXg": a_xg,
                        "lambdaHome": lam_home,
                        "lambdaAway": lam_away,
                        "sources": [h_src, a_src],
                    },
                    "prediction": dc_pick,
                    "probability": f"{round(dc_prob * 100)}%",
                    "odds": str(dc_odds),
                    "goals": goals_pick,
                    "corners": f"{corners_pick} · esp. {expected_corners}",
                    "cards": f"{cards_pick} · esp. {expected_cards}",
                    "shots": f"{sot_pick} · esp. {expected_sot}",
                    "cornersData": corners_data,
                    "cardsData": cards_data,
                    "shotsData": shots_data,
                    "comboMarkets": combo_markets,
                    "topShooter": top_shooter_text,
                    "likelyScore": markets["likelyScore"],
                    "expectedScore": markets["likelyScore"],
                    "markets": markets,
                    "marketOdds": eff_odds_details,
                    "overUnderLine": eff_over_under,
                    "analysis": (
                        f"Ensamble Dixon-Coles + Elo + Tabla{' + Mercado' if market_calibrated else ''} v7.7 (Elo {home_elo:.0f} vs {away_elo:.0f}) · "
                        + (f"Tabla: {h_st['rank']}.º ({h_st['pts']} pts) vs {a_st['rank']}.º ({a_st['pts']} pts) · " if has_both_standings else "")
                        + (
                            f"Mercado 3 vías: {round(market_3way['home']*100)}%/{round(market_3way['draw']*100)}%/{round(market_3way['away']*100)}% · "
                            if market_3way is not None else (f"Cuota ref.: {eff_odds_details} · " if eff_odds_details else "")
                        )
                        + f"Córners EB {expected_corners} · Tarjetas EB {expected_cards} · "
                        f"Confianza {confidence_tier} ({confidence_score}/100)."
                        + (" Amistoso: alta rotación y formatos variables reducen la fiabilidad estadística." if is_friendly_match else "")
                    ),
                }
            )

        # Clean any accidentally logged future/cancelled match records
        conn.execute("DELETE FROM match_history_log WHERE match_date_utc > ?", (datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%MZ"),))
        conn.commit()
        calibration = run_walk_forward_calibration(conn)
        clubs_synced = sync_all_club_directories(conn, now_utc)
        conn.execute("PRAGMA wal_checkpoint(TRUNCATE);")
        total_cache_teams = conn.execute("SELECT COUNT(*) FROM cache_xg").fetchone()[0]
        total_hist_rows = conn.execute("SELECT COUNT(*) FROM historial_equipos").fetchone()[0]
        total_logged_matches = conn.execute("SELECT COUNT(*) FROM match_history_log").fetchone()[0]
        total_rosters = conn.execute("SELECT COUNT(*) FROM team_rosters").fetchone()[0]

        hist_sample = [
            {
                "event_id": r[0],
                "league": r[1],
                "date": to_arg_time(r[2]),
                "home": r[3],
                "away": r[4],
                "score": f"{r[5]} - {r[6]}",
                "corners": f"{r[7] or '-'} / {r[8] or '-'}",
            }
            for r in conn.execute(
                "SELECT event_id, league_name, match_date_utc, home_team, away_team, home_score, away_score, home_corners, away_corners "
                "FROM match_history_log ORDER BY match_date_utc DESC LIMIT 60"
            )
        ]

        league_name_map = {lg["slug"]: lg["name"] for lg in TARGET_LEAGUES}
        raw_roster_rows = list(conn.execute(
            "SELECT team_id, team_name, league_slug, league_name, crest_url, stadium, stadium_city, roster_json, updated_at FROM team_rosters"
        ))
        raw_roster_rows.sort(key=lambda r: (DOMESTIC_PRIORITY.get(str(r[2]), 50), str(r[1]).lower()))
        by_team: Dict[str, Dict[str, Any]] = {}
        for r in raw_roster_rows:
            tid_s = str(r[0])
            slug_s = str(r[2])
            lname_s = r[3] or league_name_map.get(slug_s, slug_s)
            try:
                players_list = json.loads(r[7] or "[]")[:32]
            except Exception:
                players_list = []
            if tid_s not in by_team:
                by_team[tid_s] = {
                    "teamId": tid_s,
                    "teamName": r[1],
                    "leagueSlug": slug_s,
                    "leagueName": lname_s,
                    "leagueSlugs": [slug_s],
                    "leagueNames": [lname_s],
                    "crestUrl": r[4] or f"https://a.espncdn.com/i/teamlogos/soccer/500/{tid_s}.png",
                    "stadium": r[5] or "",
                    "stadiumCity": r[6] or "",
                    "players": players_list,
                    "updatedAt": r[8],
                }
            else:
                obj = by_team[tid_s]
                if slug_s not in obj["leagueSlugs"]:
                    obj["leagueSlugs"].append(slug_s)
                if lname_s not in obj["leagueNames"]:
                    obj["leagueNames"].append(lname_s)
                if not obj["stadium"] and r[5]:
                    obj["stadium"] = r[5]
                    obj["stadiumCity"] = r[6] or ""
                if len(players_list) > len(obj["players"]):
                    obj["players"] = players_list
        roster_export = list(by_team.values())

    status_counts = {
        "live": sum(1 for m in matches_out if m["status"] == "live"),
        "scheduled": sum(1 for m in matches_out if m["status"] == "scheduled"),
        "finished": sum(1 for m in matches_out if m["status"] == "finished"),
        "postponed": sum(1 for m in matches_out if m["status"] == "postponed"),
    }

    payload = {
        "engineVersion": "7.6.0-CAMPO90-SYNC",
        "lastUpdated": datetime.now(timezone(timedelta(hours=-3))).strftime("%d/%m/%Y %H:%M ART"),
        "calibration": calibration,
        "statusCounts": status_counts,
        "dbStats": {
            "teamsInXgCache": total_cache_teams,
            "seasonHistoryRows": total_hist_rows,
            "liveMatchesLogged": total_logged_matches,
            "newMatchesIngestedThisRun": new_history_rows,
            "teamRostersCached": total_rosters,
        },
        "leagues": TARGET_LEAGUES,
        "matches": matches_out,
    }

    os.makedirs(os.path.dirname(OUTPUT_JSON_PATH) or ".", exist_ok=True)
    for target_path in [OUTPUT_JSON_PATH, LEGACY_OUTPUT_PATH]:
        with open(target_path, "w", encoding="utf-8") as f:
            json.dump(payload, f, indent=2, ensure_ascii=False)

    with open(TEAMS_HISTORY_PATH, "w", encoding="utf-8") as f:
        json.dump(
            {
                "lastUpdated": payload["lastUpdated"],
                "dbStats": payload["dbStats"],
                "calibration": calibration,
                "recentLoggedMatches": hist_sample,
                "rosters": roster_export,
            },
            f,
            indent=2,
            ensure_ascii=False,
        )

    lines = [
        "# Campo 90 — Reporte Cuantitativo en Vivo",
        "",
        f"- **Última ejecución:** {payload['lastUpdated']}",
        f"- **En vivo ahora:** {status_counts['live']} | **Próximos:** {status_counts['scheduled']} | **Recién finalizados:** {status_counts['finished']}",
        f"- **Equipos en BD histórica (`quant_master.db`):** {total_cache_teams}",
        f"- **Partidos reales acumulados:** {total_logged_matches} (+{new_history_rows} nuevos en esta ejecución)",
        f"- **Planteles actualizados en caché:** {total_rosters}",
        "",
        "| Liga | Fecha (ART) | Partido | Estado | Pick Doble Oportunidad | Prob | Top Rematadores |",
        "|---|---|---|---|---|---|---|",
    ]
    for m in matches_out[:35]:
        lines.append(
            f"| {m['league']} | {m['date']} | {m['home']} ({m['homeScore']}) vs ({m['awayScore']}) {m['away']} | {m['statusText']} | {m['prediction']} | {m['probability']} | {m['topShooter']} |"
        )
    with open(REPORT_MD_PATH, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")

    print(
        json.dumps(
            {
                "ok": True,
                "matches": len(matches_out),
                "statusCounts": status_counts,
                "newHistoryRows": new_history_rows,
                "totalLoggedMatches": total_logged_matches,
                "totalRosters": len(roster_export),
                "clubsSynced": clubs_synced,
            },
            ensure_ascii=False,
        )
    )


if __name__ == "__main__":
    main()
