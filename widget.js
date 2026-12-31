const API = "https://api.sleeper.app/v1", PROJ = "https://api.sleeper.app/v1/projections/nfl/regular/";
const M = Modifier, P = ColorProvider, { Normal, SemiBold, Bold } = FontWeight, mid = Alignment.CenterVertically;
const K = { ground: P("#0F5132", "#0B3D26"), ink: P("#FFFFFF", "#FFFFFF"), soft: P("#BFD6C9", "#B5CCBF"), accent: P("#F2C14E", "#F2C14E"), onAccent: P("#0B3D26", "#0B3D26"), line: P("#3B7358", "#2F5E47") };
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...more });
const football = (s, label, m = M.size(s)) => Canvas(m.semantics({ contentDescription: label }), { viewport: [48, 48] }, d => {
  d.drawPath({ path: Path("M6 42C3 22 22 3 42 6C45 26 26 45 6 42Z"), color: "#A4572B" });
  d.drawPath({ path: Path("M17 31L31 17M18 24L24 30M24 18L30 24"), color: "#FFFFFF", style: Stroke({ width: 3.5, cap: StrokeCap.Round }) });
});

const getJson = async url => { const r = await fetch(url); if (!r.ok) throw new Error("Sleeper " + r.status); return r.json(); };
const round = n => Math.round(n * 100) / 100;
// A projection is the sum of each starter's projected stats, by the league's own scoring.
const projected = (starters, stats, scoring) => {
  if (!stats || !starters.length) return null;
  let sum = 0;
  for (const id of starters) for (const [key, value] of Object.entries(stats[id] || {})) sum += (scoring[key] || 0) * value;
  return round(sum);
};

widget = {
  initialState: { name: null, week: null, games: [], at: 0 },
  refreshMinutes: 15,
  async load(ctx) {
    const name = ctx.state.name;
    const nfl = await getJson(API + "/state/nfl");
    const week = Math.min(18, Math.max(1, nfl.week || 1)), season = nfl.league_season || nfl.season;
    if (!name) { ctx.state.week = week; return; }
    const user = await getJson(API + "/user/" + encodeURIComponent(name));
    if (!user || !user.user_id) throw new Error("No such Sleeper name");
    const leagues = (await getJson(API + "/user/" + user.user_id + "/leagues/nfl/" + season)) || [];
    let stats = null;
    try { stats = await getJson(PROJ + season + "/" + week); } catch (e) { console.log("no projections"); }
    const games = await Promise.all(leagues.slice(0, 12).map(async league => {
      const base = API + "/league/" + league.league_id;
      const [rosters, users, matchups] = await Promise.all([getJson(base + "/rosters"), getJson(base + "/users"), getJson(base + "/matchups/" + week)]);
      const mine = (rosters || []).find(r => r.owner_id === user.user_id || (r.co_owners || []).includes(user.user_id));
      const game = { id: String(league.league_id), league: String(league.name), me: null, opp: null };
      const my = mine && (matchups || []).find(m => m.roster_id === mine.roster_id);
      if (!my || my.matchup_id == null) return game;
      const side = m => {
        const roster = rosters.find(r => r.roster_id === m.roster_id), owner = (users || []).find(u => roster && u.user_id === roster.owner_id);
        return { name: String(owner?.metadata?.team_name || owner?.display_name || "Team " + m.roster_id),
          points: round(m.custom_points ?? m.points ?? 0),
          proj: projected(m.starters || [], stats, league.scoring_settings || {}) };
      };
      const other = matchups.find(m => m.matchup_id === my.matchup_id && m.roster_id !== my.roster_id);
      game.me = side(my);
      game.opp = other ? side(other) : null;
      return game;
    }));
    ctx.state.week = week;
    ctx.state.games = games;
    ctx.state.at = ctx.now;
  },
  leftOut: { small: ["refresh"], tall: ["refresh"] },
  actions: {
    async setName(ctx, args) {
      const name = String(args.text).trim().replace(/^@/, "");
      if (!/^[A-Za-z0-9_.]{1,40}$/.test(name)) throw new Error("Type your Sleeper name, with no spaces");
      const before = ctx.state.name;
      ctx.state.name = name;
      try { await widget.load(ctx); } catch (e) { ctx.state.name = before; throw e; }
    },
    async refresh(ctx) { await widget.load(ctx); },
  },
  render(ctx) {
    const W = ctx.width, H = ctx.height, E = edge(ctx), flat = H < 160, small = W < 250, scale = Math.min(ctx.fontScale, 1.3);
    const { name, week, games } = ctx.state;
    const num = v => (v == null ? "–" : new Intl.NumberFormat(ctx.locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(v));
    const col = Math.ceil(50 * scale), tnum = { fontFeatureSettings: "tnum", textAlign: TextAlign.End };

    const userButton = FilledIconButton(M.size(32), { onClick: action("setName"), colors: IconButtonDefaults.filledIconButtonColors({ containerColor: name ? Color.Transparent : K.accent, contentColor: name ? K.soft : K.onAccent }) }, Icon("user", M.size(20), { contentDescription: "Set Sleeper name" }));
    const refresh = IconButton(M.size(32), { onClick: action("refresh") }, Icon("arrowClockwise", M.size(20), { tint: K.soft, contentDescription: "Refresh" }));
    const head = Row(M.fillMaxWidth().padding({ start: E, end: E - 8, top: E - 4 }), { verticalAlignment: mid },
      football(44, "Fantasy football"), Spacer(M.width(4)),
      Column(M.weight(1), week && W < 250
        ? [say("Wk", 13, Normal, K.soft), say(week, 17, Bold, K.ink)]
        : say(week ? "Week " + week : "NFL", 17, Bold, K.ink, M, { maxLines: 2 })),
      userButton, small ? null : refresh);

    // one team: name, score, projection. In small the projection stands under the score.
    const team = (side, mine, ahead) => Row(M.fillMaxWidth(), { verticalAlignment: mid },
      say(small ? (mine ? "You" : "Rival") : side.name, small ? 13 : 15, mine ? Bold : Normal, K.ink, M.weight(1).padding({ end: 6 }), { maxLines: 3 }),
      small
        ? Column({ horizontalAlignment: Alignment.End },
            say(num(side.points), 15, Bold, ahead ? K.accent : K.ink, M, tnum),
            say((W < 170 ? "p " : "proj ") + num(side.proj), 13, Normal, K.soft, M, { fontFeatureSettings: "tnum" }))
        : [say(num(side.points), 17, Bold, ahead ? K.accent : K.ink, M.width(col), tnum),
           say(num(side.proj), 13, Normal, K.soft, M.width(col), tnum)]);
    const title = game => small
      ? say(game.league, 13, SemiBold, K.soft, M, { maxLines: 3 })
      : Row(M.fillMaxWidth(), say(game.league, 13, SemiBold, K.soft, M.weight(1).padding({ end: 6 }), { maxLines: 3 }),
          say("Pts", 13, Normal, K.soft, M.width(col), { textAlign: TextAlign.End }), say("Proj", 13, Normal, K.soft, M.width(col), { textAlign: TextAlign.End }));
    const matchup = game => {
      const me = game.me, opp = game.opp;
      return [title(game),
        !me ? say("No matchup", 15, Normal, K.ink) : team(me, true, opp && me.points > opp.points),
        me ? (opp ? team(opp, false, opp.points > me.points) : say("Bye week", 15, Normal, K.ink)) : null];
    };

    const played = games.filter(g => g.me && g.opp), lead = played.filter(g => g.me.points > g.opp.points).length;
    const summary = H >= 280 && games.length ? say("Leading " + lead + " of " + played.length + " matchups", 15, SemiBold, K.ink, M.padding({ horizontal: E, top: 6, bottom: 2 }), { maxLines: 2 }) : null;
    const list = LazyColumn(M.weight(1).padding({ top: flat ? 8 : 4, bottom: flat ? 8 : E - 8 }), itemsIndexed(games, { key: (i, g) => g.id }, (i, game) =>
      Column(M.fillMaxWidth().clickable(openUrl("https://sleeper.com/leagues/" + game.id)),
        i ? HorizontalDivider(M.padding({ horizontal: E }), { color: K.line }) : null,
        Column(M.padding({ horizontal: E, vertical: 8 }), { verticalArrangement: Arrangement.spacedBy(4) }, matchup(game)))));

    let body = list;
    if (!games.length) {
      const words = !name ? "Add your Sleeper name" : ctx.loadError ? "No scores now" : ctx.state.at ? "No leagues yet" : "One moment";
      const more = (!small && H >= 190) || H >= 280 ? say("You and your rival: points and projections", 13, Normal, K.soft, M.padding({ bottom: 8 }), { maxLines: 5, textAlign: TextAlign.Center }) : null;
      const about = H >= 400 ? Column(M.fillMaxWidth().background(P("#0B3D26", "#14503A"), RoundedCornerShape(16)).padding(12), { verticalArrangement: Arrangement.spacedBy(8) },
        ["Every league", "Live points", "Projected points", "Tap a matchup to open it"].map(line => say(line, 13, Normal, K.ink, M, { maxLines: 3 }))) : null;
      const text = [say(words, 15, SemiBold, K.ink, M.padding({ vertical: 6 }), { maxLines: 3, textAlign: TextAlign.Center }), more];
      const col = { verticalArrangement: Arrangement.Center, horizontalAlignment: Alignment.CenterHorizontally };
      body = !small && H < 280
        ? Row(M.weight(1).fillMaxWidth().padding({ horizontal: E, bottom: flat ? 8 : E }), { verticalAlignment: mid },
            football(Math.max(56, Math.min(96, H - 90)), "Football"), Column(M.weight(1).padding({ start: 12 }), col, text))
        : Column(M.weight(1).fillMaxWidth().padding({ horizontal: E, bottom: flat ? 8 : E }), col,
            H >= 280 ? football(0, "Football", M.weight(1).fillMaxWidth()) : null,
            text, about);
    }
    return Surface({ color: K.ground, contentColor: K.ink }, flat
      ? Row(M.fillMaxSize(), Column(M.weight(1).fillMaxHeight(), body), Box(M.padding({ top: 8, end: 8 }), userButton))
      : Column(M.fillMaxSize(), head, summary, body));
  },
};
