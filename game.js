// ---------- MAP DATA ----------

const CONTINENTS = {
  na: { name: "North America", color: "#e07a5f", bonus: 3 },
  sa: { name: "South America", color: "#81b29a", bonus: 2 },
  eu: { name: "Europe", color: "#7aa6e0", bonus: 3 },
  af: { name: "Africa", color: "#f2cc8f", bonus: 3 },
  as: { name: "Asia", color: "#c38fd6", bonus: 4 },
  oc: { name: "Oceania", color: "#5fc9c0", bonus: 2 }
};

const REGIONS = [
  // North America (4)
  { id: "alaska", name: "Alaska", short: "Alaska", continent: "na", x: 80, y: 120 },
  { id: "canada", name: "Canada", short: "Canada", continent: "na", x: 180, y: 110 },
  { id: "usa", name: "United States", short: "USA", continent: "na", x: 190, y: 210 },
  { id: "mexico", name: "Mexico", short: "Mexico", continent: "na", x: 200, y: 310 },

  // South America (3)
  { id: "colombia", name: "Colombia", short: "Colombia", continent: "sa", x: 280, y: 400 },
  { id: "brazil", name: "Brazil", short: "Brazil", continent: "sa", x: 370, y: 480 },
  { id: "argentina", name: "Argentina", short: "Argentina", continent: "sa", x: 290, y: 540 },

  // Europe (4)
  { id: "britain", name: "Britain", short: "Britain", continent: "eu", x: 440, y: 140 },
  { id: "nordics", name: "Scandinavia", short: "Nordics", continent: "eu", x: 530, y: 70 },
  { id: "weurope", name: "Western Europe", short: "W. Europe", continent: "eu", x: 470, y: 230 },
  { id: "eeurope", name: "Eastern Europe", short: "E. Europe", continent: "eu", x: 570, y: 170 },

  // Africa (4)
  { id: "nafrica", name: "North Africa", short: "N. Africa", continent: "af", x: 480, y: 330 },
  { id: "egypt", name: "Egypt", short: "Egypt", continent: "af", x: 580, y: 320 },
  { id: "cafrica", name: "Central Africa", short: "C. Africa", continent: "af", x: 540, y: 420 },
  { id: "safrica", name: "South Africa", short: "S. Africa", continent: "af", x: 560, y: 520 },

  // Asia (6)
  { id: "russia", name: "Russia", short: "Russia", continent: "as", x: 680, y: 110 },
  { id: "siberia", name: "Siberia", short: "Siberia", continent: "as", x: 900, y: 80 },
  { id: "mideast", name: "Middle East", short: "Mid East", continent: "as", x: 670, y: 260 },
  { id: "china", name: "China", short: "China", continent: "as", x: 800, y: 210 },
  { id: "india", name: "India", short: "India", continent: "as", x: 750, y: 330 },
  { id: "japan", name: "Japan", short: "Japan", continent: "as", x: 910, y: 200 },

  // Oceania (3)
  { id: "indonesia", name: "Indonesia", short: "Indonesia", continent: "oc", x: 830, y: 420 },
  { id: "australia", name: "Australia", short: "Australia", continent: "oc", x: 880, y: 520 },
  { id: "nz", name: "New Zealand", short: "N. Zealand", continent: "oc", x: 960, y: 560 }
];

// Borders between regions (each pair listed once)
const LINKS = [
  ["alaska", "canada"],
  ["canada", "usa"],
  ["canada", "britain"],
  ["usa", "mexico"],
  ["mexico", "colombia"],
  ["colombia", "brazil"],
  ["colombia", "argentina"],
  ["brazil", "argentina"],
  ["brazil", "nafrica"],
  ["britain", "nordics"],
  ["britain", "weurope"],
  ["nordics", "eeurope"],
  ["weurope", "eeurope"],
  ["weurope", "nafrica"],
  ["eeurope", "russia"],
  ["eeurope", "mideast"],
  ["nafrica", "egypt"],
  ["nafrica", "cafrica"],
  ["egypt", "cafrica"],
  ["egypt", "mideast"],
  ["cafrica", "safrica"],
  ["russia", "siberia"],
  ["russia", "mideast"],
  ["russia", "china"],
  ["siberia", "china"],
  ["siberia", "japan"],
  ["mideast", "india"],
  ["china", "india"],
  ["china", "japan"],
  ["india", "indonesia"],
  ["indonesia", "australia"],
  ["australia", "nz"]
];

// Borders that wrap around the edge of the map
const WRAP_LINKS = [
  ["alaska", "siberia"]
];

// ---------- SETUP ----------

const SVG_NS = "http://www.w3.org/2000/svg";
const TILE_SIZE = 76;
const MAP_WIDTH = 1000;

const mapEl = document.getElementById("map");
const panel = document.getElementById("info-panel");

const byId = {};
const neighbors = {};

REGIONS.forEach((r) => {
  byId[r.id] = r;
  neighbors[r.id] = [];
});

[...LINKS, ...WRAP_LINKS].forEach(([a, b]) => {
  neighbors[a].push(b);
  neighbors[b].push(a);
});

function svg(tag, attrs) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const key in attrs) {
    node.setAttribute(key, attrs[key]);
  }
  return node;
}

// ---------- DRAWING ----------

function drawMap() {
  const linkLayer = svg("g", {});
  const tileLayer = svg("g", { id: "tiles" });
  mapEl.append(linkLayer, tileLayer);

  LINKS.forEach(([a, b]) => {
    const A = byId[a];
    const B = byId[b];
    const line = svg("line", { x1: A.x, y1: A.y, x2: B.x, y2: B.y, class: "link" });
    line.dataset.a = a;
    line.dataset.b = b;
    linkLayer.append(line);
  });

  WRAP_LINKS.forEach(([a, b]) => {
    [a, b].forEach((id) => {
      const R = byId[id];
      const edgeX = R.x < MAP_WIDTH / 2 ? 0 : MAP_WIDTH;
      const line = svg("line", { x1: R.x, y1: R.y, x2: edgeX, y2: R.y, class: "link" });
      line.dataset.a = a;
      line.dataset.b = b;
      linkLayer.append(line);
    });
  });

  REGIONS.forEach((r) => {
    const g = svg("g", { class: "tile" });
    g.dataset.id = r.id;

    const rect = svg("rect", {
      x: r.x - TILE_SIZE / 2,
      y: r.y - TILE_SIZE / 2,
      width: TILE_SIZE,
      height: TILE_SIZE,
      rx: 14,
      fill: CONTINENTS[r.continent].color
    });

    const label = svg("text", { x: r.x, y: r.y });
    label.textContent = r.short;

    g.append(rect, label);
    g.addEventListener("click", (e) => {
      e.stopPropagation();
      selectRegion(r.id);
    });

    tileLayer.append(g);
  });

  mapEl.addEventListener("click", clearSelection);
}

// ---------- SELECTION ----------

function selectRegion(id) {
  const near = neighbors[id];

  mapEl.querySelectorAll(".tile").forEach((tile) => {
    const tid = tile.dataset.id;
    tile.classList.toggle("selected", tid === id);
    tile.classList.toggle("neighbor", near.includes(tid));
    tile.classList.toggle("dim", tid !== id && !near.includes(tid));
    if (tid === id) tile.parentNode.appendChild(tile);
  });

  mapEl.querySelectorAll(".link").forEach((line) => {
    line.classList.toggle("active", line.dataset.a === id || line.dataset.b === id);
  });

  showInfo(id);
}

function clearSelection() {
  mapEl.querySelectorAll(".tile").forEach((tile) => {
    tile.classList.remove("selected", "neighbor", "dim");
  });
  mapEl.querySelectorAll(".link").forEach((line) => {
    line.classList.remove("active");
  });
  panel.innerHTML = '<p class="hint">Tap a region</p>';
}

function showInfo(id) {
  const r = byId[id];
  const c = CONTINENTS[r.continent];
  const borderNames = neighbors[id].map((n) => byId[n].name).join(", ");

  panel.innerHTML = `
    <h2>${r.name}</h2>
    <p class="continent">${c.name} · continent bonus +${c.bonus}</p>
    <p class="neighbors">Borders: ${borderNames}</p>
  `;
}

// ---------- START ----------

drawMap();