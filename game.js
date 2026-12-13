// Continental Drift - game logic (step 3: local hot-seat turns)

const SVG_NS = "http://www.w3.org/2000/svg";
const TILE_SIZE = 76;
const MAP_WIDTH = 1000;
const NEUTRAL_COLOR = "#5b6b7d";

const mapEl = document.getElementById("map");
const panel = document.getElementById("info-panel");
const roundLabel = document.getElementById("round-label");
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

const tileEls = {};
const linkEls = [];
let orderLayer;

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
  log: [],
  gameOver: false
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

function ownerColor(pid) {
  return pid === null ? NEUTRAL_COLOR : playerById[pid].color;
}

function regionsOf(pid) {
  return REGIONS.filter((r) => state.owner[r.id] === pid);
}

function activePlayers() {
  return PLAYERS.filter((p) => regionsOf(p.id).length > 0).map((p) => p.id);
}

function reinforcementsFor(pid) {
  const count = regionsOf(pid).length;
  let total = Math.max(RULES.minReinforce, Math.floor(count / RULES.regionsPerTroop));
  for (const key in CONTINENTS) {
    const inContinent = REGIONS.filter((r) => r.continent === key);
    if (inContinent.every((r) => state.owner[r.id] === pid)) {
      total += CONTINENTS[key].bonus;
    }
  }
  return total;
}

function sentFrom(id) {
  return state.orders
    .filter((o) => o.from === id)
    .reduce((sum, o) => sum + o.count, 0);
}

function available(id) {
  return state.troops[id] + (state.placements[id] || 0) - sentFrom(id);
}

function placedAny() {
  return Object.keys(state.placements).length > 0;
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

// ---------- GAME FLOW ----------

function newGame() {
  const ids = shuffle(REGIONS.map((r) => r.id));

  ids.forEach((id) => {
    state.owner[id] = null;
    state.troops[id] = RULES.neutralTroops;
  });

  PLAYERS.forEach((p, i) => {
    ids.slice(i * RULES.startRegions, (i + 1) * RULES.startRegions).forEach((id) => {
      state.owner[id] = p.id;
      state.troops[id] = RULES.startTroops;
    });
  });

  state.round = 1;
  state.gameOver = false;
  state.log = [];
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
  state.toPlace = reinforcementsFor(pid);
  state.placements = {};
  state.orders = [];
  clearPick();

  handoffText.textContent = `Pass the device to ${playerName(pid)}`;
  handoffText.style.color = ownerColor(pid);
  handoff.classList.remove("hidden");
  render();
}

function endTurn() {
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

  if (existing) {
    existing.count += count;
  } else {
    state.orders.push({ from, to, count });
  }
  clearPick();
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

    // Friendly moves join the defense
    let defense = startTroops[t];
    incoming
      .filter((o) => o.player === defOwner)
      .forEach((o) => {
        defense += o.count;
      });

    // Group attackers by player, with flank bonus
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
      return;
    }

    // Rival attackers fight each other first
    attackers.sort((a, b) => b.strength - a.strength);
    const top = attackers[0];
    const runnerUp = attackers[1] ? attackers[1].strength : 0;
    const attack = top.strength - runnerUp;

    if (attackers.length > 1) {
      const names = attackers.map((a) => playerName(a.player)).join(" and ");
      log.push(`${names} clashed at ${name}`);
    }

    if (attack <= 0) {
      state.troops[t] = defense;
      log.push(`Attacks on ${name} cancelled each other out`);
      return;
    }

    // Survivor hits the defender
    const dug = defOwner !== null && !acted.has(t);
    const effective = dug ? Math.floor(defense * mult) : defense;
    const flankNote = top.flanked ? " with a flank" : "";
    const digNote = dug ? " (dug in)" : "";

    if (attack > effective) {
      state.owner[t] = top.player;
      state.troops[t] = Math.max(1, attack - effective);
      log.push(
        `${playerName(top.player)} took ${name} from ${playerName(defOwner)}${flankNote}${digNote}, ${state.troops[t]} left`
      );
    } else {
      const losses = Math.ceil(attack / (dug ? mult : 1));
      state.troops[t] = Math.max(1, defense - losses);
      log.push(
        `${playerName(defOwner)} held ${name}${digNote} against ${playerName(top.player)}${flankNote}, ${state.troops[t]} left`
      );
    }
  });

  if (log.length === 0) {
    log.push("A quiet round. No attacks.");
  }

  state.log = log;
  state.round++;

  if (activePlayers().length <= 1 || state.round > RULES.maxRounds) {
    state.gameOver = true;
  }

  state.phase = "results";
  clearPick();
  render();
}

function winnerText() {
  const counts = PLAYERS.map((p) => ({ name: p.name, n: regionsOf(p.id).length }));
  const best = Math.max(...counts.map((c) => c.n));
  const winners = counts.filter((c) => c.n === best).map((c) => c.name);
  return winners.length === 1
    ? `${winners[0]} wins with ${best} regions`
    : `Tie: ${winners.join(" and ")} with ${best} regions`;
}

// ---------- INPUT ----------

function onTileTap(id) {
  if (state.phase === "results") return;

  const pid = currentPlayer();
  const mine = state.owner[id] === pid;

  if (state.phase === "place") {
    if (!mine) return;
    state.placements[id] = (state.placements[id] || 0) + 1;
    state.toPlace--;
    if (state.toPlace === 0) state.phase = "orders";
    render();
    return;
  }

  // Orders phase
  if (state.selected && id === state.selected) {
    clearPick();
  } else if (state.selected && neighbors[state.selected].includes(id)) {
    state.target = id;
    state.sendCount = available(state.selected) - 1;
  } else if (mine && available(id) > 1) {
    state.selected = id;
    state.target = null;
  } else {
    clearPick();
  }
  render();
}

panel.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;

  const action = btn.dataset.action;

  if (action === "reset-place") {
    state.toPlace += Object.values(state.placements).reduce((a, b) => a + b, 0);
    state.placements = {};
    state.orders = [];
    state.phase = "place";
    clearPick();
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
  const defs = svg("defs", {});
  const marker = svg("marker", {
    id: "arrow",
    viewBox: "0 0 10 10",
    refX: 8,
    refY: 5,
    markerWidth: 4,
    markerHeight: 4,
    orient: "auto"
  });
  marker.append(svg("path", { d: "M0,0 L10,5 L0,10 z", fill: "#ffffff" }));
  defs.append(marker);

  const linkLayer = svg("g", {});
  const tileLayer = svg("g", {});
  orderLayer = svg("g", {});
  mapEl.append(defs, linkLayer, tileLayer, orderLayer);

  LINKS.forEach(([a, b]) => {
    const A = byId[a];
    const B = byId[b];
    addLink(linkLayer, a, b, A.x, A.y, B.x, B.y);
  });

  WRAP_LINKS.forEach(([a, b]) => {
    [a, b].forEach((id) => {
      const R = byId[id];
      const edgeX = R.x < MAP_WIDTH / 2 ? 0 : MAP_WIDTH;
      addLink(linkLayer, a, b, R.x, R.y, edgeX, R.y);
    });
  });

  REGIONS.forEach((r) => {
    const g = svg("g", { class: "tile" });
    const rect = svg("rect", {
      x: r.x - TILE_SIZE / 2,
      y: r.y - TILE_SIZE / 2,
      width: TILE_SIZE,
      height: TILE_SIZE,
      rx: 14,
      stroke: CONTINENTS[r.continent].color
    });

    const name = svg("text", { x: r.x, y: r.y - 20, class: "name" });
    name.textContent = r.short;

    const count = svg("text", { x: r.x, y: r.y + 10, class: "count" });

    g.append(rect, name, count);
    g.addEventListener("click", (e) => {
      e.stopPropagation();
      onTileTap(r.id);
    });

    tileLayer.append(g);
    tileEls[r.id] = { g, rect, count };
  });

  mapEl.addEventListener("click", () => {
    if (state.phase === "orders" && state.selected) {
      clearPick();
      render();
    }
  });
}

// ---------- RENDERING ----------

function render() {
  renderTiles();
  renderOrders();
  renderTopBar();
  renderPanel();
}

function renderTiles() {
  const pid = state.phase === "results" ? null : currentPlayer();
  const options = state.selected ? neighbors[state.selected] : [];

  REGIONS.forEach((r) => {
    const t = tileEls[r.id];
    const owner = state.owner[r.id];
    const mine = pid !== null && owner === pid;

    t.rect.setAttribute("fill", ownerColor(owner));
    t.count.textContent = mine ? available(r.id) : state.troops[r.id];

    t.g.classList.toggle("selected", r.id === state.selected);
    t.g.classList.toggle("target", r.id === state.target);
    t.g.classList.toggle("option", options.includes(r.id) && r.id !== state.target);

    const dim =
      (state.phase === "place" && !mine) ||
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
    const pad = TILE_SIZE / 2 + 4;

    const line = svg("line", {
      x1: A.x + (dx / len) * pad,
      y1: A.y + (dy / len) * pad,
      x2: B.x - (dx / len) * pad,
      y2: B.y - (dy / len) * pad,
      class: "order",
      "marker-end": "url(#arrow)"
    });
    orderLayer.append(line);
  });
}

function renderTopBar() {
  if (state.phase === "results") {
    roundLabel.textContent = state.gameOver ? "Game over" : `Round ${state.round - 1} results`;
    roundLabel.style.color = "";
    return;
  }

  const pid = currentPlayer();
  roundLabel.textContent = `Round ${state.round} of ${RULES.maxRounds} · ${playerName(pid)}`;
  roundLabel.style.color = ownerColor(pid);
}

function renderPanel() {
  // Results screen
  if (state.phase === "results") {
    const items = state.log.map((line) => `<li>${line}</li>`).join("");
    const footer = state.gameOver
      ? `<p class="headline">${winnerText()}</p>
         <button class="btn primary" data-action="new-game">New game</button>`
      : `<div class="row"><button class="btn primary" data-action="next-round">Start round ${state.round}</button></div>`;
    panel.innerHTML = `<h2>What happened</h2><ul class="log">${items}</ul>${footer}`;
    return;
  }

  // Placing troops
  if (state.phase === "place") {
    const plural = state.toPlace === 1 ? "" : "s";
    const reset = placedAny()
      ? `<div class="row"><button class="btn" data-action="reset-place">Reset</button></div>`
      : "";
    panel.innerHTML = `
      <h2>Place ${state.toPlace} troop${plural}</h2>
      <p class="hint">Tap your regions to add one at a time.</p>
      ${reset}`;
    return;
  }

  // Choosing how many to send
  if (state.selected && state.target) {
    const from = byId[state.selected];
    const to = byId[state.target];
    const verb = state.owner[state.target] === currentPlayer() ? "Move to" : "Attack";
    panel.innerHTML = `
      <h2>${verb} ${to.name}</h2>
      <p class="hint">From ${from.name}</p>
      <div class="stepper">
        <button class="btn" data-action="minus">-</button>
        <span class="count">${state.sendCount}</span>
        <button class="btn" data-action="plus">+</button>
      </div>
      <div class="row">
        <button class="btn" data-action="cancel">Cancel</button>
        <button class="btn primary" data-action="confirm">Confirm</button>
      </div>`;
    return;
  }

  // Order list
  const hint = state.selected
    ? `From ${byId[state.selected].name}: tap a highlighted neighbor.`
    : "Tap one of your regions to send troops, or end your turn.";

  const list = state.orders
    .map((o, i) => {
      const verb = state.owner[o.to] === currentPlayer() ? "Move to" : "Attack";
      return `<li>
        <span>${verb} ${byId[o.to].name} from ${byId[o.from].name}: ${o.count}</span>
        <button class="btn small" data-action="remove" data-index="${i}">Remove</button>
      </li>`;
    })
    .join("");

  panel.innerHTML = `
    <h2>Orders</h2>
    <p class="hint">${hint}</p>
    ${list ? `<ul class="orders">${list}</ul>` : ""}
    <div class="row">
      <button class="btn" data-action="reset-place">Redo placement</button>
      <button class="btn primary" data-action="end-turn">End turn</button>
    </div>`;
}

// ---------- START ----------

drawMap();
newGame();