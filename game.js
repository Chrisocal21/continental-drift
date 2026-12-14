// Continental Drift - game logic (hot-seat practice mode, with live coaching)

const SVG_NS = "http://www.w3.org/2000/svg";
const TOKEN_R = 52;
const NEUTRAL_COLOR = "#8a97a8";

const mapEl = document.getElementById("map");
const panel = document.getElementById("info-panel");
const youChip = document.getElementById("you-chip");
const roundLabel = document.getElementById("round-label");
const scoreboard = document.getElementById("scoreboard");
const handoff = document.getElementById("handoff");
const handoffText = document.getElementById("handoff-text");
const handoffBtn = document.getElementById("handoff-btn");

// ---------- LOOKUPS ----------

const byId = {};
const neighbors = {};
const playerById = {};

REGIONS.forEach((r) => {
  byId[r.id] = r;
  neighbors[r.id] = [];
});

[...LINKS, ...WRAP_LINKS].forEach(([a, b]) => {
  neighbors[a].push(b);
  neighbors[b].push(a);
});

PLAYERS.forEach((p) => {
  playerById[p.id] = p;
});

// Ports can reach every other port across the ocean
SPECIAL.ports.forEach((a) => {
  SPECIAL.ports.forEach((b) => {
    if (a !== b && !neighbors[a].includes(b)) neighbors[a].push(b);
  });
});

function isMountain(id) {
  return SPECIAL.mountains.includes(id);
}

function isPort(id) {
  return SPECIAL.ports.includes(id);
}

function isCapital(id) {
  return Object.values(state.capital).includes(id);
}

function perkText(id) {
  const r = byId[id];
  if (isCapital(id)) return `${r.name} is a capital: whoever holds it gets +${RULES.capitalBonus} troop every round.`;
  if (isMountain(id)) return `${r.name} is a mountain: it defends with +${RULES.mountainBonus}.`;
  if (isPort(id)) return `${r.name} is a port: it can attack any other port, even across the ocean.`;
  return "";
}

const tileEls = {};
const linkEls = [];
let orderLayer;
let hintLayer;

// ---------- STATE ----------

const state = {
  round: 1,
  owner: {},
  troops: {},
  queue: [],
  turnIndex: 0,
  phase: "place",
  toPlace: 0,
  placements: {},
  orders: [],
  submitted: [],
  selected: null,
  target: null,
  sendCount: 1,
  note: null,
  log: [],
  gameOver: false,
  homeOf: {},
  capital: {},
  pickChoice: null,
  reserve: {},
  turnNew: 0,
  turnSaved: 0,
  keeping: 0,
  lastPlaced: null
};

// ---------- HELPERS ----------

function svg(tag, attrs) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const key in attrs) {
    node.setAttribute(key, attrs[key]);
  }
  return node;
}

function currentPlayer() {
  return state.queue[state.turnIndex];
}

function playerName(pid) {
  return pid === null ? "Neutral" : playerById[pid].name;
}

// Players have no colors. Your lands are gold, other players' lands are
// dark with their number, and empty land is see-through.
const GOLD = "#ffd166";

function dot(pid) {
  return pid === null ? `<span class="pnum neutral"></span>` : `<span class="pnum">${pid + 1}</span>`;
}

function regionsOf(pid) {
  return REGIONS.filter((r) => state.owner[r.id] === pid);
}

function activePlayers() {
  return PLAYERS.filter((p) => regionsOf(p.id).length > 0).map((p) => p.id);
}

function paycheck(pid) {
  const count = regionsOf(pid).length;
  const parts = [{ label: "base", n: Math.max(RULES.minReinforce, Math.floor(count / RULES.regionsPerTroop)) }];
  const caps = Object.values(state.capital).filter((id) => state.owner[id] === pid).length;
  if (caps) parts.push({ label: caps > 1 ? `${caps} capitals` : "capital", n: caps * RULES.capitalBonus });
  for (const key in CONTINENTS) {
    const inContinent = REGIONS.filter((r) => r.continent === key);
    if (inContinent.every((r) => state.owner[r.id] === pid)) {
      parts.push({ label: CONTINENTS[key].name, n: CONTINENTS[key].bonus });
    }
  }
  return parts;
}

function reinforcementsFor(pid) {
  return paycheck(pid).reduce((sum, p) => sum + p.n, 0);
}

function sentFrom(id) {
  return state.orders
    .filter((o) => o.from === id)
    .reduce((sum, o) => sum + o.count, 0);
}

function available(id) {
  return state.troops[id] + (state.placements[id] || 0) - sentFrom(id);
}

function placedTotal() {
  return Object.values(state.placements).reduce((a, b) => a + b, 0);
}

function isWrap(a, b) {
  return WRAP_LINKS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function clearPick() {
  state.selected = null;
  state.target = null;
  state.sendCount = 1;
}

function say(text) {
  state.note = text;
}

// ---------- GAME FLOW ----------

function newGame() {
  REGIONS.forEach((r) => {
    state.owner[r.id] = null;
    state.troops[r.id] = RULES.neutralTroops;
  });

  state.round = 1;
  state.gameOver = false;
  state.log = [];
  state.homeOf = {};
  state.capital = {};
  state.reserve = {};
  state.queue = shuffle(PLAYERS.map((p) => p.id));
  state.turnIndex = 0;
  beginPick();
}

// ---------- SETUP: PICK YOUR HOME ----------

function takenBy(continent) {
  const pid = Object.keys(state.homeOf).find((p) => state.homeOf[p] === continent);
  return pid === undefined ? null : Number(pid);
}

function showHandoff(pid, title) {
  handoffText.innerHTML = `
    <span style="color:${GOLD}">${title}</span>
    <small>Pass the device to ${playerName(pid)}. Everyone else, look away.</small>`;
  handoff.classList.remove("hidden");
}

function beginPick() {
  const pid = currentPlayer();
  state.phase = "pick";
  state.pickChoice = null;
  state.note = null;
  clearPick();
  showHandoff(pid, `${playerName(pid)}, pick your home`);
  render();
}

function confirmPick() {
  const pid = currentPlayer();
  const c = state.pickChoice;
  const homes = CONTINENTS[c].home;
  homes.forEach((id) => {
    state.owner[id] = pid;
    state.troops[id] = 1;
  });
  state.homeOf[pid] = c;
  state.capital[pid] = homes[0];

  state.turnIndex++;
  if (state.turnIndex < state.queue.length) {
    beginPick();
  } else {
    state.turnIndex = 0;
    state.submitted = [];
    beginSetup();
  }
}

// ---------- SETUP: PLACE YOUR STARTING ARMY ----------

function beginSetup() {
  const pid = currentPlayer();
  state.phase = "setup";
  state.toPlace = RULES.setupTroops - 2;
  state.placements = {};
  state.orders = [];
  state.note = null;
  clearPick();
  showHandoff(pid, `${playerName(pid)}, set up your army`);
  render();
}

function finishSetup() {
  state.submitted.push({ player: currentPlayer(), placements: { ...state.placements } });
  state.turnIndex++;
  if (state.turnIndex < state.queue.length) {
    beginSetup();
    return;
  }
  state.submitted.forEach((s) => {
    for (const id in s.placements) {
      state.troops[id] += s.placements[id];
    }
  });
  state.placements = {};
  startRound();
}

function startRound() {
  state.queue = activePlayers();
  state.turnIndex = 0;
  state.submitted = [];
  beginTurn();
}

function beginTurn() {
  const pid = currentPlayer();
  state.phase = "place";
  state.turnNew = reinforcementsFor(pid);
  state.turnSaved = state.reserve[pid] || 0;
  state.reserve[pid] = 0;
  state.toPlace = state.turnNew + state.turnSaved;
  state.keeping = 0;
  state.lastPlaced = null;
  state.placements = {};
  state.orders = [];
  state.note = null;
  clearPick();
  showHandoff(pid, `${playerName(pid)}'s turn`);
  render();
}

function endTurn() {
  state.reserve[currentPlayer()] = state.keeping;
  state.submitted.push({
    player: currentPlayer(),
    placements: { ...state.placements },
    orders: state.orders.map((o) => ({ ...o }))
  });

  state.turnIndex++;
  if (state.turnIndex < state.queue.length) {
    beginTurn();
  } else {
    resolveRound();
  }
}

function addOrder() {
  const from = state.selected;
  const to = state.target;
  const count = state.sendCount;
  const existing = state.orders.find((o) => o.from === from && o.to === to);
  const verb = state.owner[to] === currentPlayer() ? "Move" : "Attack";

  if (existing) {
    existing.count += count;
  } else {
    state.orders.push({ from, to, count });
  }
  say(`Order added: ${verb} ${byId[to].name} with ${count}. Add more, or end your turn.`);
  clearPick();
}

// ---------- ATTACK PREVIEW ----------

function flankSources(to, from) {
  const others = new Set(state.orders.filter((o) => o.to === to && o.from !== from).map((o) => o.from));
  return others.size;
}

function preview() {
  const pid = currentPlayer();
  const from = state.selected;
  const to = state.target;
  const count = state.sendCount;
  const toName = byId[to].name;
  const owner = state.owner[to];

  if (owner === pid) {
    return {
      tone: "good",
      text: `Your troops move into ${toName}. It will have ${available(to) + count} to defend with.`
    };
  }

  const already = state.orders.filter((o) => o.to === to && o.from !== from).reduce((s, o) => s + o.count, 0);
  const extra = flankSources(to, from);
  const strength = count + already + extra * RULES.flankBonus;
  const flankText = extra > 0 ? ` Flank bonus: +${extra} (you're also attacking from another land).` : "";
  const def = state.troops[to];

  if (owner === null) {
    const hold = def + (isMountain(to) ? RULES.mountainBonus : 0);
    if (strength > hold) {
      return { tone: "good", text: `You'd take it with ${strength - hold} left. Empty lands never get new troops.${isMountain(to) ? ` Mountain: it fights like ${hold}.` : ""}${flankText}` };
    }
    return { tone: "bad", text: `Not enough. It fights like ${hold}, so send more than ${hold}. You'd lose all ${count}.${flankText}` };
  }

  const mtn = isMountain(to) ? RULES.mountainBonus : 0;
  const mtnText = mtn ? ` It's a mountain, so it defends +${mtn}.` : "";
  const dug = Math.floor(def * RULES.digInMultiplier) + mtn;
  const who = playerName(owner);

  if (strength > dug) {
    return {
      tone: "good",
      text: `Strong attack. ${who} has ${def} now. You win even if they dig in (they'd count as ${dug}).${mtnText}${flankText}`
    };
  }
  if (strength > def + mtn) {
    return {
      tone: "risky",
      text: `Risky. ${who} has ${def} now, so you'd win with ${strength - def - mtn} left. But if they dig in, they count as ${dug} and you lose.${mtnText}${flankText}`
    };
  }
  return {
    tone: "bad",
    text: `Not enough. ${who} fights like ${def + mtn} or more. You'd lose all ${count}.${mtnText}${flankText}`
  };
}

// ---------- RESOLUTION ----------

function resolveRound() {
  const log = [];
  const mult = RULES.digInMultiplier;

  // 1. Reinforcements land
  state.submitted.forEach((s) => {
    for (const id in s.placements) {
      state.troops[id] += s.placements[id];
    }
  });

  // 2. Troops leave their regions
  const all = [];
  const acted = new Set();
  state.submitted.forEach((s) => {
    s.orders.forEach((o) => {
      state.troops[o.from] -= o.count;
      acted.add(o.from);
      all.push({ ...o, player: s.player });
    });
  });

  // 3. Every target resolves at the same moment
  const startOwner = { ...state.owner };
  const startTroops = { ...state.troops };
  const targets = [...new Set(all.map((o) => o.to))];

  targets.forEach((t) => {
    const name = byId[t].name;
    const defOwner = startOwner[t];
    const incoming = all.filter((o) => o.to === t);

    let defense = startTroops[t];
    const moved = incoming.filter((o) => o.player === defOwner);
    moved.forEach((o) => {
      defense += o.count;
    });

    const groups = {};
    incoming
      .filter((o) => o.player !== defOwner)
      .forEach((o) => {
        if (!groups[o.player]) {
          groups[o.player] = { player: o.player, troops: 0, sources: new Set() };
        }
        groups[o.player].troops += o.count;
        groups[o.player].sources.add(o.from);
      });

    const attackers = Object.values(groups).map((g) => ({
      player: g.player,
      strength: g.troops + RULES.flankBonus * (g.sources.size - 1),
      flanked: g.sources.size > 1
    }));

    if (attackers.length === 0) {
      state.troops[t] = defense;
      if (moved.length) {
        log.push({ pid: defOwner, text: `${playerName(defOwner)} moved troops into ${name} (now ${defense}).` });
      }
      return;
    }

    attackers.sort((a, b) => b.strength - a.strength);
    const top = attackers[0];
    const runnerUp = attackers[1] ? attackers[1].strength : 0;
    const attack = top.strength - runnerUp;

    if (attackers.length > 1) {
      const names = attackers.map((a) => playerName(a.player)).join(" and ");
      log.push({ pid: top.player, text: `${names} both attacked ${name} and fought each other first.` });
    }

    if (attack <= 0) {
      state.troops[t] = defense;
      log.push({ pid: defOwner, text: `The attacks on ${name} wiped each other out. ${playerName(defOwner)} keeps it.` });
      return;
    }

    const dug = defOwner !== null && !acted.has(t);
    const mtn = isMountain(t) ? RULES.mountainBonus : 0;
    const effective = (dug ? Math.floor(defense * mult) : defense) + mtn;
    const flankNote = top.flanked ? " using a flank" : "";
    const extras = [dug ? "dug in" : "", mtn ? `mountain +${mtn}` : ""].filter(Boolean).join(", ");
    const digNote = extras ? ` (${extras}: ${defense} fought like ${effective})` : "";

    if (attack > effective) {
      state.owner[t] = top.player;
      state.troops[t] = Math.max(1, attack - effective);
      log.push({
        pid: top.player,
        text: `${playerName(top.player)} took ${name} from ${playerName(defOwner)}${flankNote}: ${attack} beat ${effective}, ${state.troops[t]} left.${digNote}`
      });
    } else {
      const losses = Math.max(0, Math.ceil(Math.max(0, attack - mtn) / (dug ? mult : 1)));
      state.troops[t] = Math.max(1, defense - losses);
      log.push({
        pid: defOwner,
        text: `${playerName(defOwner)} held ${name} against ${playerName(top.player)}${flankNote}: ${effective} beat ${attack}, ${state.troops[t]} left.${digNote}`
      });
    }
  });

  if (log.length === 0) {
    log.push({ pid: null, text: "A quiet round. Nobody attacked." });
  }

  state.log = log;
  state.round++;

  if (activePlayers().length <= 1 || state.round > RULES.maxRounds) {
    state.gameOver = true;
  }

  state.phase = "results";
  state.note = null;
  clearPick();
  render();
}

function winnerText() {
  const counts = PLAYERS.map((p) => ({ name: p.name, n: regionsOf(p.id).length }));
  const best = Math.max(...counts.map((c) => c.n));
  const winners = counts.filter((c) => c.n === best).map((c) => c.name);
  return winners.length === 1
    ? `${winners[0]} wins with ${best} lands!`
    : `Tie: ${winners.join(" and ")} with ${best} lands`;
}

// ---------- INPUT ----------

function onTileTap(id) {
  if (state.phase === "results") return;

  const pid = currentPlayer();
  const r = byId[id];
  const owner = state.owner[id];
  const mine = owner === pid;
  state.note = null;

  // Picking a home continent
  if (state.phase === "pick") {
    const c = r.continent;
    const owner2 = takenBy(c);
    if (owner2 !== null) {
      say(`${CONTINENTS[c].name} is already ${playerName(owner2)}'s home. Pick another continent.`);
    } else {
      state.pickChoice = c;
    }
    render();
    return;
  }

  // Placing the starting army
  if (state.phase === "setup") {
    if (!mine) {
      say(`${r.name} isn't one of your home lands. Tap a glowing land.`);
    } else if (state.toPlace === 0) {
      say("Your army is ready. Tap Done, or Undo to change it.");
    } else {
      state.placements[id] = (state.placements[id] || 0) + 1;
      state.toPlace--;
      if (state.toPlace === 0) say("Army ready! Tap Done when you're happy with it.");
    }
    render();
    return;
  }

  // Placing troops
  if (state.phase === "place") {
    if (!mine) {
      say(`${r.name} isn't yours (${playerName(owner)}). ${perkText(id)} Tap one of your gold lands.`);
      render();
      return;
    }
    state.placements[id] = (state.placements[id] || 0) + 1;
    state.toPlace--;
    state.lastPlaced = id;
    if (state.toPlace === 0) {
      state.phase = "orders";
      say("All troops placed. Now attack or move, or end your turn.");
    }
    render();
    return;
  }

  // Giving orders
  if (state.selected && id === state.selected) {
    clearPick();
  } else if (state.selected && neighbors[state.selected].includes(id)) {
    state.target = id;
    state.sendCount = available(state.selected) - 1;
  } else if (mine && available(id) > 1) {
    state.selected = id;
    state.target = null;
  } else if (mine) {
    clearPick();
    say(`${r.name} has only 1 troop. You always leave 1 behind, so it can't send any.`);
  } else if (state.selected) {
    say(`${r.name} isn't next to ${byId[state.selected].name}. Pick one of the outlined lands.`);
  } else {
    say(`${r.name}: ${playerName(owner)}, ${state.troops[id]} troops. ${perkText(id)} To attack it, first tap your land next to it.`);
  }
  render();
}

panel.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;

  const action = btn.dataset.action;
  state.note = null;

  if (action === "reset-place") {
    state.toPlace += placedTotal() + state.keeping;
    state.keeping = 0;
    state.lastPlaced = null;
    state.placements = {};
    state.orders = [];
    if (state.phase !== "setup") state.phase = "place";
    clearPick();
  }
  if (action === "rest-here") {
    const id = state.lastPlaced;
    state.placements[id] = (state.placements[id] || 0) + state.toPlace;
    say(`Put ${state.toPlace} more on ${byId[id].name}. Now attack or move, or end your turn.`);
    state.toPlace = 0;
    state.phase = "orders";
  }
  if (action === "save-rest") {
    if (state.toPlace > RULES.reserveCap) {
      say(`You can save up to ${RULES.reserveCap}. Place ${state.toPlace - RULES.reserveCap} more first.`);
    } else {
      state.keeping = state.toPlace;
      say(`Saved ${state.keeping} for later. Friends can see how many you're holding, not where they'll go.`);
      state.toPlace = 0;
      state.phase = "orders";
    }
  }
  if (action === "pick") {
    const k = btn.dataset.continent;
    if (takenBy(k) !== null) {
      say(`${CONTINENTS[k].name} is already ${playerName(takenBy(k))}'s home. Pick another continent.`);
    } else {
      state.pickChoice = k;
      focusOnLand(CONTINENTS[k].home[0]);
    }
    render();
    return;
  }
  if (action === "confirm-pick") {
    confirmPick();
    return;
  }
  if (action === "finish-setup") {
    finishSetup();
    return;
  }
  if (action === "minus") {
    state.sendCount = Math.max(1, state.sendCount - 1);
  }
  if (action === "plus") {
    state.sendCount = Math.min(available(state.selected) - 1, state.sendCount + 1);
  }
  if (action === "confirm") addOrder();
  if (action === "cancel") clearPick();
  if (action === "remove") {
    state.orders.splice(Number(btn.dataset.index), 1);
  }
  if (action === "end-turn") {
    endTurn();
    return;
  }
  if (action === "next-round") {
    startRound();
    return;
  }
  if (action === "new-game") {
    newGame();
    return;
  }
  render();
});

handoffBtn.addEventListener("click", () => {
  handoff.classList.add("hidden");
  render();
  focusOnPlayer(currentPlayer());
});

// ---------- DRAWING ----------

function addLink(layer, a, b, x1, y1, x2, y2) {
  const line = svg("line", { x1, y1, x2, y2, class: "link" });
  line.dataset.a = a;
  line.dataset.b = b;
  layer.append(line);
  linkEls.push(line);
}

function drawMap() {
  mapEl.setAttribute("viewBox", `0 0 ${MAP.width} ${MAP.height}`);

  const defs = svg("defs", {});
  const marker = svg("marker", {
    id: "arrow",
    viewBox: "0 0 10 10",
    refX: 7,
    refY: 5,
    markerWidth: 3,
    markerHeight: 3,
    orient: "auto"
  });
  marker.append(svg("path", { d: "M0,0 L10,5 L0,10 z", fill: "#ffd166" }));
  const shadow = svg("filter", { id: "token-shadow", x: "-40%", y: "-40%", width: "180%", height: "180%" });
  shadow.append(svg("feDropShadow", { dx: 0, dy: 6, stdDeviation: 5, "flood-color": "#000", "flood-opacity": 0.5 }));
  const mute = svg("filter", { id: "board-mute" });
  mute.append(svg("feColorMatrix", { type: "saturate", values: "0.3" }));
  const dimmer = svg("feComponentTransfer", {});
  ["R", "G", "B"].forEach((ch) => dimmer.append(svg(`feFunc${ch}`, { type: "linear", slope: 0.8 })));
  mute.append(dimmer);
  defs.append(marker, shadow, mute);

  const board = svg("image", { href: "assets/art/board.jpg", x: 0, y: 0, width: MAP.width, height: MAP.height, filter: "url(#board-mute)" });
  const linkLayer = svg("g", {});
  const tileLayer = svg("g", {});
  orderLayer = svg("g", {});
  hintLayer = svg("g", {});
  mapEl.append(defs, board, linkLayer, tileLayer, orderLayer, hintLayer);

  LINKS.forEach(([a, b]) => {
    const A = byId[a];
    const B = byId[b];
    addLink(linkLayer, a, b, A.x, A.y, B.x, B.y);
  });

  WRAP_LINKS.forEach(([a, b]) => {
    [a, b].forEach((id) => {
      const R = byId[id];
      const edgeX = R.x < MAP.width / 2 ? 0 : MAP.width;
      addLink(linkLayer, a, b, R.x, R.y, edgeX, R.y);
    });
  });

  REGIONS.forEach((r) => {
    const g = svg("g", { class: "tile" });

    const ring = svg("circle", { cx: r.x, cy: r.y, r: TOKEN_R + 14, class: "ring" });
    const token = svg("circle", { cx: r.x, cy: r.y, r: TOKEN_R, class: "token", filter: "url(#token-shadow)" });
    const count = svg("text", { x: r.x, y: r.y + 4, class: "count" });

    const labelW = 30 + r.short.length * 17;
    const pill = svg("rect", { x: r.x - labelW / 2, y: r.y + 58, width: labelW, height: 38, rx: 19, class: "pill" });
    const name = svg("text", { x: r.x, y: r.y + 78, class: "name" });
    name.textContent = r.short;

    const badge = svg("text", { x: r.x + 46, y: r.y - 40, class: "badge" });

    const special = svg("g", { class: "special", transform: `translate(${r.x + 42} ${r.y - 40})` });
    special.append(svg("circle", { cx: 0, cy: 0, r: 28, class: "special-disc" }));
    const icon = svg("g", { class: "special-icon", transform: "translate(-19 -19) scale(1.6)" });
    special.append(icon);

    const ownerDisc = svg("circle", { cx: r.x - 42, cy: r.y - 40, r: 24, class: "owner-disc" });
    const owner = svg("text", { x: r.x - 42, y: r.y - 37, class: "owner-num" });

    g.append(ring, token, count, pill, name, badge, special, ownerDisc, owner);
    g.addEventListener("click", (e) => {
      e.stopPropagation();
      onTileTap(r.id);
    });

    tileLayer.append(g);
    tileEls[r.id] = { g, token, count, badge, owner, special, icon };
  });

  mapEl.addEventListener("click", () => {
    if (state.phase === "orders" && state.selected) {
      clearPick();
      render();
    }
  });
}

// Scroll the map so one land is in view (phones)
function focusOnLand(id) {
  const wrap = document.querySelector(".map-wrap");
  if (wrap.scrollWidth <= wrap.clientWidth) return;
  const scale = mapEl.clientWidth / MAP.width;
  wrap.scrollTo({ left: byId[id].x * scale - wrap.clientWidth / 2, behavior: "smooth" });
}

// Scroll the map so the current player's lands are in view (phones)
function focusOnPlayer(pid) {
  const wrap = document.querySelector(".map-wrap");
  const mine = REGIONS.filter((r) => state.owner[r.id] === pid);
  if (!mine.length || wrap.scrollWidth <= wrap.clientWidth) return;
  const avgX = mine.reduce((s, r) => s + r.x, 0) / mine.length;
  const scale = mapEl.clientWidth / MAP.width;
  wrap.scrollTo({ left: avgX * scale - wrap.clientWidth / 2, behavior: "smooth" });
}

// ---------- RENDERING ----------

function render() {
  renderTiles();
  renderOrders();
  renderHint();
  renderTopBar();
  renderScoreboard();
  renderPanel();
}

function renderTiles() {
  const pid = state.phase === "results" ? null : currentPlayer();
  const options = state.selected ? neighbors[state.selected] : [];

  REGIONS.forEach((r) => {
    const t = tileEls[r.id];
    const owner = state.owner[r.id];
    const mine = pid !== null && owner === pid;
    const canAct =
      mine &&
      !state.selected &&
      (state.phase === "place" ||
        (state.phase === "setup" && state.toPlace > 0) ||
        (state.phase === "orders" && available(r.id) > 1));

    const viewer = state.phase === "results" ? null : currentPlayer();
    t.g.classList.toggle("me", owner !== null && owner === viewer);
    t.g.classList.toggle("other", owner !== null && owner !== viewer);
    t.g.classList.toggle("neutral", owner === null);
    t.owner.textContent = owner !== null && owner !== viewer ? owner + 1 : "";

    const kind = isCapital(r.id) ? "capital" : isMountain(r.id) ? "mountain" : isPort(r.id) ? "port" : "";
    if (t.special.dataset.kind !== kind) {
      t.special.dataset.kind = kind;
      t.special.setAttribute("class", `special ${kind}`);
      t.icon.innerHTML = kind ? ICONS[kind] : "";
    }
    t.count.textContent = mine ? available(r.id) : state.troops[r.id];

    const added = state.placements[r.id] || 0;
    t.badge.textContent = mine && added ? `+${added}` : "";

    t.g.classList.toggle("mine", canAct);
    t.g.classList.toggle("selected", r.id === state.selected);
    t.g.classList.toggle("target", r.id === state.target);
    const chosenHome = state.phase === "pick" && state.pickChoice && CONTINENTS[state.pickChoice].home.includes(r.id);
    t.g.classList.toggle("option", (options.includes(r.id) && r.id !== state.target) || chosenHome);

    const dim =
      (state.phase === "pick" && takenBy(r.continent) !== null) ||
      (state.phase === "pick" && state.pickChoice && r.continent !== state.pickChoice) ||
      (state.selected && r.id !== state.selected && !options.includes(r.id));
    t.g.classList.toggle("dim", Boolean(dim));
  });

  if (state.selected) {
    const g = tileEls[state.selected].g;
    g.parentNode.appendChild(g);
  }

  linkEls.forEach((line) => {
    const on =
      state.selected && (line.dataset.a === state.selected || line.dataset.b === state.selected);
    line.classList.toggle("active", Boolean(on));
  });
}

function renderOrders() {
  orderLayer.replaceChildren();
  if (state.phase !== "orders") return;

  state.orders.forEach((o) => {
    if (isWrap(o.from, o.to)) return;

    const A = byId[o.from];
    const B = byId[o.to];
    const dx = B.x - A.x;
    const dy = B.y - A.y;
    const len = Math.hypot(dx, dy);
    const pad = TOKEN_R + 16;

    orderLayer.append(
      svg("line", {
        x1: A.x + (dx / len) * pad,
        y1: A.y + (dy / len) * pad,
        x2: B.x - (dx / len) * pad,
        y2: B.y - (dy / len) * pad,
        class: "order",
        "marker-end": "url(#arrow)"
      })
    );
  });
}

function renderTopBar() {
  if (state.phase === "results") {
    youChip.textContent = state.gameOver ? "Game over" : `Round ${state.round - 1} results`;
    youChip.classList.remove("gold");
    roundLabel.textContent = "";
    return;
  }

  const pid = currentPlayer();
  youChip.textContent = `You are ${playerName(pid)}`;
  youChip.classList.add("gold");
  roundLabel.textContent =
    state.phase === "pick" || state.phase === "setup" ? "Game setup" : `Round ${state.round} of ${RULES.maxRounds}`;
}

function renderScoreboard() {
  const settingUp = state.phase === "pick" || state.phase === "setup";
  const turn = state.phase === "results" ? null : currentPlayer();
  const order = state.queue.length ? state.queue : PLAYERS.map((p) => p.id);

  scoreboard.innerHTML = order
    .map((pid) => {
      const p = playerById[pid];
      const n = regionsOf(pid).length;
      const place = order.indexOf(pid);
      const done = state.phase !== "results" && place < state.turnIndex;
      const out = n === 0 && !settingUp;
      const saved = state.reserve[pid] || 0;
      const base = pid === turn ? "Playing" : done ? "Done" : out ? "Out" : settingUp ? "Waiting" : `${n} lands`;
      const status = saved && !out ? `${base} · ${saved} saved` : base;
      const tick = done
        ? `<span class="tick"><svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="#0b1420" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg></span>`
        : "";
      const cls = ["player", pid === turn ? "turn" : "", out ? "out" : ""].join(" ");
      return `<div class="${cls}">
        <span class="badge-wrap"><span class="av">${pid + 1}</span>${tick}</span>
        <span class="pinfo"><b>${p.name}</b><small>${status}</small></span>
      </div>`;
    })
    .join("");
}

// ---------- "TAP HERE" BUBBLE ----------

function hintTarget() {
  if (state.phase === "results" || !handoff.classList.contains("hidden")) return null;
  if (state.round > 2) return null;
  const pid = currentPlayer();
  const mine = REGIONS.filter((r) => state.owner[r.id] === pid);
  const frontier = (r) => neighbors[r.id].some((n) => state.owner[n] !== pid);

  if (state.phase === "pick") {
    if (state.pickChoice) return null;
    const free = Object.keys(CONTINENTS).find((k) => takenBy(k) === null);
    return free ? { id: CONTINENTS[free].home[0], text: "Tap a continent" } : null;
  }
  if (state.phase === "setup") {
    return state.toPlace > 0 ? { id: state.capital[pid], text: "Tap to add a troop" } : null;
  }
  if (state.phase === "place") {
    const land = mine.find(frontier) || mine[0];
    return land ? { id: land.id, text: "Tap to add a troop" } : null;
  }
  if (state.phase === "orders") {
    if (state.target) return null;
    if (state.selected) {
      const n = neighbors[state.selected].find((x) => state.owner[x] !== pid);
      return n ? { id: n, text: "Tap to attack" } : null;
    }
    if (state.orders.length) return null;
    const land = mine.find((r) => available(r.id) > 1 && frontier(r));
    return land ? { id: land.id, text: "Tap to send troops" } : null;
  }
  return null;
}

function renderHint() {
  hintLayer.replaceChildren();
  const h = hintTarget();
  if (!h) return;

  const r = byId[h.id];
  const w = h.text.length * 27 + 70;
  const top = r.y - TOKEN_R - 140;
  const bob = svg("g", { class: "hint" });
  bob.append(
    svg("rect", { x: r.x - w / 2, y: top, width: w, height: 90, rx: 45, class: "hint-box" }),
    svg("path", { d: `M${r.x - 22} ${top + 88} L${r.x} ${top + 118} L${r.x + 22} ${top + 88} Z`, class: "hint-box" })
  );
  const t = svg("text", { x: r.x, y: top + 47, class: "hint-text" });
  t.textContent = h.text;
  bob.append(t);
  hintLayer.append(bob);
}

function steps(active) {
  const names = ["Add troops", "Attack", "Done"];
  return `<div class="steps">${names
    .map((n, i) => {
      const cls = i + 1 === active ? "on" : i + 1 < active ? "ok" : "";
      return `<span class="st ${cls}">${i + 1}</span><em class="${i + 1 === active ? "on" : ""}">${n}</em>`;
    })
    .join("")}</div>`;
}

function noteLine() {
  return state.note ? `<p class="note">${state.note}</p>` : "";
}

const ICONS = {
  mountain: '<path d="M3 20l6.5-11 4 6.5 2.5-3.5L21 20z"/>',
  port: '<circle cx="12" cy="5" r="2.5"/><path d="M12 7.5V21"/><path d="M5 13a7 7 0 0 0 14 0"/><path d="M8 11h8"/>',
  capital: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'
};

const SWORDS =
  '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#ffd166" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/><line x1="13" x2="19" y1="19" y2="13"/><line x1="16" x2="20" y1="16" y2="20"/><line x1="19" x2="21" y1="21" y2="19"/><polyline points="14.5 6.5 18 3 21 3 21 6 17.5 9.5"/><line x1="5" x2="9" y1="14" y2="18"/><line x1="7" x2="4" y1="17" y2="20"/><line x1="3" x2="5" y1="19" y2="21"/></svg>';

const ARROW =
  '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#ffd166" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M13 6l6 6-6 6"/></svg>';

function tokenChip(owner, n, label) {
  const pid = currentPlayer();
  const cls = owner === null ? "neutral" : owner === pid ? "me" : "other";
  const badge = cls === "other" ? `<span class="tok-num">${owner + 1}</span>` : "";
  return `<div class="side"><span class="tok ${cls}">${n}${badge}</span><small>${label}</small></div>`;
}

function trayHtml() {
  const total = state.turnNew + state.turnSaved;
  const used = total - state.toPlace;
  let pieces = "";
  for (let i = 0; i < total; i++) {
    const saved = i < state.turnSaved;
    pieces += `<span class="piece ${saved ? "saved" : ""} ${i < used ? "used" : ""}"></span>`;
  }
  const parts = state.phase === "place" ? paycheck(currentPlayer()).map((p) => `${p.n} ${p.label}`) : [`${state.turnNew} new`];
  if (state.turnSaved) parts.push(`${state.turnSaved} saved`);
  return `<div class="tray">${pieces}<b>${state.toPlace} left</b><small>${parts.join(" + ")}</small></div>`;
}

function renderPanel() {
  // Results screen
  if (state.phase === "results") {
    const items = state.log.map((l) => `<li>${dot(l.pid)}<span>${l.text}</span></li>`).join("");
    const footer = state.gameOver
      ? `<p class="headline">${winnerText()}</p>
         <button class="btn primary wide" data-action="new-game">New game</button>`
      : `<button class="btn primary wide" data-action="next-round">Start round ${state.round}</button>`;
    panel.innerHTML = `
      <h2>What happened in round ${state.round - 1}</h2>
      <ul class="log">${items}</ul>
      ${footer}`;
    return;
  }

  const pid = currentPlayer();

  // Setup: pick your home
  if (state.phase === "pick") {
    const chips = Object.keys(CONTINENTS)
      .map((k) => {
        const c = CONTINENTS[k];
        const t = takenBy(k);
        const tag = t === null ? `+${c.bonus} bonus` : `${playerName(t)}'s home`;
        const cls = ["cont-chip", t !== null ? "taken" : "", state.pickChoice === k ? "on" : ""].join(" ");
        return `<button class="${cls}" data-action="pick" data-continent="${k}"><span class="dot" style="background:${c.color}"></span>${c.name}<em>${tag}</em></button>`;
      })
      .join("");

    let choice = "";
    if (state.pickChoice) {
      const c = CONTINENTS[state.pickChoice];
      const lands = REGIONS.filter((r) => r.continent === state.pickChoice).length;
      const [cap, second] = c.home.map((id) => byId[id].name);
      choice = `
        <p class="forecast good">You start in ${cap} and ${second}. ${cap} is your capital. Own all ${lands} lands of ${c.name} for +${c.bonus} troops every round.</p>
        <button class="btn primary wide" data-action="confirm-pick">Make ${c.name} my home</button>`;
    }

    panel.innerHTML = `
      <h2>Pick your home</h2>
      <p class="hint">Tap a continent on the map or below. You start with 2 lands there.</p>
      <div class="cont-chips">${chips}</div>
      ${noteLine()}
      ${choice}`;
    return;
  }

  // Setup: place your starting army
  if (state.phase === "setup") {
    const ready = state.toPlace === 0;
    const undo = placedTotal() ? `<button class="btn half" data-action="reset-place">Undo</button>` : "";
    const done = ready
      ? `<button class="btn primary half" data-action="finish-setup">Done</button>`
      : `<button class="btn primary half" disabled>Place ${state.toPlace} more</button>`;
    panel.innerHTML = `
      <h2>${ready ? "Your army is ready" : "Set up your army"}</h2>
      <p class="hint">Tap your gold lands to add troops. Stack them to push hard, or split them to play it safe.</p>
      ${ready ? "" : trayHtml().replace(/<small>.*<\/small>/, "<small>starting army</small>")}
      ${noteLine()}
      <div class="row2">${undo}${done}</div>`;
    return;
  }

  // Step 1: placing troops
  if (state.phase === "place") {
    const rest =
      state.lastPlaced && state.toPlace > 0
        ? `<button class="btn half" data-action="rest-here">All ${state.toPlace} on ${byId[state.lastPlaced].short}</button>`
        : "";
    const undo = placedTotal() ? `<button class="btn half" data-action="reset-place">Undo</button>` : "";
    panel.innerHTML = `
      ${steps(1)}
      <h2>Add your troops</h2>
      ${trayHtml()}
      <p class="hint">Tap a gold land to drop one troop there. Or save some for a surprise later.</p>
      ${noteLine()}
      <div class="row2">${rest || undo}<button class="btn primary half" data-action="save-rest">Save ${state.toPlace} for later</button></div>`;
    return;
  }

  // Step 2b: choosing how many to send
  if (state.selected && state.target) {
    const from = byId[state.selected];
    const to = byId[state.target];
    const owner = state.owner[state.target];
    const moving = owner === pid;
    const p = preview();
    const odds = { good: [90, "Great odds"], risky: [55, "Risky"], bad: [15, "Not enough"] }[p.tone];
    const meter = moving
      ? ""
      : `<div class="meter"><div class="bar"><i class="${p.tone}" style="width:${odds[0]}%"></i></div><b class="${p.tone}">${odds[1]}</b></div>`;
    const theirLabel = owner === null ? "Empty land" : `Player ${owner + 1}`;
    panel.innerHTML = `
      ${steps(2)}
      <h2>${moving ? "Move to" : "Attack"} ${to.name}</h2>
      <div class="vs">
        ${tokenChip(pid, state.sendCount, `From ${from.name}`)}
        <span class="vsx">${moving ? ARROW : SWORDS}</span>
        ${tokenChip(owner, state.troops[state.target], moving ? "Yours" : theirLabel)}
      </div>
      <div class="stepper">
        <button class="circ" data-action="minus" aria-label="Send fewer">-</button>
        <span>Send <b>${state.sendCount}</b> of ${available(state.selected) - 1}</span>
        <button class="circ" data-action="plus" aria-label="Send more">+</button>
      </div>
      ${meter}
      <p class="small">${p.text}</p>
      <div class="row2">
        <button class="btn half" data-action="cancel">Cancel</button>
        <button class="btn primary half" data-action="confirm">${moving ? "Move" : "Attack!"}</button>
      </div>`;
    return;
  }

  // Step 2a: picked a land, now pick a neighbor
  if (state.selected) {
    const from = byId[state.selected];
    panel.innerHTML = `
      ${steps(2)}
      <h2>Send from ${from.name}</h2>
      <p class="hint">Tap an outlined neighbor. A gold one means you move troops there. Anything else, you attack.</p>
      ${noteLine()}
      <button class="btn wide" data-action="cancel">Cancel</button>`;
    return;
  }

  // Step 2: order list and end turn
  const list = state.orders
    .map((o, i) => {
      const verb = state.owner[o.to] === pid ? "Move" : "Attack";
      return `<li>
        <span><b>${verb} ${byId[o.to].name}</b> with ${o.count} from ${byId[o.from].name}</span>
        <button class="btn small" data-action="remove" data-index="${i}">Remove</button>
      </li>`;
    })
    .join("");

  const keepNote = state.keeping ? `<p class="hint">You're saving ${state.keeping} for later.</p>` : "";

  panel.innerHTML = `
    ${steps(state.orders.length ? 3 : 2)}
    <h2>${state.orders.length ? "Your plan" : "Attack or move"}</h2>
    <p class="hint">Tap a glowing gold land to send troops from it. Lands that send nothing dig in and defend x1.5.</p>
    ${keepNote}
    ${noteLine()}
    ${list ? `<ul class="orders">${list}</ul>` : ""}
    <div class="row2">
      <button class="btn half" data-action="reset-place">Start over</button>
      <button class="btn primary half" data-action="end-turn">End turn</button>
    </div>`;
}

// ---------- START ----------

drawMap();
newGame();