(function () {
  'use strict';

  const TARGET_LEAGUES = [
    // PRIORIDAD 1: Fútbol Argentino
    { slug: 'arg.1', name: 'Liga Prof. Arg.', group: 'arg' },
    { slug: 'arg.2', name: 'Primera Nacional', group: 'arg' },
    { slug: 'arg.copa', name: 'Copa Argentina', group: 'arg' },
    { slug: 'arg.supercopa', name: 'Supercopa Arg.', group: 'arg' },
    // PRIORIDAD 2: Copas Sudamericanas CONMEBOL
    { slug: 'conmebol.libertadores', name: 'Libertadores', group: 'conmebol' },
    { slug: 'conmebol.sudamericana', name: 'Sudamericana', group: 'conmebol' },
    { slug: 'conmebol.recopa', name: 'Recopa CONMEBOL', group: 'conmebol' },
    // PRIORIDAD 3: Próximo Mundial, Eliminatorias y Amistosos Internacionales
    { slug: 'fifa.world', name: 'Próximo Mundial FIFA', group: 'nat' },
    { slug: 'fifa.worldq.conmebol', name: 'Elim. Sudamérica', group: 'nat' },
    { slug: 'fifa.worldq.uefa', name: 'Elim. Europa UEFA', group: 'uefa_nat' },
    { slug: 'fifa.worldq.concacaf', name: 'Elim. Concacaf', group: 'nat' },
    { slug: 'fifa.worldq.afc', name: 'Elim. Asia AFC', group: 'nat' },
    { slug: 'fifa.worldq.caf', name: 'Elim. África CAF', group: 'nat' },
    { slug: 'fifa.worldq.ofc', name: 'Elim. Oceanía OFC', group: 'nat' },
    { slug: 'fifa.friendly', name: 'Amistosos Internacionales', group: 'nat' },
    { slug: 'conmebol.america', name: 'Copa América', group: 'nat' },
    { slug: 'concacaf.nations.league', name: 'Concacaf Nations', group: 'nat' },
    { slug: 'concacaf.gold', name: 'Concacaf Gold Cup', group: 'nat' },
    { slug: 'caf.nations', name: 'Copa Africana', group: 'nat' },
    { slug: 'fifa.cwc', name: 'Mundial de Clubes', group: 'conmebol' },
    { slug: 'fifa.olympics', name: 'JJ.OO. Fútbol', group: 'nat' },
    { slug: 'fifa.w.olympics', name: 'JJ.OO. Fem.', group: 'nat' },
    { slug: 'fifa.wwc', name: 'Mundial Femenino', group: 'nat' },
    { slug: 'fifa.shebelieves', name: 'SheBelieves Cup', group: 'nat' },
    // PRIORIDAD 4: Todos los Campeonatos UEFA
    { slug: 'uefa.champions', name: 'Champions League', group: 'uefa' },
    { slug: 'uefa.europa', name: 'Europa League', group: 'uefa' },
    { slug: 'uefa.europa.conf', name: 'Conference League', group: 'uefa' },
    { slug: 'uefa.nations', name: 'UEFA Nations League', group: 'uefa_nat' },
    { slug: 'uefa.euro', name: 'Eurocopa UEFA', group: 'uefa_nat' },
    { slug: 'uefa.super_cup', name: 'Supercopa UEFA', group: 'uefa' },
    { slug: 'uefa.wchampions', name: 'Champions Fem.', group: 'uefa' },
    // PRIORIDAD 5: Todas las Ligas de Europa + Liga Portuguesa
    { slug: 'por.1', name: 'Liga Portugal', group: 'euro_dom' },
    { slug: 'por.taca.portugal', name: 'Taça de Portugal', group: 'euro_dom' },
    { slug: 'eng.1', name: 'Premier League', group: 'euro_dom' },
    { slug: 'eng.fa', name: 'FA Cup', group: 'euro_dom' },
    { slug: 'eng.league_cup', name: 'Carabao Cup', group: 'euro_dom' },
    { slug: 'eng.charity', name: 'Community Shield', group: 'euro_dom' },
    { slug: 'esp.1', name: 'LaLiga', group: 'euro_dom' },
    { slug: 'esp.copa_del_rey', name: 'Copa del Rey', group: 'euro_dom' },
    { slug: 'esp.super_cup', name: 'Supercopa España', group: 'euro_dom' },
    { slug: 'ita.1', name: 'Serie A', group: 'euro_dom' },
    { slug: 'ita.super_cup', name: 'Supercoppa Italia', group: 'euro_dom' },
    { slug: 'ita.coppa_italia', name: 'Coppa Italia', group: 'euro_dom' },
    { slug: 'ger.1', name: 'Bundesliga', group: 'euro_dom' },
    { slug: 'ger.dfb_pokal', name: 'DFB-Pokal', group: 'euro_dom' },
    { slug: 'ger.super_cup', name: 'Supercopa Alemania', group: 'euro_dom' },
    { slug: 'fra.1', name: 'Ligue 1', group: 'euro_dom' },
    { slug: 'fra.coupe_de_france', name: 'Coupe de France', group: 'euro_dom' },
    { slug: 'ned.1', name: 'Eredivisie', group: 'euro_dom' },
    { slug: 'ned.cup', name: 'KNVB Beker', group: 'euro_dom' },
    { slug: 'bel.1', name: 'Liga Bélgica', group: 'euro_dom' },
    { slug: 'tur.1', name: 'Süper Lig Turquía', group: 'euro_dom' },
    { slug: 'sco.1', name: 'Premiership Escocia', group: 'euro_dom' },
    { slug: 'sco.cis', name: 'Scottish League Cup', group: 'euro_dom' },
    { slug: 'gre.1', name: 'Super League Grecia', group: 'euro_dom' },
    { slug: 'sui.1', name: 'Super League Suiza', group: 'euro_dom' },
    { slug: 'aut.1', name: 'Bundesliga Austria', group: 'euro_dom' },
    { slug: 'den.1', name: 'Superliga Dinamarca', group: 'euro_dom' },
    { slug: 'nor.1', name: 'Eliteserien Noruega', group: 'euro_dom' },
    { slug: 'swe.1', name: 'Allsvenskan Suecia', group: 'euro_dom' },
    { slug: 'rou.1', name: 'SuperLiga Rumania', group: 'euro_dom' },
    { slug: 'eng.2', name: 'Championship Ing.', group: 'euro_dom' },
    { slug: 'esp.2', name: 'LaLiga 2', group: 'euro_dom' },
    { slug: 'ita.2', name: 'Serie B Italia', group: 'euro_dom' },
    { slug: 'ger.2', name: '2. Bundesliga', group: 'euro_dom' },
    { slug: 'fra.2', name: 'Ligue 2 Francia', group: 'euro_dom' },
    // PRIORIDAD 6: Brasileirão y Todo Latinoamérica
    { slug: 'bra.1', name: 'Brasileirão A', group: 'latam' },
    { slug: 'bra.2', name: 'Brasileirão B', group: 'latam' },
    { slug: 'mex.1', name: 'Liga MX México', group: 'latam' },
    { slug: 'mex.copa_mx', name: 'Copa MX', group: 'latam' },
    { slug: 'col.1', name: 'Liga Colombia', group: 'latam' },
    { slug: 'col.copa', name: 'Copa Colombia', group: 'latam' },
    { slug: 'uru.1', name: 'Liga Uruguay', group: 'latam' },
    { slug: 'chi.1', name: 'Liga Chile', group: 'latam' },
    { slug: 'par.1', name: 'Liga Paraguay', group: 'latam' },
    { slug: 'ecu.1', name: 'LigaPro Ecuador', group: 'latam' },
    { slug: 'per.1', name: 'Liga 1 Perú', group: 'latam' },
    { slug: 'bol.1', name: 'Liga Bolivia', group: 'latam' },
    { slug: 'ven.1', name: 'Liga Venezuela', group: 'latam' },
    { slug: 'crc.1', name: 'Liga Costa Rica', group: 'latam' },
    { slug: 'concacaf.champions', name: 'Concacaf Champions', group: 'latam' },
    // PRIORIDAD 7: MLS
    { slug: 'usa.1', name: 'MLS (EE.UU.)', group: 'mls' },
    { slug: 'ksa.1', name: 'Saudi Pro League', group: 'euro_dom' },
    { slug: 'afc.champions', name: 'AFC Champions', group: 'uefa' },
    // Amistosos de Clubes (auto-clasifica amistosos argentinos)
    { slug: 'club.friendly', name: 'Amistosos Clubes', group: 'friendly' },
  ];

  const LEAGUE_PRIORITY = {
    'arg.1': 1,
    'arg.2': 2,
    'arg.copa': 3,
    'arg.supercopa': 4,
    'arg.friendly': 5,
    'conmebol.libertadores': 10,
    'conmebol.sudamericana': 11,
    'conmebol.recopa': 12,
    'fifa.world': 20,
    'fifa.worldq.conmebol': 21,
    'fifa.worldq.uefa': 22,
    'fifa.worldq.concacaf': 23,
    'fifa.worldq.afc': 24,
    'fifa.worldq.caf': 25,
    'fifa.worldq.ofc': 26,
    'fifa.friendly': 27,
    'conmebol.america': 28,
    'concacaf.nations.league': 29,
    'concacaf.gold': 30,
    'caf.nations': 31,
    'fifa.cwc': 32,
    'fifa.olympics': 33,
    'fifa.w.olympics': 34,
    'fifa.wwc': 35,
    'fifa.shebelieves': 36,
    'uefa.champions': 40,
    'uefa.europa': 41,
    'uefa.europa.conf': 42,
    'uefa.nations': 43,
    'uefa.euro': 44,
    'uefa.super_cup': 45,
    'uefa.wchampions': 46,
    'por.1': 50,
    'eng.1': 51,
    'esp.1': 52,
    'ita.1': 53,
    'ita.super_cup': 53,
    'ita.coppa_italia': 56,
    'por.taca.portugal': 56,
    'eng.fa': 55,
    'eng.league_cup': 55,
    'eng.charity': 55,
    'esp.copa_del_rey': 55,
    'esp.super_cup': 52,
    'ger.dfb_pokal': 56,
    'ger.super_cup': 54,
    'fra.coupe_de_france': 57,
    'ned.cup': 58,
    'sco.cis': 61,
    'ksa.1': 62,
    'afc.champions': 47,
    'col.copa': 74,
    'mex.copa_mx': 74,
    'ger.1': 54,
    'fra.1': 55,
    'ned.1': 56,
    'bel.1': 57,
    'tur.1': 58,
    'sco.1': 59,
    'gre.1': 60,
    'sui.1': 61,
    'aut.1': 62,
    'den.1': 63,
    'nor.1': 63,
    'swe.1': 63,
    'rou.1': 63,
    'eng.2': 64,
    'esp.2': 65,
    'ita.2': 66,
    'ger.2': 67,
    'fra.2': 68,
    'bra.1': 70,
    'bra.2': 71,
    'mex.1': 72,
    'col.1': 73,
    'uru.1': 74,
    'chi.1': 75,
    'par.1': 76,
    'ecu.1': 77,
    'per.1': 78,
    'bol.1': 79,
    'ven.1': 80,
    'crc.1': 81,
    'concacaf.champions': 82,
    'usa.1': 85,
    'club.friendly': 90,
  };

  const STANDINGS_LEAGUES = [
    { slug: 'arg.1', label: 'Liga Argentina' },
    { slug: 'arg.2', label: 'Nacional B' },
    { slug: 'conmebol.libertadores', label: 'Libertadores' },
    { slug: 'conmebol.sudamericana', label: 'Sudamericana' },
    { slug: 'bra.1', label: 'Brasileirão A' },
    { slug: 'bra.2', label: 'Brasileirão B' },
    { slug: 'por.1', label: 'Liga Portugal' },
    { slug: 'eng.1', label: 'Premier League' },
    { slug: 'esp.1', label: 'LaLiga' },
    { slug: 'ita.1', label: 'Serie A' },
    { slug: 'ger.1', label: 'Bundesliga' },
    { slug: 'fra.1', label: 'Ligue 1' },
    { slug: 'ned.1', label: 'Eredivisie' },
    { slug: 'bel.1', label: 'Bélgica' },
    { slug: 'tur.1', label: 'Turquía' },
    { slug: 'sco.1', label: 'Escocia' },
    { slug: 'gre.1', label: 'Grecia' },
    { slug: 'sui.1', label: 'Suiza' },
    { slug: 'aut.1', label: 'Austria' },
    { slug: 'den.1', label: 'Dinamarca' },
    { slug: 'nor.1', label: 'Noruega' },
    { slug: 'swe.1', label: 'Suecia' },
    { slug: 'rou.1', label: 'Rumania' },
    { slug: 'eng.2', label: 'Championship Ing.' },
    { slug: 'esp.2', label: 'LaLiga 2' },
    { slug: 'ita.2', label: 'Serie B Italia' },
    { slug: 'ger.2', label: '2. Bundesliga' },
    { slug: 'fra.2', label: 'Ligue 2' },
    { slug: 'uefa.champions', label: 'Champions League' },
    { slug: 'uefa.europa', label: 'Europa League' },
    { slug: 'uefa.europa.conf', label: 'Conference League' },
    { slug: 'usa.1', label: 'MLS (EE.UU.)' },
    { slug: 'mex.1', label: 'Liga MX' },
    { slug: 'col.1', label: 'Colombia' },
    { slug: 'uru.1', label: 'Uruguay' },
    { slug: 'chi.1', label: 'Chile' },
    { slug: 'par.1', label: 'Paraguay' },
    { slug: 'ecu.1', label: 'Ecuador' },
    { slug: 'per.1', label: 'Perú' },
    { slug: 'bol.1', label: 'Bolivia' },
    { slug: 'ven.1', label: 'Venezuela' },
    { slug: 'crc.1', label: 'Costa Rica' },
    { slug: 'fifa.worldq.conmebol', label: 'Elim. CONMEBOL' },
  ];

  const ARG_CLUB_KEYWORDS = [
    'boca juniors', 'river plate', 'racing club', 'independiente', 'san lorenzo',
    'huracan', 'velez sarsfield', 'estudiantes', 'gimnasia la plata', 'rosario central',
    'newell', 'talleres', 'belgrano', 'instituto', 'lanus', 'banfield',
    'argentinos juniors', 'defensa y justicia', 'tigre', 'platense', 'godoy cruz',
    'atletico tucuman', 'central cordoba', 'sarmiento', 'barracas central',
    'deportivo riestra', 'union santa fe', 'independiente rivadavia', 'aldosivi',
    'san martin', 'colon', 'ferro carril oeste', 'chacarita', 'quilmes',
    'atlanta', 'nueva chicago', 'temperley', 'almirante brown', 'moron',
    'san telmo', 'tristan suarez', 'all boys', 'arsenal sarandi', 'patronato',
    'agropecuario', 'almagro', 'deportivo maipu', 'mitre', 'guemes', 'patronato',
  ];

  const GROUP_BY_SLUG = new Map(TARGET_LEAGUES.map((l) => [l.slug, l.group]));
  GROUP_BY_SLUG.set('arg.friendly', 'arg');

  const state = {
    activeTab: 'matches',
    selectedLeague: 'all',
    selectedStatus: 'all', // 'all' | 'live' | 'today' | 'upcoming' | 'finished' | 'postponed'
    groupMode: 'date', // 'date' | 'league'
    searchQuery: '',
    onlyAlta: false,
    onlyEv: false,
    selectedRosterLeague: 'all',
    selectedStandingsLeague: 'arg.1',
    rosterShowAll: false,
    matches: [],
    rosters: [],
    historyLog: [],
    calibration: null,
    standingsCache: {},
    standingsLoading: false,
    standingsError: '',
    dbStats: null,
    lastUpdated: '--',
    parlayLegs: [],
    deferredPrompt: null,
    drawerOpen: false,
  };

  function escHtml(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  const CREST_FALLBACK = "data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 64 64%22%3E%3Cpath d=%22M32 6L12 14v18c0 13.5 8.5 23.2 20 26 11.5-2.8 20-12.5 20-26V14L32 6z%22 fill=%22%231E293B%22 stroke=%22%2394A3B8%22 stroke-width=%223%22/%3E%3Ccircle cx=%2232%22 cy=%2230%22 r=%229%22 fill=%22none%22 stroke=%22%23CBD5E1%22 stroke-width=%222.5%22/%3E%3C/svg%3E";

  function translateStatusText(raw, status) {
    const txt = String(raw || '').trim();
    const low = txt.toLowerCase();
    if (!txt) {
      if (status === 'live') return 'En Vivo';
      if (status === 'finished') return 'Finalizado';
      return 'Próximo';
    }
    if (/^(scheduled|pre|programado|tbd)$/.test(low)) return 'Próximo';
    if (/^(ft|full time|final|finished)$/.test(low)) return 'Finalizado';
    if (/^(ft-pens|final\/pen|pen|pens|after penalties)$/.test(low)) return 'Final (Pen.)';
    if (/^(aet|final\/ot|after extra time|final\/et)$/.test(low)) return 'Final (T.E.)';
    if (/^(ht|halftime|half time|entretiempo)$/.test(low)) return 'Entretiempo';
    if (/^(1st half|first half|1h)$/.test(low)) return '1.º Tiempo';
    if (/^(2nd half|second half|2h)$/.test(low)) return '2.º Tiempo';
    if (/^(extra time|et)$/.test(low)) return 'Tiempo Extra';
    if (/^(postponed|pst|ppd)$/.test(low)) return 'Postergado';
    if (/^(canceled|cancelled|canc)$/.test(low)) return 'Cancelado';
    if (/^(suspended|susp|abandoned|abd)$/.test(low)) return 'Suspendido';
    if (/^(delayed|delay)$/.test(low)) return 'Demorado';
    if (/^(live|in|in progress)$/.test(low)) return 'En Vivo';
    if (status === 'scheduled') return 'Próximo';
    return txt;
  }

  function crestImgTag(url, alt, cls = '') {
    const safeUrl = url && String(url).trim() ? escHtml(url) : CREST_FALLBACK;
    return `<img src="${safeUrl}" alt="${escHtml(alt)}" class="${cls}" loading="lazy" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='${CREST_FALLBACK}';" />`;
  }

  function normName(s) {
    return String(s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function getLeaguePriority(m) {
    return LEAGUE_PRIORITY[m && m.leagueSlug] || 88;
  }

  function sortMatchesByPriority(list) {
    const weight = { live: 0, scheduled: 1, finished: 2 };
    return list.sort((a, b) => {
      const sw = (weight[a.status] ?? 9) - (weight[b.status] ?? 9);
      if (sw !== 0) return sw;
      const lp = getLeaguePriority(a) - getLeaguePriority(b);
      if (lp !== 0) return lp;
      if (a.status === 'finished') {
        return String(b.dateUtc || '').localeCompare(String(a.dateUtc || ''));
      }
      return String(a.dateUtc || '').localeCompare(String(b.dateUtc || ''));
    });
  }

  function isArgentineClubMatch(hName, aName, hId, aId) {
    const argRosterIds = new Set();
    const argRosterNames = new Set();
    state.rosters.forEach((r) => {
      if (r.leagueSlug === 'arg.1' || r.leagueSlug === 'arg.2') {
        if (r.teamId) argRosterIds.add(String(r.teamId));
        if (r.teamName) argRosterNames.add(normName(r.teamName));
      }
    });
    if ((hId && argRosterIds.has(String(hId))) || (aId && argRosterIds.has(String(aId)))) return true;
    const hn = normName(hName);
    const an = normName(aName);
    if (argRosterNames.has(hn) || argRosterNames.has(an)) return true;
    return ARG_CLUB_KEYWORDS.some((kw) => hn.includes(kw) || an.includes(kw));
  }

  function formatArgDate(iso) {
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return iso || '';
      return (
        new Intl.DateTimeFormat('es-AR', {
          timeZone: 'America/Argentina/Buenos_Aires',
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).format(d) + ' ART'
      );
    } catch {
      return iso || '';
    }
  }

  function factorial(n) {
    let f = 1;
    for (let i = 2; i <= n; i++) f *= i;
    return f;
  }

  function poissonPmf(k, lam) {
    const l = Math.max(0.05, Math.min(lam, 6));
    return (Math.pow(l, k) * Math.exp(-l)) / factorial(k);
  }

  function computeQuickMarkets(lamH, lamA) {
    let pH = 0, pD = 0, pA = 0, pO15 = 0, pO25 = 0, pBtts = 0;
    let bestScore = '1-1', bestP = -1;
    for (let h = 0; h <= 5; h++) {
      for (let a = 0; a <= 5; a++) {
        const p = poissonPmf(h, lamH) * poissonPmf(a, lamA);
        if (p > bestP) { bestP = p; bestScore = h + '-' + a; }
        if (h > a) pH += p; else if (h === a) pD += p; else pA += p;
        if (h + a >= 2) pO15 += p;
        if (h + a >= 3) pO25 += p;
        if (h >= 1 && a >= 1) pBtts += p;
      }
    }
    return {
      probHome: Number(pH.toFixed(3)),
      probDraw: Number(pD.toFixed(3)),
      probAway: Number(pA.toFixed(3)),
      prob1X: Number((pH + pD).toFixed(3)),
      probX2: Number((pD + pA).toFixed(3)),
      probOver15: Number(pO15.toFixed(3)),
      probOver25: Number(pO25.toFixed(3)),
      probBtts: Number(pBtts.toFixed(3)),
      likelyScore: bestScore,
    };
  }

  function getMatchMarkets(m) {
    if (m && m.markets && typeof m.markets.probHome === 'number') return m.markets;
    const lamH = (m && m.xgModel && m.xgModel.lambdaHome) || 1.4;
    const lamA = (m && m.xgModel && m.xgModel.lambdaAway) || 1.15;
    return computeQuickMarkets(lamH, lamA);
  }

  function getNormalized1X2(mk) {
    const rawH = Math.max(0.02, Number(mk.probHome || 0.35));
    const rawD = Math.max(0.02, Number(mk.probDraw || 0.27));
    const rawA = Math.max(0.02, Number(mk.probAway || 0.38));
    const sum = rawH + rawD + rawA;
    const pctH = Math.round((rawH / sum) * 100);
    const pctD = Math.round((rawD / sum) * 100);
    const pctA = Math.max(1, 100 - pctH - pctD);
    return { pctH, pctD, pctA };
  }

  function extractEspnAthleteStats(a) {
    const out = { appearances: 0, totalShots: 0, shotsOnTarget: 0, totalGoals: 0, goalAssists: 0 };
    const cats = (a && a.statistics && a.statistics.splits && a.statistics.splits.categories) || [];
    let starts = 0, subs = 0;
    cats.forEach((c) => {
      (c.stats || []).forEach((s) => {
        const nm = s && s.name;
        const val = Number((s && s.value) || 0) || 0;
        if (nm in out) out[nm] = val;
        if (nm === 'starts') starts = val;
        if (nm === 'subIns') subs = val;
      });
    });
    if (out.appearances <= 0 && starts + subs > 0) out.appearances = starts + subs;
    return out;
  }

  function isGoalkeeperPos(pos) {
    const p = String(pos || '').toUpperCase().trim();
    return p === 'G' || p === 'GK' || p === 'ARQ' || p === 'POR' || p.startsWith('GK') || p.includes('GOALKEEP');
  }

  function posWeightBonus(pos) {
    const p = String(pos || '').toUpperCase().trim();
    if (/^(F|FW|ST|CF|LF|RF|LW|RW|SS|DEL|F-|ST-|CF-)/.test(p)) return 0.55;
    if (/^(AM|CAM|LM|RM|W|MF-A)/.test(p)) return 0.22;
    if (/^(D|DF|CD|CB|LB|RB|LWB|RWB|DEF|D-)/.test(p)) return -0.85;
    return 0.0;
  }

  function computeTopShootersJS(squad, teamLabel, teamLam, lineupConfirmed, limit) {
    if (!Array.isArray(squad) || squad.length === 0) return [];
    const scale = Math.max(0.78, Math.min(1.32, (Number(teamLam) || 1.35) / 1.35));
    const scored = [];
    squad.forEach((p) => {
      const pos = String(p.position || '').trim();
      if (isGoalkeeperPos(pos)) return;
      const app = Number(p.appearances || 0);
      const totShots = Number(p.totalShots || 0);
      const sot = Number(p.shotsOnTarget || 0);
      const goals = Number(p.totalGoals || 0);
      const starter = Boolean(p.starter);
      const inMatch = Boolean(p.inMatchSquad);
      const shotsPg = app >= 1 ? Number((totShots / app).toFixed(2)) : 0;
      const sotPg = app >= 1 ? Number((sot / app).toFixed(2)) : 0;
      const adjShotsPg = (totShots + 0.65) / (app + 2.5);
      const adjSotPg = (sot + 0.22) / (app + 2.5);
      const adjGoalsPg = (goals + 0.12) / (app + 3.0);
      let availBonus = 0;
      if (lineupConfirmed) {
        availBonus = starter ? 2.6 : inMatch ? -1.6 : -4.5;
      }
      const roleFactor = starter || !lineupConfirmed ? 1.06 : 0.36;
      const scoreWeight = starter || !lineupConfirmed ? 1.0 : 0.45;
      const score =
        (adjSotPg * 3.4 + adjShotsPg * 1.5 + adjGoalsPg * 1.8) * scoreWeight +
        posWeightBonus(pos) +
        Math.min(0.55, app * 0.04) +
        availBonus;
      const expSot = Math.max(0.08, adjSotPg * scale * roleFactor);
      const prob1PlusSot = Math.min(0.91, Math.max(0.08, 1 - Math.exp(-expSot)));
      const tier = totShots > 0 || starter ? 2 : app > 0 ? 1 : 0;
      scored.push({
        tier,
        score,
        item: {
          name: p.name,
          team: teamLabel,
          position: pos || '-',
          number: String(p.number || '-'),
          starter,
          appearances: Math.round(app),
          totalShots: Math.round(totShots),
          shotsOnTarget: Math.round(sot),
          goals: Math.round(goals),
          shotsPerGame: shotsPg,
          sotPerGame: sotPg,
          prob1PlusSot: Number(prob1PlusSot.toFixed(3)),
          propLabel: '1+ al Arco (' + Math.round(prob1PlusSot * 100) + '%)',
        },
      });
    });
    scored.sort((a, b) => (b.tier - a.tier) || (b.score - a.score));
    return scored.slice(0, limit || 3).map((x) => x.item);
  }

  function setStatus(msg) {
    const el = document.getElementById('live-sync-status');
    if (el) el.textContent = msg;
    const dEl = document.getElementById('drawer-sync-label');
    if (dEl) dEl.textContent = msg;
  }

  function getTodayArtKey() {
    try {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Argentina/Buenos_Aires',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(new Date());
      return parts; // YYYY-MM-DD
    } catch {
      return new Date().toISOString().slice(0, 10);
    }
  }

  function dateKeyFromUtc(iso) {
    if (!iso) return '';
    try {
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Argentina/Buenos_Aires',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(new Date(iso));
    } catch {
      return '';
    }
  }

  function timeLabelFromUtc(iso) {
    if (!iso) return '--:--';
    try {
      return new Intl.DateTimeFormat('es-AR', {
        timeZone: 'America/Argentina/Buenos_Aires',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(new Date(iso));
    } catch {
      return '--:--';
    }
  }

  function formatDayHeader(dateKey) {
    if (!dateKey || dateKey.length < 10) return 'Sin fecha';
    const todayKey = getTodayArtKey();
    const tDate = new Date(todayKey + 'T12:00:00Z');
    const mDate = new Date(dateKey + 'T12:00:00Z');
    const diffDays = Math.round((mDate.getTime() - tDate.getTime()) / 86400000);
    const labelDate = mDate.toLocaleDateString('es-AR', {
      timeZone: 'UTC',
      weekday: 'short',
      day: '2-digit',
      month: '2-digit',
    }).replace('.', '');
    const cap = labelDate.charAt(0).toUpperCase() + labelDate.slice(1);
    if (diffDays === 0) return `Hoy · ${cap}`;
    if (diffDays === 1) return `Mañana · ${cap}`;
    if (diffDays === -1) return `Ayer · ${cap}`;
    return cap;
  }

  function isPostponedStatusText(txt) {
    const low = String(txt || '').toLowerCase();
    return /(postergad|cancelad|suspendid|postponed|canceled|cancelled|suspended|abandoned)/.test(low);
  }

  function isFriendlyMatch(m) {
    if (!m) return false;
    if (m.isFriendly) return true;
    const s = String(m.leagueSlug || '');
    return s === 'club.friendly' || s === 'arg.friendly' || s === 'fifa.friendly' || m.leagueGroup === 'friendly';
  }

  function isPastUnconfirmedMatch(m) {
    if (!m || m.status === 'finished' || m.status === 'live' || m.status === 'postponed' || isPostponedStatusText(m.statusText)) {
      return false;
    }
    const todayKey = getTodayArtKey();
    const dkey = m.dateKey || dateKeyFromUtc(m.dateUtc);
    if (dkey && dkey < todayKey) return true;
    const evMs = Date.parse(m.dateUtc || '');
    if (isFinite(evMs) && (Date.now() - evMs) > 2.75 * 60 * 60 * 1000) return true;
    return false;
  }

  function pluralize(n, singular, plural) {
    return n === 1 ? `1 ${singular}` : `${n} ${plural}`;
  }

  let syncToastTimer = null;
  function showSyncToast(msg, isError = false) {
    const el = document.getElementById('sync-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle('is-error', isError);
    el.classList.add('is-visible');
    if (syncToastTimer) clearTimeout(syncToastTimer);
    syncToastTimer = setTimeout(() => { el.classList.remove('is-visible'); }, isError ? 5200 : 3800);
  }

  function getArtDateKeyOffset(offsetDays) {
    try {
      const target = new Date(Date.now() + offsetDays * 86400000);
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Argentina/Buenos_Aires',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(target).replace(/-/g, ''); // YYYYMMDD
    } catch {
      return new Date(Date.now() + offsetDays * 86400000).toISOString().slice(0, 10).replace(/-/g, '');
    }
  }

  function getMatchTimeGroup(m) {
    if (m.status === 'postponed' || isPostponedStatusText(m.statusText)) return 'postponed';
    if (m.status === 'live') return 'live';
    if (m.status === 'finished') return 'finished';
    if (isPastUnconfirmedMatch(m)) return 'unconfirmed';
    const todayKey = getTodayArtKey();
    const dkey = m.dateKey || dateKeyFromUtc(m.dateUtc);
    if (dkey && dkey > todayKey) return 'upcoming';
    return 'today';
  }

  function getStatusCounts(list) {
    let live = 0, today = 0, upcoming = 0, finished = 0, postponed = 0, unconfirmed = 0;
    (list || []).forEach((m) => {
      const g = getMatchTimeGroup(m);
      if (g === 'live') live++;
      else if (g === 'today') today++;
      else if (g === 'upcoming') upcoming++;
      else if (g === 'postponed') postponed++;
      else if (g === 'unconfirmed') unconfirmed++;
      else finished++;
    });
    return {
      live,
      today,
      upcoming,
      unconfirmed,
      scheduled: today + upcoming,
      finished,
      postponed,
      total: live + today + upcoming + finished + postponed + unconfirmed,
    };
  }

  function matchesLeagueFilter(m, filterKey) {
    if (!filterKey || filterKey === 'all') return true;
    const grp = m.leagueGroup || GROUP_BY_SLUG.get(m.leagueSlug) || 'other';
    if (filterKey === 'group:arg') return grp === 'arg' || (m.leagueSlug || '').startsWith('arg.');
    if (filterKey === 'group:conmebol') return grp === 'conmebol' || /^(conmebol\.(libertadores|sudamericana|recopa)|fifa\.cwc)/.test(m.leagueSlug || '');
    if (filterKey === 'group:nat') return grp === 'nat' || grp === 'uefa_nat';
    if (filterKey === 'group:uefa') return grp === 'uefa' || grp === 'uefa_nat';
    if (filterKey === 'group:euro_dom') return grp === 'euro_dom';
    if (filterKey === 'group:latam') return grp === 'latam' || grp === 'bra' || /^(bra|mex|col|uru|chi|par|ecu|per|bol|ven|crc|concacaf)\./.test(m.leagueSlug || '');
    if (filterKey === 'group:bra') return (m.leagueSlug || '').startsWith('bra.');
    if (filterKey === 'group:mls') return grp === 'mls' || m.leagueSlug === 'usa.1';
    if (filterKey === 'group:friendly') return grp === 'friendly' || m.leagueSlug === 'club.friendly' || m.leagueSlug === 'arg.friendly' || m.leagueSlug === 'fifa.friendly';
    return m.leagueSlug === filterKey;
  }

  function updateAccurateStatusHeader() {
    const c = getStatusCounts(state.matches);
    setStatus(`${c.live} en vivo · ${c.scheduled} próximos · ${c.finished} fin.${c.unconfirmed ? ` · ${c.unconfirmed} sin conf.` : ''}`);

    const dMatches = document.getElementById('drawer-count-matches');
    const dRosters = document.getElementById('drawer-count-rosters');
    const dArg = document.getElementById('drawer-arg-count');
    const dCon = document.getElementById('drawer-conmebol-count');
    const dNat = document.getElementById('drawer-nat-count');
    const dUefa = document.getElementById('drawer-uefa-count');
    const dEuro = document.getElementById('drawer-euro-count');
    const dLatam = document.getElementById('drawer-latam-count');
    const dMls = document.getElementById('drawer-mls-count');

    if (dMatches) dMatches.textContent = String(c.total);
    if (dRosters) dRosters.textContent = String(state.rosters.length || '--');
    if (dArg) dArg.textContent = String(state.matches.filter((m) => matchesLeagueFilter(m, 'group:arg')).length);
    if (dCon) dCon.textContent = String(state.matches.filter((m) => matchesLeagueFilter(m, 'group:conmebol')).length);
    if (dNat) dNat.textContent = String(state.matches.filter((m) => matchesLeagueFilter(m, 'group:nat')).length);
    if (dUefa) dUefa.textContent = String(state.matches.filter((m) => matchesLeagueFilter(m, 'group:uefa')).length);
    if (dEuro) dEuro.textContent = String(state.matches.filter((m) => matchesLeagueFilter(m, 'group:euro_dom')).length);
    if (dLatam) dLatam.textContent = String(state.matches.filter((m) => matchesLeagueFilter(m, 'group:latam')).length);
    if (dMls) dMls.textContent = String(state.matches.filter((m) => matchesLeagueFilter(m, 'group:mls')).length);
  }

  function updateHeroForContext() {
    const img = document.getElementById('hero-banner-img');
    const eye = document.getElementById('hero-eyebrow');
    const title = document.getElementById('hero-title');
    const desc = document.getElementById('hero-desc');
    if (img && eye && title && desc) {
      if (state.selectedLeague === 'group:mls' || state.selectedLeague === 'usa.1') {
        img.src = './assets/mls_spotlight.jpg?v=7.6.0';
        eye.textContent = 'Major League Soccer · EE.UU.';
        title.textContent = 'MLS · Partidos, Playoffs y Conferencias';
        desc.textContent = 'Seguimiento completo de la MLS: cruces en vivo, calendario de clubes, rematadores al arco, estadios y tablas Este y Oeste.';
      } else if (state.selectedLeague === 'group:uefa' || state.selectedLeague === 'group:nat' || state.selectedLeague === 'fifa.world') {
        img.src = './assets/tunnel_bench.jpg?v=7.6.0';
        eye.textContent = state.selectedLeague === 'group:uefa' ? 'Competiciones UEFA' : 'Mundial · Eliminatorias · Amistosos';
        title.textContent = state.selectedLeague === 'group:uefa' ? 'UEFA · Champions, Europa y Conference' : 'Selecciones, Eliminatorias y Mundial';
        desc.textContent = 'Probabilidades 1X2 por Dixon-Coles + Elo + SGD v7.6, alineaciones confirmadas, mercados de goles, córners y top rematadores.';
      } else if (state.selectedLeague === 'group:arg' || (state.selectedLeague || '').startsWith('arg.')) {
        img.src = './assets/hero_aerial.jpg?v=7.6.0';
        eye.textContent = 'Fútbol Argentino · LPF y Nacional B';
        title.textContent = 'Liga Profesional, Nacional B, Copa y Amistosos';
        desc.textContent = 'Horarios de Argentina (ART), peso de localía, promedios de remates al arco, tablas y planteles oficiales.';
      } else if (state.selectedLeague === 'group:conmebol' || (state.selectedLeague || '').startsWith('conmebol.')) {
        img.src = './assets/hero_aerial.jpg?v=7.6.0';
        eye.textContent = 'CONMEBOL Sudamérica';
        title.textContent = 'Copa Libertadores, Sudamericana y Recopa';
        desc.textContent = 'Cruces continentales en vivo, tablas de grupos, modelos de goles y rematadores clave.';
      } else if (state.selectedLeague === 'group:euro_dom' || state.selectedLeague === 'por.1') {
        img.src = './assets/tunnel_bench.jpg?v=7.6.0';
        eye.textContent = 'Europa Completa y Liga Portuguesa';
        title.textContent = 'Portugal, Premier, LaLiga, Serie A, Bundesliga y más';
        desc.textContent = 'Todas las ligas europeas de primera y segunda división con probabilidades 1X2, xG y planteles.';
      } else if (state.selectedLeague === 'group:latam') {
        img.src = './assets/hero_aerial.jpg?v=7.6.0';
        eye.textContent = 'Latinoamérica y Brasileirão';
        title.textContent = 'Brasileirão, México, Colombia, Uruguay, Chile y toda América';
        desc.textContent = 'Toda la actividad latinoamericana con tablas actualizadas, cuotas y rematadores al arco.';
      } else {
        img.src = './assets/hero_aerial.jpg?v=7.6.0';
        eye.textContent = 'Cobertura Global en Vivo';
        title.textContent = 'Fútbol Argentino, Copas y Ligas del Mundo';
        desc.textContent = 'Liga Profesional, Nacional B, Copa Argentina, Libertadores, Sudamericana, Ligas de Europa, Portugal, UEFA, Brasileirão, Latinoamérica, MLS, Eliminatorias y Mundial.';
      }
    }

    const scoped = state.matches.filter((m) => matchesLeagueFilter(m, state.selectedLeague));
    const pool = scoped.length > 0 ? scoped : state.matches;
    const priority = sortMatchesByPriority(pool.slice());

    const featuredStrip = document.getElementById('featured-match-strip');
    if (featuredStrip) {
      const top = priority[0];
      if (!top) {
        featuredStrip.innerHTML = '<span style="font-size:0.84rem;color:#D1D5DB;">Cargando encuentro destacado...</span>';
      } else {
        const midTxt = top.status === 'scheduled' ? 'VS' : `${top.homeScore} - ${top.awayScore}`;
        const standingsSlug = STANDINGS_LEAGUES.some((s) => s.slug === top.leagueSlug)
          ? top.leagueSlug
          : (state.selectedLeague === 'group:mls' ? 'usa.1' : state.selectedLeague === 'group:conmebol' ? 'conmebol.libertadores' : 'arg.1');
        featuredStrip.innerHTML = `
          <div class="featured-teams">
            <img src="${escHtml(top.homeCrest || CREST_FALLBACK)}" alt="${escHtml(top.home)}" class="featured-crest" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='${CREST_FALLBACK}';" />
            <span>${escHtml(top.home)}</span>
            <span class="mono" style="color:#93C5FD;padding:0 4px;">${escHtml(midTxt)}</span>
            <span>${escHtml(top.away)}</span>
            <img src="${escHtml(top.awayCrest || CREST_FALLBACK)}" alt="${escHtml(top.away)}" class="featured-crest" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='${CREST_FALLBACK}';" />
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="mono" style="font-size:0.74rem;color:#D1D5DB;">${escHtml(top.league)} · ${escHtml(top.status === 'live' ? translateStatusText(top.statusText, top.status) : top.date)}</span>
            <button class="btn btn-primary" data-featured-detail="${escHtml(top.id)}" type="button">Abrir Ficha</button>
            <button class="btn" id="hero-standings-quick" data-jump-standing="${escHtml(standingsSlug)}" type="button" style="background:rgba(255,255,255,0.12);border-color:rgba(255,255,255,0.25);color:#FFFFFF;">Ver Posiciones</button>
          </div>`;

        const fBtn = featuredStrip.querySelector('[data-featured-detail]');
        if (fBtn) fBtn.onclick = () => void openMatchDetail(fBtn.getAttribute('data-featured-detail'));
        const sBtn = document.getElementById('hero-standings-quick');
        if (sBtn) {
          sBtn.onclick = () => {
            const target = sBtn.getAttribute('data-jump-standing') || 'arg.1';
            state.selectedStandingsLeague = target;
            switchTab('standings');
            void loadStandings(target);
          };
        }
      }
    }

    const agendaKpi = document.getElementById('agenda-kpi-line');
    const agendaList = document.getElementById('agenda-list');
    const counts = getStatusCounts(pool);
    if (agendaKpi) {
      agendaKpi.textContent = `${counts.live} vivo · ${counts.scheduled} próx.`;
    }
    if (agendaList) {
      const agendaItems = priority.slice(0, 4);
      if (agendaItems.length === 0) {
        agendaList.innerHTML = '<div style="padding:18px 0;font-size:0.84rem;color:var(--muted);">No hay encuentros cargados para esta vista.</div>';
      } else {
        agendaList.innerHTML = agendaItems.map((m) => {
          const scoreLabel = m.status === 'scheduled' ? m.date.replace(/\d{4}\s*/, '') : `${m.homeScore}-${m.awayScore} · ${m.status === 'live' ? translateStatusText(m.statusText, m.status) : translateStatusText(m.statusText, 'finished')}`;
          return `
            <button class="agenda-row" data-agenda-detail="${escHtml(m.id)}" type="button">
              <div style="min-width:0;">
                <div class="agenda-teams">
                  ${crestImgTag(m.homeCrest, m.home, 'agenda-crest')}
                  <span>${escHtml(m.home)} vs ${escHtml(m.away)}</span>
                  ${crestImgTag(m.awayCrest, m.away, 'agenda-crest')}
                </div>
                <div class="agenda-meta">${escHtml(m.league)} · ${escHtml(scoreLabel)}</div>
              </div>
              <div class="agenda-prob">${escHtml(m.probability)} · ${escHtml(m.odds)}</div>
            </button>`;
        }).join('');
        agendaList.querySelectorAll('[data-agenda-detail]').forEach((b) => {
          b.onclick = () => void openMatchDetail(b.getAttribute('data-agenda-detail'));
        });
      }
    }
  }

  function buildEventObject(lgInput, ev, prev) {
    const eid = String(ev.id || '');
    const comp = (ev.competitions && ev.competitions[0]) || {};
    const comps = comp.competitors || [];
    const hc = comps.find((c) => c.homeAway === 'home') || comps[0];
    const ac = comps.find((c) => c.homeAway === 'away') || comps[1];
    if (!eid || !hc || !ac) return null;

    const hName = (hc.team && (hc.team.displayName || hc.team.shortDisplayName || hc.team.name)) || 'Local';
    const aName = (ac.team && (ac.team.displayName || ac.team.shortDisplayName || ac.team.name)) || 'Visita';
    const hid = String((hc.team && hc.team.id) || '');
    const aid = String((ac.team && ac.team.id) || '');

    let lg = Object.assign({}, lgInput);
    if (lg.slug === 'club.friendly' && isArgentineClubMatch(hName, aName, hid, aid)) {
      lg = { slug: 'arg.friendly', name: 'Amistosos Arg.', group: 'arg' };
    }

    const stType = ((ev.status && ev.status.type) || (comp.status && comp.status.type) || {});
    const rawState = String(stType.state || 'pre').toLowerCase();
    const completed = Boolean(stType.completed);
    const translatedSt = translateStatusText(stType.shortDetail || stType.detail || (prev && prev.statusText) || '', rawState === 'post' || completed ? 'finished' : rawState === 'in' ? 'live' : 'scheduled');
    const status = isPostponedStatusText(translatedSt) ? 'postponed' : (rawState === 'post' || completed ? 'finished' : rawState === 'in' ? 'live' : 'scheduled');
    const dUtc = ev.date || (prev && prev.dateUtc) || '';
    const dKey = dateKeyFromUtc(dUtc) || (prev && prev.dateKey) || '';
    const tLabel = timeLabelFromUtc(dUtc) || (prev && prev.timeLabel) || '';

    const hScore = hc.score != null ? (typeof hc.score === 'object' ? (hc.score.displayValue || hc.score.value || '0') : hc.score) : (prev ? prev.homeScore : '0');
    const aScore = ac.score != null ? (typeof ac.score === 'object' ? (ac.score.displayValue || ac.score.value || '0') : ac.score) : (prev ? prev.awayScore : '0');

    if (prev) {
      return Object.assign({}, prev, {
        leagueSlug: lg.slug,
        league: lg.name,
        leagueGroup: lg.group,
        status,
        statusText: translatedSt,
        dateKey: dKey,
        timeLabel: tLabel,
        isFriendly: Boolean(prev.isFriendly || lg.slug === 'club.friendly' || lg.slug === 'arg.friendly' || lg.slug === 'fifa.friendly'),
        bestPick: status === 'finished' && prev.bestPick && prev.bestPick.code ? Object.assign({}, prev.bestPick, {
          outcome: (
            (prev.bestPick.code === '1X' && Number(hScore) >= Number(aScore)) ||
            (prev.bestPick.code === 'X2' && Number(aScore) >= Number(hScore)) ||
            (prev.bestPick.code === 'O1.5' && (Number(hScore) + Number(aScore)) >= 2) ||
            (prev.bestPick.code === 'U3.5' && (Number(hScore) + Number(aScore)) <= 3)
          ) ? 'hit' : 'miss',
        }) : prev.bestPick,
        pickOutcome: status === 'finished' && prev.pickShort ? (
          (prev.pickShort === '1X' && Number(hScore) >= Number(aScore)) || (prev.pickShort === 'X2' && Number(aScore) >= Number(hScore))
            ? 'hit' : 'miss'
        ) : (status === 'finished' ? prev.pickOutcome : null),
        homeScore: String(hScore != null ? hScore : '0'),
        awayScore: String(aScore != null ? aScore : '0'),
        venue: (comp.venue && comp.venue.fullName) || prev.venue || '',
        dateUtc: dUtc,
        date: ev.date ? formatArgDate(ev.date) : prev.date,
      });
    }

    const mk = computeQuickMarkets(1.42, 1.15);
    const pick1X = mk.prob1X >= mk.probX2;
    const prob = pick1X ? mk.prob1X : mk.probX2;
    const odds = (0.94 / Math.max(0.2, prob)).toFixed(2);

    return {
      id: eid,
      leagueSlug: lg.slug,
      league: lg.name,
      leagueGroup: lg.group,
      dateUtc: ev.date || '',
      dateKey: dKey,
      timeLabel: tLabel,
      date: formatArgDate(ev.date),
      status,
      statusText: translateStatusText(stType.shortDetail || stType.detail || '', status),
      confidenceTier: 'Ajustada',
      confidenceScore: 45,
      isFriendly: lg.slug === 'club.friendly' || lg.slug === 'arg.friendly' || lg.slug === 'fifa.friendly',
      venue: (comp.venue && comp.venue.fullName) || '',
      home: hName,
      away: aName,
      homeId: hid,
      awayId: aid,
      homeCrest: (hc.team && (hc.team.logo || (hc.team.logos && hc.team.logos[0] && hc.team.logos[0].href))) || (hid ? `https://a.espncdn.com/i/teamlogos/soccer/500/${hid}.png` : ''),
      awayCrest: (ac.team && (ac.team.logo || (ac.team.logos && ac.team.logos[0] && ac.team.logos[0].href))) || (aid ? `https://a.espncdn.com/i/teamlogos/soccer/500/${aid}.png` : ''),
      homeScore: String(hScore != null ? hScore : '0'),
      awayScore: String(aScore != null ? aScore : '0'),
      homeForm: hc.form || '',
      awayForm: ac.form || '',
      homeSquad: [],
      awaySquad: [],
      topShooters: { home: [], away: [] },
      prediction: pick1X ? `Doble Oportunidad: ${hName} o Empate (1X)` : `Doble Oportunidad: Empate o ${aName} (X2)`,
      probability: Math.round(prob * 100) + '%',
      odds,
      goals: mk.probOver25 >= 0.54 ? `Más de 2.5 Goles (${Math.round(mk.probOver25 * 100)}%)` : `Más de 1.5 Goles (${Math.round(mk.probOver15 * 100)}%)`,
      corners: 'Más de 8.5 Córners',
      cards: 'Más de 3.5 Tarjetas',
      shots: 'Remates esp.: 8.0+',
      topShooter: 'Abrí Ficha y XI para ranking de remates en vivo',
      likelyScore: mk.likelyScore,
      markets: mk,
      analysis: 'Estimación rápida (sin Elo histórico cargado todavía). Actualizado desde ESPN Public Soccer API.',
    };
  }

  async function loadCachedBackendOutputs() {
    try {
      const ts = Date.now();
      const [outRes, histRes] = await Promise.all([
        fetch('./data/parlay_engine_output.json?t=' + ts, { cache: 'no-store' }),
        fetch('./data/teams_history.json?t=' + ts, { cache: 'no-store' }),
      ]);
      if (histRes.ok) {
        const hist = await histRes.json();
        if (Array.isArray(hist.rosters)) state.rosters = hist.rosters;
        if (Array.isArray(hist.recentLoggedMatches)) state.historyLog = hist.recentLoggedMatches;
        if (hist.dbStats) state.dbStats = hist.dbStats;
        if (hist.calibration && !state.calibration) state.calibration = hist.calibration;
      }
      if (outRes.ok) {
        const out = await outRes.json();
        if (Array.isArray(out.matches)) {
          state.matches = sortMatchesByPriority(out.matches.map((m) => Object.assign({}, m, {
            leagueGroup: m.leagueGroup || GROUP_BY_SLUG.get(m.leagueSlug) || 'other',
          })));
        }
        if (out.dbStats) state.dbStats = out.dbStats;
        if (out.calibration) state.calibration = out.calibration;
        if (out.lastUpdated) state.lastUpdated = out.lastUpdated;
      }
      updateAccurateStatusHeader();
      renderAll();
    } catch {
      // ignore offline error, live ESPN fetch runs next
    }
  }

  async function refreshFromEspnLive(isManual = false) {
    setStatus('Sincronizando resultados y jornada real...');
    const btn = document.getElementById('refresh-live-btn');
    const btnSpan = btn ? btn.querySelector('span') : null;
    if (btn) {
      btn.disabled = true;
      btn.classList.add('is-syncing');
    }
    if (btnSpan) btnSpan.textContent = 'Sincronizando...';

    let backendOk = false;
    let espnUpdates = 0;
    let newlyFinished = 0;
    const prevStatusById = new Map();
    state.matches.forEach((m) => { if (m && m.id) prevStatusById.set(String(m.id), m.status); });

    // 1. Always re-fetch authoritative backend output first so stale removed matches are purged.
    const mergedById = new Map();
    const prevMetaById = new Map();
    state.matches.forEach((m) => { if (m && m.id) prevMetaById.set(String(m.id), m); });

    try {
      const ts = Date.now();
      const [outRes, histRes] = await Promise.all([
        fetch('./data/parlay_engine_output.json?t=' + ts, { cache: 'no-store' }),
        fetch('./data/teams_history.json?t=' + ts, { cache: 'no-store' }),
      ]);
      if (histRes.ok) {
        const hist = await histRes.json();
        if (Array.isArray(hist.rosters)) state.rosters = hist.rosters;
        if (Array.isArray(hist.recentLoggedMatches)) state.historyLog = hist.recentLoggedMatches;
        if (hist.dbStats) state.dbStats = hist.dbStats;
        if (hist.calibration && !state.calibration) state.calibration = hist.calibration;
      }
      if (outRes.ok) {
        const out = await outRes.json();
        if (Array.isArray(out.matches)) {
          backendOk = true;
          out.matches.forEach((m) => {
            const id = String(m.id || '');
            if (!id) return;
            mergedById.set(id, Object.assign({}, m, {
              leagueGroup: m.leagueGroup || GROUP_BY_SLUG.get(m.leagueSlug) || 'other',
            }));
          });
        }
        if (out.dbStats) state.dbStats = out.dbStats;
        if (out.calibration) state.calibration = out.calibration;
        if (out.lastUpdated) state.lastUpdated = out.lastUpdated;
      }
    } catch {
      // Offline or fetch error: keep current matches as base for ESPN retry
    }

    const nowMs = Date.now();
    const cutoffFutureMs = nowMs + 35 * 24 * 60 * 60 * 1000;

    if (!backendOk) {
      state.matches.forEach((m) => {
        const id = String(m.id || '');
        if (!id) return;
        mergedById.set(id, Object.assign({}, m, {
          leagueGroup: m.leagueGroup || GROUP_BY_SLUG.get(m.leagueSlug) || 'other',
        }));
      });
    }

    // 2. Fetch ESPN live scoreboards (default + explicit yesterday/today/tomorrow dates for active/friendly leagues)
    const activeSlugs = new Set(['club.friendly', 'fifa.friendly', 'arg.1', 'arg.2', 'arg.copa']);
    mergedById.forEach((m) => {
      const grp = getMatchTimeGroup(m);
      if (grp === 'unconfirmed' || grp === 'live' || grp === 'today') {
        activeSlugs.add(m.leagueSlug === 'arg.friendly' ? 'club.friendly' : m.leagueSlug);
      }
    });
    const dateParams = [getArtDateKeyOffset(-1), getArtDateKeyOffset(0)];

    await Promise.all(
      TARGET_LEAGUES.map(async (lg) => {
        const urls = [`https://site.api.espn.com/apis/site/v2/sports/soccer/${lg.slug}/scoreboard`];
        if (activeSlugs.has(lg.slug)) {
          dateParams.forEach((ds) => {
            urls.push(`https://site.api.espn.com/apis/site/v2/sports/soccer/${lg.slug}/scoreboard?dates=${ds}`);
          });
        }
        const pastDays = lg.slug === 'usa.1' || lg.slug.startsWith('arg.') ? 24 : 12;
        const cutoffPastMs = nowMs - pastDays * 24 * 60 * 60 * 1000;
        for (const u of urls) {
          try {
            const res = await fetch(u, { cache: 'no-store' });
            if (!res.ok) continue;
            const data = await res.json();
            const events = Array.isArray(data.events) ? data.events : [];
            events.forEach((ev) => {
              const eid = String(ev.id || '');
              if (!eid) return;
              const prev = mergedById.get(eid) || prevMetaById.get(eid);
              const built = buildEventObject(lg, ev, prev);
              if (!built) return;
              const evMs = Date.parse(built.dateUtc || '');
              if (built.status === 'finished' && isFinite(evMs) && evMs < cutoffPastMs && lg.slug !== 'fifa.world') return;
              if (built.status === 'scheduled' && isFinite(evMs) && evMs > cutoffFutureMs && lg.slug !== 'fifa.world') return;
              const beforeSt = prevStatusById.get(eid);
              if (beforeSt && beforeSt !== 'finished' && built.status === 'finished') newlyFinished++;
              if (!prev || prev.status !== built.status || prev.homeScore !== built.homeScore || prev.awayScore !== built.awayScore) {
                espnUpdates++;
              }
              mergedById.set(eid, built);
            });
          } catch {
            // ignore single league/date failure
          }
        }
      })
    );

    const currentMlsCount = Array.from(mergedById.values()).filter((m) => m.leagueSlug === 'usa.1').length;
    if (currentMlsCount < 10) {
      try {
        const mlsLeague = { slug: 'usa.1', name: 'MLS (EE.UU.)', group: 'mls' };
        const tRes = await fetch('https://site.api.espn.com/apis/site/v2/sports/soccer/usa.1/teams?limit=40', { cache: 'no-store' });
        if (tRes.ok) {
          const td = await tRes.json();
          const teams = ((td.sports && td.sports[0] && td.sports[0].leagues && td.sports[0].leagues[0] && td.sports[0].leagues[0].teams) || [])
            .map((x) => x.team && x.team.id)
            .filter(Boolean)
            .slice(0, 16);
          const cutoffPastMls = nowMs - 24 * 24 * 60 * 60 * 1000;
          await Promise.all(
            teams.map(async (tid) => {
              try {
                const sr = await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/usa.1/teams/${tid}/schedule`, { cache: 'no-store' });
                if (!sr.ok) return;
                const sd = await sr.json();
                (sd.events || []).forEach((ev) => {
                  const eid = String(ev.id || '');
                  if (!eid) return;
                  const built = buildEventObject(mlsLeague, ev, mergedById.get(eid) || prevMetaById.get(eid));
                  if (!built) return;
                  const evMs = Date.parse(built.dateUtc || '');
                  if (built.status === 'finished' && isFinite(evMs) && evMs < cutoffPastMls) return;
                  if (built.status === 'scheduled' && isFinite(evMs) && evMs > cutoffFutureMs) return;
                  mergedById.set(eid, built);
                });
              } catch {}
            })
          );
        }
      } catch {}
    }

    const mergedList = Array.from(mergedById.values());
    if (mergedList.length > 0) {
      sortMatchesByPriority(mergedList);
      state.matches = mergedList;
      state.lastUpdated = formatArgDate(new Date().toISOString());
    }

    updateAccurateStatusHeader();
    if (btn) {
      btn.disabled = false;
      btn.classList.remove('is-syncing');
    }
    if (btnSpan) btnSpan.textContent = 'Sincronizar';
    renderAll();

    if (isManual) {
      if (!backendOk && espnUpdates === 0) {
        showSyncToast('Sin conexión o sin cambios nuevos. Verificá tu red.', true);
      } else {
        const extra = newlyFinished > 0 ? ` · ${pluralize(newlyFinished, 'partido finalizado', 'partidos finalizados')}` : (espnUpdates > 0 ? ` · ${espnUpdates} cambios en vivo` : ' · Todo al día');
        showSyncToast(`Sincronizado (${state.matches.length} partidos)${extra}`);
      }
    }
  }

  function renderChips() {
    const countsBySlug = new Map();
    state.matches.forEach((m) => {
      countsBySlug.set(m.leagueSlug, (countsBySlug.get(m.leagueSlug) || 0) + 1);
    });
    const argCount = state.matches.filter((m) => matchesLeagueFilter(m, 'group:arg')).length;
    const conmebolCount = state.matches.filter((m) => matchesLeagueFilter(m, 'group:conmebol')).length;
    const natCount = state.matches.filter((m) => matchesLeagueFilter(m, 'group:nat')).length;
    const uefaCount = state.matches.filter((m) => matchesLeagueFilter(m, 'group:uefa')).length;
    const euroCount = state.matches.filter((m) => matchesLeagueFilter(m, 'group:euro_dom')).length;
    const latamCount = state.matches.filter((m) => matchesLeagueFilter(m, 'group:latam')).length;
    const mlsCount = state.matches.filter((m) => matchesLeagueFilter(m, 'group:mls')).length;

    const leagueChips = [
      { key: 'all', label: `Todas (${state.matches.length})` },
      { key: 'group:arg', label: `Argentina (${argCount})` },
      { key: 'group:conmebol', label: `Libertadores / Sud. (${conmebolCount})` },
      { key: 'group:nat', label: `Mundial / Elim. / Amist. (${natCount})` },
      { key: 'group:uefa', label: `UEFA (${uefaCount})` },
      { key: 'group:euro_dom', label: `Europa + Portugal (${euroCount})` },
      { key: 'group:latam', label: `Brasil + Latam (${latamCount})` },
      { key: 'group:mls', label: `MLS EE.UU. (${mlsCount})` },
    ];

    const PINNED_INDIVIDUAL = new Set([
      'arg.1', 'arg.2', 'arg.copa', 'conmebol.libertadores', 'conmebol.sudamericana',
      'por.1', 'bra.1', 'uefa.champions', 'uefa.europa', 'uefa.europa.conf',
      'fifa.world', 'fifa.friendly', 'fifa.worldq.conmebol',
    ]);

    TARGET_LEAGUES.forEach((lg) => {
      const n = countsBySlug.get(lg.slug) || 0;
      if (n > 0 || lg.slug === state.selectedLeague || PINNED_INDIVIDUAL.has(lg.slug)) {
        leagueChips.push({ key: lg.slug, label: `${lg.name} (${n})` });
      }
    });

    const argFriendlyCount = countsBySlug.get('arg.friendly') || 0;
    if (argFriendlyCount > 0 || state.selectedLeague === 'arg.friendly') {
      const idxCopa = leagueChips.findIndex((c) => c.key === 'arg.supercopa');
      const insertAt = idxCopa >= 0 ? idxCopa + 1 : 9;
      leagueChips.splice(insertAt, 0, { key: 'arg.friendly', label: `Amistosos Arg. (${argFriendlyCount})` });
    }

    const lBox = document.getElementById('league-chips');
    if (lBox) {
      lBox.innerHTML = leagueChips.map((item) => {
        const cls = item.key === state.selectedLeague ? 'league-tab active' : 'league-tab';
        return `<button class="${cls}" data-league="${escHtml(item.key)}" type="button">${escHtml(item.label)}</button>`;
      }).join('');
      lBox.querySelectorAll('button').forEach((b) => {
        b.onclick = () => {
          state.selectedLeague = b.getAttribute('data-league');
          renderChips();
          renderMatches();
        };
      });
    }

    const byLeagueList = state.matches.filter((m) => matchesLeagueFilter(m, state.selectedLeague));
    const sc = getStatusCounts(byLeagueList);
    const sLive = document.getElementById('strip-live');
    const sToday = document.getElementById('strip-today');
    const sUp = document.getElementById('strip-upcoming');
    const sFin = document.getElementById('strip-finished');
    const sAcc = document.getElementById('strip-acc');
    const sAccLbl = document.getElementById('strip-acc-lbl');
    if (sLive) sLive.textContent = String(sc.live);
    if (sToday) sToday.textContent = String(sc.today);
    if (sUp) sUp.textContent = String(sc.upcoming);
    if (sFin) sFin.textContent = String(sc.finished);
    if (sAcc && state.calibration) {
      const val = state.calibration.recent450 && state.calibration.recent450.accBestPick != null
        ? state.calibration.recent450.accBestPick
        : (state.calibration.accBestPick != null ? state.calibration.accBestPick : state.calibration.accDoubleChance);
      sAcc.textContent = `${val}%`;
      if (sAccLbl) {
        sAccLbl.textContent = state.calibration.recent450
          ? `Mejor Pick (últ. ${state.calibration.recent450.sampleSize} pj)`
          : `Mejor Pick (${state.calibration.sampleSize} pj)`;
      }
    }

    const statuses = [
      { id: 'all', label: 'Todo ordenado', count: sc.total, live: false },
      { id: 'live', label: 'En vivo', count: sc.live, live: true },
      { id: 'today', label: 'Hoy', count: sc.today, live: false },
      { id: 'upcoming', label: 'Próximos días', count: sc.upcoming, live: false },
      { id: 'finished', label: 'Resultados', count: sc.finished, live: false },
    ];
    if (sc.unconfirmed > 0) {
      statuses.push({ id: 'unconfirmed', label: 'Sin confirmar', count: sc.unconfirmed, live: false });
    }
    if (sc.postponed > 0) {
      statuses.push({ id: 'postponed', label: 'Postergados', count: sc.postponed, live: false });
    }
    const sBox = document.getElementById('status-chips');
    if (sBox) {
      sBox.innerHTML = statuses.map((st) => {
        const cls = `tl-tab${st.live ? ' tl-live' : ''}${st.id === state.selectedStatus ? ' active' : ''}`;
        const dot = st.live && st.count > 0 ? '<span class="live-dot" aria-hidden="true"></span>' : '';
        return `<button class="${cls}" data-status="${escHtml(st.id)}" type="button">${dot}<span>${escHtml(st.label)}</span><span class="tl-cnt">${st.count}</span></button>`;
      }).join('');
      sBox.querySelectorAll('button').forEach((b) => {
        b.onclick = () => {
          state.selectedStatus = b.getAttribute('data-status');
          renderChips();
          renderMatches();
        };
      });
    }
  }

  function renderFormStrip(formStr) {
    const clean = String(formStr || '').toUpperCase().replace(/[^WDL]/g, '').slice(-5);
    if (!clean) return '';
    return `<div class="form-strip" aria-label="Últimos resultados">${clean.split('').map((ch) => `<span class="form-char form-${ch}">${ch}</span>`).join('')}</div>`;
  }

  function renderShootersCardHtml(m) {
    const ts = m.topShooters || {};
    const hLead = (ts.home && ts.home[0]) || null;
    const aLead = (ts.away && ts.away[0]) || null;
    if (!hLead && !aLead) {
      return `
        <div class="shooters-block">
          <div class="shooters-head"><span>Rematadores destacados</span><span>1+ al arco</span></div>
          <div class="shooter-sub">${escHtml(m.topShooter || 'Abrí Ficha y XI para ver ranking en vivo')}</div>
        </div>`;
    }
    const row = (s) => {
      if (!s) return '';
      const pct = Math.round((s.prob1PlusSot || 0.35) * 100);
      const statsStr = s.appearances > 0
        ? `${s.shotsPerGame} rem/pj · ${s.sotPerGame} arco/pj`
        : `Pos. ${s.position || '-'}`;
      return `
        <div class="shooter-item">
          <div>
            <div><strong>${escHtml(s.name)}</strong>${s.starter ? ' (Titular)' : ''}</div>
            <div class="shooter-sub">${escHtml(s.team)} · ${escHtml(statsStr)}</div>
          </div>
          <span class="shooter-prob">${pct}%</span>
        </div>`;
    };
    return `
      <div class="shooters-block">
        <div class="shooters-head"><span>Rematadores clave</span><span>1+ al arco</span></div>
        ${row(hLead)}
        ${row(aLead)}
      </div>`;
  }

  function matchPassesV6Filters(m) {
    if (!matchesLeagueFilter(m, state.selectedLeague)) return false;
    const grp = getMatchTimeGroup(m);
    if (state.selectedStatus !== 'all' && grp !== state.selectedStatus) return false;
    if (state.onlyAlta && m.confidenceTier !== 'Alta') return false;
    if (state.onlyEv && !(m.oddsEdge && m.oddsEdge.hasValue)) return false;
    const q = String(state.searchQuery || '').trim().toLowerCase();
    if (q) {
      const hay = `${m.home} ${m.away} ${m.league} ${m.venue || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }

  function renderMatchRowHtml(m) {
    const mk = getMatchMarkets(m);
    const inParlay = state.parlayLegs.some((l) => l.matchId === m.id);
    const isLive = m.status === 'live';
    const isFin = m.status === 'finished';
    const isPost = m.status === 'postponed' || isPostponedStatusText(m.statusText);
    const isUnconf = isPastUnconfirmedMatch(m);
    const isFr = isFriendlyMatch(m);
    const tLabel = m.timeLabel || timeLabelFromUtc(m.dateUtc) || '--:--';
    const clockText = isLive ? (m.statusText || 'EN VIVO') : (isPost ? (m.statusText || 'Post.') : (isFin ? 'FIN' : (isUnconf ? 'PEND.' : tLabel)));
    const clockCls = isLive ? 'mr-clock is-live' : (isFin || isPost ? 'mr-clock is-fin' : (isUnconf ? 'mr-clock is-unconf' : 'mr-clock'));

    const scoreHtml = (isLive || isFin)
      ? `<div class="mr-scorebox${isLive ? ' is-live' : ''}">${escHtml(m.homeScore)}–${escHtml(m.awayScore)}</div>`
      : isPost
        ? `<div class="mr-scorebox is-sched">POST</div>`
        : isUnconf
          ? `<div class="mr-scorebox is-unconfirmed" title="Partido iniciado hace horas, esperando confirmación oficial del marcador">SIN CONF.</div>`
          : `<div class="mr-scorebox is-sched">vs</div>`;

    const bp = m.bestPick;
    const pickShort = bp && bp.code ? bp.code : (m.pickShort || (mk.prob1X >= mk.probX2 ? '1X' : 'X2'));
    const probText = bp && bp.prob != null
      ? `${Math.round(bp.prob * 100)}%`
      : escHtml(m.probability || `${Math.round(Math.max(mk.prob1X, mk.probX2) * 100)}%`);
    const pickOdds = bp && bp.odds != null ? bp.odds : (m.odds || '-');
    const effOutcome = bp && bp.outcome ? bp.outcome : m.pickOutcome;
    const tier = m.confidenceTier || 'Media';
    const tierCls = tier === 'Alta' ? 'tier-alta' : (tier === 'Ajustada' ? 'tier-ajustada' : 'tier-media');

    const lamH = (m.xgModel && m.xgModel.lambdaHome != null) ? Number(m.xgModel.lambdaHome).toFixed(2) : '-';
    const lamA = (m.xgModel && m.xgModel.lambdaAway != null) ? Number(m.xgModel.lambdaAway).toFixed(2) : '-';

    let outcomeHtml = '';
    if (isFin && effOutcome === 'hit') {
      outcomeHtml = '<span class="mr-outcome-hit">✓ Acierto</span>';
    } else if (isFin && effOutcome === 'miss') {
      outcomeHtml = '<span class="mr-outcome-miss">× Fallo</span>';
    } else if (m.oddsEdge && m.oddsEdge.hasValue) {
      outcomeHtml = `<span class="mr-ev">EV +${m.oddsEdge.edgePct}%</span>`;
    } else if (isUnconf) {
      outcomeHtml = `<span>Esperando res. · Proy. ${escHtml(m.expectedScore || m.likelyScore || mk.likelyScore || '-')}</span>`;
    } else {
      outcomeHtml = `<span>Proy. ${escHtml(m.expectedScore || m.likelyScore || mk.likelyScore || '-')}</span>`;
    }

    const canAdd = !isFin && !isPost && !isUnconf;
    return `
      <div class="match-row-v6${isLive ? ' is-live' : ''}" data-open-match="${escHtml(m.id)}" role="button" tabindex="0">
        <div class="mr-time">
          <span class="${clockCls}">${escHtml(clockText)}</span>
          <span class="mr-league-mini" title="${escHtml(m.league)}">${escHtml(m.league)}${isFr ? ' <span class="mr-friendly-tag">Volátil</span>' : ''}</span>
        </div>
        <div class="mr-matchup">
          <div class="mr-team home">
            <span class="mr-team-name" title="${escHtml(m.home)}">${escHtml(m.home)}</span>
            ${crestImgTag(m.homeCrest, m.home, 'mr-crest')}
          </div>
          ${scoreHtml}
          <div class="mr-team away">
            ${crestImgTag(m.awayCrest, m.away, 'mr-crest')}
            <span class="mr-team-name" title="${escHtml(m.away)}">${escHtml(m.away)}</span>
          </div>
        </div>
        <div class="mr-pick">
          <div class="mr-pick-main"><span>${escHtml(pickShort)}</span> <span class="mono" style="color:var(--cobalt);">${probText}</span></div>
          <div class="mr-pick-sub">${outcomeHtml} · c.${escHtml(pickOdds)}</div>
        </div>
        <div class="mr-xg">
          <span class="mr-xg-val">xG ${lamH}–${lamA}</span>
          <span class="mr-conf ${tierCls}">${m.elo ? `Elo ${m.elo.diff >= 0 ? '+' : ''}${Math.round(m.elo.diff)}` : escHtml(tier)}</span>
        </div>
        <div class="mr-actions">
          <button class="mr-add-btn${inParlay ? ' in-parlay' : ''}" data-add-leg="${escHtml(m.id)}" type="button" ${canAdd ? '' : 'disabled'} title="${inParlay ? 'Quitar de combinada' : 'Agregar a combinada'}">${inParlay ? '✓' : '+'}</button>
        </div>
      </div>`;
  }

  function renderGroupedBlocks(items, mode, dateSortDir) {
    if (!items.length) return '';
    if (mode === 'league') {
      const map = new Map();
      items.forEach((m) => {
        const key = m.leagueSlug || m.league || 'other';
        if (!map.has(key)) map.set(key, { title: m.league || key, prio: getLeaguePriority(m), rows: [] });
        map.get(key).rows.push(m);
      });
      const groups = Array.from(map.values()).sort((a, b) => a.prio - b.prio || a.title.localeCompare(b.title));
      return groups.map((g) => {
        const sorted = g.rows.slice().sort((a, b) => {
          const ta = a.dateUtc || '';
          const tb = b.dateUtc || '';
          return dateSortDir === 'desc' ? tb.localeCompare(ta) : ta.localeCompare(tb);
        });
        const hits = sorted.filter((x) => x.pickOutcome === 'hit').length;
        const evalN = sorted.filter((x) => x.pickOutcome === 'hit' || x.pickOutcome === 'miss').length;
        const meta = evalN > 0 ? `${sorted.length} pj · ${hits}/${evalN} aciertos` : `${sorted.length} pj`;
        return `
          <div class="day-block">
            <div class="day-block-head">
              <span>${escHtml(g.title)}</span>
              <span class="day-block-sub">${meta}</span>
            </div>
            ${sorted.map(renderMatchRowHtml).join('')}
          </div>`;
      }).join('');
    }

    // Group by ART dateKey
    const map = new Map();
    items.forEach((m) => {
      const dk = m.dateKey || dateKeyFromUtc(m.dateUtc) || 'sin-fecha';
      if (!map.has(dk)) map.set(dk, []);
      map.get(dk).push(m);
    });
    const keys = Array.from(map.keys()).sort((a, b) => dateSortDir === 'desc' ? b.localeCompare(a) : a.localeCompare(b));
    return keys.map((dk) => {
      const rows = map.get(dk).slice().sort((a, b) => {
        const ta = a.dateUtc || '';
        const tb = b.dateUtc || '';
        if (ta !== tb) return dateSortDir === 'desc' ? tb.localeCompare(ta) : ta.localeCompare(tb);
        return getLeaguePriority(a) - getLeaguePriority(b);
      });
      const hits = rows.filter((x) => x.pickOutcome === 'hit').length;
      const evalN = rows.filter((x) => x.pickOutcome === 'hit' || x.pickOutcome === 'miss').length;
      const cntLbl = pluralize(rows.length, 'partido', 'partidos');
      const meta = evalN > 0 ? `${cntLbl} · ${hits}/${evalN} aciertos (${Math.round(hits / evalN * 100)}%)` : cntLbl;
      return `
        <div class="day-block">
          <div class="day-block-head">
            <span>${escHtml(formatDayHeader(dk))}</span>
            <span class="day-block-sub">${meta}</span>
          </div>
          ${rows.map(renderMatchRowHtml).join('')}
        </div>`;
    }).join('');
  }

  function renderMatches() {
    updateHeroForContext();
    const list = document.getElementById('matches-list');
    const counter = document.getElementById('summary-counter');
    const updTag = document.getElementById('last-updated-tag');
    if (updTag) updTag.textContent = state.lastUpdated;

    const filtered = state.matches.filter(matchPassesV6Filters);
    if (counter) {
      const modeLbl = state.groupMode === 'date' ? 'por fecha' : 'por liga';
      counter.textContent = `${pluralize(filtered.length, 'partido mostrado', 'partidos mostrados')} (${modeLbl})`;
    }
    if (!list) return;

    if (filtered.length === 0) {
      list.innerHTML = `<div class="empty-state-v6">No hay partidos que coincidan con el filtro actual. Probá cambiar el momento temporal, la liga o limpiar la búsqueda.</div>`;
      return;
    }

    const liveItems = filtered.filter((m) => getMatchTimeGroup(m) === 'live');
    const todayItems = filtered.filter((m) => getMatchTimeGroup(m) === 'today');
    const unconfirmedItems = filtered.filter((m) => getMatchTimeGroup(m) === 'unconfirmed');
    const upcomingItems = filtered.filter((m) => getMatchTimeGroup(m) === 'upcoming');
    const finishedItems = filtered.filter((m) => getMatchTimeGroup(m) === 'finished');
    const postponedItems = filtered.filter((m) => getMatchTimeGroup(m) === 'postponed');

    const finHits = finishedItems.filter((x) => x.pickOutcome === 'hit').length;
    const finEval = finishedItems.filter((x) => x.pickOutcome === 'hit' || x.pickOutcome === 'miss').length;

    const sections = [];
    if (liveItems.length > 0) {
      sections.push(`
        <section class="tl-group" aria-label="Partidos en vivo">
          <div class="tl-section-head">
            <h2 class="tl-section-title live-head"><span class="live-dot" aria-hidden="true"></span>En vivo ahora</h2>
            <span class="tl-section-meta">${liveItems.length} en juego</span>
          </div>
          ${renderGroupedBlocks(liveItems, state.groupMode, 'asc')}
        </section>`);
    }
    if (todayItems.length > 0) {
      sections.push(`
        <section class="tl-group" aria-label="Partidos por jugar hoy">
          <div class="tl-section-head">
            <h2 class="tl-section-title">Por jugar hoy</h2>
            <span class="tl-section-meta">${todayItems.length} ordenados por hora ART</span>
          </div>
          ${renderGroupedBlocks(todayItems, state.groupMode, 'asc')}
        </section>`);
    }
    if (unconfirmedItems.length > 0) {
      sections.push(`
        <section class="tl-group" aria-label="Pendientes de confirmación oficial">
          <div class="tl-section-head">
            <h2 class="tl-section-title" style="color:var(--copper);">Pendientes de resultado</h2>
            <span class="tl-section-meta">${pluralize(unconfirmedItems.length, 'partido sin marcador oficial', 'partidos sin marcador oficial')}</span>
          </div>
          ${renderGroupedBlocks(unconfirmedItems, state.groupMode, 'desc')}
        </section>`);
    }
    if (upcomingItems.length > 0) {
      sections.push(`
        <section class="tl-group" aria-label="Próximos días">
          <div class="tl-section-head">
            <h2 class="tl-section-title">Próximos días</h2>
            <span class="tl-section-meta">${upcomingItems.length} programados</span>
          </div>
          ${renderGroupedBlocks(upcomingItems, state.groupMode, 'asc')}
        </section>`);
    }
    if (finishedItems.length > 0) {
      const finMeta = finEval > 0
        ? `${finishedItems.length} jugados · ${finHits}/${finEval} aciertos (${Math.round(finHits / finEval * 100)}%)`
        : `${finishedItems.length} jugados`;
      sections.push(`
        <section class="tl-group" aria-label="Resultados recientes">
          <div class="tl-section-head">
            <h2 class="tl-section-title">Resultados recientes</h2>
            <span class="tl-section-meta">${finMeta}</span>
          </div>
          ${renderGroupedBlocks(finishedItems, state.groupMode, 'desc')}
        </section>`);
    }
    if (postponedItems.length > 0) {
      sections.push(`
        <section class="tl-group" aria-label="Postergados y cancelados">
          <div class="tl-section-head">
            <h2 class="tl-section-title" style="color:var(--muted);">Postergados / Cancelados</h2>
            <span class="tl-section-meta">${postponedItems.length} excluidos del análisis</span>
          </div>
          ${renderGroupedBlocks(postponedItems, state.groupMode, 'desc')}
        </section>`);
    }

    list.innerHTML = sections.join('');

    list.querySelectorAll('[data-add-leg]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        toggleParlayLeg(btn.getAttribute('data-add-leg'));
      };
    });
    list.querySelectorAll('[data-open-match]').forEach((row) => {
      row.onclick = () => void openMatchDetail(row.getAttribute('data-open-match'));
      row.onkeydown = (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          void openMatchDetail(row.getAttribute('data-open-match'));
        }
      };
    });
  }

  function getMatchComboMarkets(m) {
    if (m && Array.isArray(m.comboMarkets) && m.comboMarkets.length) return m.comboMarkets;
    const mk = getMatchMarkets(m);
    const out = [
      { code: '1', category: '1X2', label: `Gana ${m.home} (1)`, shortLabel: 'Local (1)', prob: mk.probHome, odds: mk.fairOddsHome || 2.0 },
      { code: 'X', category: '1X2', label: 'Empate (X)', shortLabel: 'Empate (X)', prob: mk.probDraw, odds: mk.fairOddsDraw || 3.2 },
      { code: '2', category: '1X2', label: `Gana ${m.away} (2)`, shortLabel: 'Visit. (2)', prob: mk.probAway, odds: mk.fairOddsAway || 3.4 },
      { code: '1X', category: 'Doble Op.', label: `${m.home} o Empate (1X)`, shortLabel: '1X', prob: mk.prob1X, odds: mk.fairOdds1X || 1.35 },
      { code: 'X2', category: 'Doble Op.', label: `Empate o ${m.away} (X2)`, shortLabel: 'X2', prob: mk.probX2, odds: mk.fairOddsX2 || 1.6 },
      { code: '12', category: 'Doble Op.', label: `${m.home} o ${m.away} (12)`, shortLabel: '12', prob: mk.prob12 || 0.74, odds: mk.fairOdds12 || 1.35 },
      { code: 'O1.5', category: 'Goles', label: 'Más de 1.5 Goles', shortLabel: 'Más 1.5', prob: mk.probOver15 || 0.75, odds: mk.fairOddsOver15 || 1.33 },
      { code: 'O2.5', category: 'Goles', label: 'Más de 2.5 Goles', shortLabel: 'Más 2.5', prob: mk.probOver25 || 0.50, odds: mk.fairOddsOver25 || 2.0 },
      { code: 'U3.5', category: 'Goles', label: 'Menos de 3.5 Goles', shortLabel: 'Menos 3.5', prob: mk.probUnder35 || 0.70, odds: mk.fairOddsUnder35 || 1.43 },
      { code: 'BTTS_Y', category: 'BTTS', label: 'Ambos Anotan: Sí', shortLabel: 'BTTS Sí', prob: mk.probBtts || 0.50, odds: mk.fairOddsBtts || 2.0 },
    ];
    return out;
  }

  function makeLegFromOption(m, opt) {
    const prob = Math.max(0.05, Math.min(0.95, Number(opt.prob) || 0.65));
    const odds = Number(opt.odds) || Number((1 / prob).toFixed(2));
    return {
      matchId: m.id,
      code: opt.code || 'BEST',
      category: opt.category || 'Principal',
      matchLabel: `${m.home} vs ${m.away}`,
      league: m.league,
      pick: opt.label,
      odds,
      prob,
    };
  }

  function toggleParlayLeg(matchId, optCode) {
    const m = state.matches.find((x) => x.id === matchId);
    if (optCode) {
      const idx = state.parlayLegs.findIndex((l) => l.matchId === matchId && l.code === optCode);
      if (idx >= 0) {
        state.parlayLegs.splice(idx, 1);
      } else if (m) {
        const opt = getMatchComboMarkets(m).find((o) => o.code === optCode);
        if (opt) state.parlayLegs.push(makeLegFromOption(m, opt));
      }
      renderAll();
      return;
    }
    const idx = state.parlayLegs.findIndex((l) => l.matchId === matchId);
    if (idx >= 0) {
      state.parlayLegs.splice(idx, 1);
    } else if (m) {
      const bp = m.bestPick;
      const allOpts = getMatchComboMarkets(m);
      const found = bp && allOpts.find((o) => o.code === bp.code);
      if (found) state.parlayLegs.push(makeLegFromOption(m, found));
      else state.parlayLegs.push({
        matchId: m.id,
        code: bp ? bp.code : 'DC',
        category: 'Mejor Pick',
        matchLabel: `${m.home} vs ${m.away}`,
        league: m.league,
        pick: bp ? bp.label : m.prediction,
        odds: bp && bp.odds ? Number(bp.odds) : (parseFloat(m.odds) || 1.35),
        prob: bp && bp.prob ? Math.max(0.25, Math.min(0.95, Number(bp.prob))) : Math.max(0.25, Math.min(0.95, (parseFloat(m.probability) || 65) / 100)),
      });
    }
    renderAll();
  }

  function replaceParlayLegMarket(legIndex, newCode) {
    const leg = state.parlayLegs[legIndex];
    if (!leg) return;
    const m = state.matches.find((x) => x.id === leg.matchId);
    if (!m) return;
    const opt = getMatchComboMarkets(m).find((o) => o.code === newCode);
    if (!opt) return;
    state.parlayLegs[legIndex] = makeLegFromOption(m, opt);
    renderAll();
  }

  function removeParlayLegByIndex(legIndex) {
    if (legIndex >= 0 && legIndex < state.parlayLegs.length) {
      state.parlayLegs.splice(legIndex, 1);
      renderAll();
    }
  }

  function renderParlay() {
    const cnt = String(state.parlayLegs.length);
    ['parlay-badge', 'parlay-badge-desk', 'drawer-count-parlay'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.textContent = cnt;
    });
    const sumBox = document.getElementById('parlay-summary');
    const listBox = document.getElementById('parlay-legs-list');
    const corrWarn = document.getElementById('parlay-corr-warn');
    const bankrollEl = document.getElementById('bankroll-input');
    const bankroll = Math.max(100, parseFloat(bankrollEl ? bankrollEl.value : '10000') || 10000);
    let totalOdds = 1.0;
    let jointProb = 1.0;
    const seenMatches = {};
    let hasSameMatch = false;
    state.parlayLegs.forEach((l) => {
      totalOdds *= l.odds;
      jointProb *= l.prob;
      seenMatches[l.matchId] = (seenMatches[l.matchId] || 0) + 1;
      if (seenMatches[l.matchId] > 1) hasSameMatch = true;
    });
    if (corrWarn) corrWarn.classList.toggle('hidden', !hasSameMatch);
    const b = Math.max(0.01, totalOdds - 1);
    const fullKelly = state.parlayLegs.length > 0 ? Math.max(0, (b * jointProb - (1 - jointProb)) / b) : 0;
    const quarterKellyPct = Math.min(0.10, fullKelly * 0.25);
    const stake = Math.round(bankroll * quarterKellyPct);
    const potentialWin = Math.round(stake * totalOdds);
    if (sumBox) {
      sumBox.innerHTML = `
        <div class="kpi-card"><div class="kpi-val">${state.parlayLegs.length ? totalOdds.toFixed(2) : '0.00'}</div><div class="kpi-lbl">Cuota Combinada</div></div>
        <div class="kpi-card"><div class="kpi-val">${state.parlayLegs.length ? Math.round(jointProb * 100) + '%' : '0%'}</div><div class="kpi-lbl">Prob. Conjunta</div></div>
        <div class="kpi-card"><div class="kpi-val">${(quarterKellyPct * 100).toFixed(1)}%</div><div class="kpi-lbl">Kelly (0.25x)</div></div>
        <div class="kpi-card"><div class="kpi-val" style="color:var(--win);">$${stake.toLocaleString('es-AR')}</div><div class="kpi-lbl">${stake > 0 ? `Pago est. $${potentialWin.toLocaleString('es-AR')}` : 'Stake Sugerido'}</div></div>`;
    }
    if (listBox) {
      if (state.parlayLegs.length === 0) {
        listBox.innerHTML = `
          <div class="panel-card" style="grid-column:1/-1;">
            <p style="font-size:0.9rem;color:var(--muted);">No hay selecciones en tu boleto todavía. Tocá <strong>+</strong> en cualquier partido, abrí un encuentro para elegir <strong>1X2, Goles, BTTS, Córners, Tarjetas o Rematadores</strong>, o usá los botones rápidos de arriba.</p>
          </div>`;
      } else {
        listBox.innerHTML = state.parlayLegs.map((l, idx) => {
          const m = state.matches.find((x) => x.id === l.matchId);
          const opts = m ? getMatchComboMarkets(m) : [];
          const sameTag = (seenMatches[l.matchId] || 0) > 1 ? ' · Mismo partido' : '';
          const selectHtml = opts.length ? `
            <select class="leg-select" data-swap-leg="${idx}" aria-label="Cambiar mercado">
              ${opts.map((o) => `<option value="${escHtml(o.code)}" ${o.code === l.code ? 'selected' : ''}>[${escHtml(o.category)}] ${escHtml(o.label)} · ${Math.round(o.prob * 100)}% (c.${Number(o.odds).toFixed(2)})</option>`).join('')}
            </select>` : '';
          return `
            <div class="match-card">
              <div class="match-meta-row">
                <span class="match-league">${escHtml(l.league)} · ${escHtml(l.category || 'Principal')}${sameTag}</span>
                <button class="btn" data-rm-idx="${idx}" type="button">Quitar</button>
              </div>
              <div style="font-size:0.98rem;font-weight:700;">${escHtml(l.matchLabel)}</div>
              <div class="pick-row">
                <span class="pick-label">${escHtml(l.pick)} (${Math.round(l.prob * 100)}%)</span>
                <span class="pick-odds">Cuota ${Number(l.odds).toFixed(2)}</span>
              </div>
              ${selectHtml}
            </div>`;
        }).join('');
        listBox.querySelectorAll('[data-rm-idx]').forEach((btn) => {
          btn.onclick = () => removeParlayLegByIndex(Number(btn.getAttribute('data-rm-idx')));
        });
        listBox.querySelectorAll('[data-swap-leg]').forEach((sel) => {
          sel.onchange = () => replaceParlayLegMarket(Number(sel.getAttribute('data-swap-leg')), sel.value);
        });
      }
    }
  }

  function autoBuildParlay(mode = 'safe') {
    const active = state.matches.filter((m) => (m.status === 'scheduled' || m.status === 'live') && !isPostponedStatusText(m.statusText) && !isPastUnconfirmedMatch(m) && !(mode === 'safe' && isFriendlyMatch(m)));
    const scored = [];
    active.forEach((m) => {
      const opts = getMatchComboMarkets(m);
      let pick = null;
      if (mode === 'goals') {
        const gOpts = opts.filter((o) => o.category === 'Goles' || o.category === 'BTTS').filter((o) => o.prob >= 0.56 && o.odds >= 1.24);
        gOpts.sort((a, b) => b.prob - a.prob);
        pick = gOpts[0];
      } else if (mode === 'props') {
        const pOpts = opts.filter((o) => o.category === 'Córners' || o.category === 'Tarjetas').filter((o) => o.prob >= 0.65 && o.odds >= 1.22);
        pOpts.sort((a, b) => b.prob - a.prob);
        pick = pOpts[0];
      } else if (mode === 'balanced') {
        const bOpts = opts.filter((o) => (o.category === '1X2' || o.category === 'Doble Op.' || o.category === 'Goles' || o.category === 'BTTS') && o.odds >= 1.38 && o.odds <= 1.95 && o.prob >= 0.52);
        bOpts.sort((a, b) => b.prob - a.prob);
        pick = bOpts[0];
      } else {
        const sOpts = opts.filter((o) => (o.category === 'Doble Op.' || o.code === 'O1.5' || o.code === 'U3.5') && o.prob >= 0.72);
        sOpts.sort((a, b) => b.prob - a.prob);
        pick = sOpts[0] || m.bestPick;
      }
      if (pick) {
        const prioBonus = getLeaguePriority(m) <= 20 ? 0.015 : 0;
        scored.push({ m, opt: pick, score: Number(pick.prob) + prioBonus });
      }
    });
    scored.sort((a, b) => b.score - a.score);
    state.parlayLegs = scored.slice(0, mode === 'balanced' ? 3 : 3).map((x) => makeLegFromOption(x.m, x.opt));
    renderAll();
  }

  async function loadStandings(slug) {
    state.selectedStandingsLeague = slug;
    if (state.standingsCache[slug]) {
      renderStandings();
      return;
    }
    state.standingsLoading = true;
    state.standingsError = '';
    renderStandings();
    try {
      const res = await fetch(`https://site.api.espn.com/apis/v2/sports/soccer/${encodeURIComponent(slug)}/standings`, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const groups = [];
      const processEntries = (entries) => (entries || []).map((e) => {
        const statsMap = {};
        (e.stats || []).forEach((s) => { statsMap[s.name] = s.displayValue ?? s.value ?? '0'; });
        const tm = e.team || {};
        const logo = (tm.logos && tm.logos[0] && tm.logos[0].href) || (tm.id ? `https://a.espncdn.com/i/teamlogos/soccer/500/${tm.id}.png` : '');
        return {
          rank: parseInt(statsMap.rank || '99', 10) || 99,
          name: tm.displayName || tm.name || 'Club',
          logo,
          gp: statsMap.gamesPlayed || '0',
          w: statsMap.wins || '0',
          d: statsMap.ties || '0',
          l: statsMap.losses || '0',
          gf: statsMap.pointsFor || '0',
          ga: statsMap.pointsAgainst || '0',
          gd: statsMap.pointDifferential || '0',
          pts: statsMap.points || '0',
        };
      }).sort((a, b) => a.rank - b.rank || (parseInt(b.pts, 10) - parseInt(a.pts, 10)));

      if (Array.isArray(data.children) && data.children.length > 0) {
        data.children.forEach((ch) => {
          const rows = processEntries((ch.standings && ch.standings.entries) || []);
          if (rows.length) groups.push({ title: ch.name || 'Tabla', rows });
        });
      } else if (data.standings && Array.isArray(data.standings.entries)) {
        groups.push({ title: data.name || 'Tabla General', rows: processEntries(data.standings.entries) });
      }
      state.standingsCache[slug] = groups;
    } catch {
      state.standingsError = 'No se pudo cargar la tabla de posiciones en este momento.';
    } finally {
      state.standingsLoading = false;
      renderStandings();
    }
  }

  function renderStandings() {
    const rail = document.getElementById('standings-league-rail');
    const box = document.getElementById('standings-container');
    if (rail) {
      rail.innerHTML = STANDINGS_LEAGUES.map((lg) => {
        const cls = lg.slug === state.selectedStandingsLeague ? 'league-tab active' : 'league-tab';
        return `<button class="${cls}" data-st-lg="${escHtml(lg.slug)}" type="button">${escHtml(lg.label)}</button>`;
      }).join('');
      rail.querySelectorAll('button').forEach((b) => {
        b.onclick = () => void loadStandings(b.getAttribute('data-st-lg'));
      });
    }
    if (!box) return;

    if (state.standingsLoading) {
      box.innerHTML = '<div class="panel-card" style="grid-column:1/-1;"><p style="color:var(--muted);">Cargando clasificación oficial en tiempo real...</p></div>';
      return;
    }
    if (state.standingsError) {
      box.innerHTML = `<div class="panel-card" style="grid-column:1/-1;"><p style="color:var(--live);margin-bottom:10px;">${escHtml(state.standingsError)}</p><button id="retry-standings" class="btn btn-primary" type="button">Reintentar</button></div>`;
      const rBtn = document.getElementById('retry-standings');
      if (rBtn) rBtn.onclick = () => {
        delete state.standingsCache[state.selectedStandingsLeague];
        void loadStandings(state.selectedStandingsLeague);
      };
      return;
    }
    const groups = state.standingsCache[state.selectedStandingsLeague];
    if (!groups) {
      void loadStandings(state.selectedStandingsLeague);
      return;
    }
    if (groups.length === 0) {
      box.innerHTML = '<div class="panel-card" style="grid-column:1/-1;"><p style="color:var(--muted);">No hay tabla disponible para esta competencia en este momento.</p></div>';
      return;
    }

    box.innerHTML = groups.map((g) => `
      <div class="table-card">
        <div class="table-head">
          <h2 class="table-title">${escHtml(g.title)}</h2>
          <span class="mono" style="font-size:0.78rem;color:var(--muted);">${g.rows.length} equipos</span>
        </div>
        <div class="table-scroll">
          <table class="pro-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Equipo</th>
                <th>PJ</th>
                <th>G</th>
                <th>E</th>
                <th>P</th>
                <th>GF:GC</th>
                <th>DG</th>
                <th>PTS</th>
              </tr>
            </thead>
            <tbody>
              ${g.rows.map((r, i) => {
                const posColor = i < 4 ? 'var(--cobalt)' : (i < 9 && g.rows.length >= 14 ? 'var(--copper)' : 'var(--muted)');
                const gdColor = String(r.gd).startsWith('-') ? 'var(--live)' : 'var(--win)';
                return `
                  <tr>
                    <td class="mono" style="color:${posColor};font-weight:700;">${r.rank <= 40 ? r.rank : i + 1}</td>
                    <td><div class="tbl-team">${crestImgTag(r.logo, r.name)}<span>${escHtml(r.name)}</span></div></td>
                    <td>${escHtml(r.gp)}</td>
                    <td>${escHtml(r.w)}</td>
                    <td>${escHtml(r.d)}</td>
                    <td>${escHtml(r.l)}</td>
                    <td>${escHtml(r.gf)}:${escHtml(r.ga)}</td>
                    <td style="color:${gdColor};font-weight:600;">${escHtml(r.gd)}</td>
                    <td style="font-weight:800;color:var(--text);">${escHtml(r.pts)}</td>
                  </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>`).join('');
  }

  async function fetchFullRosterWithStats(slug, teamId) {
    if (!teamId) return [];
    const loadSlug = async (s) => {
      const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${s}/teams/${encodeURIComponent(teamId)}/roster`, { cache: 'no-store' });
      if (!r.ok) return [];
      const d = await r.json();
      return (d.athletes || []).map((a) => {
        const st = extractEspnAthleteStats(a);
        return {
          id: String(a.id || ''),
          number: String(a.jersey || '-'),
          position: String((a.position && a.position.abbreviation) || ''),
          name: String(a.displayName || a.fullName || '').trim(),
          appearances: st.appearances,
          totalShots: st.totalShots,
          shotsOnTarget: st.shotsOnTarget,
          totalGoals: st.totalGoals,
          goalAssists: st.goalAssists,
        };
      }).filter((x) => x.name);
    };

    const reqSlug = slug === 'arg.friendly' ? 'arg.1' : slug;
    let list = await loadSlug(reqSlug);
    const totShots = list.reduce((acc, p) => acc + (p.totalShots || 0), 0);
    if (totShots === 0 && (reqSlug === 'arg.copa' || reqSlug === 'arg.supercopa' || slug === 'arg.friendly')) {
      const argList = await loadSlug('arg.1');
      if (argList.reduce((acc, p) => acc + (p.totalShots || 0), 0) > 0) list = argList;
    }
    return list;
  }

  async function openMatchDetail(matchId) {
    const m = state.matches.find((x) => x.id === matchId);
    if (!m) return;
    const modal = document.getElementById('match-modal');
    const heroImg = document.getElementById('modal-hero-img');
    const title = document.getElementById('modal-title');
    const subHeader = document.getElementById('modal-sub-header');
    const body = document.getElementById('modal-body');

    if (heroImg) {
      if (m.leagueSlug === 'usa.1') heroImg.src = './assets/mls_spotlight.jpg?v=7.6.0';
      else if (/^(uefa|fifa|conmebol|concacaf|caf)\./.test(m.leagueSlug || '')) heroImg.src = './assets/tunnel_bench.jpg?v=7.6.0';
      else heroImg.src = './assets/ball_penalty.jpg?v=7.6.0';
    }
    if (title) title.textContent = `${m.home} vs ${m.away}`;
    if (subHeader) {
      const scoreBadge = m.status === 'scheduled' ? 'Próximo' : `${m.homeScore} - ${m.awayScore} · ${translateStatusText(m.statusText, m.status)}`;
      subHeader.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;font-size:0.8rem;color:#D1D5DB;">
          <span>${escHtml(m.league)}</span>
          <span aria-hidden="true">·</span>
          <span class="mono">${escHtml(m.date)}</span>
          ${m.venue ? `<span aria-hidden="true">·</span><span>${escHtml(m.venue)}</span>` : ''}
          <span aria-hidden="true">·</span>
          <span class="mono" style="color:#93C5FD;font-weight:700;">${escHtml(scoreBadge)}</span>
        </div>`;
    }
    if (body) body.innerHTML = '<p style="color:var(--cobalt);font-size:0.9rem;font-weight:600;">Cargando alineaciones, mercados y estadísticas de remates en vivo...</p>';
    if (modal) modal.classList.add('open');

    let homePlayers = Array.isArray(m.homeSquad) ? m.homeSquad.slice() : [];
    let awayPlayers = Array.isArray(m.awaySquad) ? m.awaySquad.slice() : [];
    let homeConf = Boolean(m.lineupConfirmed);
    let awayConf = Boolean(m.lineupConfirmed);

    const apiSlug = m.leagueSlug === 'arg.friendly' ? 'club.friendly' : m.leagueSlug;

    try {
      const [sumRes, seasonHome, seasonAway] = await Promise.all([
        fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${apiSlug}/summary?event=${encodeURIComponent(m.id)}`, { cache: 'no-store' }),
        homePlayers.some((p) => (p.totalShots || 0) > 0) ? Promise.resolve(null) : fetchFullRosterWithStats(m.leagueSlug, m.homeId),
        awayPlayers.some((p) => (p.totalShots || 0) > 0) ? Promise.resolve(null) : fetchFullRosterWithStats(m.leagueSlug, m.awayId),
      ]);

      const seasonMap = (arr) => {
        const byId = new Map();
        const byName = new Map();
        (arr || []).forEach((p) => {
          if (p.id) byId.set(p.id, p);
          byName.set(normName(p.name), p);
        });
        return { byId, byName };
      };

      const mergeSide = (sumSideRoster, currentSide, freshSeason) => {
        const baseList = freshSeason && freshSeason.length > 0 ? freshSeason : currentSide;
        const { byId, byName } = seasonMap(baseList);
        if (!Array.isArray(sumSideRoster) || sumSideRoster.length === 0) {
          return { list: baseList, confirmed: false };
        }
        let starters = 0;
        const merged = [];
        const seen = new Set();
        sumSideRoster.forEach((p) => {
          const aid = String((p.athlete && p.athlete.id) || '');
          const nm = String((p.athlete && (p.athlete.displayName || p.athlete.fullName)) || '').trim();
          if (!nm) return;
          const base = byId.get(aid) || byName.get(normName(nm)) || {};
          const isStarter = Boolean(p.starter);
          if (isStarter) starters++;
          const rawPos = String((p.position && p.position.abbreviation) || '').trim();
          const pos = !rawPos || rawPos === 'SUB' || rawPos === 'S' ? (base.position || rawPos) : rawPos;
          const key = aid || normName(nm);
          seen.add(key);
          merged.push({
            id: aid || base.id || '',
            number: String(p.jersey || base.number || '-'),
            position: pos,
            name: nm,
            starter: isStarter,
            inMatchSquad: true,
            appearances: base.appearances || 0,
            totalShots: base.totalShots || 0,
            shotsOnTarget: base.shotsOnTarget || 0,
            totalGoals: base.totalGoals || 0,
          });
        });
        baseList.forEach((sp) => {
          const key = sp.id || normName(sp.name);
          if (!seen.has(key)) merged.push(Object.assign({}, sp, { starter: false, inMatchSquad: false }));
        });
        return { list: merged, confirmed: starters >= 7 };
      };

      let sumData = null;
      if (sumRes && sumRes.ok) sumData = await sumRes.json();
      const rostersArr = (sumData && sumData.rosters) || [];
      const hRosterObj = rostersArr.find((r) => r.homeAway === 'home');
      const aRosterObj = rostersArr.find((r) => r.homeAway === 'away');
      const mh = mergeSide(hRosterObj && hRosterObj.roster, homePlayers, seasonHome);
      const ma = mergeSide(aRosterObj && aRosterObj.roster, awayPlayers, seasonAway);
      if (mh.list.length > 0) { homePlayers = mh.list; homeConf = mh.confirmed || homeConf; }
      if (ma.list.length > 0) { awayPlayers = ma.list; awayConf = ma.confirmed || awayConf; }
    } catch {}

    const lamH = (m.xgModel && m.xgModel.lambdaHome) || 1.4;
    const lamA = (m.xgModel && m.xgModel.lambdaAway) || 1.15;
    const mk = getMatchMarkets(m);
    const topH = (m.topShooters && m.topShooters.home && m.topShooters.home.length > 0 && homePlayers.length === (m.homeSquad || []).length)
      ? m.topShooters.home
      : computeTopShootersJS(homePlayers, m.home, lamH, homeConf, 3);
    const topA = (m.topShooters && m.topShooters.away && m.topShooters.away.length > 0 && awayPlayers.length === (m.awaySquad || []).length)
      ? m.topShooters.away
      : computeTopShootersJS(awayPlayers, m.away, lamA, awayConf, 3);

    const probBar = (lbl, val, fillCls = 'prob-fill-cobalt') => {
      const pct = Math.round((val || 0) * 100);
      return `
        <div style="margin-bottom:10px;">
          <div style="display:flex;justify-content:space-between;font-size:0.8rem;margin-bottom:4px;">
            <span style="color:var(--text-soft);">${escHtml(lbl)}</span>
            <span class="mono" style="font-weight:700;color:var(--text);">${pct}%</span>
          </div>
          <div class="prob-track"><div class="${fillCls}" style="width:${pct}%;"></div></div>
        </div>`;
    };

    const renderShooterList = (arr) => arr.length === 0
      ? '<p style="font-size:0.8rem;color:var(--muted);">Sin estadísticas de remates cargadas aún.</p>'
      : arr.map((s, idx) => `
          <div class="player-line">
            <div>
              <strong>#${idx + 1} ${escHtml(s.name)}</strong>${s.starter ? ' (Titular)' : ''}
              <div style="font-size:0.74rem;color:var(--muted);">${escHtml(s.position)} · ${s.shotsPerGame} rem/pj · ${s.sotPerGame} arco/pj · ${s.goals} goles</div>
            </div>
            <span class="shooter-prob">${Math.round((s.prob1PlusSot || 0.35) * 100)}%</span>
          </div>`).join('');

    const renderList = (arr) => arr.length === 0
      ? '<p style="font-size:0.8rem;color:var(--muted);">Alineación oficial pendiente de confirmación previa al partido.</p>'
      : arr.slice(0, 18).map((p) => `
          <div class="player-line">
            <span><strong class="mono">${escHtml(p.number)}</strong> ${escHtml(p.name)}${p.starter ? ' <span style="color:var(--cobalt);font-weight:700;font-size:0.72rem;">Titular</span>' : ''}</span>
            <span class="mono" style="color:var(--muted);font-size:0.74rem;">${escHtml(p.position)}${p.totalShots > 0 ? ` · ${p.totalShots} rem` : ''}</span>
          </div>`).join('');

    const topScoresArr = Array.isArray(mk.topScores) && mk.topScores.length
      ? mk.topScores
      : [{ score: m.likelyScore || mk.likelyScore || '1-1', prob: 0.12 }];
    const edgeObj = m.oddsEdge;
    const edgeHtml = edgeObj ? `
      <div class="edge-banner${edgeObj.hasValue ? '' : ' neutral'}">
        <div>
          <div style="font-size:0.74rem;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:${edgeObj.hasValue ? 'var(--win)' : 'var(--muted)'};">
            ${edgeObj.hasValue ? 'Ventaja matemática detectada (EV+)' : 'Comparación cuota mercado vs modelo'}
          </div>
          <div style="font-size:0.84rem;color:var(--text);">
            Mercado: <strong class="mono">${escHtml(edgeObj.raw)}</strong> (${Math.round(edgeObj.impliedProb * 100)}% impl.) · Modelo: <strong class="mono">${Math.round(edgeObj.modelProb * 100)}%</strong>
          </div>
        </div>
        <div class="mono" style="font-size:1.1rem;font-weight:800;color:${edgeObj.edgePct >= 0 ? 'var(--win)' : 'var(--live)'};">
          ${edgeObj.edgePct >= 0 ? '+' : ''}${edgeObj.edgePct}% edge
        </div>
      </div>` : '';

    const renderResumenTab = () => `
      <div class="panel-card" style="padding:16px;margin-bottom:14px;">
        <div class="pick-row" style="margin-bottom:6px;">
          <span class="pick-label" style="font-size:0.96rem;">${escHtml(m.bestPick ? `Mejor Pick: ${m.bestPick.label} (${Math.round(m.bestPick.prob * 100)}%)` : m.prediction)}</span>
          <span class="pick-odds">Cuota justa ${escHtml(m.bestPick ? m.bestPick.odds : m.odds)} · ${escHtml(m.confidenceTier || 'Media')} (${escHtml(m.confidenceScore || '--')}/100)</span>
        </div>
        <div style="font-size:0.82rem;color:var(--muted);line-height:1.45;">${escHtml(m.analysis)}${m.elo ? ` · Fuerza Elo: <strong class="mono">${Math.round(m.elo.home)}</strong> vs <strong class="mono">${Math.round(m.elo.away)}</strong> (${m.elo.diff >= 0 ? '+' : ''}${Math.round(m.elo.diff)})` : ''}</div>
      </div>

      ${isFriendlyMatch(m) ? `<div class="friendly-warn-banner"><strong>Amistoso de alta volatilidad:</strong> los amistosos (especialmente de pretemporada o a puertas cerradas) tienen rotaciones masivas y formatos especiales. La confianza se limita automáticamente a <strong>Ajustada</strong>.</div>` : ''}
      ${edgeHtml}

      <div style="font-size:0.72rem;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:0.05em;margin-bottom:6px;">Top 3 Marcadores Exactos (probabilidad real Poisson, sin sesgo 1-1)</div>
      <div class="score-chips-3">
        ${topScoresArr.slice(0, 3).map((s) => `
          <div class="score-chip-box">
            <div class="score-chip-val">${escHtml(s.score)}</div>
            <div class="score-chip-lbl">${(Number(s.prob || 0) * 100).toFixed(1)}%</div>
          </div>`).join('')}
      </div>

      <div class="stat-grid-4" style="margin-bottom:14px;padding:12px 14px;background:var(--surface-alt);border-radius:12px;border:1px solid var(--border);">
        <div class="stat-pair"><span>Goles esp. (xG)</span><strong>${mk.expectedTotalGoals || ((m.xgModel ? (m.xgModel.lambdaHome + m.xgModel.lambdaAway).toFixed(2) : '-'))}</strong></div>
        <div class="stat-pair"><span>Córners</span><strong>${escHtml(m.corners)}</strong></div>
        <div class="stat-pair"><span>Tarjetas</span><strong>${escHtml(m.cards || '3.5+')}</strong></div>
        <div class="stat-pair"><span>Cuota justa 1/X/2</span><strong class="mono">${mk.fairOddsHome || '-'} / ${mk.fairOddsDraw || '-'} / ${mk.fairOddsAway || '-'}</strong></div>
      </div>

      <div class="roster-cols" style="margin-top:0;">
        <div class="panel-card" style="margin-bottom:0;padding:16px;">
          <div style="font-size:0.74rem;font-weight:700;color:var(--cobalt);text-transform:uppercase;letter-spacing:0.04em;margin-bottom:12px;">Probabilidades 1X2</div>
          ${probBar(`Victoria ${m.home}`, mk.probHome, 'prob-fill-cobalt')}
          ${probBar('Empate', mk.probDraw, 'prob-fill-cobalt')}
          ${probBar(`Victoria ${m.away}`, mk.probAway, 'prob-fill-copper')}
        </div>
        <div class="panel-card" style="margin-bottom:0;padding:16px;">
          <div style="font-size:0.74rem;font-weight:700;color:var(--copper);text-transform:uppercase;letter-spacing:0.04em;margin-bottom:12px;">Mercados de Goles</div>
          ${probBar('Más de 1.5 Goles', mk.probOver15, 'prob-fill-cobalt')}
          ${probBar('Más de 2.5 Goles', mk.probOver25, 'prob-fill-copper')}
          ${probBar('Más de 3.5 Goles', mk.probOver35 || Math.max(0.08, (mk.probOver25 || 0.4) * 0.56), 'prob-fill-copper')}
          ${probBar('Menos de 3.5 Goles', mk.probUnder35 || 0.58, 'prob-fill-cobalt')}
          ${probBar('Ambos Anotan (BTTS Sí)', mk.probBtts || 0.48, 'prob-fill-cobalt')}
        </div>
      </div>
      ${(m.cornersData || m.cardsData || m.shotsData) ? `
      <div class="roster-cols" style="margin-top:12px;">
        ${m.cornersData ? `
        <div class="panel-card" style="margin-bottom:0;padding:16px;">
          <div style="font-size:0.74rem;font-weight:700;color:var(--cobalt);text-transform:uppercase;letter-spacing:0.04em;margin-bottom:10px;">Córners (Empirical Bayes · esp. ${escHtml(m.cornersData.expected)})</div>
          ${probBar('Más de 7.5 Córners', m.cornersData.probOver75, 'prob-fill-cobalt')}
          ${probBar('Más de 8.5 Córners', m.cornersData.probOver85, 'prob-fill-cobalt')}
          ${probBar('Menos de 11.5 Córners', m.cornersData.probUnder115, 'prob-fill-copper')}
          <div class="prop-mini-note">Reparto esp. ${escHtml(m.cornersData.homeExp)} – ${escHtml(m.cornersData.awayExp)} · Media liga ${escHtml(m.cornersData.leagueAvg)} (${escHtml(m.cornersData.teamSamples)} pj con caja).</div>
        </div>` : ''}
        ${m.cardsData ? `
        <div class="panel-card" style="margin-bottom:0;padding:16px;">
          <div style="font-size:0.74rem;font-weight:700;color:var(--copper);text-transform:uppercase;letter-spacing:0.04em;margin-bottom:10px;">Tarjetas (Empirical Bayes · esp. ${escHtml(m.cardsData.expected)})</div>
          ${probBar('Más de 2.5 Tarjetas', m.cardsData.probOver25, 'prob-fill-copper')}
          ${probBar('Más de 3.5 Tarjetas', m.cardsData.probOver35, 'prob-fill-copper')}
          ${probBar('Menos de 5.5 Tarjetas', m.cardsData.probUnder55, 'prob-fill-cobalt')}
          <div class="prop-mini-note">Reparto esp. ${escHtml(m.cardsData.homeExp)} – ${escHtml(m.cardsData.awayExp)} · Media liga ${escHtml(m.cardsData.leagueAvg)} · Paridad ${Math.round((m.cardsData.closeness || 0) * 100)}%.</div>
        </div>` : ''}
      </div>` : ''}
      <div class="panel-card" style="margin-top:12px;margin-bottom:0;padding:16px;">
        <div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:6px;">
          <div style="font-size:0.78rem;font-weight:800;color:var(--text);text-transform:uppercase;letter-spacing:0.04em;">Agregar Opción Real a tu Combinada</div>
          <span style="font-size:0.72rem;color:var(--muted);">Tocá cualquier mercado para sumar o quitar</span>
        </div>
        ${['1X2', 'Doble Op.', 'Goles', 'BTTS', 'Córners', 'Tarjetas', 'Remates', 'Jugador'].map((cat) => {
          const items = getMatchComboMarkets(m).filter((o) => o.category === cat);
          if (!items.length) return '';
          return `
            <div class="combo-cat-title">${escHtml(cat)}</div>
            <div class="combo-market-grid">
              ${items.map((o) => {
                const isSel = state.parlayLegs.some((l) => l.matchId === m.id && l.code === o.code);
                return `<button type="button" class="combo-opt-btn${isSel ? ' active' : ''}" data-pick-match="${escHtml(m.id)}" data-pick-code="${escHtml(o.code)}">
                  <span class="combo-opt-name">${isSel ? '✓ ' : ''}${escHtml(o.shortLabel || o.label)}</span>
                  <span class="combo-opt-meta"><span>${Math.round(o.prob * 100)}%</span><span>c.${Number(o.odds).toFixed(2)}</span></span>
                </button>`;
              }).join('')}
            </div>`;
        }).join('')}
      </div>`;

    const renderShootersTab = () => `
      <div class="roster-cols" style="margin-top:0;">
        <div class="panel-card" style="margin-bottom:0;padding:16px;">
          <div style="font-size:0.84rem;font-weight:700;color:var(--cobalt);margin-bottom:8px;">${escHtml(m.home)} — Top Rematadores</div>
          ${renderShooterList(topH)}
        </div>
        <div class="panel-card" style="margin-bottom:0;padding:16px;">
          <div style="font-size:0.84rem;font-weight:700;color:var(--copper);margin-bottom:8px;">${escHtml(m.away)} — Top Rematadores</div>
          ${renderShooterList(topA)}
        </div>
      </div>`;

    const renderLineupsTab = () => `
      <div class="roster-cols" style="margin-top:0;">
        <div class="panel-card" style="margin-bottom:0;padding:16px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong style="font-size:0.9rem;">${escHtml(m.home)}</strong>
            <span class="mono" style="font-size:0.72rem;color:${homeConf ? 'var(--win)' : 'var(--muted)'};">${homeConf ? 'XI Confirmado' : 'Plantel Probable'}</span>
          </div>
          ${renderList(homePlayers)}
        </div>
        <div class="panel-card" style="margin-bottom:0;padding:16px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong style="font-size:0.9rem;">${escHtml(m.away)}</strong>
            <span class="mono" style="font-size:0.72rem;color:${awayConf ? 'var(--win)' : 'var(--muted)'};">${awayConf ? 'XI Confirmado' : 'Plantel Probable'}</span>
          </div>
          ${renderList(awayPlayers)}
        </div>
      </div>`;

    if (body) {
      let activeModalTab = 'resumen';
      body.innerHTML = `
        <div class="segmented" style="margin-bottom:16px;">
          <button class="seg-btn active" data-mtab="resumen" type="button">Resumen y Mercados</button>
          <button class="seg-btn" data-mtab="rematadores" type="button">Rematadores</button>
          <button class="seg-btn" data-mtab="alineaciones" type="button">Alineaciones</button>
        </div>
        <div id="modal-tab-panel">${renderResumenTab()}</div>`;

      const panel = document.getElementById('modal-tab-panel');
      const bindComboButtons = () => {
        if (!panel) return;
        panel.querySelectorAll('[data-pick-code]').forEach((btn) => {
          btn.onclick = () => {
            const mid = btn.getAttribute('data-pick-match');
            const code = btn.getAttribute('data-pick-code');
            toggleParlayLeg(mid, code);
            panel.innerHTML = renderResumenTab();
            bindComboButtons();
          };
        });
      };
      bindComboButtons();
      body.querySelectorAll('[data-mtab]').forEach((tabBtn) => {
        tabBtn.onclick = () => {
          activeModalTab = tabBtn.getAttribute('data-mtab');
          body.querySelectorAll('[data-mtab]').forEach((b) => {
            b.classList.toggle('active', b.getAttribute('data-mtab') === activeModalTab);
          });
          if (!panel) return;
          if (activeModalTab === 'resumen') {
            panel.innerHTML = renderResumenTab();
            bindComboButtons();
          } else if (activeModalTab === 'rematadores') panel.innerHTML = renderShootersTab();
          else panel.innerHTML = renderLineupsTab();
        };
      });
    }
  }

  function openClubModal(teamObj) {
    const modal = document.getElementById('match-modal');
    const heroImg = document.getElementById('modal-hero-img');
    const title = document.getElementById('modal-title');
    const subHeader = document.getElementById('modal-sub-header');
    const body = document.getElementById('modal-body');
    if (!modal || !title || !body || !teamObj) return;

    if (heroImg) {
      heroImg.src = teamObj.leagueSlug === 'usa.1'
        ? './assets/mls_spotlight.jpg?v=7.6.0'
        : './assets/tunnel_bench.jpg?v=7.6.0';
    }
    title.textContent = `${teamObj.teamName} — Plantel Oficial`;
    const stadiumStr = teamObj.stadium
      ? escHtml(teamObj.stadium) + (teamObj.stadiumCity ? ` (${escHtml(teamObj.stadiumCity)})` : '')
      : 'Estadio por confirmar';
    const pls = Array.isArray(teamObj.players) ? teamObj.players : [];

    if (subHeader) {
      subHeader.innerHTML = `<div style="font-size:0.8rem;color:#D1D5DB;">${escHtml(teamObj.leagueName || teamObj.leagueSlug || '')} · ${stadiumStr}</div>`;
    }

    body.innerHTML = `
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:16px;">
        <div class="crest-disc" style="width:64px;height:64px;">${crestImgTag(teamObj.crestUrl, teamObj.teamName)}</div>
        <div>
          <div style="font-size:0.8rem;color:var(--cobalt);font-weight:700;">${escHtml(teamObj.leagueName || teamObj.leagueSlug || '')}</div>
          <div style="font-size:0.9rem;color:var(--text);font-weight:600;">Estadio: ${stadiumStr}</div>
          <div class="mono" style="font-size:0.76rem;color:var(--muted);">${pls.length} jugadores en plantel</div>
        </div>
      </div>
      ${pls.length
        ? pls.map((p) => `
            <div class="player-line">
              <span><strong class="mono">#${escHtml(p.number || '-')}</strong> <strong>${escHtml(p.name)}</strong> <span style="color:var(--muted);">(${escHtml(p.position || '-')})</span></span>
              <span class="mono" style="color:var(--win);font-size:0.74rem;">
                ${p.appearances ? `${p.appearances} PJ · ` : ''}${p.totalShots ? `${p.totalShots} rem · ${p.shotsOnTarget || 0} arco · ` : ''}${p.totalGoals || 0} goles
              </span>
            </div>`).join('')
        : '<p style="font-size:0.86rem;color:var(--muted);">Sin jugadores cargados todavía. Tocá Sincronizar para traer el plantel desde ESPN.</p>'}`;
    modal.classList.add('open');
  }

  function renderRosters() {
    const box = document.getElementById('rosters-list');
    const qEl = document.getElementById('roster-search');
    const q = ((qEl && qEl.value) || '').toLowerCase().trim();
    if (!box) return;

    const merged = new Map();
    const upsertClub = (item) => {
      const key = String(item.teamId || normName(item.teamName));
      const slugs = Array.isArray(item.leagueSlugs) && item.leagueSlugs.length
        ? item.leagueSlugs.slice()
        : (item.leagueSlug ? [item.leagueSlug] : []);
      const names = Array.isArray(item.leagueNames) && item.leagueNames.length
        ? item.leagueNames.slice()
        : (item.leagueName ? [item.leagueName] : []);
      if (!merged.has(key)) {
        merged.set(key, Object.assign({}, item, { leagueSlugs: slugs, leagueNames: names }));
      } else {
        const cur = merged.get(key);
        slugs.forEach((s) => { if (s && !cur.leagueSlugs.includes(s)) cur.leagueSlugs.push(s); });
        names.forEach((n) => { if (n && !cur.leagueNames.includes(n)) cur.leagueNames.push(n); });
        if (!cur.stadium && item.stadium) cur.stadium = item.stadium;
        if ((!cur.players || !cur.players.length) && item.players && item.players.length) cur.players = item.players;
      }
    };
    state.rosters.forEach(upsertClub);
    state.matches.forEach((m) => {
      if (m.home) {
        upsertClub({
          teamId: m.homeId, teamName: m.home, leagueSlug: m.leagueSlug, leagueName: m.league,
          crestUrl: m.homeCrest, stadium: m.venue || '', stadiumCity: '', players: m.homeSquad || [],
        });
      }
      if (m.away) {
        upsertClub({
          teamId: m.awayId, teamName: m.away, leagueSlug: m.leagueSlug, leagueName: m.league,
          crestUrl: m.awayCrest, stadium: '', stadiumCity: '', players: m.awaySquad || [],
        });
      }
    });

    const allClubs = Array.from(merged.values()).sort((a, b) => {
      const pa = LEAGUE_PRIORITY[a.leagueSlug] || 88;
      const pb = LEAGUE_PRIORITY[b.leagueSlug] || 88;
      if (pa !== pb) return pa - pb;
      return String(a.teamName || '').localeCompare(String(b.teamName || ''));
    });

    const ROSTER_CHIPS = [
      { key: 'all', label: `Todos (${allClubs.length})` },
      { key: 'arg.1', label: 'Liga Prof. Arg.' },
      { key: 'arg.2', label: 'Nacional B' },
      { key: 'arg.copa', label: 'Copa Argentina' },
      { key: 'conmebol.libertadores', label: 'Libertadores' },
      { key: 'conmebol.sudamericana', label: 'Sudamericana' },
      { key: 'fifa.world', label: 'Mundial 2026' },
      { key: 'worldq', label: 'Eliminatorias' },
      { key: 'por.1', label: 'Liga Portugal' },
      { key: 'eng.1', label: 'Premier League' },
      { key: 'esp.1', label: 'LaLiga' },
      { key: 'ita.1', label: 'Serie A' },
      { key: 'ger.1', label: 'Bundesliga' },
      { key: 'fra.1', label: 'Ligue 1' },
      { key: 'ned.1', label: 'Eredivisie' },
      { key: 'bel.1', label: 'Bélgica' },
      { key: 'tur.1', label: 'Turquía' },
      { key: 'sco.1', label: 'Escocia' },
      { key: 'gre.1', label: 'Grecia' },
      { key: 'sui.1', label: 'Suiza' },
      { key: 'aut.1', label: 'Austria' },
      { key: 'den.1', label: 'Dinamarca' },
      { key: 'nor.1', label: 'Noruega' },
      { key: 'swe.1', label: 'Suecia' },
      { key: 'rou.1', label: 'Rumania' },
      { key: 'euro2', label: '2ª Div. Europa' },
      { key: 'bra.1', label: 'Brasileirão A' },
      { key: 'bra.2', label: 'Brasileirão B' },
      { key: 'mex.1', label: 'Liga MX' },
      { key: 'col.1', label: 'Colombia' },
      { key: 'uru.1', label: 'Uruguay' },
      { key: 'chi.1', label: 'Chile' },
      { key: 'par.1', label: 'Paraguay' },
      { key: 'ecu.1', label: 'Ecuador' },
      { key: 'per.1', label: 'Perú' },
      { key: 'bol.1', label: 'Bolivia' },
      { key: 'ven.1', label: 'Venezuela' },
      { key: 'crc.1', label: 'Costa Rica' },
      { key: 'concacaf.champions', label: 'Concacaf Champ.' },
      { key: 'usa.1', label: 'MLS EE.UU.' },
      { key: 'cups', label: 'Copas UEFA' },
      { key: 'nat', label: 'Selecciones' },
    ];

    const matchesRosterChip = (t, key) => {
      if (key === 'all') return true;
      const slugs = Array.isArray(t.leagueSlugs) && t.leagueSlugs.length
        ? t.leagueSlugs
        : (t.leagueSlug ? [t.leagueSlug] : []);
      if (key === 'worldq') return slugs.some((s) => /^fifa\.worldq\./.test(s));
      if (key === 'euro2') return slugs.some((s) => /^(eng|esp|ita|ger|fra)\.2$/.test(s));
      if (key === 'cups') return slugs.some((s) => /^uefa\.(champions|europa|europa\.conf|wchampions|super_cup)/.test(s));
      if (key === 'nat') return slugs.some((s) => /^(fifa\.(?!cwc)|concacaf\.(?!champions)|caf\.)|uefa\.(nations|euro)|conmebol\.america/.test(s));
      return slugs.includes(key);
    };

    const chipsBox = document.getElementById('roster-league-chips');
    if (chipsBox) {
      chipsBox.innerHTML = ROSTER_CHIPS.map((c) => {
        const cnt = c.key === 'all' ? allClubs.length : allClubs.filter((t) => matchesRosterChip(t, c.key)).length;
        const lbl = c.key === 'all' ? c.label : `${c.label} (${cnt})`;
        const cls = state.selectedRosterLeague === c.key ? 'league-tab active' : 'league-tab';
        return `<button class="${cls}" data-rleague="${escHtml(c.key)}" type="button">${escHtml(lbl)}</button>`;
      }).join('');
      chipsBox.querySelectorAll('button').forEach((b) => {
        b.onclick = () => {
          state.selectedRosterLeague = b.getAttribute('data-rleague');
          state.rosterShowAll = false;
          renderRosters();
        };
      });
    }

    const filtered = allClubs.filter((t) => {
      if (!matchesRosterChip(t, state.selectedRosterLeague)) return false;
      if (!q) return true;
      const inName = (t.teamName || '').toLowerCase().includes(q) || (t.leagueName || '').toLowerCase().includes(q) || (t.stadium || '').toLowerCase().includes(q);
      const inPlayers = (t.players || []).some((p) => (p.name || '').toLowerCase().includes(q));
      return inName || inPlayers;
    });

    const limit = (state.rosterShowAll || state.selectedRosterLeague !== 'all' || q.length > 0) ? filtered.length : 60;
    const arr = filtered.slice(0, limit);
    const rSum = document.getElementById('roster-summary');
    if (rSum) {
      rSum.textContent = `Mostrando ${arr.length} de ${filtered.length} clubes oficiales`;
    }

    const cardsHtml = arr.map((t, idx) => {
      const stadiumTxt = t.stadium
        ? escHtml(t.stadium) + (t.stadiumCity ? ` · ${escHtml(t.stadiumCity)}` : '')
        : 'Estadio por confirmar';
      return `
        <article class="match-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
            <div style="display:flex;align-items:center;gap:12px;min-width:0;">
              <div class="crest-disc">${crestImgTag(t.crestUrl, t.teamName)}</div>
              <div style="min-width:0;">
                <div style="font-size:0.74rem;font-weight:700;color:var(--cobalt);">${escHtml((t.leagueNames && t.leagueNames.length > 1) ? t.leagueNames.slice(0, 2).join(' · ') : (t.leagueName || t.leagueSlug || ''))}</div>
                <div style="font-size:1rem;font-weight:700;overflow-wrap:break-word;line-height:1.25;">${escHtml(t.teamName)}</div>
                <div style="font-size:0.76rem;color:var(--muted);">${stadiumTxt}</div>
              </div>
            </div>
            <span class="mono" style="font-size:0.76rem;color:var(--win);font-weight:700;flex-shrink:0;">${t.players ? t.players.length : 0} jug.</span>
          </div>

          ${t.players && t.players.length
            ? `<div style="font-size:0.77rem;color:var(--text-soft);line-height:1.48;">${t.players.slice(0, 8).map((p) => `${escHtml(p.name)} (${escHtml(p.position)}${p.totalShots ? ` · ${p.totalShots} rem` : ''})`).join(' · ')}</div>`
            : '<div style="font-size:0.77rem;color:var(--muted);">Tocá Sincronizar para cargar el plantel en vivo.</div>'}

          <div class="card-actions">
            <button class="btn" data-open-club="${idx}" type="button">Ver Plantel</button>
            <button class="btn btn-primary" data-refresh-team="${escHtml(t.teamId)}" data-refresh-slug="${escHtml(t.leagueSlug)}" data-refresh-name="${escHtml(t.teamName)}" type="button">Sincronizar</button>
          </div>
        </article>`;
    }).join('');

    const moreBtnHtml = filtered.length > arr.length
      ? `<div class="panel-card" style="grid-column:1/-1;text-align:center;"><button id="show-all-clubs-btn" class="btn btn-primary" type="button">Ver todos los ${filtered.length} clubes</button></div>`
      : '';

    box.innerHTML = cardsHtml + moreBtnHtml;

    const showAllBtn = document.getElementById('show-all-clubs-btn');
    if (showAllBtn) {
      showAllBtn.onclick = () => {
        state.rosterShowAll = true;
        renderRosters();
      };
    }

    box.querySelectorAll('[data-open-club]').forEach((btn) => {
      btn.onclick = () => {
        const i = parseInt(btn.getAttribute('data-open-club'), 10);
        if (!isNaN(i) && arr[i]) openClubModal(arr[i]);
      };
    });

    box.querySelectorAll('[data-refresh-team]').forEach((btn) => {
      btn.onclick = async () => {
        const tid = btn.getAttribute('data-refresh-team');
        const slug = btn.getAttribute('data-refresh-slug');
        const tname = btn.getAttribute('data-refresh-name');
        if (!tid || !slug) return;
        btn.textContent = 'Sincronizando...';
        try {
          const pl = await fetchFullRosterWithStats(slug, tid);
          if (pl.length > 0) {
            pl.sort((a, b) => (b.shotsOnTarget - a.shotsOnTarget) || (b.totalShots - a.totalShots));
            const existing = state.rosters.find((x) => String(x.teamId) === String(tid) || x.teamName === tname);
            if (existing) existing.players = pl;
            else state.rosters.unshift({ teamId: tid, teamName: tname, leagueSlug: slug, crestUrl: '', stadium: '', stadiumCity: '', players: pl });
            renderRosters();
          } else {
            btn.textContent = 'Sin datos';
          }
        } catch {
          btn.textContent = 'Error';
        }
      };
    });
  }

  function renderHistory() {
    const calPanel = document.getElementById('calibration-panel');
    if (calPanel) {
      const cal = state.calibration;
      const byLg = new Map();
      state.matches.filter((m) => m.status === 'finished' && (m.pickOutcome === 'hit' || m.pickOutcome === 'miss')).forEach((m) => {
        const k = m.league || m.leagueSlug || 'Otras';
        if (!byLg.has(k)) byLg.set(k, { league: k, hits: 0, total: 0 });
        const row = byLg.get(k);
        row.total++;
        if (m.pickOutcome === 'hit') row.hits++;
      });
      const lgRows = Array.from(byLg.values()).sort((a, b) => b.total - a.total).slice(0, 10);
      calPanel.innerHTML = cal ? `
        <div style="display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
          <h2 style="font-family:var(--font-display);font-size:1.18rem;font-weight:800;">Calibración del Modelo (${escHtml(cal.model || 'Dixon-Coles + Elo + SGD v7.6')})</h2>
          <span class="mono" style="font-size:0.74rem;color:var(--muted);">${escHtml(cal.methodology || 'Walk-forward cronológico')}</span>
        </div>
        <div class="cal-grid">
          <div class="strip-stat"><span class="strip-val is-win">${cal.recent450 ? cal.recent450.accBestPick : (cal.accBestPick || cal.accDoubleChance)}%</span><span class="strip-lbl">Mejor Pick (${cal.recent450 ? 'últ. ' + cal.recent450.sampleSize : cal.sampleSize} pj)</span></div>
          <div class="strip-stat"><span class="strip-val is-win">${cal.accDoubleChance}%</span><span class="strip-lbl">Doble Oportunidad</span></div>
          <div class="strip-stat"><span class="strip-val is-cobalt">${cal.acc1x2}%</span><span class="strip-lbl">Acierto 1X2</span></div>
          <div class="strip-stat"><span class="strip-val">${cal.accBtts}%</span><span class="strip-lbl">Ambos Anotan</span></div>
          <div class="strip-stat"><span class="strip-val">${cal.logLoss}</span><span class="strip-lbl">Log-Loss (v5.3: 1.1203)</span></div>
          <div class="strip-stat"><span class="strip-val">${cal.brier1x2}</span><span class="strip-lbl">Brier 1X2 (v5.3: 0.6727)</span></div>
        </div>
        ${cal.confidenceBuckets ? `
          <div style="overflow-x:auto;margin-bottom:14px;">
            <table class="cal-table">
              <thead><tr><th>Tramo de Confianza (DC)</th><th class="num">Partidos</th><th class="num">Aciertos</th><th class="num">Efectividad Real</th></tr></thead>
              <tbody>
                <tr><td>Alta (78%+)</td><td class="num">${cal.confidenceBuckets.alta.total}</td><td class="num">${cal.confidenceBuckets.alta.hits}</td><td class="num" style="color:var(--win);font-weight:700;">${cal.confidenceBuckets.alta.rate}%</td></tr>
                <tr><td>Media (70–77%)</td><td class="num">${cal.confidenceBuckets.media.total}</td><td class="num">${cal.confidenceBuckets.media.hits}</td><td class="num" style="font-weight:700;">${cal.confidenceBuckets.media.rate}%</td></tr>
                <tr><td>Ajustada (&lt;70%)</td><td class="num">${cal.confidenceBuckets.ajustada.total}</td><td class="num">${cal.confidenceBuckets.ajustada.hits}</td><td class="num">${cal.confidenceBuckets.ajustada.rate}%</td></tr>
              </tbody>
            </table>
          </div>` : ''}
        ${cal.propCalibration ? `
          <div style="overflow-x:auto;margin-bottom:14px;">
            <table class="cal-table">
              <thead><tr><th>Mercado Prop (EB vs v7.0)</th><th class="num">Partidos</th><th class="num">Error v7.0</th><th class="num">Error v7.5</th><th class="num">Mejora</th></tr></thead>
              <tbody>
                <tr><td>Córners (MAE)</td><td class="num">${cal.propCalibration.corners.sampleSize}</td><td class="num">${cal.propCalibration.corners.oldMae}</td><td class="num" style="color:var(--win);font-weight:700;">${cal.propCalibration.corners.newMae}</td><td class="num" style="color:var(--win);font-weight:700;">−${cal.propCalibration.corners.maeGainPct}%</td></tr>
                <tr><td>Tarjetas (MAE)</td><td class="num">${cal.propCalibration.cards.sampleSize}</td><td class="num">${cal.propCalibration.cards.oldMae}</td><td class="num" style="color:var(--win);font-weight:700;">${cal.propCalibration.cards.newMae}</td><td class="num" style="color:var(--win);font-weight:700;">−${cal.propCalibration.cards.maeGainPct}%</td></tr>
                <tr><td>Remates al Arco (MAE)</td><td class="num">${cal.propCalibration.sot.sampleSize}</td><td class="num">${cal.propCalibration.sot.oldMae}</td><td class="num" style="color:var(--win);font-weight:700;">${cal.propCalibration.sot.newMae}</td><td class="num" style="color:var(--win);font-weight:700;">−${cal.propCalibration.sot.maeGainPct}%</td></tr>
              </tbody>
            </table>
          </div>` : ''}
        ${cal.baselineComparison ? `
          <div style="font-size:0.76rem;color:var(--muted);margin-bottom:10px;">
            Evolución sin fuga de datos: Log-Loss <strong class="mono">${cal.baselineComparison.v53LogLoss}</strong> (v5.3) → <strong class="mono">${cal.baselineComparison.v60LogLoss}</strong> (v6.0) → <strong class="mono" style="color:var(--win);">${cal.baselineComparison.v65LogLoss}</strong> (v6.5) · v7.5: <strong class="mono" style="color:var(--win);">${cal.baselineComparison.v75LogLoss || cal.logLoss}</strong> · 1X2 <strong class="mono">${cal.baselineComparison.v60Acc1x2}% → ${cal.acc1x2}%</strong> · DC <strong class="mono">${cal.baselineComparison.v60AccDC}% → ${cal.accDoubleChance}%</strong> · Mejor Pick <strong class="mono">${cal.baselineComparison.v60AccBest}% → ${cal.accBestPick}%</strong>.
          </div>` : ''}
        <div style="font-size:0.76rem;color:var(--muted);margin-bottom:14px;">
          Evaluado sobre <strong class="mono">${cal.sampleSize}</strong> partidos reales · Media goles local <strong class="mono">${cal.avgHomeGoals}</strong> / visitante <strong class="mono">${cal.avgAwayGoals}</strong>.
        </div>
        ${lgRows.length ? `
          <div style="overflow-x:auto;">
            <table class="cal-table">
              <thead><tr><th>Liga (Jornada reciente)</th><th class="num">Partidos</th><th class="num">Aciertos</th><th class="num">Efectividad</th></tr></thead>
              <tbody>
                ${lgRows.map((r) => `<tr><td>${escHtml(r.league)}</td><td class="num">${r.total}</td><td class="num">${r.hits}</td><td class="num" style="color:${r.hits / r.total >= 0.7 ? 'var(--win)' : 'var(--text)'};font-weight:700;">${Math.round(r.hits / r.total * 100)}%</td></tr>`).join('')}
              </tbody>
            </table>
          </div>` : ''}` : `<p style="font-size:0.86rem;color:var(--muted);">La calibración walk-forward aparecerá en la próxima sincronización del motor.</p>`;
    }
    const statsBox = document.getElementById('db-stats-grid');
    const histList = document.getElementById('history-matches-list');
    const s = state.dbStats || { teamsInXgCache: 885, seasonHistoryRows: 1672, liveMatchesLogged: 0, teamRostersCached: 532 };
    if (statsBox) {
      statsBox.innerHTML = `
        <div class="kpi-card"><div class="kpi-val">${escHtml(s.teamsInXgCache)}</div><div class="kpi-lbl">Equipos en BD (xG / xGA)</div></div>
        <div class="kpi-card"><div class="kpi-val">${escHtml(s.seasonHistoryRows)}</div><div class="kpi-lbl">Registros Históricos</div></div>
        <div class="kpi-card"><div class="kpi-val">${escHtml(s.liveMatchesLogged)}</div><div class="kpi-lbl">Partidos Reales Sumados</div></div>
        <div class="kpi-card"><div class="kpi-val">${escHtml(s.teamRostersCached)}</div><div class="kpi-lbl">Planteles Actualizados</div></div>`;
    }
    if (histList) {
      if (state.historyLog.length === 0) {
        histList.innerHTML = '<div class="panel-card" style="grid-column:1/-1;"><p style="font-size:0.86rem;color:var(--muted);">La base histórica crece automáticamente con cada partido finalizado.</p></div>';
      } else {
        histList.innerHTML = state.historyLog.map((h) => `
          <article class="match-card" style="padding:16px 18px;">
            <div class="match-meta-row">
              <span class="match-league">${escHtml(h.league)}</span>
              <span class="mono">${escHtml(h.date)}</span>
            </div>
            <div style="font-size:0.96rem;font-weight:700;">${escHtml(h.home)} <span class="mono" style="color:var(--cobalt);margin:0 6px;">${escHtml(h.score)}</span> ${escHtml(h.away)}</div>
          </article>`).join('');
      }
    }
  }

  function renderAll() {
    renderChips();
    renderMatches();
    renderParlay();
    if (state.activeTab === 'standings') renderStandings();
    if (state.activeTab === 'rosters') renderRosters();
    if (state.activeTab === 'history') renderHistory();
  }

  function setDrawerOpen(open) {
    state.drawerOpen = Boolean(open);
    const drawer = document.getElementById('nav-drawer');
    const backdrop = document.getElementById('drawer-backdrop');
    const hBtn = document.getElementById('hamburger-btn');
    if (drawer) drawer.classList.toggle('open', state.drawerOpen);
    if (backdrop) backdrop.classList.toggle('open', state.drawerOpen);
    if (hBtn) hBtn.setAttribute('aria-expanded', state.drawerOpen ? 'true' : 'false');
  }

  function switchTab(tab) {
    state.activeTab = tab;
    ['matches', 'parlay', 'standings', 'rosters', 'history'].forEach((id) => {
      const sec = document.getElementById('tab-' + id);
      if (sec) sec.classList.toggle('hidden', id !== tab);
    });
    document.querySelectorAll('.desk-nav-link, .mob-tab').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-tab') === tab);
    });
    document.querySelectorAll('[data-drawer-tab]').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-drawer-tab') === tab);
    });
    setDrawerOpen(false);
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function setupNavigation() {
    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.onclick = () => switchTab(btn.getAttribute('data-tab'));
    });
    document.querySelectorAll('[data-drawer-tab]').forEach((btn) => {
      btn.onclick = () => switchTab(btn.getAttribute('data-drawer-tab'));
    });
    document.querySelectorAll('[data-jump-league]').forEach((btn) => {
      btn.onclick = () => {
        state.selectedLeague = btn.getAttribute('data-jump-league');
        state.selectedStatus = 'all';
        switchTab('matches');
      };
    });
    document.querySelectorAll('[data-nav]').forEach((el) => {
      el.onclick = (e) => {
        e.preventDefault();
        switchTab(el.getAttribute('data-nav'));
      };
    });

    const hBtn = document.getElementById('hamburger-btn');
    const cBtn = document.getElementById('drawer-close-btn');
    const backdrop = document.getElementById('drawer-backdrop');
    if (hBtn) hBtn.onclick = () => setDrawerOpen(!state.drawerOpen);
    if (cBtn) cBtn.onclick = () => setDrawerOpen(false);
    if (backdrop) backdrop.onclick = () => setDrawerOpen(false);

    const themeBtn = document.getElementById('theme-toggle-btn');
    if (themeBtn) {
      themeBtn.onclick = () => {
        const isCarbon = document.documentElement.classList.toggle('carbon');
        try { localStorage.setItem('campo90_theme', isCarbon ? 'carbon' : 'light'); } catch {}
        const metaTheme = document.querySelector('meta[name="theme-color"]');
        if (metaTheme) metaTheme.setAttribute('content', isCarbon ? '#0C0D10' : '#111318');
      };
    }

    const closeBtn = document.getElementById('close-modal-btn');
    const modal = document.getElementById('match-modal');
    if (closeBtn && modal) {
      closeBtn.onclick = () => modal.classList.remove('open');
      modal.onclick = (e) => { if (e.target === modal) modal.classList.remove('open'); };
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (modal && modal.classList.contains('open')) modal.classList.remove('open');
        else if (state.drawerOpen) setDrawerOpen(false);
      }
    });

    const refBtn = document.getElementById('refresh-live-btn');
    if (refBtn) refBtn.onclick = () => {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.getRegistrations()
          .then((regs) => regs.forEach((r) => r.update().catch(() => {})))
          .catch(() => {});
      }
      void refreshFromEspnLive(true);
    };

    const setPresetActive = (activeId) => {
      ['preset-safe-btn', 'preset-balanced-btn', 'preset-goals-btn', 'preset-props-btn'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.classList.toggle('active', id === activeId);
      });
    };
    const autoBtn = document.getElementById('auto-parlay-btn');
    if (autoBtn) autoBtn.onclick = () => { setPresetActive('preset-safe-btn'); autoBuildParlay('safe'); };
    const pSafe = document.getElementById('preset-safe-btn');
    if (pSafe) pSafe.onclick = () => { setPresetActive('preset-safe-btn'); autoBuildParlay('safe'); };
    const pBal = document.getElementById('preset-balanced-btn');
    if (pBal) pBal.onclick = () => { setPresetActive('preset-balanced-btn'); autoBuildParlay('balanced'); };
    const pGoals = document.getElementById('preset-goals-btn');
    if (pGoals) pGoals.onclick = () => { setPresetActive('preset-goals-btn'); autoBuildParlay('goals'); };
    const pProps = document.getElementById('preset-props-btn');
    if (pProps) pProps.onclick = () => { setPresetActive('preset-props-btn'); autoBuildParlay('props'); };
    const pClr = document.getElementById('clear-parlay-btn');
    if (pClr) pClr.onclick = () => { state.parlayLegs = []; renderAll(); };

    const bankEl = document.getElementById('bankroll-input');
    if (bankEl) bankEl.oninput = renderParlay;

    const rSearch = document.getElementById('roster-search');
    if (rSearch) rSearch.oninput = renderRosters;

    const mSearch = document.getElementById('match-search');
    if (mSearch) {
      mSearch.oninput = () => {
        state.searchQuery = mSearch.value || '';
        renderMatches();
      };
    }
    const grpBtn = document.getElementById('group-mode-btn');
    if (grpBtn) {
      grpBtn.onclick = () => {
        state.groupMode = state.groupMode === 'date' ? 'league' : 'date';
        grpBtn.textContent = state.groupMode === 'date' ? 'Orden: Por Fecha' : 'Orden: Por Liga';
        grpBtn.classList.toggle('active', true);
        renderMatches();
      };
    }
    const altaBtn = document.getElementById('filter-alta-btn');
    if (altaBtn) {
      altaBtn.onclick = () => {
        state.onlyAlta = !state.onlyAlta;
        altaBtn.classList.toggle('active', state.onlyAlta);
        renderMatches();
      };
    }
    const evBtn = document.getElementById('filter-ev-btn');
    if (evBtn) {
      evBtn.onclick = () => {
        state.onlyEv = !state.onlyEv;
        evBtn.classList.toggle('active-win', state.onlyEv);
        renderMatches();
      };
    }

    const saveTokensBtn = document.getElementById('save-tokens-btn');
    const bzzEl = document.getElementById('token-bzzoiro');
    const fdEl = document.getElementById('token-fd');
    try {
      if (bzzEl) bzzEl.value = localStorage.getItem('fip_bzzoiro_token') || '';
      if (fdEl) fdEl.value = localStorage.getItem('fip_fd_token') || '';
    } catch {}
    if (saveTokensBtn) {
      saveTokensBtn.onclick = () => {
        try {
          if (bzzEl) localStorage.setItem('fip_bzzoiro_token', bzzEl.value.trim());
          if (fdEl) localStorage.setItem('fip_fd_token', fdEl.value.trim());
          saveTokensBtn.textContent = 'Guardado';
          setTimeout(() => { saveTokensBtn.textContent = 'Guardar'; }, 1500);
        } catch {}
      };
    }

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      state.deferredPrompt = e;
      const pBtn = document.getElementById('install-pwa-btn');
      if (pBtn) {
        pBtn.classList.remove('hidden');
        pBtn.onclick = async () => {
          if (!state.deferredPrompt) return;
          state.deferredPrompt.prompt();
          await state.deferredPrompt.userChoice;
          state.deferredPrompt = null;
          pBtn.classList.add('hidden');
        };
      }
    });

    if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
      let swReloading = false;
      const hadController = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || swReloading) return;
        swReloading = true;
        window.location.reload();
      });
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
        .then((reg) => reg.update().catch(() => {}))
        .catch(() => {});
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    setupNavigation();
    await loadCachedBackendOutputs();
    void refreshFromEspnLive();
  });
})();
