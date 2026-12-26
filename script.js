/* ==========================================================================
   PRAMA LEAGUE — script.js
   A complete Football Fantasy Manager: pick a club, draft your formation,
   play a 20-match season, trade players, chase the Golden Boot and fill
   the Trophy Hall across as many seasons as you like.

   HOW THIS FILE IS ORGANISED
     1.  Config
     2.  EDITABLE DATA — teams, formations, player name pools, commentary
     3.  Player database builder
     4.  Save system (localStorage)
     5.  Team & tactics ratings
     6.  Fixtures and league table
     7.  Match engine
     8.  Season flow (play matchday, end of season, new season)
     9.  Shared UI helpers
     10. Start page  (index.html)
     11. Game hub    (game.html)  — squad, transfers, league, trophies
     12. Boot

   To edit team names, ratings or add clubs, jump to section 2.
   To edit player names, edit FIRST_NAMES / LAST_NAMES / FREE_AGENT_NAMES.
   ========================================================================== */
(function () {
  "use strict";

  /* ========================================================================
     1. CONFIG
     ======================================================================== */

  var CONFIG = {
    saveKey: "pramaLeague.save.v1",
    seasonGames: 20,        // matchdays per season (19 rivals + opening-day rematch)
    startBudget: 20,        // $M the board gives you before matchday 1
    winPrize: 6,            // $M per win
    drawPrize: 3,           // $M per draw
    lossPrize: 1,           // $M per defeat
    goldenBootPrize: 10,    // $M if one of your players tops the scoring chart
    // Prize money by final league position (index 0 = champions).
    positionPrizes: [60, 40, 30, 22, 18, 15, 13, 12, 11, 10, 8, 8, 7, 7, 6, 6, 5, 5, 5, 4],
    // Goals and assists are not stored; only goals matter for the Golden Boot.
    maxChances: 9,
    minChances: 1,
    // Match engine tuning (see section 7):
    chanceBase: 4.5,     // chances each side starts with
    chanceSlope: 4.2,    // midfield rating points needed for +1 chance
    goalBase: 0.29,      // scoring probability when attack equals defence
    goalSlope: 0.011,    // extra probability per point of attack over defence
    goalMin: 0.08,
    goalMax: 0.66
  };

  /* ========================================================================
     2. EDITABLE DATA
     ------------------------------------------------------------------------
     TEAMS: 20 parody clubs. Each club fields its best XI in its preferred
     formation. `atk`, `mid` and `def` (roughly 60-90) set the quality of the
     players generated for that club — raise them to make a club stronger.
     Colours are used for the crest and accent bars.

     FORMATIONS: the four shapes you can choose on the start page.
     `slots` doubles as pitch layout: row 1 = attack, row 5 = goalkeeper,
     col runs 1-12 across the pitch width.
     ======================================================================== */

  var TEAMS = [
    { id: "mancoty",   name: "Mancoty",         code: "MCT", c1: "#7cc6ff", c2: "#10294a", formation: "4-3-3", atk: 85, mid: 84, def: 82 },
    { id: "reddevils", name: "Red Devils",      code: "RED", c1: "#e03131", c2: "#2b0a0a", formation: "4-3-3", atk: 84, mid: 82, def: 81 },
    { id: "loverpool", name: "Loverpool",       code: "LVR", c1: "#d90429", c2: "#181818", formation: "4-3-3", atk: 84, mid: 82, def: 82 },
    { id: "arsonol",   name: "Arsonol",         code: "ARS", c1: "#ff5a5f", c2: "#f7f0e4", formation: "4-3-3", atk: 82, mid: 84, def: 83 },
    { id: "chelski",   name: "Chelski",         code: "CHE", c1: "#3b82f6", c2: "#0a1f44", formation: "4-3-3", atk: 81, mid: 82, def: 81 },
    { id: "chekins",   name: "Chekins",         code: "CHK", c1: "#818cf8", c2: "#1e1b4b", formation: "3-5-2", atk: 79, mid: 79, def: 79 },
    { id: "spurts",    name: "Spurts",          code: "SPU", c1: "#e5e7eb", c2: "#1f2937", formation: "4-4-2", atk: 81, mid: 79, def: 79 },
    { id: "newcastel", name: "Newcastel",       code: "NEW", c1: "#e5e5e5", c2: "#111827", formation: "4-3-3", atk: 79, mid: 80, def: 79 },
    { id: "astonv",    name: "Aston Villains",  code: "AST", c1: "#9ad1f5", c2: "#5b1e3a", formation: "4-4-2", atk: 80, mid: 79, def: 78 },
    { id: "westham",   name: "West Hamsters",   code: "WHM", c1: "#d9778f", c2: "#3f1622", formation: "4-5-1", atk: 77, mid: 78, def: 77 },
    { id: "brighten",  name: "Brighten",        code: "BHA", c1: "#38a3ff", c2: "#f2f6fb", formation: "3-5-2", atk: 77, mid: 77, def: 77 },
    { id: "wolvs",     name: "Wolvs",           code: "WOL", c1: "#f5a623", c2: "#1c1c1c", formation: "4-5-1", atk: 76, mid: 77, def: 78 },
    { id: "everdone",  name: "Everdone",        code: "EVE", c1: "#4f7cf0", c2: "#0a1a3a", formation: "4-5-1", atk: 75, mid: 76, def: 79 },
    { id: "fulhem",    name: "Fulhem",          code: "FUL", c1: "#f5f5f5", c2: "#141414", formation: "4-4-2", atk: 76, mid: 77, def: 76 },
    { id: "cpalas",    name: "Crystal Palas",   code: "CRY", c1: "#e14b64", c2: "#2a3fb8", formation: "4-5-1", atk: 77, mid: 74, def: 76 },
    { id: "brentfurd", name: "Brentfurd",       code: "BRE", c1: "#ff6b5e", c2: "#2a0d0d", formation: "4-3-3", atk: 76, mid: 75, def: 76 },
    { id: "nottingem", name: "Nottingem",       code: "NFO", c1: "#f0524f", c2: "#fafafa", formation: "4-5-1", atk: 74, mid: 76, def: 77 },
    { id: "bournemoth", name: "Bournemoth",     code: "BOU", c1: "#ff5a4f", c2: "#171717", formation: "4-4-2", atk: 75, mid: 74, def: 74 },
    { id: "leicestir", name: "Leicestir",       code: "LEI", c1: "#4f7df0", c2: "#f5c542", formation: "4-4-2", atk: 74, mid: 74, def: 73 },
    { id: "southamptun", name: "Southamptun",   code: "SOU", c1: "#facc15", c2: "#9f1239", formation: "3-5-2", atk: 71, mid: 72, def: 72 }
  ];

  var FORMATIONS = {
    "4-3-3": {
      label: "4-3-3",
      blurb: "Three forwards and a packed midfield. The default shape for attacking sides.",
      slots: [
        { pos: "LW", r: 1, c: 3 },  { pos: "ST", r: 1, c: 6 },  { pos: "RW", r: 1, c: 10 },
        { pos: "CM", r: 2, c: 3 },  { pos: "CM", r: 2, c: 6 },  { pos: "CM", r: 2, c: 9 },
        { pos: "LB", r: 4, c: 2 },  { pos: "CB", r: 4, c: 4 },  { pos: "CB", r: 4, c: 8 },  { pos: "RB", r: 4, c: 10 },
        { pos: "GK", r: 5, c: 6 }
      ]
    },
    "4-4-2": {
      label: "4-4-2",
      blurb: "Two strikers, two banks of four. Direct and balanced.",
      slots: [
        { pos: "ST", r: 1, c: 4 },  { pos: "ST", r: 1, c: 8 },
        { pos: "LW", r: 2, c: 2 },  { pos: "CM", r: 2, c: 5 },  { pos: "CM", r: 2, c: 7 },  { pos: "RW", r: 2, c: 10 },
        { pos: "LB", r: 4, c: 2 },  { pos: "CB", r: 4, c: 4 },  { pos: "CB", r: 4, c: 8 },  { pos: "RB", r: 4, c: 10 },
        { pos: "GK", r: 5, c: 6 }
      ]
    },
    "3-5-2": {
      label: "3-5-2",
      blurb: "Three centre-backs, wingers as wide midfielders and two up top.",
      slots: [
        { pos: "ST", r: 1, c: 4 },  { pos: "ST", r: 1, c: 8 },
        { pos: "LW", r: 2, c: 2 },  { pos: "CM", r: 2, c: 4 },  { pos: "CM", r: 2, c: 6 },  { pos: "CM", r: 2, c: 8 },  { pos: "RW", r: 2, c: 10 },
        { pos: "CB", r: 4, c: 3 },  { pos: "CB", r: 4, c: 6 },  { pos: "CB", r: 4, c: 9 },
        { pos: "GK", r: 5, c: 6 }
      ]
    },
    "4-5-1": {
      label: "4-5-1",
      blurb: "A lone striker and five across midfield. Hard to break down.",
      slots: [
        { pos: "ST", r: 1, c: 6 },
        { pos: "LW", r: 2, c: 2 },  { pos: "CM", r: 2, c: 4 },  { pos: "CM", r: 2, c: 6 },  { pos: "CM", r: 2, c: 8 },  { pos: "RW", r: 2, c: 10 },
        { pos: "LB", r: 4, c: 2 },  { pos: "CB", r: 4, c: 4 },  { pos: "CB", r: 4, c: 8 },  { pos: "RB", r: 4, c: 10 },
        { pos: "GK", r: 5, c: 6 }
      ]
    }
  };

  // Positions every club roster carries (21 players per club).
  var ROSTER_TEMPLATE = [
    "GK", "GK",
    "LB", "LB",
    "CB", "CB", "CB", "CB",
    "RB", "RB",
    "CM", "CM", "CM", "CM",
    "LW", "LW",
    "ST", "ST", "ST",
    "RW", "RW"
  ];

  // Player name pools — edit freely. 400+ unique names are generated from these.
  var FIRST_NAMES = [
    "Aldo", "Bram", "Cato", "Dario", "Elias", "Fabio", "Gideon", "Hugo", "Ilias", "Jonte",
    "Kasper", "Lorenzo", "Miro", "Nando", "Otto", "Pavel", "Quin", "Rocco", "Sami", "Timo",
    "Ugo", "Vasco", "Wim", "Xavi", "Yannis", "Zeno", "Ari", "Bodhi", "Cyrus", "Dante",
    "Emre", "Finn", "Gus", "Hakim", "Ivo", "Jules", "Kian", "Lars", "Milan", "Nico",
    "Omar", "Piet", "Rafa", "Soren", "Theo", "Umar", "Vito", "Wes", "Yuto", "Zack",
    "Amos", "Bruno", "Cesar", "Dov", "Ewan", "Fran", "Gino", "Hadi", "Ines", "Jari",
    "Kofi", "Luca", "Mateo", "Nils", "Ola", "Pip", "Remy", "Sten", "Tariq", "Ulf",
    "Viktor", "Wade", "Yosef", "Zeke"
  ];

  var LAST_NAMES = [
    "Abara", "Bergstrom", "Cavalli", "Delacroix", "Esposito", "Farkas", "Gallardo", "Halvorsen", "Ivanov", "Jankovic",
    "Kovalenko", "Lindqvist", "Mbeki", "Novak", "Okafor", "Pellegrini", "Quintero", "Richter", "Santoro", "Tavares",
    "Urena", "Vermeer", "Weiss", "Ximenes", "Yilmaz", "Zoric", "Adeyemi", "Balsan", "Cordeiro", "Dumitru",
    "Eriksen", "Fontaine", "Grimaldi", "Haddad", "Ionescu", "Jorgensen", "Karam", "Lombardi", "Marchetti", "Nyberg",
    "Oyelaran", "Pavlov", "Rasmussen", "Sorensen", "Toure", "Ustinov", "Valdez", "Wojcik", "Yamada", "Zielinski",
    "Almeida", "Bianchi", "Chukwu", "Dragic", "Engel", "Ferreira", "Gjorven", "Hofmann", "Isaksen", "Jelavic",
    "Kristensen", "Lukic", "Moretti", "Nilsen", "Osei", "Petrov", "Radic", "Stankovic", "Tomic", "Varga",
    "Wagner", "Zubiri", "Aslan", "Boateng", "Cisse", "Diallo", "Eze", "Fofana", "Gueye", "Hassan",
    "Idrissi", "Jallow", "Kone", "Lamine", "Mensah", "Ndiaye", "Owusu", "Sarr", "Traore", "Zaha"
  ];

  // Free agents added on top of the players released when you pick your club.
  var FREE_AGENT_NAMES = [
    "Rafa Moreno", "Didi Krum", "Tomas Vela", "Jonas Brik", "Kai Solano", "Emil Rask",
    "Ovie Bankole", "Luca Ferro", "Sven Aalto", "Pablo Rivas", "Nico Baresi", "Yuri Kade",
    "Tariq Bello", "Marek Dvorak", "Andre Lume", "Felix Roux"
  ];

  /* COMMENTARY — 20 templates. Placeholders:
       [P] scorer/shooter, [T] team that created the chance, [O] the opposition. */
  var GOAL_LINES = [
    "GOAL! [P] strikes it sweetly for [T] — the keeper had no chance.",
    "[P] rises highest and heads it home! [T] are ahead of the play.",
    "GOAL! A lightning counter-attack led by [P], and [T] finish it clinically.",
    "[P] cuts inside from the wing and curls it into the far corner. What a strike!",
    "GOAL! [P] pounces on a loose ball in the box and buries it for [T].",
    "[P] takes aim from twenty yards and finds the bottom corner. The [O] keeper is beaten.",
    "A lovely one-two around the box and [P] slots it home for [T]!",
    "GOAL! [P] arrives late at the back post and taps it in. [O] were caught ball-watching."
  ];

  var MISS_LINES = [
    "[P] lets fly from distance, but it flies just over the [O] crossbar.",
    "A lightning counter-attack led by [P] — but the shot is dragged wide.",
    "[P] cuts inside from the wing and shoots, straight at the keeper.",
    "So close! [P] rattles the post for [T] with a thumping effort.",
    "[P] goes down under a challenge in the box — nothing given.",
    "A teasing cross finds [P], whose header loops onto the roof of the net.",
    "[P] tries the spectacular overhead kick and misses by a yard.",
    "The [O] keeper makes a fingertip save to deny [P]!",
    "[P] finds space on the edge of the area, takes a touch and blazes it over.",
    "Corner for [T]; [P] gets a flick on it but it drifts wide of the far post."
  ];

  var KICKOFF_LINES = [
    "We are under way at [V]!",
    "The whistle goes at [V] and the crowd roars as the season continues.",
    "Kick-off at [V]: 90 minutes to shape the table."
  ];

  var HALFTIME_LINES = [
    "Half-time at [V]. Time for a breather and a rethink.",
    "The referee blows for half-time. Both benches look busy."
  ];

  var FULLTIME_LINES = [
    "Full-time at [V]! [SCORE].",
    "It's all over at [V]: [SCORE]."
  ];

  /* ========================================================================
     3. PLAYER DATABASE BUILDER  (deterministic — same players every visit)
     ======================================================================== */

  // Small seeded random generator so every club always gets the same squad.
  function makeRng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashString(text) {
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function shuffleWithRng(list, rng) {
    var copy = list.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  // $M market value from an overall rating.
  function valueFor(ovr) {
    return Math.max(1, Math.round(Math.pow(Math.max(1, ovr - 52), 2) / 22));
  }

  function buildDatabase() {
    var teams = TEAMS.map(function (team) { return Object.assign({}, team); });
    var players = [];
    var usedNames = {};
    var nextId = 1;

    function makeName(rng) {
      for (var tries = 0; tries < 200; tries++) {
        var first = FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)];
        var last = LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)];
        var name = first + " " + last;
        if (!usedNames[name]) {
          usedNames[name] = true;
          return name;
        }
      }
      // Extremely unlikely fallback — guarantees uniqueness.
      var fallback = FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)] + " " +
        LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)] + " " + (nextId + 100);
      usedNames[fallback] = true;
      return fallback;
    }

    function overallFor(pos, team, rng) {
      var base;
      if (pos === "GK") base = team.def - 1;
      else if (pos === "LB" || pos === "CB" || pos === "RB") base = team.def;
      else if (pos === "CM") base = team.mid;
      else if (pos === "ST") base = team.atk + 1;
      else base = Math.round((team.atk + team.mid) / 2); // LW / RW
      var ovr = Math.round(base - 3 + rng() * 7);
      return Math.max(58, Math.min(95, ovr));
    }

    teams.forEach(function (team) {
      var rng = makeRng(hashString("prama-" + team.id));
      ROSTER_TEMPLATE.forEach(function (pos) {
        var ovr = overallFor(pos, team, rng);
        players.push({
          id: "p" + (nextId++),
          name: makeName(rng),
          pos: pos,
          ovr: ovr,
          value: valueFor(ovr),
          clubId: team.id,
          freeAgent: false
        });
      });
    });

    // A handful of free agents with a spread of ratings so the market always
    // has cheap signings available.
    var faRng = makeRng(hashString("prama-free-agents"));
    var faPositions = ["GK", "LB", "CB", "CB", "RB", "CM", "CM", "CM", "CM", "LW", "LW", "ST", "ST", "ST", "RW", "RW"];
    FREE_AGENT_NAMES.forEach(function (name, index) {
      var pos = faPositions[index % faPositions.length];
      var ovr = 62 + Math.floor(faRng() * 17); // 62-78
      players.push({
        id: "p" + (nextId++),
        name: name,
        pos: pos,
        ovr: ovr,
        value: valueFor(ovr),
        clubId: null,
        freeAgent: true
      });
    });

    var playersById = {};
    players.forEach(function (player) { playersById[player.id] = player; });
    var teamsById = {};
    teams.forEach(function (team) { teamsById[team.id] = team; });

    return { teams: teams, teamsById: teamsById, players: players, playersById: playersById };
  }

  /* ========================================================================
     4. SAVE SYSTEM
     Everything persistent lives in one localStorage object.
     ======================================================================== */

  var DB = buildDatabase();
  var state = null; // the loaded career, or null when no career exists

  /* ---------- Bench, injuries, cards, drag and drop ---------- */
  var BENCH_MAX = 7;
  function ensureExtras(c) {
    if (!c) return c;
    c.status = c.status || {};
    if (!c.bench) {
      var spare = DB.players.filter(function (p) { return p.clubId === c.clubId && c.squad.indexOf(p.id) === -1; })
        .sort(function (a, b) { return b.ovr - a.ovr; });
      c.bench = ["GK", "CB", "CM", "ST", "LB", "RB", "LW"].map(function (pos) {
        return spare.filter(function (p) { return p.pos === pos; })[0];
      }).filter(Boolean).map(function (p) { return p.id; });
    }
    return c;
  }
  function statusOf(id) { return state.status[id] || (state.status[id] = { inj: 0, ban: 0, yellows: 0 }); }
  function isOut(id) { var s = state.status[id]; return !!s && (s.inj > 0 || s.ban > 0); }
  function badges(id) {
    var s = state.status[id];
    if (!s) return "";
    return (s.inj ? " ✚" + s.inj : "") + (s.ban ? " 🟥" + s.ban : "") + (s.yellows % 3 ? " 🟨" + (s.yellows % 3) : "");
  }
  // Playing out of position costs rating (much more in or out of goal).
  function asSlot(p, pos) {
    if (p.pos === pos) return p;
    return Object.assign({}, p, { pos: pos, ovr: p.ovr - (pos === "GK" || p.pos === "GK" ? 25 : 8) });
  }
  function fielded() {
    var slots = slotsOf(state.formation);
    return state.squad.map(function (id, i) { return id && !isOut(id) ? asSlot(playerById(id), slots[i].pos) : null; });
  }
  function swapCards(a, b) {
    function list(k) { return k[0] === "x" ? state.squad : state.bench; }
    var i = +a.slice(2), j = +b.slice(2), A = list(a), B = list(b), t = A[i] || null;
    A[i] = B[j] || null;
    B[j] = t;
    state.bench = state.bench.filter(Boolean);
    saveState();
  }
  // all = false only replaces injured or banned starters.
  function autoPick(all) {
    var slots = slotsOf(state.formation);
    slots.forEach(function (slot, i) {
      var id = state.squad[i];
      if (!all && !(id && isOut(id))) return;
      var best = null, bestScore = -1;
      var options = state.bench.map(function (b, j) { return { id: b, key: "b:" + j }; });
      if (all) state.squad.forEach(function (x, j) { if (j >= i && x) options.push({ id: x, key: "x:" + j }); });
      options.forEach(function (o) {
        if (isOut(o.id)) return;
        var score = asSlot(playerById(o.id), slot.pos).ovr;
        if (score > bestScore) { best = o; bestScore = score; }
      });
      if (best && best.key !== "x:" + i) swapCards("x:" + i, best.key);
    });
  }
  // Adds cards and injuries to a match; a red card also swings later chances.
  function addIncidents(events, sides, rng) {
    var extra = [];
    sides.forEach(function (info) {
      var hard = info.team.tactic === "high" ? 1.5 : 1;
      info.team.players.forEach(function (p) {
        var type = null, roll = rng();
        if (roll < 0.004) type = "red";
        else if (roll < 0.004 + 0.008 * hard) type = "injury";
        else if (roll < 0.012 + 0.09 * hard) type = rng() < 0.06 ? "red" : "yellow";
        if (!type) return;
        var minute = 1 + Math.floor(rng() * 89);
        var games = type === "injury" ? 1 + Math.floor(rng() * 4) : 0;
        var text = type === "yellow" ? "🟨 " + p.name + " is booked." :
          type === "red" ? "🟥 " + p.name + " is sent off! " + info.team.name + " are down a man." :
          "✚ " + p.name + " limps off, out for " + games + " match(es).";
        extra.push({ minute: minute, order: rng(), side: info.side, type: type, games: games, scored: false,
          shooterId: p.id, shooterName: p.name, teamId: info.team.teamId, line: text });
      });
    });
    events.forEach(function (ev) {
      extra.forEach(function (x) {
        if (x.type === "yellow" || x.minute >= ev.minute) return;
        if (x.type === "red") {
          if (x.side === ev.side && ev.scored && rng() < 0.35) { ev.scored = false; ev.line = ev.shooterName + " is crowded out. The extra man tells."; }
          else if (x.side !== ev.side && !ev.scored && rng() < 0.15) { ev.scored = true; ev.line = "GOAL! " + ev.shooterName + " exploits the extra man!"; }
        }
        if (x.shooterId === ev.shooterId) {
          var info = sides[ev.side === "home" ? 0 : 1];
          var mate = pickScorer(info.team.players.filter(function (p) { return p.id !== x.shooterId; }), rng);
          ev.line = ev.line.split(ev.shooterName).join(mate.name);
          ev.shooterId = mate.id;
          ev.shooterName = mate.name;
        }
      });
    });
    return events.concat(extra);
  }
  function recordIncidents(events, myTeamId) {
    Object.keys(state.status).forEach(function (id) {
      var s = state.status[id];
      if (s.inj) s.inj -= 1;
      if (s.ban) s.ban -= 1;
    });
    events.forEach(function (ev) {
      if (!ev.type || ev.teamId !== myTeamId) return;
      var s = statusOf(ev.shooterId);
      if (ev.type === "injury") s.inj = ev.games;
      if (ev.type === "red") s.ban = 1;
      if (ev.type === "yellow" && ++s.yellows % 3 === 0) s.ban = 1;
    });
  }
  var drag = null, picked = null, justDragged = false;
  function initDrag() {
    document.addEventListener("pointerdown", function (e) {
      justDragged = false;
      var el = e.target.closest("[data-card]");
      if (el) drag = { el: el, x: e.clientX, y: e.clientY, moved: false };
    });
    document.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 8) return;
      drag.moved = true;
      drag.el.classList.add("is-dragging");
      drag.el.style.translate = dx + "px " + dy + "px";
    });
    function end(e) {
      var d = drag;
      drag = null;
      if (!d || !d.moved) return;
      justDragged = true;
      var hit = document.elementFromPoint(e.clientX, e.clientY);
      var target = e.type === "pointerup" && hit && hit.closest("[data-card]");
      if (target) swapCards(d.el.getAttribute("data-card"), target.getAttribute("data-card"));
      picked = null;
      renderGame();
    }
    document.addEventListener("pointerup", end);
    document.addEventListener("pointercancel", end);
    document.addEventListener("keydown", function (e) {
      if ((e.key === "Enter" || e.key === " ") && e.target.hasAttribute("data-card")) { e.preventDefault(); e.target.click(); }
    });
  }

  function loadState() {
    try {
      var raw = window.localStorage.getItem(CONFIG.saveKey);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== 1 || !DB.teamsById[parsed.clubId]) return null;
      return ensureExtras(parsed);
    } catch (err) {
      return null;
    }
  }

  function saveState() {
    if (!state) return;
    try {
      window.localStorage.setItem(CONFIG.saveKey, JSON.stringify(state));
    } catch (err) {
      // Storage can be unavailable (private mode, quota). The game keeps
      // working for this visit; nothing else to do here.
    }
  }

  function wipeState() {
    try {
      window.localStorage.removeItem(CONFIG.saveKey);
    } catch (err) { /* ignore */ }
    state = null;
  }

  /* ========================================================================
     5. TEAM & TACTICS RATINGS
     ======================================================================== */

  var TACTICS = {
    high: {
      key: "high",
      name: "High Pressure",
      blurb: "Press them high up the pitch and create one extra chance — at the cost of leaving the back door open.",
      effects: ["Attack +5", "Midfield +5", "Defence −6", "You get +1 chance", "More cards and injuries"]
    },
    wings: {
      key: "wings",
      name: "Wingplay",
      blurb: "Stretch the game wide. Your wingers and full-backs get a 9% boost to their ratings in attack and defence.",
      effects: ["LW & RW +9% when attacking", "LB & RB +9% when defending"]
    },
    tiki: {
      key: "tiki",
      name: "Tiki-Taka",
      blurb: "Keep the ball, keep calm. Your midfield gets a big boost and the opponent loses a chance.",
      effects: ["Midfield +14%", "Opponent gets −1 chance"]
    }
  };

  function clamp(value, lo, hi) {
    return Math.max(lo, Math.min(hi, value));
  }

  function round1(value) {
    return Math.round(value * 10) / 10;
  }

  function weightedRating(players, weights, boostFn) {
    var total = 0;
    var weightSum = 0;
    players.forEach(function (player) {
      var w = weights[player.pos] || 0;
      if (!w) return;
      total += player.ovr * (boostFn ? boostFn(player) : 1) * w;
      weightSum += w;
    });
    return weightSum ? total / weightSum : 0;
  }

  /*
    Turns a list of players into Attack / Midfield / Defence ratings.
    tacticKey is optional and applies the tactical modifiers described in TACTICS:
      high  -> attack +5, midfield +5, defence -6
      wings -> LW/RW ratings +9% in attack, LB/RB ratings +9% in defence
      tiki  -> midfield x1.14
  */
  function computeRatings(players, tacticKey) {
    var list = (players || []).filter(Boolean);
    if (!list.length) return { atk: 0, mid: 0, def: 0, ovr: 0 };

    var atk = weightedRating(list, { ST: 1, LW: 0.85, RW: 0.85 }, function (p) {
      return tacticKey === "wings" && (p.pos === "LW" || p.pos === "RW") ? 1.09 : 1;
    });
    var mid = weightedRating(list, { CM: 1, LW: 0.3, RW: 0.3 }, null);
    var def = weightedRating(list, { GK: 0.3, LB: 1, CB: 1, RB: 1 }, function (p) {
      return tacticKey === "wings" && (p.pos === "LB" || p.pos === "RB") ? 1.09 : 1;
    });

    if (tacticKey === "high") {
      atk += 5;
      mid += 5;
      def -= 6;
    } else if (tacticKey === "tiki") {
      mid *= 1.14;
    }

    atk = Math.max(1, atk);
    mid = Math.max(1, mid);
    def = Math.max(1, def);

    return {
      atk: round1(atk),
      mid: round1(mid),
      def: round1(def),
      ovr: Math.round((atk + mid + def) / 3)
    };
  }

  function slotsOf(formationKey) {
    return (FORMATIONS[formationKey] || FORMATIONS["4-3-3"]).slots;
  }

  // How many of each position a formation needs.
  function neededByPos(formationKey) {
    var counts = {};
    slotsOf(formationKey).forEach(function (slot) {
      counts[slot.pos] = (counts[slot.pos] || 0) + 1;
    });
    return counts;
  }

  /*
    Picks the strongest possible XI from `pool` for a formation.
    Returns an array aligned with FORMATIONS[formationKey].slots
    (entries are null if the pool cannot fill a slot).
  */
  function bestLineupFromPool(pool, formationKey) {
    var used = {};
    return slotsOf(formationKey).map(function (slot) {
      var best = null;
      pool.forEach(function (player) {
        if (used[player.id] || player.pos !== slot.pos) return;
        if (!best || player.ovr > best.ovr || (player.ovr === best.ovr && player.id < best.id)) best = player;
      });
      if (best) used[best.id] = true;
      return best;
    });
  }

  function playerById(id) {
    return (id && DB.playersById[id]) || null;
  }

  function isSquadPlayer(id) {
    return !!state && (state.squad.indexOf(id) !== -1 || (state.bench || []).indexOf(id) !== -1);
  }

  // Your XI in formation-slot order (nulls where a slot is empty).
  function squadPlayers() {
    return state.squad.map(playerById);
  }

  // The 19 rival clubs' best XI (never including players you have signed).
  function lineupForClub(clubId) {
    var pool = DB.players.filter(function (player) {
      return player.clubId === clubId && !isSquadPlayer(player.id);
    });
    return bestLineupFromPool(pool, DB.teamsById[clubId].formation);
  }

  // Players you can sign: free agents, players released from your own club,
  // and anyone at another club who is not needed for their XI.
  function marketPlayers() {
    return DB.players.filter(function (player) {
      if (isSquadPlayer(player.id)) return false;
      if (player.clubId === null || player.clubId === state.clubId) return true;
      return clubCanSell(player);
    }).map(function (player) {
      return {
        player: player,
        fromClub: player.clubId && player.clubId !== state.clubId ? DB.teamsById[player.clubId] : null
      };
    });
  }

  // A rival club will only sell a player if it still has a full XI afterwards.
  function clubCanSell(player) {
    var clubId = player.clubId;
    if (!clubId) return true;
    var club = DB.teamsById[clubId];
    var pool = DB.players.filter(function (p) {
      return p.clubId === clubId && p.id !== player.id && !isSquadPlayer(p.id);
    });
    return bestLineupFromPool(pool, club.formation).every(function (p) { return !!p; });
  }

  // Empty slot indexes in your squad and which positions they need.
  function missingSlots() {
    var slots = slotsOf(state.formation);
    var missing = [];
    state.squad.forEach(function (id, index) {
      if (!id) missing.push({ index: index, pos: slots[index].pos });
    });
    return missing;
  }

  // Can you sign this player right now? Returns { ok, reason }.
  function canSign(player) {
    if (!player) return { ok: false, reason: "Player not found" };
    if (isSquadPlayer(player.id)) return { ok: false, reason: "Already in your squad" };
    var open = missingSlots().some(function (slot) { return slot.pos === player.pos; });
    if (!open && state.bench.length >= BENCH_MAX) return { ok: false, reason: "Bench full, sell a player first" };
    if (player.value > state.budget) return { ok: false, reason: "Not enough budget" };
    if (player.clubId && player.clubId !== state.clubId && !clubCanSell(player)) {
      return { ok: false, reason: DB.teamsById[player.clubId].name + " will not sell" };
    }
    return { ok: true, reason: "" };
  }

  /* ========================================================================
     6. FIXTURES AND LEAGUE TABLE
     ======================================================================== */

  /*
    Round-robin for the 20 clubs (19 matchdays), then a 20th matchday which
    replays the opening-day fixtures with venues swapped — the "opening-day
    rematch" that gives every club a 20-game season.
  */
  function buildFixtures(teamIds, rng) {
    var arr = shuffleWithRng(teamIds, rng);
    var n = arr.length; // 20 -> 19 rounds
    var rounds = [];

    for (var r = 0; r < n - 1; r++) {
      var pairs = [];
      for (var i = 0; i < n / 2; i++) {
        var home = arr[i];
        var away = arr[n - 1 - i];
        if ((r + i) % 2 === 1) {
          var swap = home; home = away; away = swap;
        }
        pairs.push({ home: home, away: away, played: false, hg: null, ag: null });
      }
      rounds.push(pairs);
      // Rotate every club except the first one.
      var fixed = arr[0];
      var rest = arr.slice(1);
      rest.unshift(rest.pop());
      arr = [fixed].concat(rest);
    }

    // Matchday 20: opening-day rematch, venues reversed.
    rounds.push(rounds[0].map(function (f) {
      return { home: f.away, away: f.home, played: false, hg: null, ag: null };
    }));

    return rounds;
  }

  function createTable(teamIds) {
    var table = {};
    teamIds.forEach(function (id) {
      table[id] = { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 };
    });
    return table;
  }

  function applyResult(table, homeId, awayId, hg, ag) {
    var home = table[homeId];
    var away = table[awayId];
    home.p += 1; away.p += 1;
    home.gf += hg; home.ga += ag;
    away.gf += ag; away.ga += hg;
    if (hg > ag) {
      home.w += 1; home.pts += 3; away.l += 1;
    } else if (hg < ag) {
      away.w += 1; away.pts += 3; home.l += 1;
    } else {
      home.d += 1; away.d += 1; home.pts += 1; away.pts += 1;
    }
  }

  // Sorted top to bottom: points, goal difference, goals scored, then name.
  function sortedTable(table) {
    return Object.keys(table).map(function (teamId) {
      var row = table[teamId];
      return {
        teamId: teamId,
        team: DB.teamsById[teamId],
        p: row.p, w: row.w, d: row.d, l: row.l,
        gf: row.gf, ga: row.ga, gd: row.gf - row.ga, pts: row.pts
      };
    }).sort(function (a, b) {
      return b.pts - a.pts || b.gd - a.gd || b.gf - a.gf ||
        a.team.name.localeCompare(b.team.name);
    });
  }

  function userPosition(table) {
    var rows = sortedTable(table);
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].teamId === state.clubId) return i + 1;
    }
    return rows.length;
  }

  // The live top-scorers list for the current season.
  function topScorers(limit) {
    var rows = Object.keys(state.scorers).map(function (playerId) {
      var player = playerById(playerId);
      if (!player) return null;
      return {
        player: player,
        goals: state.scorers[playerId],
        teamId: isSquadPlayer(playerId) ? state.clubId : player.clubId,
        isMine: isSquadPlayer(playerId)
      };
    }).filter(Boolean).sort(function (a, b) {
      return b.goals - a.goals || a.player.name.localeCompare(b.player.name);
    });
    return limit ? rows.slice(0, limit) : rows;
  }

  /* ========================================================================
     7. MATCH ENGINE
     ------------------------------------------------------------------------
     Chances: each side starts with 4.5, shifted by the midfield gap
     (about +1 chance per 4.2 midfield rating) and clamped to 1-9.
     Goals:    each chance is scored with probability
               0.25 + (attack - defence) x 0.0095   (clamped 7%-62%).
     The numbers live in CONFIG (chanceBase, chanceSlope, goalBase, goalSlope).
     Tactic chance tweaks: High Pressure gives the user +1 chance;
     Tiki-Taka takes 1 chance off the opponent.
     ======================================================================== */

  function baseChances(midA, midB) {
    return clamp(Math.round(CONFIG.chanceBase + (midA - midB) / CONFIG.chanceSlope), CONFIG.minChances, CONFIG.maxChances);
  }

  function goalProbability(atk, def) {
    return clamp(CONFIG.goalBase + (atk - def) * CONFIG.goalSlope, CONFIG.goalMin, CONFIG.goalMax);
  }

  // Who shoots? Strikers shoot most, defenders almost never.
  var SCORER_WEIGHTS = { ST: 5, LW: 3, RW: 3, CM: 1.4, CB: 0.35, LB: 0.3, RB: 0.3, GK: 0.03 };

  function pickScorer(players, rng) {
    var total = 0;
    var weights = players.map(function (p) {
      var w = SCORER_WEIGHTS[p.pos] || 0.2;
      total += w;
      return w;
    });
    var roll = rng() * total;
    for (var i = 0; i < players.length; i++) {
      roll -= weights[i];
      if (roll <= 0) return players[i];
    }
    return players[players.length - 1];
  }

  function pickTemplate(list, rng) {
    return list[Math.floor(rng() * list.length)];
  }

  function fillLine(template, values) {
    return template.replace(/\[(\w+)\]/g, function (match, key) {
      return values[key] !== undefined ? values[key] : match;
    });
  }

  /*
    Simulates one match.
      home / away: { teamId, name, players: [player...], tactic: 'high'|'wings'|'tiki'|null }
      options: { rng, withEvents, venue }
    Returns {
      homeGoals, awayGoals, homeChances, awayChances,
      homeRatings, awayRatings,
      events: [{ minute, side:'home'|'away', scored, shooterId, shooterName, teamId, line }]
    }
    Events are sorted by minute; the opening whistle is not an event.
  */
  /*
    Chance count for both sides given the midfield ratings and the tactics in
    play: midfield gap first, then High Pressure (+1) and Tiki-Taka (-1 to
    the opponent), clamped to 1-9.
  */
  function projectChances(homeMid, homeTactic, awayMid, awayTactic) {
    var home = baseChances(homeMid, awayMid);
    var away = baseChances(awayMid, homeMid);
    if (homeTactic === "high") home += 1;
    if (awayTactic === "high") away += 1;
    if (homeTactic === "tiki") away -= 1;
    if (awayTactic === "tiki") home -= 1;
    return {
      home: clamp(home, CONFIG.minChances, CONFIG.maxChances),
      away: clamp(away, CONFIG.minChances, CONFIG.maxChances)
    };
  }

  function simulateMatch(home, away, options) {
    options = options || {};
    var rng = options.rng || Math.random;
    var withEvents = options.withEvents !== false;

    var homeRatings = computeRatings(home.players, home.tactic);
    var awayRatings = computeRatings(away.players, away.tactic);

    var chances = projectChances(homeRatings.mid, home.tactic, awayRatings.mid, away.tactic);
    var homeChances = chances.home;
    var awayChances = chances.away;

    var homeP = goalProbability(homeRatings.atk, awayRatings.def);
    var awayP = goalProbability(awayRatings.atk, homeRatings.def);
    var venue = options.venue || "the stadium";

    var events = [];
    var sides = [
      { side: "home", team: home, chances: homeChances, pGoal: homeP, rival: away },
      { side: "away", team: away, chances: awayChances, pGoal: awayP, rival: home }
    ];

    sides.forEach(function (info) {
      for (var i = 0; i < info.chances; i++) {
        // Minute: 1-90. A tiny random offset breaks ties when sorting.
        var minute = 1 + Math.floor(rng() * 90);
        var scored = rng() < info.pGoal;
        var shooter = pickScorer(info.team.players, rng);
        var line = "";
        if (withEvents) {
          var template = pickTemplate(scored ? GOAL_LINES : MISS_LINES, rng);
          line = fillLine(template, {
            P: shooter.name,
            T: info.team.name,
            O: info.rival.name
          });
        }
        events.push({
          minute: minute,
          order: events.length + rng(),
          side: info.side,
          scored: scored,
          shooterId: shooter.id,
          shooterName: shooter.name,
          teamId: info.team.teamId,
          line: line
        });
      }
    });

    if (withEvents) events = addIncidents(events, sides, rng);
    events.sort(function (a, b) { return a.minute - b.minute || a.order - b.order; });

    var homeGoals = 0;
    var awayGoals = 0;
    events.forEach(function (ev) {
      if (!ev.scored) return;
      if (ev.side === "home") homeGoals += 1; else awayGoals += 1;
    });

    return {
      venue: venue,
      homeGoals: homeGoals,
      awayGoals: awayGoals,
      homeChances: homeChances,
      awayChances: awayChances,
      homeRatings: homeRatings,
      awayRatings: awayRatings,
      events: events.map(function (ev) {
        return {
          minute: ev.minute, side: ev.side, scored: ev.scored,
          shooterId: ev.shooterId, shooterName: ev.shooterName,
          teamId: ev.teamId, line: ev.line, type: ev.type, games: ev.games
        };
      })
    };
  }

  // Compact simulation for the nine AI-vs-AI fixtures on a matchday.
  function simulateAiFixture(fixture) {
    var homeClub = DB.teamsById[fixture.home];
    var awayClub = DB.teamsById[fixture.away];
    var result = simulateMatch(
      { teamId: homeClub.id, name: homeClub.name, players: lineupForClub(homeClub.id).filter(Boolean), tactic: null },
      { teamId: awayClub.id, name: awayClub.name, players: lineupForClub(awayClub.id).filter(Boolean), tactic: null },
      { withEvents: false }
    );
    return result;
  }

  /* ========================================================================
     8. SEASON FLOW
     ======================================================================== */

  function createCareer(clubId, formation) {
    var clubPlayers = DB.players.filter(function (p) { return p.clubId === clubId; });
    var lineup = bestLineupFromPool(clubPlayers, formation);
    var teamIds = DB.teams.map(function (t) { return t.id; });

    return ensureExtras({
      version: 1,
      clubId: clubId,
      formation: formation,
      squad: lineup.map(function (p) { return p ? p.id : null; }),
      budget: CONFIG.startBudget,
      season: 1,
      round: 0,
      phase: "season",
      table: createTable(teamIds),
      fixtures: buildFixtures(teamIds, makeRng(hashString(clubId + "-season-1"))),
      scorers: {},
      matchLog: [],
      history: [],
      titles: { league: 0, goldenBoot: 0 },
      lastResult: null,
      seasonReview: null
    });
  }

  // Your fixture in the current matchday (or any given round index).
  function userFixture(roundIndex) {
    var round = state.fixtures[roundIndex === undefined ? state.round : roundIndex];
    if (!round) return null;
    for (var i = 0; i < round.length; i++) {
      if (round[i].home === state.clubId || round[i].away === state.clubId) return round[i];
    }
    return null;
  }

  /*
    Plays the user's matchday: your match first (with commentary events),
    then the other nine fixtures. Updates the table, scorers, prize money
    and match log. Returns a summary the match screen can display.
    `rng` is injectable for testing.
  */
  function playMatchday(tacticKey, rng) {
    rng = rng || Math.random;
    var roundIndex = state.round;
    if (roundIndex >= CONFIG.seasonGames) return null;

    var round = state.fixtures[roundIndex];
    var mine = userFixture(roundIndex);
    var isHome = mine.home === state.clubId;
    var oppId = isHome ? mine.away : mine.home;
    var oppClub = DB.teamsById[oppId];
    var myClub = DB.teamsById[state.clubId];
    autoPick(false);
    var myPlayers = fielded().filter(Boolean);
    var oppPlayers = lineupForClub(oppId).filter(Boolean);
    var venue = isHome ? myClub.name + " Stadium" : oppClub.name + " Stadium";

    var mySide = { teamId: myClub.id, name: myClub.name, players: myPlayers, tactic: tacticKey || null };
    var oppSide = { teamId: oppClub.id, name: oppClub.name, players: oppPlayers, tactic: null };
    var result = simulateMatch(isHome ? mySide : oppSide, isHome ? oppSide : mySide, {
      rng: rng, withEvents: true, venue: venue
    });

    var myGoals = isHome ? result.homeGoals : result.awayGoals;
    var oppGoals = isHome ? result.awayGoals : result.homeGoals;
    var myChances = isHome ? result.homeChances : result.awayChances;
    var oppChances = isHome ? result.awayChances : result.homeChances;
    var outcome = myGoals > oppGoals ? "win" : myGoals < oppGoals ? "loss" : "draw";

    mine.played = true;
    mine.hg = result.homeGoals;
    mine.ag = result.awayGoals;
    applyResult(state.table, mine.home, mine.away, mine.hg, mine.ag);

    // Record every scorer from the user's match.
    result.events.forEach(function (ev) {
      if (ev.scored) state.scorers[ev.shooterId] = (state.scorers[ev.shooterId] || 0) + 1;
    });

    recordIncidents(result.events, state.clubId);

    // The other nine fixtures.
    var otherResults = [];
    round.forEach(function (fixture) {
      if (fixture === mine) return;
      var ai = simulateAiFixture(fixture);
      fixture.played = true;
      fixture.hg = ai.homeGoals;
      fixture.ag = ai.awayGoals;
      applyResult(state.table, fixture.home, fixture.away, fixture.hg, fixture.ag);
      ai.events.forEach(function (ev) {
        if (ev.scored) state.scorers[ev.shooterId] = (state.scorers[ev.shooterId] || 0) + 1;
      });
      otherResults.push({
        home: DB.teamsById[fixture.home].name,
        away: DB.teamsById[fixture.away].name,
        hg: fixture.hg, ag: fixture.ag
      });
    });

    var prize = outcome === "win" ? CONFIG.winPrize : outcome === "draw" ? CONFIG.drawPrize : CONFIG.lossPrize;
    state.budget += prize;
    state.round += 1;

    var summary = {
      round: roundIndex + 1,
      isHome: isHome,
      opponent: oppClub,
      venue: venue,
      myGoals: myGoals,
      oppGoals: oppGoals,
      outcome: outcome,
      myChances: myChances,
      oppChances: oppChances,
      myRatings: isHome ? result.homeRatings : result.awayRatings,
      oppRatings: isHome ? result.awayRatings : result.homeRatings,
      myTactic: tacticKey || null,
      events: result.events.map(function (ev) {
        var mineEvent = (ev.side === "home") === isHome;
        return {
          minute: ev.minute,
          side: mineEvent ? "home" : "away",
          scored: ev.scored,
          shooterId: ev.shooterId,
          shooterName: ev.shooterName,
          line: ev.line,
          type: ev.type
        };
      }),
      prize: prize,
      otherResults: otherResults,
      table: sortedTable(state.table),
      position: userPosition(state.table),
      // side "home" always means your club in a summary.
      scorers: result.events.filter(function (ev) { return ev.scored; }).map(function (ev) {
        return {
          minute: ev.minute,
          side: (ev.side === "home") === isHome ? "home" : "away",
          name: ev.shooterName
        };
      })
    };

    // Save the essentials for the post-match screen after a page reload.
    state.lastResult = {
      round: summary.round,
      opponentId: oppId,
      isHome: isHome,
      myGoals: myGoals,
      oppGoals: oppGoals,
      outcome: outcome,
      venue: venue,
      prize: prize,
      scorers: summary.scorers
    };
    state.matchLog.push({
      round: summary.round,
      opponentId: oppId,
      isHome: isHome,
      gf: myGoals,
      ga: oppGoals,
      outcome: outcome
    });
    saveState();
    return summary;
  }

  /*
    Called after matchday 20 has been played and the user presses Continue.
    Crowns the champion, works out prizes and trophies, and switches the
    phase to "review". Returns the season review object.
  */
  function finishSeason() {
    if (state.phase !== "season" || state.round < CONFIG.seasonGames) return state.seasonReview;

    var rows = sortedTable(state.table);
    var championId = rows[0].teamId;
    var userPos = userPosition(state.table);
    var userRow = rows[userPos - 1];
    var isChampion = championId === state.clubId;

    var scorerRows = topScorers();
    var boot = scorerRows[0] || null;
    var bootIsMine = !!(boot && boot.isMine);

    var positionPrize = CONFIG.positionPrizes[Math.min(userPos - 1, CONFIG.positionPrizes.length - 1)];
    var bootPrize = bootIsMine ? CONFIG.goldenBootPrize : 0;
    var totalPrize = positionPrize + bootPrize;

    if (isChampion) {
      state.titles.league += 1;
      state.history.push({ season: state.season, title: "League Champions", detail: userRow.pts + " points · " + userRow.w + "W " + userRow.d + "D " + userRow.l + "L" });
    }
    if (bootIsMine) {
      state.titles.goldenBoot += 1;
      state.history.push({ season: state.season, title: "Golden Boot", detail: boot.player.name + " — " + boot.goals + " goals" });
    }
    state.budget += totalPrize;

    state.matchLog.forEach(function (entry) { entry.season = state.season; });

    state.seasonReview = {
      season: state.season,
      championId: championId,
      championName: DB.teamsById[championId].name,
      isChampion: isChampion,
      userPos: userPos,
      userPts: userRow.pts,
      positionPrize: positionPrize,
      bootIsMine: bootIsMine,
      bootName: boot ? boot.player.name : "",
      bootGoals: boot ? boot.goals : 0,
      bootTeam: boot ? (boot.teamId ? DB.teamsById[boot.teamId].name : "—") : "",
      bootPrize: bootPrize,
      totalPrize: totalPrize,
      table: rows,
      topScorers: scorerRows.slice(0, 10)
    };
    state.phase = "review";
    saveState();
    return state.seasonReview;
  }

  // Starts the next season: fresh table, fixtures, scoring chart and match log.
  function startNextSeason() {
    if (!state || state.phase !== "review") return;
    var season = state.season + 1;
    var teamIds = DB.teams.map(function (t) { return t.id; });
    state.season = season;
    state.round = 0;
    state.phase = "season";
    state.table = createTable(teamIds);
    state.fixtures = buildFixtures(teamIds, makeRng(hashString(state.clubId + "-season-" + season)));
    state.scorers = {};
    state.status = {};
    state.matchLog = [];
    state.lastResult = null;
    state.seasonReview = null;
    saveState();
  }

  // Buys a player into the first empty slot of their position.
  function signPlayer(playerId) {
    var player = playerById(playerId);
    var check = canSign(player);
    if (!check.ok) return check;
    var slot = missingSlots().filter(function (s) { return s.pos === player.pos; })[0];
    if (slot) state.squad[slot.index] = player.id;
    else state.bench.push(player.id);
    state.budget -= player.value;
    saveState();
    return { ok: true, reason: "" };
  }

  // Sells the player in slot `index`. Returns the fee, or 0 if empty.
  function sellPlayer(index) {
    var player = playerById(state.squad[index]);
    if (!player) return 0;
    state.squad[index] = null;
    state.budget += player.value;
    saveState();
    return player.value;
  }

  // A formation switch only re-arranges the same eleven players, so it is
  // allowed only when your current squad already covers every new slot.
  function canChangeFormation(formationKey) {
    if (!FORMATIONS[formationKey]) return false;
    var have = {};
    state.squad.concat(state.bench).filter(Boolean).map(playerById).forEach(function (p) { have[p.pos] = (have[p.pos] || 0) + 1; });
    var need = neededByPos(formationKey);
    return Object.keys(need).every(function (pos) { return (have[pos] || 0) >= need[pos]; });
  }

  function changeFormation(formationKey) {
    if (!canChangeFormation(formationKey)) return false;
    var pool = state.squad.concat(state.bench).filter(Boolean).map(playerById);
    var used = {};
    state.squad = slotsOf(formationKey).map(function (slot) {
      var pick = null;
      pool.forEach(function (p) {
        if (used[p.id] || p.pos !== slot.pos) return;
        if (!pick || p.ovr > pick.ovr) pick = p;
      });
      used[pick.id] = true;
      return pick.id;
    });
    state.bench = pool.filter(function (p) { return !used[p.id]; }).map(function (p) { return p.id; });
    state.formation = formationKey;
    saveState();
    return true;
  }

  /* ========================================================================
     9. SHARED UI HELPERS
     ======================================================================== */

  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function esc(value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function money(millions) {
    return "$" + millions + "M";
  }

  function lastNameOf(player) {
    return player.name.split(" ").slice(-1)[0];
  }

  var toastTimer = null;
  function showToast(message) {
    var el = $("#toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { el.classList.remove("is-visible"); }, 2600);
  }

  function crestHtml(team, size) {
    return '<span class="crest crest--' + (size || "md") + '" style="--c1:' + team.c1 + ";--c2:" + team.c2 +
      '" aria-hidden="true">' + esc(team.code) + "</span>";
  }

  function statBar(label, value, side) {
    return '<div class="statbar ' + (side || "") + '"><span class="statbar__label">' + label +
      '</span><span class="statbar__track"><span class="statbar__fill" style="width:' +
      clamp((value - 50) / 45 * 100, 4, 100).toFixed(0) + '%"></span></span>' +
      '<span class="statbar__value">' + value + "</span></div>";
  }

  // Renders a formation on a pitch. `players` aligns with the formation slots.
  function pitchHtml(slots, players, options) {
    options = options || {};
    return '<div class="pitch ' + (options.className || "") + '">' +
      '<div class="pitch__grass" aria-hidden="true"></div>' +
      slots.map(function (slot, index) {
        var player = players ? players[index] : null;
        var style = "left:" + (slot.c / 12 * 100).toFixed(2) + "%;top:" + ((slot.r - 0.45) / 5 * 100).toFixed(2) + "%;";
        var inner;
        var cls = "pitch__slot";
        var attrs = "";
        if (player) {
          cls += " is-filled";
          inner = '<span class="pitch__pos">' + slot.pos + '</span>' +
            '<span class="pitch__name">' + esc(lastNameOf(player)) + '</span>' +
            '<span class="pitch__ovr">' + player.ovr + "</span>";
        } else {
          cls += " is-empty";
          inner = '<span class="pitch__pos">' + slot.pos + '</span><span class="pitch__plus">+</span>';
        }
        if (options.interactive) {
          var key = "x:" + index;
          attrs = ' data-action="card" data-card="' + key + '" role="button" tabindex="0"';
          if (picked === key) cls += " is-picked";
          if (player && isOut(player.id)) cls += " is-out";
          if (player) inner += '<span class="pitch__flag">' + (player.pos !== slot.pos ? "⚠ " + player.pos : "") + badges(player.id) + "</span>";
        }
        return '<div class="' + cls + '" style="' + style + '"' + attrs + ">" + inner + "</div>";
      }).join("") +
      "</div>";
  }

  function formDots(formationKey) {
    var slots = slotsOf(formationKey);
    return '<span class="formdots" aria-hidden="true">' + slots.map(function (slot) {
      return '<i style="left:' + (slot.c / 12 * 100).toFixed(1) + "%;top:" + ((slot.r - 0.4) / 5 * 100).toFixed(1) + '%"></i>';
    }).join("") + "</span>";
  }

  // Small modal used for confirmations (Reset career, overwrite save).
  function openModal(title, bodyHtml, actions) {
    var root = $("#modalRoot") || (function () {
      var div = document.createElement("div");
      div.id = "modalRoot";
      document.body.appendChild(div);
      return div;
    })();
    root.innerHTML =
      '<div class="modal-backdrop" data-action="modal-close">' +
      '<div class="modal" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
      '<h2 class="modal__title">' + esc(title) + "</h2>" +
      '<div class="modal__body">' + bodyHtml + "</div>" +
      '<div class="modal__actions">' +
      actions.map(function (action) {
        return '<button type="button" class="btn ' + (action.className || "") + '" data-action="' + action.action +
          '"' + (action.slot !== undefined ? ' data-slot="' + action.slot + '"' : "") + ">" + esc(action.label) + "</button>";
      }).join("") +
      "</div></div></div>";
    root.setAttribute("data-open", "true");
    var first = root.querySelector("button");
    if (first) first.focus();
  }

  function closeModal() {
    var root = $("#modalRoot");
    if (root) {
      root.innerHTML = "";
      root.removeAttribute("data-open");
    }
  }

  function goToGame() {
    window.location.href = "game.html";
  }

  /* ========================================================================
     10. START PAGE (index.html)
     ------------------------------------------------------------------------
     Pick a club -> pick a formation -> see the XI -> start the career.
     ======================================================================== */

  var startPick = { clubId: null, formation: "4-3-3" };

  function formationOptionsFor(clubId, formationKey) {
    var pool = DB.players.filter(function (p) { return p.clubId === clubId; });
    return bestLineupFromPool(pool, formationKey);
  }

  function clubOverall(team) {
    return Math.round((team.atk + team.mid + team.def) / 3);
  }

  var pendingStart = null;

  function renderStart() {
    var main = $("#startMain");
    if (!main) return;
    var existing = loadState();
    var club = startPick.clubId ? DB.teamsById[startPick.clubId] : null;
    var html = "";

    html += '<section class="hero">' +
      '<div class="hero__copy">' +
      '<p class="hero__kicker">Football Fantasy Manager · 20 clubs · 20 matchdays</p>' +
      "<h1>Pick a club.<br>Pick a shape.<br><em>Pick your fights.</em></h1>" +
      '<p class="lede">Prama League is a full season in nine seconds: ' +
      "sign a squad, set your tactics, play every matchday live and spend your prize money on the players who will win it next year.</p>" +
      "</div>" +
      '<div class="hero__board" aria-hidden="true">' +
      '<p class="hero__board-top"><span class="pulse"></span> Live commentary</p>' +
      '<p class="hero__board-score"><span>MCT</span><b>2</b><i>–</i><b>1</b><span>LVR</span></p>' +
      '<p class="hero__board-clock">78\' · second half · chances 6 – 4</p>' +
      '<p class="hero__board-line"><b>78\'</b>GOAL! Zack Jelavic cuts inside from the wing and curls it into the far corner.</p>' +
      "</div>" +
      "</section>";

    if (existing) {
      var savedClub = DB.teamsById[existing.clubId];
      html += '<section class="resume">' +
        crestHtml(savedClub, "lg") +
        '<div class="resume__text"><p class="resume__label">Career in progress</p>' +
        '<p class="resume__title">' + esc(savedClub.name) + " · Season " + existing.season +
        " · " + (existing.phase === "review" ? "Season complete" : "Matchday " + Math.min(existing.round + 1, CONFIG.seasonGames) + " of " + CONFIG.seasonGames) + "</p>" +
        '<p class="resume__meta">' + money(existing.budget) + " in the bank · " + existing.titles.league + " league title" + (existing.titles.league === 1 ? "" : "s") +
        " · " + existing.titles.goldenBoot + " Golden Boot" + (existing.titles.goldenBoot === 1 ? "" : "s") + "</p></div>" +
        '<div class="resume__actions"><a class="btn btn--gold" href="game.html">Continue career</a></div>' +
        "</section>";
    }

    // Step 1 — club picker
    html += '<section class="step" id="stepClub">' +
      '<div class="step__head"><span class="step__num">1</span><div><h2>Choose your club</h2>' +
      "<p>The board expects survival first, glory later. Every club brings its own squad and its own ceiling.</p></div></div>" +
      '<div class="club-grid">' +
      DB.teams.map(function (team) {
        var selected = team.id === startPick.clubId;
        return '<button type="button" class="club-pick' + (selected ? " is-selected" : "") + '" data-action="pick-club" data-club="' +
          team.id + '" aria-pressed="' + selected + '">' +
          crestHtml(team, "md") +
          '<span class="club-pick__text"><span class="club-pick__name">' + esc(team.name) + "</span>" +
          '<span class="club-pick__meta">' + team.formation + " · OVR " + clubOverall(team) + "</span></span>" +
          '<span class="club-pick__ovr" title="Attack / Midfield / Defence"><i>' + team.atk + "</i><i>" + team.mid + "</i><i>" + team.def + "</i></span>" +
          "</button>";
      }).join("") +
      "</div></section>";

    // Step 2 — formation picker
    html += '<section class="step" id="stepShape">' +
      '<div class="step__head"><span class="step__num">2</span><div><h2>Choose your shape</h2>' +
      "<p>This is the formation your XI lines up in all season. You can only sign players who fit an empty slot.</p></div></div>" +
      '<div class="shape-grid">' +
      Object.keys(FORMATIONS).map(function (key) {
        var f = FORMATIONS[key];
        var selected = key === startPick.formation;
        return '<button type="button" class="shape-pick' + (selected ? " is-selected" : "") + '" data-action="pick-shape" data-shape="' + key +
          '" aria-pressed="' + selected + '"><span class="shape-pick__pitch">' + formDots(key) + "</span>" +
          '<span class="shape-pick__label">' + f.label + "</span><span class=\"shape-pick__blurb\">" + esc(f.blurb) + "</span></button>";
      }).join("") +
      "</div></section>";

    // Step 3 — projected XI
    html += '<section class="step" id="stepXI">' +
      '<div class="step__head"><span class="step__num">3</span><div><h2>Check your starting XI</h2>' +
      "<p>These are the best eleven at the club for your shape. You can reshape the squad in the transfer market once the season starts.</p></div></div>";

    if (!club) {
      html += '<div class="empty-note">Pick a club above to see the XI it would start the season with.</div>';
    } else {
      var slots = slotsOf(startPick.formation);
      var lineup = formationOptionsFor(club.id, startPick.formation);
      var ratings = computeRatings(lineup, null);
      html += '<div class="xi-preview">' +
        '<div class="xi-preview__pitch">' + pitchHtml(slots, lineup) + "</div>" +
        '<aside class="xi-preview__panel">' +
        '<div class="xi-preview__club">' + crestHtml(club, "md") + '<div><p class="xi-preview__name">' + esc(club.name) + "</p>" +
        '<p class="xi-preview__shape">' + startPick.formation + " · " + club.formation + " is their natural shape</p></div></div>" +
        '<div class="rating-row"><span class="rating-big">' + ratings.ovr + '</span><span class="rating-big__label">Squad overall</span></div>' +
        statBar("Attack", ratings.atk) + statBar("Midfield", ratings.mid) + statBar("Defence", ratings.def) +
        '<ul class="xi-preview__list">' + lineup.map(function (player) {
          return "<li><span><b>" + player.ovr + "</b> " + player.pos + "</span> " + esc(player.name) + "<i>" + money(player.value) + "</i></li>";
        }).join("") + "</ul>" +
        '<p class="xi-preview__note">Opening budget ' + money(CONFIG.startBudget) + " · " + money(CONFIG.winPrize) + " per win · " +
        money(CONFIG.positionPrizes[0]) + " to the champions</p>" +
        '<button type="button" class="btn btn--gold btn--big" data-action="start-career">Start the season</button>' +
        "</aside></div>";
    }
    html += "</section>";

    main.innerHTML = html;
  }

  function startCareerFlow() {
    if (!startPick.clubId) {
      showToast("Pick a club first");
      return;
    }
    var existing = loadState();
    var begin = function () {
      state = createCareer(startPick.clubId, startPick.formation);
      saveState();
      goToGame();
    };
    if (existing) {
      var oldClub = DB.teamsById[existing.clubId];
      openModal("Start a new career?",
        "<p>Your current career with <b>" + esc(oldClub.name) + "</b> (Season " + existing.season +
        ") will be wiped, including its Trophy Hall.</p>",
        [
          { label: "Keep my career", action: "modal-close" },
          { label: "Wipe and start new", action: "confirm-start", className: "btn--danger" }
        ]);
      pendingStart = begin;
      return;
    }
    begin();
  }

  /* ========================================================================
     11. GAME HUB (game.html)
     ======================================================================== */

  var gameUI = {
    tab: "matchday",
    tactic: null,
    live: null,          // { summary, minute, idx, timer, finished }
    marketPos: "ALL",
    marketSource: "ALL"
  };

  var TAB_LIST = [
    { key: "matchday", label: "Matchday" },
    { key: "squad", label: "Squad" },
    { key: "transfers", label: "Transfers" },
    { key: "league", label: "League" },
    { key: "trophies", label: "Trophies" }
  ];

  function myClub() {
    return DB.teamsById[state.clubId];
  }

  function myPlayers() {
    return fielded().filter(Boolean);
  }

  function squadComplete() {
    return missingSlots().length === 0;
  }

  function ordinal(n) {
    var s = ["th", "st", "nd", "rd"];
    var v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }

  function opponentForCurrentRound() {
    var fixture = userFixture();
    if (!fixture) return null;
    var isHome = fixture.home === state.clubId;
    var oppId = isHome ? fixture.away : fixture.home;
    return { club: DB.teamsById[oppId], isHome: isHome, players: lineupForClub(oppId).filter(Boolean) };
  }

  function renderNoCareer() {
    var main = $("#gameMain");
    if (!main) return;
    var info = $("#topbarInfo");
    if (info) info.innerHTML = "";
    var tabs = $("#tabs");
    if (tabs) tabs.innerHTML = "";
    main.innerHTML = '<section class="empty-state"><p class="hero__kicker">No career yet</p>' +
      "<h1>There is no save to load.</h1>" +
      '<p class="lede">Pick a club and a formation on the start page and your career will begin straight away.</p>' +
      '<a class="btn btn--gold btn--big" href="index.html">Go to the start page</a></section>';
  }

  function renderTopbar() {
    var club = myClub();
    var info = $("#topbarInfo");
    if (!info) return;
    // Keep the old money and position on screen until the replay ends.
    if (gameUI.live && !gameUI.live.finished) return;
    var where = state.phase === "review"
      ? "Season " + state.season + " · Complete"
      : "Season " + state.season + " · Matchday " + Math.min(state.round + 1, CONFIG.seasonGames) + "/" + CONFIG.seasonGames;
    info.innerHTML =
      '<span class="chip chip--club">' + crestHtml(club, "sm") + "<b>" + esc(club.name) + "</b></span>" +
      '<span class="chip">' + where + "</span>" +
      '<span class="chip chip--money">' + money(state.budget) + "</span>" +
      '<span class="chip">' + ordinal(userPosition(state.table)) + " in the table</span>";
  }

  function renderTabs() {
    var nav = $("#tabs");
    if (!nav) return;
    nav.innerHTML = TAB_LIST.map(function (tab) {
      var active = tab.key === gameUI.tab;
      var flag = tab.key === "transfers" && !squadComplete() ? '<span class="tab__flag" aria-label="Squad needs a player">!</span>' : "";
      return '<button type="button" class="tab' + (active ? " is-active" : "") + '" data-action="tab" data-tab="' + tab.key + '"' +
        (active ? ' aria-current="page"' : "") + ">" + tab.label + flag + "</button>";
    }).join("");
  }

  function renderGame() {
    if (!state) { renderNoCareer(); return; }
    renderTopbar();
    renderTabs();
    var main = $("#gameMain");
    if (!main) return;
    if (gameUI.tab === "matchday") renderMatchday(main);
    else if (gameUI.tab === "squad") renderSquad(main);
    else if (gameUI.tab === "transfers") renderTransfers(main);
    else if (gameUI.tab === "league") renderLeague(main);
    else renderTrophies(main);
  }

  /* ---------- Matchday: pre-match ---------- */

  function tacticCardHtml(key, selected, oppRatings) {
    var t = TACTICS[key];
    var projected = computeRatings(myPlayers(), key);
    var chances = projectChances(projected.mid, key, oppRatings.mid, null);
    return '<button type="button" class="tactic' + (selected ? " is-selected" : "") + '" data-action="pick-tactic" data-tactic="' + key +
      '" aria-pressed="' + selected + '">' +
      '<span class="tactic__name">' + t.name + "</span>" +
      '<span class="tactic__blurb">' + esc(t.blurb) + "</span>" +
      '<span class="tactic__effects">' + t.effects.map(function (e) { return "<i>" + esc(e) + "</i>"; }).join("") + "</span>" +
      '<span class="tactic__projection">' +
      "<span>ATK <b>" + projected.atk + "</b> · MID <b>" + projected.mid + "</b> · DEF <b>" + projected.def + "</b></span>" +
      "<span>Chances: you <b>" + chances.home + "</b> · them <b>" + chances.away + "</b></span>" +
      "</span></button>";
  }

  function preMatchHtml() {
    var club = myClub();
    var opp = opponentForCurrentRound();
    var roundNo = state.round + 1;
    var complete = squadComplete();
    var myBase = computeRatings(myPlayers(), null);
    var oppBase = computeRatings(opp.players, null);
    var missing = missingSlots();
    gameUI.tactic = state.tactic || null;

    var html = '<section class="fixture">' +
      '<header class="fixture__head">' +
      '<p class="kicker">Matchday ' + roundNo + " of " + CONFIG.seasonGames + (roundNo === CONFIG.seasonGames ? " · Opening-day rematch" : "") + "</p>" +
      '<p class="fixture__venue">' + (opp.isHome ? "Home at " + esc(club.name) + " Stadium" : "Away at " + esc(opp.club.name) + " Stadium") + "</p>" +
      "</header>";

    if (!complete) {
      html += '<div class="warn"><b>Your XI is not complete.</b> You still need ' +
        missing.map(function (slot) { return "<b>" + slot.pos + "</b>"; }).join(", ") +
        '. <button type="button" class="btn btn--small btn--gold" data-action="tab" data-tab="transfers">Open the transfer market</button></div>';
    }

    var out = state.squad.filter(function (id) { return id && isOut(id); });
    if (out.length) {
      html += '<div class="warn"><b>Unavailable:</b> ' + out.map(function (id) { return esc(playerById(id).name) + badges(id); }).join(", ") +
        '. Fit bench players replace them at kick-off, or choose yourself in the Squad tab.</div>';
    }

    html += '<div class="versus">' +
      '<div class="versus__side">' + crestHtml(club, "xl") + '<p class="versus__name">' + esc(club.name) + "</p>" +
      '<p class="versus__ratings">OVR ' + myBase.ovr + " · ATK " + myBase.atk + " · MID " + myBase.mid + " · DEF " + myBase.def + "</p></div>" +
      '<div class="versus__mid"><span>' + myBase.ovr + "</span><i>v</i><span>" + oppBase.ovr + "</span></div>" +
      '<div class="versus__side is-away">' + crestHtml(opp.club, "xl") + '<p class="versus__name">' + esc(opp.club.name) + "</p>" +
      '<p class="versus__ratings">OVR ' + oppBase.ovr + " · ATK " + oppBase.atk + " · MID " + oppBase.mid + " · DEF " + oppBase.def + "</p></div>" +
      "</div>";

    html += '<div class="tactic-block"><h2 class="section-title">Your tactic</h2>' +
      '<p class="section-sub">Pick once and it stays until you change it. High Pressure and Tiki-Taka change how many chances are created; Wingplay changes who creates them.</p>' +
      '<div class="tactic-grid">' +
      ["high", "wings", "tiki"].map(function (key) {
        return tacticCardHtml(key, gameUI.tactic === key, oppBase);
      }).join("") +
      "</div></div>";

    html += '<div class="kickoff-row">' +
      '<p class="kickoff-row__hint">' + (gameUI.tactic ? "Tactic set: " + TACTICS[gameUI.tactic].name + ". The rival plays without a tactic." : "Choose a tactic to unlock kick-off.") + "</p>" +
      '<button type="button" class="btn btn--gold btn--big" data-action="kickoff"' + (gameUI.tactic && complete ? "" : " disabled") + ">Kick off</button>" +
      "</div></section>";

    return html;
  }

  /* ---------- Matchday: live commentary ---------- */

  function liveHtml(summary) {
    var club = myClub();
    var opp = summary.opponent;
    return '<section class="live">' +
      '<div class="scoreboard">' +
      '<div class="scoreboard__side">' + crestHtml(club, "lg") + "<span>" + esc(club.name) + "</span></div>" +
      '<div class="scoreboard__score"><b id="scoreHome">0</b><i>–</i><b id="scoreAway">0</b></div>' +
      '<div class="scoreboard__side is-away">' + crestHtml(opp, "lg") + "<span>" + esc(opp.name) + "</span></div>" +
      '<div class="scoreboard__clock"><b id="liveClock">0\'</b><span id="liveStatus">Kick-off</span></div>' +
      "</div>" +
      '<div class="live__meta"><span>Matchday ' + summary.round + "</span><span>" + esc(summary.venue) + "</span><span>Tactic: " + esc(summary.myTactic ? TACTICS[summary.myTactic].name : "None") + "</span></div>" +
      '<ol class="feed" id="feed" aria-live="polite"></ol>' +
      '<div class="live__actions"><button type="button" class="btn btn--ghost" data-action="skip">Skip commentary</button></div>' +
      "</section>";
  }

  function appendFeed(html, kind) {
    var feed = $("#feed");
    if (!feed) return;
    var item = document.createElement("li");
    item.className = "feed__item" + (kind ? " feed__item--" + kind : "");
    item.innerHTML = html;
    feed.appendChild(item);
    feed.scrollTop = feed.scrollHeight;
  }

  function feedEventHtml(ev) {
    return '<span class="feed__min">' + ev.minute + "'</span>" +
      '<span class="feed__dot feed__dot--' + ev.side + (ev.scored ? " is-goal" : "") + '"></span>' +
      '<span class="feed__text">' + esc(ev.line) + "</span>";
  }

  function updateLiveScore(home, away) {
    var a = $("#scoreHome");
    var b = $("#scoreAway");
    if (a) a.textContent = home;
    if (b) b.textContent = away;
  }

  function kickOff() {
    if (!gameUI.tactic || !squadComplete() || state.round >= CONFIG.seasonGames) return;
    var summary = playMatchday(gameUI.tactic);
    if (!summary) return;
    gameUI.live = { summary: summary, minute: 0, idx: 0, timer: null, finished: false, home: 0, away: 0, half: false };
    renderGame();
    startReplay();
  }

  function startReplay() {
    var live = gameUI.live;
    if (!live) return;
    var summary = live.summary;

    appendFeed('<span class="feed__min">0\'</span><span class="feed__dot"></span><span class="feed__text">' +
      esc(fillLine(pickTemplate(KICKOFF_LINES, Math.random), { V: summary.venue })) + "</span>", "info");

    function step() {
      if (!gameUI.live || gameUI.live !== live || live.finished) return;
      live.minute += 1;
      var gotGoal = false;

      while (live.idx < summary.events.length && summary.events[live.idx].minute <= live.minute) {
        var ev = summary.events[live.idx];
        live.idx += 1;
        if (ev.scored) {
          if (ev.side === "home") live.home += 1; else live.away += 1;
          gotGoal = true;
        }
        appendFeed(feedEventHtml(ev), ev.type || (ev.scored ? "goal" : "miss"));
      }
      updateLiveScore(live.home, live.away);

      var clock = $("#liveClock");
      var status = $("#liveStatus");
      if (live.minute === 45 && !live.half) {
        live.half = true;
        appendFeed('<span class="feed__min">45\'</span><span class="feed__dot"></span><span class="feed__text">' +
          esc(fillLine(pickTemplate(HALFTIME_LINES, Math.random), { V: summary.venue })) + "</span>", "info");
      }
      if (clock) clock.textContent = live.minute + "'";
      if (status) status.textContent = live.minute < 45 ? "First half" : "Second half";

      if (live.minute >= 90) {
        finishReplay();
        return;
      }
      live.timer = window.setTimeout(step, gotGoal ? 650 : 80);
    }

    live.timer = window.setTimeout(step, 450);
  }

  function finishReplay() {
    var live = gameUI.live;
    if (!live || live.finished) return;
    live.finished = true;
    window.clearTimeout(live.timer);
    // Leave the final score on the board for a beat, then show the report.
    window.setTimeout(function () {
      if (gameUI.live === live) renderGame();
    }, 900);
  }

  function skipReplay() {
    var live = gameUI.live;
    if (!live) return;
    live.finished = true;
    window.clearTimeout(live.timer);
    renderGame();
  }

  /* ---------- Matchday: post-match & season review ---------- */

  function resultWord(outcome) {
    return outcome === "win" ? "Win" : outcome === "draw" ? "Draw" : "Defeat";
  }

  function scorersListHtml(scorers, homeName, awayName) {
    if (!scorers.length) return '<p class="post__none">No goals — a clean sheet for both keepers.</p>';
    var home = scorers.filter(function (s) { return s.side === "home"; });
    var away = scorers.filter(function (s) { return s.side === "away"; });
    function side(list) {
      return list.length
        ? "<ul>" + list.map(function (s) { return "<li><span>" + s.minute + "'</span> " + esc(s.name) + "</li>"; }).join("") + "</ul>"
        : '<p class="post__none">—</p>';
    }
    return '<div class="post__scorers"><div><h3>' + esc(homeName) + "</h3>" + side(home) + "</div>" +
      '<div class="is-away"><h3>' + esc(awayName) + "</h3>" + side(away) + "</div></div>";
  }

  function postMatchHtml(summary) {
    var club = myClub();
    var opp = summary.opponent;
    var word = resultWord(summary.outcome);
    var cls = summary.outcome === "win" ? "is-win" : summary.outcome === "loss" ? "is-loss" : "is-draw";
    var tableRows = sortedTable(state.table);
    var myRow = tableRows[userPosition(state.table) - 1];
    var live = gameUI.live && gameUI.live.summary === summary;

    return '<section class="post ' + cls + '">' +
      '<header class="post__head"><p class="kicker">Full time · Matchday ' + summary.round + "</p>" +
      '<h1 class="post__word">' + word + "</h1>" +
      '<p class="post__line">' + esc(club.name) + " " + summary.myGoals + "–" + summary.oppGoals + " " + esc(opp.name) +
      (summary.outcome === "win" ? " · three points" : summary.outcome === "draw" ? " · a point each" : " · nothing from the game") + "</p></header>" +
      '<div class="post__grid">' +
      '<div class="post__main">' +
      '<div class="post__score"><div class="post__team">' + crestHtml(club, "lg") + "<span>" + esc(club.name) + "</span></div>" +
      '<div class="post__digits"><b>' + summary.myGoals + "</b><i>–</i><b>" + summary.oppGoals + "</b></div>" +
      '<div class="post__team is-away"><span>' + esc(opp.name) + "</span>" + crestHtml(opp, "lg") + "</div></div>" +
      scorersListHtml(summary.scorers, club.name, opp.name) +
      '<dl class="post__stats">' +
      "<div><dt>Chances created</dt><dd>" + summary.myChances + " – " + summary.oppChances + "</dd></div>" +
      "<div><dt>Your ratings" + (live ? " (with tactic)" : "") + "</dt><dd>ATK " + summary.myRatings.atk + " · MID " + summary.myRatings.mid + " · DEF " + summary.myRatings.def + "</dd></div>" +
      "<div><dt>Tactic</dt><dd>" + esc(summary.myTactic ? TACTICS[summary.myTactic].name : live ? "None" : "Not saved — view the league table for the full picture") + "</dd></div>" +
      "<div><dt>Match prize</dt><dd class=\"gold\">+" + money(summary.prize) + "</dd></div>" +
      "</dl>" +
      '<p class="post__pos">' + ordinal(summary.position) + " in the table on " + myRow.pts + " points · Budget now " + money(state.budget) + "</p>" +
      '<button type="button" class="btn btn--gold btn--big" data-action="continue-match">' +
      (state.round >= CONFIG.seasonGames ? "See the season review" : "Continue to matchday " + (state.round + 1)) + "</button>" +
      "</div>" +
      '<aside class="post__other"><h3 class="section-title">Elsewhere on matchday ' + summary.round + '</h3><ul class="others">' +
      summary.otherResults.map(function (r) {
        return "<li><span>" + esc(r.home) + "</span><b>" + r.hg + "–" + r.ag + "</b><span>" + esc(r.away) + "</span></li>";
      }).join("") + "</ul></aside>" +
      "</div></section>";
  }

  // Rebuild the report from the saved lastResult (e.g. after a page reload).
  function postMatchFromLast() {
    var last = state.lastResult;
    var roundFixtures = state.fixtures[last.round - 1] || [];
    return postMatchHtml({
      round: last.round,
      opponent: DB.teamsById[last.opponentId],
      venue: last.venue,
      myGoals: last.myGoals,
      oppGoals: last.oppGoals,
      outcome: last.outcome,
      myChances: "—",
      oppChances: "—",
      myRatings: computeRatings(myPlayers(), null),
      myTactic: null,
      scorers: last.scorers,
      prize: last.prize,
      otherResults: roundFixtures.filter(function (f) {
        return f.home !== state.clubId && f.away !== state.clubId;
      }).map(function (f) {
        return { home: DB.teamsById[f.home].name, away: DB.teamsById[f.away].name, hg: f.hg, ag: f.ag };
      }),
      position: userPosition(state.table)
    });
  }

  function continueAfterMatch() {
    state.lastResult = null;
    saveState();
    gameUI.live = null;
    gameUI.tactic = null;
    if (state.round >= CONFIG.seasonGames && state.phase === "season") {
      finishSeason();
    }
    renderGame();
    window.scrollTo(0, 0);
  }

  function reviewHtml() {
    var rv = state.seasonReview;
    if (!rv) return "";
    var club = myClub();
    var champ = DB.teamsById[rv.championId];
    var silverware = [];
    if (rv.isChampion) silverware.push("League Champions");
    if (rv.bootIsMine) silverware.push("Golden Boot");

    return '<section class="review">' +
      '<header class="review__head' + (rv.isChampion ? " is-champion" : "") + '">' +
      '<p class="kicker">Season ' + rv.season + " complete</p>" +
      (rv.isChampion
        ? '<h1 class="review__title">Champions.</h1><p class="review__sub">' + esc(club.name) + " are top of the pile with " + rv.userPts + " points. The trophy is yours.</p>"
        : '<h1 class="review__title">' + esc(champ.name) + ' take the title.</h1><p class="review__sub">You finished ' + ordinal(rv.userPos) + " with " + rv.userPts + " points.</p>") +
      '<div class="review__champ">' + crestHtml(champ, "md") + "<span>" + esc(champ.name) + " · champions</span>" +
      '<span class="review__silver">' + (silverware.length ? "Your silverware: " + silverware.join(" + ") : "No silverware this season") + "</span></div>" +
      "</header>" +
      '<div class="review__grid">' +
      '<div class="review__prizes panel">' +
      '<h2 class="section-title">Prize money</h2>' +
      '<ul class="prizes">' +
      "<li><span>League finish (" + ordinal(rv.userPos) + ")</span><b>" + money(rv.positionPrize) + "</b></li>" +
      "<li><span>Golden Boot bonus" + (rv.bootIsMine ? " — " + esc(rv.bootName) + " (" + rv.bootGoals + " goals)" : "") + "</span><b>" + money(rv.bootPrize) + "</b></li>" +
      '<li class="prizes__total"><span>Total added</span><b>' + money(rv.totalPrize) + "</b></li>" +
      "<li><span>Budget for next season</span><b class=\"gold\">" + money(state.budget) + "</b></li>" +
      "</ul>" +
      '<h2 class="section-title">Top scorers</h2>' +
      '<ol class="scorers">' + rv.topScorers.map(function (s) {
        return '<li class="' + (s.isMine ? "is-mine" : "") + '"><span class="scorers__name">' + esc(s.player.name) + '</span><span class="scorers__club">' +
          esc(s.teamId ? DB.teamsById[s.teamId].name : "—") + "</span><b>" + s.goals + "</b></li>";
      }).join("") + "</ol>" +
      '<button type="button" class="btn btn--gold btn--big" data-action="next-season">Start season ' + (rv.season + 1) + "</button>" +
      "</div>" +
      '<div class="programme">' + tableHtml(rv.table, true) + "</div>" +
      "</div></section>";
  }

  function renderMatchday(main) {
    if (state.phase === "review") {
      main.innerHTML = reviewHtml();
      return;
    }
    if (gameUI.live && !gameUI.live.finished) {
      // A replay is running; keep the live DOM and let events arrive.
      if (!$("#feed")) {
        var live = gameUI.live;
        main.innerHTML = liveHtml(live.summary);
        live.summary.events.slice(0, live.idx).forEach(function (ev) {
          appendFeed(feedEventHtml(ev), ev.type || (ev.scored ? "goal" : "miss"));
        });
        updateLiveScore(live.home, live.away);
      }
      return;
    }
    if (gameUI.live && gameUI.live.finished) {
      main.innerHTML = postMatchHtml(gameUI.live.summary);
      return;
    }
    if (state.lastResult) {
      main.innerHTML = postMatchFromLast();
      return;
    }
    if (state.round >= CONFIG.seasonGames) {
      finishSeason();
      main.innerHTML = reviewHtml();
      return;
    }
    main.innerHTML = preMatchHtml();
  }

  /* ========================================================================
     12. SQUAD, TRANSFERS, LEAGUE, TROPHIES
     ======================================================================== */

  // The league table, styled as a matchday-programme cut-out.
  function tableHtml(rows) {
    return '<div class="programme__inner">' +
      '<h3 class="programme__title">Prama League Table</h3>' +
      '<table class="ptable"><thead><tr>' +
      '<th class="ptable__pos">#</th><th class="ptable__club">Club</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GD</th><th class="ptable__pts">Pts</th>' +
      "</tr></thead><tbody>" +
      rows.map(function (row, index) {
        var mine = row.teamId === state.clubId;
        return '<tr class="' + (mine ? "is-mine" : "") + '">' +
          '<td class="ptable__pos">' + (index + 1) + "</td>" +
          '<td class="ptable__club">' + crestHtml(row.team, "xs") + "<span>" + esc(row.team.name) + "</span></td>" +
          "<td>" + row.p + "</td><td>" + row.w + "</td><td>" + row.d + "</td><td>" + row.l + "</td>" +
          "<td>" + (row.gd > 0 ? "+" : "") + row.gd + "</td>" +
          '<td class="ptable__pts">' + row.pts + "</td></tr>";
      }).join("") +
      "</tbody></table>" +
      '<p class="programme__foot">Your club is highlighted. Top of the table after matchday 20 is champion.</p>' +
      "</div>";
  }

  function scorersTableHtml(rows, limit) {
    var list = rows.slice(0, limit || rows.length);
    if (!list.length) return '<p class="empty-note">No goals yet this season — the Golden Boot race starts on matchday 1.</p>';
    return '<ol class="scorers">' + list.map(function (s, i) {
      return '<li class="' + (s.isMine ? "is-mine" : "") + '"><span class="scorers__rank">' + (i + 1) + "</span>" +
        '<span class="scorers__name">' + esc(s.player.name) + "</span>" +
        '<span class="scorers__club">' + esc(s.teamId ? DB.teamsById[s.teamId].name : "—") + "</span>" +
        "<b>" + s.goals + "</b></li>";
    }).join("") + "</ol>";
  }

  /* ---------- Squad ---------- */

  function renderSquad(main) {
    var slots = slotsOf(state.formation);
    var players = squadPlayers();
    var ratings = computeRatings(myPlayers(), null);
    var missing = missingSlots();

    var html = '<div class="squad-grid">' +
      '<section class="panel">' +
      '<div class="panel__head"><h2 class="section-title">Your XI · ' + state.formation + '</h2><span class="panel__hint">' +
      squadPlayers().filter(Boolean).length + " of 11 signed</span></div>" +
      (missing.length
        ? '<p class="warn warn--inline">You need ' + missing.map(function (s) { return "<b>" + s.pos + "</b>"; }).join(", ") +
          " to complete your XI. You cannot kick off until the squad is full.</p>"
        : "") +
      pitchHtml(slots, players, { className: "pitch--squad", interactive: true }) +
      '<h3 class="sub-title">Bench (' + state.bench.length + "/" + BENCH_MAX + ')</h3>' +
      '<p class="panel__hint">Drag a card onto another to swap them, or tap one and then the other.</p>' +
      '<button type="button" class="btn btn--small btn--gold" data-action="auto-pick">Pick best XI</button>' +
      '<ul class="roster">' + state.bench.map(function (id, j) {
        var p = playerById(id);
        return '<li class="roster__row"><div class="bench-card' + (picked === "b:" + j ? " is-picked" : "") + '" data-action="card" data-card="b:' + j +
          '" role="button" tabindex="0"><span class="roster__ovr">' + p.ovr + '</span><span class="roster__name">' + esc(p.name) +
          "<i>" + p.pos + badges(id) + '</i></span></div><button type="button" class="btn btn--small btn--ghost" data-action="sell-bench" data-slot="' + j + '">Sell</button></li>';
      }).join("") + "</ul>" +
      "</section>" +
      '<aside class="panel">' +
      '<div class="rating-row"><span class="rating-big">' + ratings.ovr + '</span><span class="rating-big__label">Squad overall</span></div>' +
      statBar("Attack", ratings.atk) + statBar("Midfield", ratings.mid) + statBar("Defence", ratings.def) +
      '<h3 class="sub-title">Shape</h3>' +
      '<div class="shape-row">' +
      Object.keys(FORMATIONS).map(function (key) {
        var current = key === state.formation;
        var allowed = current || canChangeFormation(key);
        return '<button type="button" class="shape-btn' + (current ? " is-selected" : "") + '" data-action="change-shape" data-shape="' + key + '"' +
          (allowed ? "" : ' disabled title="Your squad does not fit this shape yet"') + ">" + FORMATIONS[key].label + "</button>";
      }).join("") +
      "</div>" +
      '<p class="panel__hint">Changing shape picks from your XI and bench; it only works when they cover the new formation.</p>' +
      '<h3 class="sub-title">Squad list</h3>' +
      '<ul class="roster">' +
      players.map(function (player, index) {
        if (!player) {
          return '<li class="roster__row is-empty"><span class="roster__ovr">–</span>' +
            '<span class="roster__name">' + slots[index].pos + ' slot empty</span>' +
            '<button type="button" class="btn btn--small btn--gold" data-action="tab" data-tab="transfers" data-pos="' + slots[index].pos + '">Sign a ' + slots[index].pos + "</button></li>";
        }
        return '<li class="roster__row"><span class="roster__ovr">' + player.ovr + "</span>" +
          '<span class="roster__name">' + esc(player.name) + '<i>' + player.pos + " · " + money(player.value) + "</i></span>" +
          '<button type="button" class="btn btn--small btn--ghost" data-action="sell" data-slot="' + index + '">Sell</button></li>';
      }).join("") +
      "</ul>" +
      "</aside></div>";

    main.innerHTML = html;
  }

  /* ---------- Transfers ---------- */

  var POSITION_FILTERS = ["ALL", "GK", "LB", "CB", "RB", "CM", "LW", "ST", "RW"];

  function renderTransfers(main) {
    var missing = missingSlots();
    var market = marketPlayers();
    var pos = gameUI.marketPos || "ALL";
    var source = gameUI.marketSource || "ALL";

    var filtered = market.filter(function (entry) {
      if (pos !== "ALL" && entry.player.pos !== pos) return false;
      if (source === "FREE" && entry.fromClub) return false;
      if (source === "CLUB" && !entry.fromClub) return false;
      return true;
    }).sort(function (a, b) {
      return b.player.ovr - a.player.ovr || a.player.value - b.player.value || a.player.name.localeCompare(b.player.name);
    });

    var limit = 70;
    var shown = filtered.slice(0, limit);

    var html = '<div class="market">' +
      '<div class="market__bar panel">' +
      '<div><p class="kicker">Transfer market</p><p class="market__budget">Budget <b>' + money(state.budget) + "</b></p></div>" +
      '<p class="market__need">' + (missing.length
        ? "You need: " + missing.map(function (s) { return '<span class="tag tag--need">' + s.pos + "</span>"; }).join(" ")
        : '<span class="tag tag--ok">Squad complete</span> <span class="market__hint">New signings join your bench.</span>') + "</p>" +
      "</div>" +
      '<div class="market__filters">' +
      '<div class="chips" role="group" aria-label="Filter by position">' +
      POSITION_FILTERS.map(function (p) {
        return '<button type="button" class="chip-btn' + (p === pos ? " is-active" : "") + '" data-action="market-pos" data-pos="' + p + '">' + (p === "ALL" ? "All positions" : p) + "</button>";
      }).join("") +
      "</div>" +
      '<div class="chips" role="group" aria-label="Filter by source">' +
      [["ALL", "Everyone"], ["FREE", "Free agents"], ["CLUB", "At other clubs"]].map(function (pair) {
        return '<button type="button" class="chip-btn' + (pair[0] === source ? " is-active" : "") + '" data-action="market-source" data-source="' + pair[0] + '">' + pair[1] + "</button>";
      }).join("") +
      "</div></div>" +
      '<p class="market__count">' + filtered.length + " player" + (filtered.length === 1 ? "" : "s") + " match" +
      (filtered.length > limit ? " · showing the best " + limit + ", narrow it down with a position filter" : "") + "</p>" +
      '<ul class="market__list">' +
      shown.map(function (entry) {
        var p = entry.player;
        var check = canSign(p);
        return '<li class="mplayer' + (check.ok ? "" : " is-locked") + '">' +
          '<span class="mplayer__ovr">' + p.ovr + "</span>" +
          '<span class="mplayer__pos">' + p.pos + "</span>" +
          '<span class="mplayer__name">' + esc(p.name) + "<i>" + (entry.fromClub ? esc(entry.fromClub.name) : "Free agent") + "</i></span>" +
          '<span class="mplayer__value">' + money(p.value) + "</span>" +
          '<span class="mplayer__action">' +
          (check.ok
            ? '<button type="button" class="btn btn--small btn--gold" data-action="buy" data-player="' + p.id + '">Sign</button>'
            : '<button type="button" class="btn btn--small" disabled>Sign</button><i class="mplayer__why">' + esc(check.reason) + "</i>") +
          "</span></li>";
      }).join("") +
      "</ul>" +
      (shown.length ? "" : '<p class="empty-note">No players match these filters. Try another position or source.</p>') +
      "</div>";

    main.innerHTML = html;
  }

  /* ---------- League ---------- */

  function renderLeague(main) {
    var rows = sortedTable(state.table);
    var scorers = topScorers(25);
    main.innerHTML = '<div class="league-grid">' +
      '<section class="programme">' +
      (state.round === 0 && state.phase === "season" ? '<p class="league__note">Every club is level on zero points. The table comes alive after matchday 1.</p>' : "") +
      tableHtml(rows) + "</section>" +
      '<aside class="panel"><div class="panel__head"><h2 class="section-title">Golden Boot race</h2>' +
      '<span class="panel__hint">Season ' + state.season + "</span></div>" +
      scorersTableHtml(scorers) +
      '<p class="panel__hint">The league\'s top scorer wins the Golden Boot. If it is one of your players, you get ' +
      money(CONFIG.goldenBootPrize) + " and a place in the Trophy Hall.</p></aside></div>";
  }

  /* ---------- Trophies ---------- */

  function renderTrophies(main) {
    var titles = state.titles;
    var seasonsFinished = state.phase === "review" ? state.season : state.season - 1;
    var best = null;
    state.history.forEach(function (h) {
      if (h.title !== "League Champions") return;
      if (best === null || h.season < best) best = h.season;
    });

    var hall = state.history.slice().reverse();

    main.innerHTML = '<div class="trophies">' +
      '<div class="trophy-counters">' +
      '<div class="trophy-counter"><b>' + titles.league + '</b><span>League titles</span></div>' +
      '<div class="trophy-counter"><b>' + titles.goldenBoot + '</b><span>Golden Boots</span></div>' +
      '<div class="trophy-counter"><b>' + seasonsFinished + '</b><span>Seasons completed</span></div>' +
      '<div class="trophy-counter"><b>' + (best !== null ? "S" + best : "—") + '</b><span>First title</span></div>' +
      "</div>" +
      '<section class="panel"><h2 class="section-title">Trophy Hall</h2>' +
      (hall.length
        ? '<ol class="hall">' + hall.map(function (h) {
            return '<li class="hall__item"><span class="hall__season">Season ' + h.season + "</span>" +
              '<span class="hall__title">' + esc(h.title) + "</span>" +
              '<span class="hall__detail">' + esc(h.detail) + "</span></li>";
          }).join("") + "</ol>"
        : '<p class="empty-note">The hall is empty — for now. Win the league or the Golden Boot to hang your first piece of silverware here.</p>') +
      "</section>" +
      '<section class="panel panel--danger"><h2 class="section-title">Reset career</h2>' +
      '<p class="panel__hint">Wipes this save from your browser: squad, budget, league progress and the whole Trophy Hall. This cannot be undone.</p>' +
      '<button type="button" class="btn btn--danger" data-action="reset-career">Reset career</button></section>' +
      "</div>";
  }

  /* ========================================================================
     13. CLICKS, BOOT AND DEBUG API
     ======================================================================== */

  function scrollToId(id) {
    var el = document.getElementById(id);
    if (el && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function onDocumentClick(event) {
    var el = event.target.closest ? event.target.closest("[data-action]") : null;
    if (!el) return;
    var action = el.getAttribute("data-action");

    // A click inside the dialog must not count as a click on its backdrop.
    if (action === "modal-close" && event.target !== el) return;
    if (el.disabled) return;

    switch (action) {
      /* ----- start page ----- */
      case "pick-club":
        startPick.clubId = el.getAttribute("data-club");
        renderStart();
        scrollToId("stepShape");
        break;
      case "pick-shape":
        startPick.formation = el.getAttribute("data-shape");
        renderStart();
        scrollToId("stepXI");
        break;
      case "start-career":
        startCareerFlow();
        break;
      case "confirm-start":
        closeModal();
        if (pendingStart) {
          var begin = pendingStart;
          pendingStart = null;
          begin();
        }
        break;
      case "modal-close":
        pendingStart = null;
        closeModal();
        break;

      /* ----- navigation ----- */
      case "tab":
        gameUI.tab = el.getAttribute("data-tab");
        if (gameUI.tab === "transfers") {
          var wantedPos = el.getAttribute("data-pos");
          if (wantedPos) {
            gameUI.marketPos = wantedPos;
            gameUI.marketSource = "ALL";
          }
        }
        renderGame();
        window.scrollTo(0, 0);
        break;

      /* ----- matchday ----- */
      case "pick-tactic":
        state.tactic = el.getAttribute("data-tactic");
        saveState();
        renderGame();
        break;
      case "kickoff":
        kickOff();
        break;
      case "skip":
        skipReplay();
        break;
      case "continue-match":
        continueAfterMatch();
        break;
      case "next-season":
        startNextSeason();
        renderGame();
        window.scrollTo(0, 0);
        showToast("Season " + state.season + " begins. Good luck.");
        break;

      /* ----- squad & transfers ----- */
      case "change-shape":
        if (changeFormation(el.getAttribute("data-shape"))) {
          showToast("Shape switched to " + state.formation);
          renderGame();
        } else {
          showToast("Your squad does not fit that shape yet");
        }
        break;
      case "sell": {
        var index = Number(el.getAttribute("data-slot"));
        var sold = playerById(state.squad[index]);
        var fee = sellPlayer(index);
        if (fee) {
          showToast("Sold " + sold.name + " for " + money(fee) + ". He is back on the market.");
          renderGame();
        }
        break;
      }
      case "buy": {
        var player = playerById(el.getAttribute("data-player"));
        var result = signPlayer(el.getAttribute("data-player"));
        if (result.ok) {
          showToast("Signed " + player.name + " for " + money(player.value) + ".");
          renderGame();
        } else {
          showToast(result.reason);
        }
        break;
      }
      case "card": {
        if (justDragged) break;
        var card = el.getAttribute("data-card");
        if (picked && picked !== card) { swapCards(picked, card); picked = null; }
        else picked = picked ? null : card;
        renderGame();
        break;
      }
      case "auto-pick":
        autoPick(true);
        picked = null;
        renderGame();
        break;
      case "sell-bench": {
        var gone = playerById(state.bench.splice(Number(el.getAttribute("data-slot")), 1)[0]);
        if (gone) {
          state.budget += gone.value;
          picked = null;
          saveState();
          showToast("Sold " + gone.name + " for " + money(gone.value) + ".");
          renderGame();
        }
        break;
      }
      case "market-pos":
        gameUI.marketPos = el.getAttribute("data-pos");
        renderGame();
        break;
      case "market-source":
        gameUI.marketSource = el.getAttribute("data-source");
        renderGame();
        break;

      /* ----- trophies ----- */
      case "reset-career":
        openModal("Reset your career?",
          "<p>This wipes your <b>" + esc(myClub().name) + "</b> save completely: squad, budget, all " +
          (state.phase === "review" ? state.season : state.season - 1) + " completed season(s) and the Trophy Hall. It cannot be undone.</p>",
          [
            { label: "Keep my career", action: "modal-close" },
            { label: "Wipe everything", action: "confirm-reset", className: "btn--danger" }
          ]);
        break;
      case "confirm-reset":
        closeModal();
        wipeState();
        window.location.href = "index.html";
        break;
      default:
        break;
    }
  }

  function boot() {
    var page = document.body.getAttribute("data-page");
    document.addEventListener("click", onDocumentClick);
    initDrag();

    if (page === "start") {
      renderStart();
    } else if (page === "game") {
      state = loadState();
      if (state) {
        // A finished season waiting to be crowned (e.g. the page was closed
        // right after matchday 20): finish it now so the review is shown.
        if (state.phase === "season" && state.round >= CONFIG.seasonGames && !state.lastResult) {
          finishSeason();
        }
        renderGame();
      } else {
        renderNoCareer();
      }
    }
  }

  // Exposed for debugging and automated checks; the UI above uses these
  // same functions directly.
  window.PramaLeague = {
    CONFIG: CONFIG, DB: DB, TACTICS: TACTICS, FORMATIONS: FORMATIONS,
    createCareer: createCareer, loadState: loadState, saveState: saveState, wipeState: wipeState,
    playMatchday: playMatchday, finishSeason: finishSeason, startNextSeason: startNextSeason,
    simulateMatch: simulateMatch, computeRatings: computeRatings, projectChances: projectChances,
    baseChances: baseChances, goalProbability: goalProbability,
    signPlayer: signPlayer, sellPlayer: sellPlayer, canSign: canSign, marketPlayers: marketPlayers,
    canChangeFormation: canChangeFormation, changeFormation: changeFormation,
    sortedTable: sortedTable, topScorers: topScorers, lineupForClub: lineupForClub,
    bestLineupFromPool: bestLineupFromPool, userFixture: userFixture, missingSlots: missingSlots,
    setState: function (s) { state = s; }, getState: function () { return state; }
  };

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
    else boot();
  }
})();