(() => {
  'use strict';

  const TARGET_LEAGUES = [
    { slug: 'arg.1', name: 'Liga Argentina', group: 'arg' },
    { slug: 'arg.2', name: 'Primera Nacional', group: 'arg' },
    { slug: 'arg.copa', name: 'Copa Argentina', group: 'arg' },
    { slug: 'arg.supercopa', name: 'Supercopa Arg.', group: 'arg' },
    { slug: 'bra.1', name: 'Brasileirão A', group: 'bra' },
    { slug: 'bra.2', name: 'Brasileirão B', group: 'bra' },
    { slug: 'usa.1', name: 'MLS (EE.UU.)', group: 'mls' },
    { slug: 'uefa.champions', name: 'Champions UEFA', group: 'uefa' },
    { slug: 'uefa.europa', name: 'Europa League', group: 'uefa' },
    { slug: 'uefa.europa.conf', name: 'Conference League', group: 'uefa' },
    { slug: 'uefa.nations', name: 'UEFA Nations League', group: 'uefa_nat' },
    { slug: 'uefa.euro', name: 'UEFA Eurocopa', group: 'uefa_nat' },
    { slug: 'uefa.euroq', name: 'Elim. Euro UEFA', group: 'uefa_nat' },
    { slug: 'uefa.super_cup', name: 'UEFA Super Cup', group: 'uefa' },
    { slug: 'uefa.wchampions', name: 'UEFA Champions Fem.', group: 'uefa' },
    { slug: 'fifa.friendly', name: 'Amistosos FIFA', group: 'nat' },
    { slug: 'fifa.world', name: 'Mundial FIFA', group: 'nat' },
    { slug: 'fifa.worldq.conmebol', name: 'Elim. CONMEBOL', group: 'nat' },
    { slug: 'fifa.worldq.uefa', name: 'Elim. Mundial UEFA', group: 'uefa_nat' },
    { slug: 'fifa.worldq.concacaf', name: 'Elim. Concacaf', group: 'nat' },
    { slug: 'fifa.worldq.afc', name: 'Elim. Asia AFC', group: 'nat' },
    { slug: 'fifa.worldq.caf', name: 'Elim. África CAF', group: 'nat' },
    { slug: 'fifa.worldq.ofc', name: 'Elim. Oceanía OFC', group: 'nat' },
    { slug: 'conmebol.america', name: 'Copa América', group: 'nat' },
    { slug: 'concacaf.nations.league', name: 'Concacaf Nations', group: 'nat' },
    { slug: 'concacaf.gold', name: 'Concacaf Gold Cup', group: 'nat' },
    { slug: 'caf.nations', name: 'Copa Africana', group: 'nat' },
    { slug: 'conmebol.libertadores', name: 'Libertadores', group: 'conmebol' },
    { slug: 'conmebol.sudamericana', name: 'Sudamericana', group: 'conmebol' },
    { slug: 'conmebol.recopa', name: 'Recopa CONMEBOL', group: 'conmebol' },
    { slug: 'esp.1', name: 'LaLiga', group: 'euro_dom' },
    { slug: 'ita.1', name: 'Serie A', group: 'euro_dom' },
    { slug: 'ger.1', name: 'Bundesliga', group: 'euro_dom' },
    { slug: 'ned.1', name: 'Eredivisie', group: 'euro_dom' },
    { slug: 'fra.1', name: 'Ligue 1', group: 'euro_dom' },
    { slug: 'eng.1', name: 'Premier League', group: 'euro_dom' },
  ];

  const STANDINGS_LEAGUES = [
    { slug: 'usa.1', label: 'MLS (EE.UU.)' },
    { slug: 'arg.1', label: 'Liga Argentina' },
    { slug: 'eng.1', label: 'Premier League' },
    { slug: 'esp.1', label: 'LaLiga' },
    { slug: 'ita.1', label: 'Serie A' },
    { slug: 'ger.1', label: 'Bundesliga' },
    { slug: 'fra.1', label: 'Ligue 1' },
    { slug: 'bra.1', label: 'Brasileirão A' },
    { slug: 'uefa.champions', label: 'Champions League' },
  ];

  const GROUP_BY_SLUG = new Map(TARGET_LEAGUES.map((l) => [l.slug, l.group]));

  const state = {
    activeTab: 'matches',
    selectedLeague: 'all',
    selectedStatus: 'all',
    selectedRosterLeague: 'all',
    selectedStandingsLeague: 'usa.1',
    rosterShowAll: false,
    matches: [],
    rosters: [],
    historyLog: [],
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

  function crestImgTag(url, alt, cls = '') {
    const safeUrl = url && String(url).trim() ? escHtml(url) : './icons/icon.svg?v=4.0';
    return `<img src="${safeUrl}" alt="${escHtml(alt)}" class="${cls}" loading="lazy" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='./icons/icon.svg?v=4.0';" />`;
  }

  function normName(s) {
    return String(s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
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

  function getStatusCounts(list) {
    let live = 0, scheduled = 0, finished = 0;
    (list || []).forEach((m) => {
      if (m.status === 'live') live++;
      else if (m.status === 'scheduled') scheduled++;
      else finished++;
    });
    return { live, scheduled, finished, total: live + scheduled + finished };
  }

  function updateAccurateStatusHeader() {
    const c = getStatusCounts(state.matches);
    setStatus(`${c.live} en vivo · ${c.scheduled} próximos · ${c.finished} fin.`);
    const kLive = document.getElementById('kpi-live');
    const kSched = document.getElementById('kpi-sched');
    const kFin = document.getElementById('kpi-fin');
    if (kLive) kLive.textContent = String(c.live);
    if (kSched) kSched.textContent = String(c.scheduled);
    if (kFin) kFin.textContent = String(c.finished);

    const dMatches = document.getElementById('drawer-count-matches');
    const dRosters = document.getElementById('drawer-count-rosters');
    const dMls = document.getElementById('drawer-mls-count');
    const dArg = document.getElementById('drawer-arg-count');
    const dUefa = document.getElementById('drawer-uefa-count');
    const dNat = document.getElementById('drawer-nat-count');
    const dBra = document.getElementById('drawer-bra-count');
    const dEuro = document.getElementById('drawer-euro-count');

    if (dMatches) dMatches.textContent = String(c.total);
    if (dRosters) dRosters.textContent = String(state.rosters.length || '--');
    if (dMls) dMls.textContent = String(state.matches.filter((m) => matchesLeagueFilter(m, 'group:mls')).length);
    if (dArg) dArg.textContent = String(state.matches.filter((m) => matchesLeagueFilter(m, 'group:arg')).length);
    if (dUefa) dUefa.textContent = String(state.matches.filter((m) => matchesLeagueFilter(m, 'group:uefa')).length);
    if (dNat) dNat.textContent = String(state.matches.filter((m) => matchesLeagueFilter(m, 'group:nat')).length);
    if (dBra) dBra.textContent = String(state.matches.filter((m) => matchesLeagueFilter(m, 'group:bra')).length);
    if (dEuro) dEuro.textContent = String(state.matches.filter((m) => matchesLeagueFilter(m, 'group:euro_dom')).length);
  }

  function matchesLeagueFilter(m, filterKey) {
    if (!filterKey || filterKey === 'all') return true;
    const grp = m.leagueGroup || GROUP_BY_SLUG.get(m.leagueSlug) || 'other';
    if (filterKey === 'group:mls') return grp === 'mls' || m.leagueSlug === 'usa.1';
    if (filterKey === 'group:nat') return grp === 'nat' || grp === 'uefa_nat';
    if (filterKey === 'group:uefa') return grp === 'uefa' || grp === 'uefa_nat';
    if (filterKey === 'group:arg') return grp === 'arg';
    if (filterKey === 'group:bra') return grp === 'bra';
    if (filterKey === 'group:euro_dom') return grp === 'euro_dom';
    return m.leagueSlug === filterKey;
  }

  function updateHeroForContext() {
    const img = document.getElementById('hero-banner-img');
    const eye = document.getElementById('hero-eyebrow');
    const title = document.getElementById('hero-title');
    const desc = document.getElementById('hero-desc');
    const cta = document.getElementById('hero-standings-btn');
    if (!img || !eye || !title || !desc) return;

    if (state.selectedLeague === 'group:mls' || state.selectedLeague === 'usa.1') {
      img.src = './assets/banner_mls.jpg?v=4.0';
      eye.textContent = 'Major League Soccer · Estados Unidos';
      title.textContent = 'MLS · Partidos, Playoffs y Conferencias';
      desc.textContent = 'Seguimiento integral de la MLS: cruces en vivo, calendario de clubes, rematadores al arco, estadios y tablas Este y Oeste.';
      if (cta) { cta.textContent = 'Ver Tabla MLS'; cta.dataset.jumpStanding = 'usa.1'; }
    } else if (state.selectedLeague === 'group:uefa' || state.selectedLeague === 'group:nat') {
      img.src = './assets/banner_tunnel.jpg?v=4.0';
      eye.textContent = state.selectedLeague === 'group:uefa' ? 'Competiciones UEFA' : 'Selecciones FIFA';
      title.textContent = state.selectedLeague === 'group:uefa' ? 'Noches Europeas · Champions y Copas' : 'Fútbol Internacional de Selecciones';
      desc.textContent = 'Modelos Poisson xG, alineaciones confirmadas, mercados 1X2, córners, tarjetas y mejores rematadores por encuentro.';
      if (cta) { cta.textContent = 'Ver Posiciones'; cta.dataset.jumpStanding = state.selectedLeague === 'group:uefa' ? 'uefa.champions' : 'arg.1'; }
    } else if (state.selectedLeague === 'group:arg' || state.selectedLeague === 'arg.1' || state.selectedLeague === 'arg.2') {
      img.src = './assets/hero_stadium.jpg?v=4.0';
      eye.textContent = 'Fútbol Argentino · LPF y Nacional B';
      title.textContent = 'Liga Profesional, Primera Nacional y Copas';
      desc.textContent = 'Partidos en hora argentina (ART), análisis estadístico de localía, promedios de remates y planteles actualizados.';
      if (cta) { cta.textContent = 'Ver Tabla LPF'; cta.dataset.jumpStanding = 'arg.1'; }
    } else {
      img.src = './assets/hero_stadium.jpg?v=4.0';
      eye.textContent = 'Jornada Global';
      title.textContent = 'Centro Táctico y Mercados en Vivo';
      desc.textContent = 'Modelos Poisson xG, rematadores al arco, MLS completa, Liga Argentina, UEFA y ligas europeas en tiempo real.';
      if (cta) { cta.textContent = 'Ver Tabla MLS'; cta.dataset.jumpStanding = 'usa.1'; }
    }
  }

  function buildEventObject(lg, ev, prev) {
    const eid = String(ev.id || '');
    const comp = (ev.competitions && ev.competitions[0]) || {};
    const comps = comp.competitors || [];
    const hc = comps.find((c) => c.homeAway === 'home') || comps[0];
    const ac = comps.find((c) => c.homeAway === 'away') || comps[1];
    if (!eid || !hc || !ac) return null;

    const stType = ((ev.status && ev.status.type) || (comp.status && comp.status.type) || {});
    const rawState = String(stType.state || 'pre').toLowerCase();
    const completed = Boolean(stType.completed);
    const status = rawState === 'post' || completed ? 'finished' : rawState === 'in' ? 'live' : 'scheduled';

    const hScore = hc.score != null ? (typeof hc.score === 'object' ? (hc.score.displayValue || hc.score.value || '0') : hc.score) : (prev ? prev.homeScore : '0');
    const aScore = ac.score != null ? (typeof ac.score === 'object' ? (ac.score.displayValue || ac.score.value || '0') : ac.score) : (prev ? prev.awayScore : '0');

    if (prev) {
      return Object.assign({}, prev, {
        leagueSlug: lg.slug,
        league: lg.name,
        leagueGroup: lg.group,
        status,
        statusText: stType.shortDetail || stType.detail || prev.statusText || status,
        homeScore: String(hScore != null ? hScore : '0'),
        awayScore: String(aScore != null ? aScore : '0'),
        date: formatArgDate(ev.date || prev.dateUtc),
        dateUtc: ev.date || prev.dateUtc,
      });
    }

    const hName = (hc.team && (hc.team.displayName || hc.team.name)) || 'Local';
    const aName = (ac.team && (ac.team.displayName || ac.team.name)) || 'Visitante';
    const mk = computeQuickMarkets(1.42, 1.15);
    const pick1X = mk.prob1X >= mk.probX2;
    const prob = pick1X ? mk.prob1X : mk.probX2;
    const odds = (0.94 / Math.max(0.2, prob)).toFixed(2);
    const hid = String((hc.team && hc.team.id) || '');
    const aid = String((ac.team && ac.team.id) || '');
    return {
      id: eid,
      leagueSlug: lg.slug,
      league: lg.name,
      leagueGroup: lg.group,
      dateUtc: ev.date || '',
      date: formatArgDate(ev.date),
      status,
      statusText: stType.shortDetail || stType.detail || status,
      venue: (comp.venue && comp.venue.fullName) || '',
      home: hName,
      away: aName,
      homeId: hid,
      awayId: aid,
      homeCrest: (hc.team && (hc.team.logo || (hc.team.logos && hc.team.logos[0] && hc.team.logos[0].href))) || (hid ? `https://a.espncdn.com/i/teamlogos/soccer/500/${hid}.png` : ''),
      awayCrest: (ac.team && (ac.team.logo || (ac.team.logos && ac.team.logos[0] && ac.team.logos[0].href))) || (aid ? `https://a.espncdn.com/i/teamlogos/soccer/500/${aid}.png` : ''),
      homeScore: String(hScore != null ? hScore : '0'),
      awayScore: String(aScore != null ? aScore : '0'),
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
      topShooter: 'Tocá Análisis Completo para ranking en vivo',
      likelyScore: mk.likelyScore,
      markets: mk,
      analysis: 'Actualizado en tiempo real desde ESPN Public Soccer API.',
    };
  }

  async function loadCachedBackendOutputs() {
    try {
      const ts = Date.now();
      const [outRes, histRes] = await Promise.all([
        fetch('./data/parlay_engine_output.json?t=' + ts, { cache: 'no-store' }),
        fetch('./data/teams_history.json?t=' + ts, { cache: 'no-store' }),
      ]);
      if (outRes.ok) {
        const out = await outRes.json();
        if (Array.isArray(out.matches)) state.matches = out.matches;
        if (out.dbStats) state.dbStats = out.dbStats;
        if (out.lastUpdated) state.lastUpdated = out.lastUpdated;
      }
      if (histRes.ok) {
        const hist = await histRes.json();
        if (Array.isArray(hist.rosters)) state.rosters = hist.rosters;
        if (Array.isArray(hist.recentLoggedMatches)) state.historyLog = hist.recentLoggedMatches;
        if (hist.dbStats) state.dbStats = hist.dbStats;
      }
      updateAccurateStatusHeader();
      renderAll();
    } catch {
      // ignore offline error, live ESPN fetch runs next
    }
  }

  async function refreshFromEspnLive() {
    setStatus('Sincronizando UEFA, MLS y ligas en vivo...');
    const btn = document.getElementById('refresh-live-btn');
    if (btn) btn.disabled = true;

    const mergedById = new Map();
    const nowMs = Date.now();
    const cutoffFutureMs = nowMs + 28 * 24 * 60 * 60 * 1000;

    // Seed with cached backend matches (preserving MLS + multi-day fixtures)
    state.matches.forEach((m) => {
      const id = String(m.id || '');
      if (!id) return;
      const pastWindow = m.leagueSlug === 'usa.1' ? 24 : 14;
      const cutoffPastMs = nowMs - pastWindow * 24 * 60 * 60 * 1000;
      const evMs = Date.parse(m.dateUtc || '');
      if (m.status === 'finished' && isFinite(evMs) && evMs < cutoffPastMs) return;
      if (m.status === 'scheduled' && isFinite(evMs) && evMs > cutoffFutureMs) return;
      mergedById.set(id, Object.assign({}, m, {
        leagueGroup: m.leagueGroup || GROUP_BY_SLUG.get(m.leagueSlug) || 'other',
      }));
    });

    await Promise.all(
      TARGET_LEAGUES.map(async (lg) => {
        try {
          const res = await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${lg.slug}/scoreboard`, { cache: 'no-store' });
          if (!res.ok) return;
          const data = await res.json();
          const events = Array.isArray(data.events) ? data.events : [];
          const pastDays = lg.slug === 'usa.1' ? 24 : 12;
          const cutoffPastMs = nowMs - pastDays * 24 * 60 * 60 * 1000;

          events.forEach((ev) => {
            const eid = String(ev.id || '');
            if (!eid) return;
            const built = buildEventObject(lg, ev, mergedById.get(eid));
            if (!built) return;
            const evMs = Date.parse(built.dateUtc || '');
            if (built.status === 'finished' && isFinite(evMs) && evMs < cutoffPastMs) return;
            if (built.status === 'scheduled' && isFinite(evMs) && evMs > cutoffFutureMs) return;
            mergedById.set(eid, built);
          });
        } catch {
          // ignore single league failure
        }
      })
    );

    // Extra MLS resilience: if backend JSON didn't supply enough MLS fixtures, fetch MLS team schedules directly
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
                  const built = buildEventObject(mlsLeague, ev, mergedById.get(eid));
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

    const weight = { live: 0, scheduled: 1, finished: 2 };
    const mergedList = Array.from(mergedById.values());
    if (mergedList.length > 0) {
      mergedList.sort((a, b) => (weight[a.status] - weight[b.status]) || String(a.dateUtc).localeCompare(String(b.dateUtc)));
      state.matches = mergedList;
      state.lastUpdated = formatArgDate(new Date().toISOString());
    }

    updateAccurateStatusHeader();
    if (btn) btn.disabled = false;
    renderAll();
  }

  function renderChips() {
    const countsBySlug = new Map();
    state.matches.forEach((m) => {
      countsBySlug.set(m.leagueSlug, (countsBySlug.get(m.leagueSlug) || 0) + 1);
    });
    const natCount = state.matches.filter((m) => matchesLeagueFilter(m, 'group:nat')).length;
    const uefaCount = state.matches.filter((m) => matchesLeagueFilter(m, 'group:uefa')).length;
    const argCount = state.matches.filter((m) => matchesLeagueFilter(m, 'group:arg')).length;
    const braCount = state.matches.filter((m) => matchesLeagueFilter(m, 'group:bra')).length;
    const mlsCount = state.matches.filter((m) => matchesLeagueFilter(m, 'group:mls')).length;

    const leagueChips = [
      { key: 'all', label: `Todas (${state.matches.length})` },
      { key: 'group:mls', label: `MLS EE.UU. (${mlsCount})` },
      { key: 'group:arg', label: `Argentina (${argCount})` },
      { key: 'group:uefa', label: `UEFA (${uefaCount})` },
      { key: 'group:nat', label: `Selecciones (${natCount})` },
      { key: 'group:bra', label: `Brasil (${braCount})` },
    ];

    TARGET_LEAGUES.forEach((lg) => {
      if (lg.slug === 'usa.1') return;
      const n = countsBySlug.get(lg.slug) || 0;
      if (n > 0 || lg.slug === state.selectedLeague || lg.slug === 'arg.2' || lg.slug === 'bra.1' || lg.slug === 'uefa.europa') {
        leagueChips.push({ key: lg.slug, label: `${lg.name} (${n})` });
      }
    });

    const lBox = document.getElementById('league-chips');
    if (lBox) {
      lBox.innerHTML = leagueChips.map((item) => {
        const cls = item.key === state.selectedLeague ? 'filter-tab active' : 'filter-tab';
        return `<button class="${cls}" data-league="${escHtml(item.key)}" type="button">${escHtml(item.label)}</button>`;
      }).join('');
      lBox.querySelectorAll('button').forEach((b) => {
        b.onclick = () => {
          state.selectedLeague = b.getAttribute('data-league');
          updateHeroForContext();
          renderChips();
          renderMatches();
        };
      });
    }

    const byLeagueList = state.matches.filter((m) => matchesLeagueFilter(m, state.selectedLeague));
    const sc = getStatusCounts(byLeagueList);
    const statuses = [
      { id: 'all', label: `Todos (${sc.total})` },
      { id: 'live', label: `En Vivo (${sc.live})` },
      { id: 'scheduled', label: `Próximos (${sc.scheduled})` },
      { id: 'finished', label: `Finalizados (${sc.finished})` },
    ];
    const sBox = document.getElementById('status-chips');
    if (sBox) {
      sBox.innerHTML = statuses.map((st) => {
        const cls = st.id === state.selectedStatus ? 'seg-btn active' : 'seg-btn';
        return `<button class="${cls}" data-status="${escHtml(st.id)}" type="button">${escHtml(st.label)}</button>`;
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

  function renderShootersCardHtml(m) {
    const ts = m.topShooters || {};
    const hLead = (ts.home && ts.home[0]) || null;
    const aLead = (ts.away && ts.away[0]) || null;
    if (!hLead && !aLead) {
      return `
        <div class="shooters-strip">
          <div class="shooters-strip-head"><span>REMATADORES DESTACADOS</span><span>Modelo 1+ al arco</span></div>
          <div class="shooter-sub">${escHtml(m.topShooter || 'Abrí Análisis Completo para ver ranking de remates')}</div>
        </div>`;
    }
    const row = (s) => {
      if (!s) return '';
      const pct = Math.round((s.prob1PlusSot || 0.35) * 100);
      const statsStr = s.appearances > 0
        ? `${s.shotsPerGame} rem/pj · ${s.sotPerGame} arco/pj`
        : `Pos. ${s.position || '-'}`;
      return `
        <div class="shooter-row">
          <div class="shooter-info">
            <div><strong>${escHtml(s.name)}</strong>${s.starter ? ' (Titular)' : ''}</div>
            <div class="shooter-sub">${escHtml(s.team)} · ${escHtml(statsStr)}</div>
          </div>
          <span class="shooter-pct">${pct}%</span>
        </div>`;
    };
    return `
      <div class="shooters-strip">
        <div class="shooters-strip-head"><span>MEJORES CHANCES DE REMATE</span><span>1+ al arco</span></div>
        ${row(hLead)}
        ${row(aLead)}
      </div>`;
  }

  function renderMatches() {
    updateHeroForContext();
    const list = document.getElementById('matches-list');
    const counter = document.getElementById('summary-counter');
    const updatedTag = document.getElementById('last-updated-tag');
    if (!list) return;

    const filtered = state.matches.filter((m) => {
      if (!matchesLeagueFilter(m, state.selectedLeague)) return false;
      if (state.selectedStatus !== 'all' && m.status !== state.selectedStatus) return false;
      return true;
    });

    const fc = getStatusCounts(filtered);
    if (counter) {
      counter.textContent = `${filtered.length} partidos (${fc.live} en vivo · ${fc.scheduled} próximos · ${fc.finished} fin.)`;
    }
    if (updatedTag) updatedTag.textContent = state.lastUpdated;

    if (filtered.length === 0) {
      list.innerHTML = `
        <div class="panel-card" style="grid-column:1/-1;text-align:center;padding:34px 20px;">
          <p style="color:var(--muted);font-size:0.94rem;margin-bottom:14px;">No hay partidos ${state.selectedStatus === 'live' ? 'en vivo en este instante ' : ''}para este filtro.</p>
          <button id="empty-reset-btn" class="btn btn-gold" type="button">Mostrar todos los partidos</button>
        </div>`;
      const rb = document.getElementById('empty-reset-btn');
      if (rb) rb.onclick = () => {
        state.selectedLeague = 'all';
        state.selectedStatus = 'all';
        renderChips();
        renderMatches();
      };
      return;
    }

    list.innerHTML = filtered.map((m) => {
      const stCls = m.status === 'live' ? 'is-live' : m.status === 'scheduled' ? 'is-scheduled' : '';
      const liveDot = m.status === 'live' ? '<span class="live-indicator" aria-hidden="true"></span>' : '';
      const inParlay = state.parlayLegs.some((l) => l.matchId === m.id);
      const probNum = Math.max(8, Math.min(96, parseInt(String(m.probability || '60').replace(/\D/g, ''), 10) || 60));

      return `
        <article class="pro-card">
          <div class="card-meta-row">
            <span class="card-league-txt">${escHtml(m.league)} · ${escHtml(m.date)}</span>
            <span class="card-status-txt ${stCls}">${liveDot}${escHtml(m.statusText || m.status)}</span>
          </div>

          <div class="scoreboard-row">
            <div class="team-col">
              <div class="crest-frame">${crestImgTag(m.homeCrest, m.home)}</div>
              <span class="team-label">${escHtml(m.home)}</span>
            </div>

            <div class="score-center">
              <div class="score-figure">${m.status === 'scheduled' ? 'VS' : `${escHtml(m.homeScore)} - ${escHtml(m.awayScore)}`}</div>
              <div class="score-est">Est. ${escHtml(m.likelyScore || '-')}</div>
            </div>

            <div class="team-col away">
              <div class="crest-frame">${crestImgTag(m.awayCrest, m.away)}</div>
              <span class="team-label">${escHtml(m.away)}</span>
            </div>
          </div>

          <div class="divider-line"></div>

          <div class="prediction-row">
            <div class="prediction-top">
              <span class="pick-name">${escHtml(m.prediction)}</span>
              <span class="pick-odds">${escHtml(m.probability)} · ${escHtml(m.odds)}</span>
            </div>
            <div class="prob-track" aria-hidden="true">
              <div class="prob-fill" style="width:${probNum}%;"></div>
            </div>
          </div>

          <div class="telemetry-grid">
            <div class="telemetry-item"><span>Goles</span><strong>${escHtml(m.goals)}</strong></div>
            <div class="telemetry-item"><span>Córners</span><strong>${escHtml(m.corners)}</strong></div>
            <div class="telemetry-item"><span>Tarjetas</span><strong>${escHtml(m.cards || '3.5+')}</strong></div>
            <div class="telemetry-item"><span>Remates</span><strong>${escHtml(m.shots)}</strong></div>
          </div>

          <div class="divider-line"></div>

          ${renderShootersCardHtml(m)}

          <p class="analysis-copy">${escHtml(m.analysis)}</p>

          <div class="card-footer-actions">
            <button class="btn" data-detail="${escHtml(m.id)}" type="button">Análisis Completo</button>
            <button class="btn ${inParlay ? 'btn-gold' : 'btn-accent'}" data-add-leg="${escHtml(m.id)}" type="button">${inParlay ? 'En Boleto' : '+ Combinada'}</button>
          </div>
        </article>`;
    }).join('');

    list.querySelectorAll('[data-add-leg]').forEach((btn) => {
      btn.onclick = () => toggleParlayLeg(btn.getAttribute('data-add-leg'));
    });
    list.querySelectorAll('[data-detail]').forEach((btn) => {
      btn.onclick = () => void openMatchDetail(btn.getAttribute('data-detail'));
    });
  }

  function toggleParlayLeg(matchId) {
    const idx = state.parlayLegs.findIndex((l) => l.matchId === matchId);
    if (idx >= 0) {
      state.parlayLegs.splice(idx, 1);
    } else {
      const m = state.matches.find((x) => x.id === matchId);
      if (!m) return;
      state.parlayLegs.push({
        matchId: m.id,
        matchLabel: `${m.home} vs ${m.away}`,
        league: m.league,
        pick: m.prediction,
        odds: parseFloat(m.odds) || 1.35,
        prob: Math.max(0.25, Math.min(0.95, (parseFloat(m.probability) || 65) / 100)),
      });
    }
    renderAll();
  }

  function renderParlay() {
    const cnt = String(state.parlayLegs.length);
    ['parlay-badge', 'parlay-badge-desk', 'drawer-count-parlay'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.textContent = cnt;
    });

    const sumBox = document.getElementById('parlay-summary');
    const listBox = document.getElementById('parlay-legs-list');
    const bankrollEl = document.getElementById('bankroll-input');
    const bankroll = Math.max(100, parseFloat(bankrollEl ? bankrollEl.value : '10000') || 10000);
    let totalOdds = 1.0;
    let jointProb = 1.0;
    state.parlayLegs.forEach((l) => {
      totalOdds *= l.odds;
      jointProb *= l.prob;
    });
    const b = Math.max(0.01, totalOdds - 1);
    const fullKelly = state.parlayLegs.length > 0 ? Math.max(0, (b * jointProb - (1 - jointProb)) / b) : 0;
    const quarterKellyPct = Math.min(0.12, fullKelly * 0.25);
    const stake = Math.round(bankroll * quarterKellyPct);

    if (sumBox) {
      sumBox.innerHTML = `
        <div class="kpi-card"><div class="kpi-val">${state.parlayLegs.length ? totalOdds.toFixed(2) : '0.00'}</div><div class="kpi-lbl">Cuota Combinada</div></div>
        <div class="kpi-card"><div class="kpi-val">${state.parlayLegs.length ? Math.round(jointProb * 100) + '%' : '0%'}</div><div class="kpi-lbl">Probabilidad Conjunta</div></div>
        <div class="kpi-card"><div class="kpi-val">${(quarterKellyPct * 100).toFixed(1)}%</div><div class="kpi-lbl">Fracción Kelly (0.25x)</div></div>
        <div class="kpi-card"><div class="kpi-val" style="color:var(--emerald);">$${stake.toLocaleString('es-AR')}</div><div class="kpi-lbl">Stake Sugerido</div></div>`;
    }

    if (listBox) {
      if (state.parlayLegs.length === 0) {
        listBox.innerHTML = `
          <div class="panel-card" style="grid-column:1/-1;">
            <p style="font-size:0.9rem;color:var(--muted);">No hay selecciones en tu boleto todavía. Tocá <strong>+ Combinada</strong> en cualquier partido o usá <strong>Auto-Armar Combinada Óptima</strong>.</p>
          </div>`;
      } else {
        listBox.innerHTML = state.parlayLegs.map((l) => `
          <div class="pro-card">
            <div class="card-meta-row">
              <span class="card-league-txt">${escHtml(l.league)}</span>
              <button class="btn" data-rm-leg="${escHtml(l.matchId)}" type="button">Quitar</button>
            </div>
            <div style="font-size:1rem;font-weight:700;">${escHtml(l.matchLabel)}</div>
            <div class="prediction-top">
              <span class="pick-name">${escHtml(l.pick)}</span>
              <span class="pick-odds">Cuota ${l.odds.toFixed(2)}</span>
            </div>
          </div>`).join('');
        listBox.querySelectorAll('[data-rm-leg]').forEach((b) => {
          b.onclick = () => toggleParlayLeg(b.getAttribute('data-rm-leg'));
        });
      }
    }
  }

  function autoBuildParlay() {
    const candidates = state.matches
      .filter((m) => m.status === 'scheduled' || m.status === 'live')
      .slice()
      .sort((a, b) => (parseFloat(b.probability) || 0) - (parseFloat(a.probability) || 0))
      .slice(0, 4);
    state.parlayLegs = candidates.map((m) => ({
      matchId: m.id,
      matchLabel: `${m.home} vs ${m.away}`,
      league: m.league,
      pick: m.prediction,
      odds: parseFloat(m.odds) || 1.35,
      prob: Math.max(0.25, Math.min(0.95, (parseFloat(m.probability) || 65) / 100)),
    }));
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
    } catch (err) {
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
        const cls = lg.slug === state.selectedStandingsLeague ? 'filter-tab active' : 'filter-tab';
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
      box.innerHTML = `<div class="panel-card" style="grid-column:1/-1;"><p style="color:var(--crimson);margin-bottom:10px;">${escHtml(state.standingsError)}</p><button id="retry-standings" class="btn btn-gold" type="button">Reintentar</button></div>`;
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
        <div class="table-card-head">
          <h2 class="table-card-title">${escHtml(g.title)}</h2>
          <span style="font-size:0.78rem;color:var(--muted);">${g.rows.length} equipos</span>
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
              ${g.rows.map((r, i) => `
                <tr>
                  <td class="tabular" style="color:${i < 4 ? 'var(--gold-bright)' : 'var(--muted)'};font-weight:700;">${r.rank <= 40 ? r.rank : i + 1}</td>
                  <td><div class="tbl-team-cell">${crestImgTag(r.logo, r.name)}<span>${escHtml(r.name)}</span></div></td>
                  <td>${escHtml(r.gp)}</td>
                  <td>${escHtml(r.w)}</td>
                  <td>${escHtml(r.d)}</td>
                  <td>${escHtml(r.l)}</td>
                  <td>${escHtml(r.gf)}:${escHtml(r.ga)}</td>
                  <td style="color:${String(r.gd).startsWith('-') ? 'var(--crimson)' : 'var(--emerald)'};">${escHtml(r.gd)}</td>
                  <td style="font-weight:800;color:var(--text);">${escHtml(r.pts)}</td>
                </tr>`).join('')}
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
    let list = await loadSlug(slug);
    const totShots = list.reduce((acc, p) => acc + (p.totalShots || 0), 0);
    if (totShots === 0 && (slug === 'arg.copa' || slug === 'arg.supercopa')) {
      const argList = await loadSlug('arg.1');
      if (argList.reduce((acc, p) => acc + (p.totalShots || 0), 0) > 0) list = argList;
    }
    return list;
  }

  async function openMatchDetail(matchId) {
    const m = state.matches.find((x) => x.id === matchId);
    if (!m) return;
    const modal = document.getElementById('match-modal');
    const title = document.getElementById('modal-title');
    const body = document.getElementById('modal-body');
    if (title) title.textContent = `${m.home} vs ${m.away}`;
    if (body) body.innerHTML = '<p style="color:var(--gold-bright);font-size:0.88rem;">Cargando alineaciones, mercados y estadísticas de remates en vivo...</p>';
    if (modal) modal.classList.add('open');

    let homePlayers = Array.isArray(m.homeSquad) ? m.homeSquad.slice() : [];
    let awayPlayers = Array.isArray(m.awaySquad) ? m.awaySquad.slice() : [];
    let homeConf = Boolean(m.lineupConfirmed);
    let awayConf = Boolean(m.lineupConfirmed);

    try {
      const [sumRes, seasonHome, seasonAway] = await Promise.all([
        fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${m.leagueSlug}/summary?event=${encodeURIComponent(m.id)}`, { cache: 'no-store' }),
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
    const mk = m.markets || computeQuickMarkets(lamH, lamA);
    const topH = (m.topShooters && m.topShooters.home && m.topShooters.home.length > 0 && homePlayers.length === (m.homeSquad || []).length)
      ? m.topShooters.home
      : computeTopShootersJS(homePlayers, m.home, lamH, homeConf, 3);
    const topA = (m.topShooters && m.topShooters.away && m.topShooters.away.length > 0 && awayPlayers.length === (m.awaySquad || []).length)
      ? m.topShooters.away
      : computeTopShootersJS(awayPlayers, m.away, lamA, awayConf, 3);

    const probBar = (lbl, val) => {
      const pct = Math.round((val || 0) * 100);
      return `
        <div style="margin-bottom:8px;">
          <div style="display:flex;justify-content:space-between;font-size:0.78rem;margin-bottom:3px;">
            <span style="color:var(--text-soft);">${escHtml(lbl)}</span>
            <span class="tabular" style="font-weight:700;color:var(--gold-bright);">${pct}%</span>
          </div>
          <div class="prob-track"><div class="prob-fill" style="width:${pct}%;"></div></div>
        </div>`;
    };

    const renderShooterList = (arr) => arr.length === 0
      ? '<p style="font-size:0.78rem;color:var(--muted);">Sin estadísticas de remates cargadas aún.</p>'
      : arr.map((s, idx) => `
          <div class="player-line">
            <div>
              <strong>#${idx + 1} ${escHtml(s.name)}</strong>${s.starter ? ' (Titular)' : ''}
              <div style="font-size:0.72rem;color:var(--muted);">${escHtml(s.position)} · ${s.shotsPerGame} rem/pj · ${s.sotPerGame} arco/pj · ${s.goals} goles</div>
            </div>
            <span class="shooter-pct">${Math.round((s.prob1PlusSot || 0.35) * 100)}%</span>
          </div>`).join('');

    const renderList = (arr) => arr.length === 0
      ? '<p style="font-size:0.78rem;color:var(--muted);">Alineación oficial pendiente de confirmación previa al partido.</p>'
      : arr.slice(0, 18).map((p) => `
          <div class="player-line">
            <span><strong>${escHtml(p.number)}</strong> ${escHtml(p.name)}${p.starter ? ' (Titular)' : ''}</span>
            <span class="tabular" style="color:var(--muted);font-size:0.74rem;">${escHtml(p.position)}${p.totalShots > 0 ? ` · ${p.totalShots} rem` : ''}</span>
          </div>`).join('');

    if (body) {
      body.innerHTML = `
        <div style="font-size:0.82rem;color:var(--gold-bright);margin-bottom:14px;">
          ${escHtml(m.league)} · ${escHtml(m.date)}${m.venue ? ` · ${escHtml(m.venue)}` : ''}
        </div>

        <div class="panel-card" style="padding:14px 16px;">
          <div style="font-weight:700;color:var(--emerald);margin-bottom:4px;">${escHtml(m.prediction)} · Cuota ${escHtml(m.odds)}</div>
          <div style="font-size:0.8rem;color:var(--muted);">${escHtml(m.analysis)}</div>
        </div>

        <div class="roster-cols" style="margin-bottom:16px;">
          <div class="panel-card" style="margin-bottom:0;padding:14px;">
            <div style="font-size:0.76rem;font-weight:700;color:var(--gold);margin-bottom:10px;">PROBABILIDADES DE RESULTADO</div>
            ${probBar(`Victoria ${m.home}`, mk.probHome)}
            ${probBar('Empate', mk.probDraw)}
            ${probBar(`Victoria ${m.away}`, mk.probAway)}
          </div>
          <div class="panel-card" style="margin-bottom:0;padding:14px;">
            <div style="font-size:0.76rem;font-weight:700;color:var(--gold);margin-bottom:10px;">MERCADOS DE GOLES</div>
            ${probBar('Más de 1.5 Goles', mk.probOver15)}
            ${probBar('Más de 2.5 Goles', mk.probOver25)}
            ${probBar('Ambos Equipos Anotan (BTTS)', mk.probBtts || 0.48)}
          </div>
        </div>

        <div style="margin-bottom:18px;">
          <h4 style="font-family:var(--font-display);font-size:1.15rem;margin-bottom:8px;">Top 3 Rematadores al Arco</h4>
          <div class="roster-cols" style="margin-top:0;">
            <div><div style="font-size:0.8rem;font-weight:700;color:var(--gold-bright);margin-bottom:4px;">${escHtml(m.home)}</div>${renderShooterList(topH)}</div>
            <div><div style="font-size:0.8rem;font-weight:700;color:var(--gold-bright);margin-bottom:4px;">${escHtml(m.away)}</div>${renderShooterList(topA)}</div>
          </div>
        </div>

        <div class="roster-cols">
          <div><h4 style="font-family:var(--font-display);font-size:1.15rem;margin-bottom:6px;">${escHtml(m.home)} (Plantel)</h4>${renderList(homePlayers)}</div>
          <div><h4 style="font-family:var(--font-display);font-size:1.15rem;margin-bottom:6px;">${escHtml(m.away)} (Plantel)</h4>${renderList(awayPlayers)}</div>
        </div>`;
    }
  }

  function openClubModal(teamObj) {
    const modal = document.getElementById('match-modal');
    const title = document.getElementById('modal-title');
    const body = document.getElementById('modal-body');
    if (!modal || !title || !body || !teamObj) return;

    title.textContent = `${teamObj.teamName} — Plantel Oficial`;
    const stadiumStr = teamObj.stadium
      ? escHtml(teamObj.stadium) + (teamObj.stadiumCity ? ` (${escHtml(teamObj.stadiumCity)})` : '')
      : 'Estadio por confirmar';
    const pls = Array.isArray(teamObj.players) ? teamObj.players : [];

    body.innerHTML = `
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:16px;">
        <div class="crest-frame" style="width:54px;height:54px;">${crestImgTag(teamObj.crestUrl, teamObj.teamName)}</div>
        <div>
          <div style="font-size:0.8rem;color:var(--gold-bright);font-weight:700;">${escHtml(teamObj.leagueName || teamObj.leagueSlug || '')}</div>
          <div style="font-size:0.88rem;color:var(--text);">Estadio: ${stadiumStr}</div>
          <div style="font-size:0.78rem;color:var(--muted);">${pls.length} jugadores en plantel</div>
        </div>
      </div>
      ${pls.length
        ? pls.map((p) => `
            <div class="player-line">
              <span><strong>#${escHtml(p.number || '-')} ${escHtml(p.name)}</strong> <span style="color:var(--muted);">(${escHtml(p.position || '-')})</span></span>
              <span class="tabular" style="color:var(--emerald);font-size:0.74rem;">
                ${p.appearances ? `${p.appearances} PJ · ` : ''}${p.totalShots ? `${p.totalShots} rem · ${p.shotsOnTarget || 0} arco · ` : ''}${p.totalGoals || 0} goles
              </span>
            </div>`).join('')
        : '<p style="font-size:0.84rem;color:var(--muted);">Sin jugadores cargados todavía. Tocá Sincronizar para traer el plantel desde ESPN.</p>'}`;
    modal.classList.add('open');
  }

  function renderRosters() {
    const box = document.getElementById('rosters-list');
    const qEl = document.getElementById('roster-search');
    const q = ((qEl && qEl.value) || '').toLowerCase().trim();
    if (!box) return;

    const merged = new Map();
    state.rosters.forEach((r) => {
      const key = String(r.teamId || normName(r.teamName));
      merged.set(key, r);
    });
    state.matches.forEach((m) => {
      const hKey = String(m.homeId || normName(m.home));
      if (m.home && !merged.has(hKey)) {
        merged.set(hKey, {
          teamId: m.homeId, teamName: m.home, leagueSlug: m.leagueSlug, leagueName: m.league,
          crestUrl: m.homeCrest, stadium: m.venue || '', stadiumCity: '', players: m.homeSquad || [],
        });
      }
      const aKey = String(m.awayId || normName(m.away));
      if (m.away && !merged.has(aKey)) {
        merged.set(aKey, {
          teamId: m.awayId, teamName: m.away, leagueSlug: m.leagueSlug, leagueName: m.league,
          crestUrl: m.awayCrest, stadium: '', stadiumCity: '', players: m.awaySquad || [],
        });
      }
    });

    const allClubs = Array.from(merged.values());
    const ROSTER_CHIPS = [
      { key: 'all', label: `Todos (${allClubs.length})` },
      { key: 'usa.1', label: 'MLS EE.UU.' },
      { key: 'arg.1', label: 'Liga Prof. Arg.' },
      { key: 'arg.2', label: 'Nacional B' },
      { key: 'esp.1', label: 'LaLiga' },
      { key: 'eng.1', label: 'Premier League' },
      { key: 'ita.1', label: 'Serie A' },
      { key: 'ger.1', label: 'Bundesliga' },
      { key: 'fra.1', label: 'Ligue 1' },
      { key: 'ned.1', label: 'Eredivisie' },
      { key: 'bra.1', label: 'Brasil A' },
      { key: 'bra.2', label: 'Brasil B' },
      { key: 'cups', label: 'Copas' },
      { key: 'nat', label: 'Selecciones' },
    ];

    const chipsBox = document.getElementById('roster-league-chips');
    if (chipsBox) {
      chipsBox.innerHTML = ROSTER_CHIPS.map((c) => {
        const cnt = c.key === 'all'
          ? allClubs.length
          : c.key === 'cups'
            ? allClubs.filter((t) => /^(uefa\.(champions|europa|wchampions|super_cup)|conmebol\.(libertadores|sudamericana|recopa))/.test(t.leagueSlug || '')).length
            : c.key === 'nat'
              ? allClubs.filter((t) => /^(fifa|concacaf|caf)\.|uefa\.(nations|euro)|conmebol\.america/.test(t.leagueSlug || '')).length
              : allClubs.filter((t) => t.leagueSlug === c.key).length;
        const lbl = c.key === 'all' ? c.label : `${c.label} (${cnt})`;
        const cls = state.selectedRosterLeague === c.key ? 'filter-tab active' : 'filter-tab';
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
      if (state.selectedRosterLeague === 'cups') {
        if (!/^(uefa\.(champions|europa|wchampions|super_cup)|conmebol\.(libertadores|sudamericana|recopa))/.test(t.leagueSlug || '')) return false;
      } else if (state.selectedRosterLeague === 'nat') {
        if (!/^(fifa|concacaf|caf)\.|uefa\.(nations|euro)|conmebol\.america/.test(t.leagueSlug || '')) return false;
      } else if (state.selectedRosterLeague !== 'all' && t.leagueSlug !== state.selectedRosterLeague) {
        return false;
      }
      if (!q) return true;
      const inName = (t.teamName || '').toLowerCase().includes(q) || (t.leagueName || '').toLowerCase().includes(q) || (t.stadium || '').toLowerCase().includes(q);
      const inPlayers = (t.players || []).some((p) => (p.name || '').toLowerCase().includes(q));
      return inName || inPlayers;
    });

    const limit = state.rosterShowAll ? filtered.length : 60;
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
        <article class="pro-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
            <div style="display:flex;align-items:center;gap:12px;min-width:0;">
              <div class="crest-frame">${crestImgTag(t.crestUrl, t.teamName)}</div>
              <div style="min-width:0;">
                <div style="font-size:0.74rem;font-weight:700;color:var(--gold-bright);">${escHtml(t.leagueName || t.leagueSlug || '')}</div>
                <div style="font-size:1rem;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(t.teamName)}</div>
                <div style="font-size:0.76rem;color:var(--muted);">${stadiumTxt}</div>
              </div>
            </div>
            <span class="tabular" style="font-size:0.76rem;color:var(--emerald);font-weight:700;flex-shrink:0;">${t.players ? t.players.length : 0} jug.</span>
          </div>

          ${t.players && t.players.length
            ? `<div style="font-size:0.76rem;color:var(--text-soft);line-height:1.45;">${t.players.slice(0, 8).map((p) => `${escHtml(p.name)} (${escHtml(p.position)}${p.totalShots ? ` · ${p.totalShots} rem` : ''})`).join(' · ')}</div>`
            : '<div style="font-size:0.76rem;color:var(--muted);">Tocá Sincronizar para cargar el plantel en vivo.</div>'}

          <div class="card-footer-actions">
            <button class="btn" data-open-club="${idx}" type="button">Ver Plantel</button>
            <button class="btn btn-gold" data-refresh-team="${escHtml(t.teamId)}" data-refresh-slug="${escHtml(t.leagueSlug)}" data-refresh-name="${escHtml(t.teamName)}" type="button">Sincronizar</button>
          </div>
        </article>`;
    }).join('');

    const moreBtnHtml = filtered.length > arr.length
      ? `<div class="panel-card" style="grid-column:1/-1;text-align:center;"><button id="show-all-clubs-btn" class="btn btn-accent" type="button">Ver todos los ${filtered.length} clubes</button></div>`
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
          <article class="pro-card" style="padding:14px 16px;">
            <div class="card-meta-row">
              <span class="card-league-txt">${escHtml(h.league)}</span>
              <span class="tabular">${escHtml(h.date)}</span>
            </div>
            <div style="font-size:0.94rem;font-weight:700;">${escHtml(h.home)} <span class="tabular" style="color:var(--gold-bright);margin:0 6px;">${escHtml(h.score)}</span> ${escHtml(h.away)}</div>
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

    const heroStandBtn = document.getElementById('hero-standings-btn');
    if (heroStandBtn) {
      heroStandBtn.onclick = () => {
        const target = heroStandBtn.dataset.jumpStanding || 'usa.1';
        state.selectedStandingsLeague = target;
        switchTab('standings');
        void loadStandings(target);
      };
    }

    const hBtn = document.getElementById('hamburger-btn');
    const cBtn = document.getElementById('drawer-close-btn');
    const backdrop = document.getElementById('drawer-backdrop');
    if (hBtn) hBtn.onclick = () => setDrawerOpen(!state.drawerOpen);
    if (cBtn) cBtn.onclick = () => setDrawerOpen(false);
    if (backdrop) backdrop.onclick = () => setDrawerOpen(false);

    const themeBtn = document.getElementById('theme-toggle-btn');
    if (themeBtn) {
      themeBtn.onclick = () => {
        const isLight = document.documentElement.classList.toggle('daylight');
        try { localStorage.setItem('fpm_theme', isLight ? 'light' : 'dark'); } catch {}
        const metaTheme = document.querySelector('meta[name="theme-color"]');
        if (metaTheme) metaTheme.setAttribute('content', isLight ? '#F3F5F9' : '#070A0F');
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
    if (refBtn) refBtn.onclick = () => void refreshFromEspnLive();
    const autoBtn = document.getElementById('auto-parlay-btn');
    if (autoBtn) autoBtn.onclick = autoBuildParlay;
    const bankEl = document.getElementById('bankroll-input');
    if (bankEl) bankEl.oninput = renderParlay;
    const rSearch = document.getElementById('roster-search');
    if (rSearch) rSearch.oninput = renderRosters;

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
      navigator.serviceWorker.register('./sw.js').then((reg) => reg.update().catch(() => {})).catch(() => {});
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    setupNavigation();
    await loadCachedBackendOutputs();
    void refreshFromEspnLive();
  });
})();
