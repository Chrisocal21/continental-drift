// Continental Drift - home screen and How to Play cards

const homeScreen = document.getElementById("home");
const howtoScreen = document.getElementById("howto");
const cardBox = document.getElementById("howto-card");
const cardCount = document.getElementById("howto-count");
const backBtn = document.getElementById("howto-back");
const nextBtn = document.getElementById("howto-next");

// Same look as the board: yours = gold, other players = dark, empty = see-through
const C = {
  red: "#ffd166",
  blue: "#13233a",
  gray: "#3a4c63"
};

// Each card: a title, a few short lines, and a mini map demo
const RULE_CARDS = [
  {
    title: "The goal",
    lines: [
      "Take over the world map.",
      "Most lands after 12 rounds wins.",
      "Or knock everyone else out first."
    ],
    tiles: [
      { x: 60, y: 60, color: C.red, n: 5, label: "You" },
      { x: 150, y: 60, color: C.red, n: 3, label: "You" },
      { x: 240, y: 60, color: C.blue, n: 4, label: "Friend" }
    ],
    arrows: []
  },
  {
    title: "Your troops",
    lines: [
      "Gold lands are yours.",
      "The big number is how many troops are there.",
      "See-through lands are empty. Anyone can take them."
    ],
    tiles: [
      { x: 60, y: 60, color: C.red, n: 4, label: "Yours" },
      { x: 150, y: 60, color: C.gray, n: 2, label: "Empty" },
      { x: 240, y: 60, color: C.blue, n: 4, label: "Enemy" }
    ],
    arrows: []
  },
  {
    title: "New troops",
    lines: [
      "Each round starts with new troops to place.",
      "You always get at least 3.",
      "Place them, or save some for a surprise later."
    ],
    tiles: [
      { x: 105, y: 60, color: C.red, n: 4, label: "Before" },
      { x: 195, y: 60, color: C.red, n: 7, label: "After" }
    ],
    arrows: [[0, 1]]
  },
  {
    title: "Giving orders",
    lines: [
      "Tap your land, then tap a neighbor.",
      "Into your own gold land = Move.",
      "Into anyone else's = Attack.",
      "You always leave 1 troop behind."
    ],
    tiles: [
      { x: 60, y: 60, color: C.red, n: 7, label: "You" },
      { x: 150, y: 60, color: C.blue, n: 3, label: "Enemy" },
      { x: 240, y: 60, color: C.red, n: 2, label: "You" }
    ],
    arrows: [[0, 1]]
  },
  {
    title: "Everyone moves at once",
    lines: [
      "Nobody sees your orders.",
      "When everyone ends their turn,",
      "all the moves happen together."
    ],
    tiles: [
      { x: 90, y: 60, color: C.red, n: 6, label: "You" },
      { x: 210, y: 60, color: C.blue, n: 5, label: "Friend" }
    ],
    arrows: [[0, 1], [1, 0]]
  },
  {
    title: "Winning a fight",
    lines: [
      "Bigger army wins and keeps the difference.",
      "6 attacking 4 wins with 2 left.",
      "Lose, and every troop you sent is gone."
    ],
    tiles: [
      { x: 90, y: 60, color: C.red, n: 6, label: "Attack" },
      { x: 210, y: 60, color: C.blue, n: 4, label: "Defend" }
    ],
    arrows: [[0, 1]]
  },
  {
    title: "Special lands",
    lines: [
      "Mountain: defends +2.",
      "Port: can attack any other port, across the ocean.",
      "Capital (star): +1 troop every round for whoever holds it."
    ],
    tiles: [
      { x: 60, y: 60, color: C.gray, n: 2, label: "Mountain" },
      { x: 150, y: 60, color: C.blue, n: 4, label: "Port" },
      { x: 240, y: 60, color: C.red, n: 5, label: "Capital" }
    ],
    arrows: []
  },
  {
    title: "Two tricks",
    lines: [
      "Flank: attack one land from 2+ of yours. +1 per extra land.",
      "Dig in: a land that sends nothing out defends x1.5.",
      "Mixing these is how you outsmart friends."
    ],
    tiles: [
      { x: 60, y: 30, color: C.red, n: 3, label: "" },
      { x: 60, y: 90, color: C.red, n: 3, label: "Yours" },
      { x: 170, y: 60, color: C.blue, n: 5, label: "Enemy" },
      { x: 255, y: 60, color: C.blue, n: 6, label: "Dug in" }
    ],
    arrows: [[0, 2], [1, 2]]
  }
];

let cardIndex = 0;
let returnTo = "home";

// ---------- Mini map drawing ----------

function miniMap(card) {
  const size = 52;
  const parts = [];

  parts.push(
    '<defs><marker id="mini-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">' +
      '<path d="M0,0 L10,5 L0,10 z" fill="#ffd166"/></marker></defs>'
  );

  card.arrows.forEach(([a, b], i) => {
    const A = card.tiles[a];
    const B = card.tiles[b];
    const dx = B.x - A.x;
    const dy = B.y - A.y;
    const len = Math.hypot(dx, dy);
    const pad = size / 2 + 4;
    // Offset two-way arrows so they don't overlap
    const off = card.arrows.length > 1 && card.arrows.some(([x, y]) => x === b && y === a) ? (i === 0 ? -8 : 8) : 0;
    const ox = (-dy / len) * off;
    const oy = (dx / len) * off;
    parts.push(
      `<line x1="${A.x + (dx / len) * pad + ox}" y1="${A.y + (dy / len) * pad + oy}" ` +
        `x2="${B.x - (dx / len) * pad + ox}" y2="${B.y - (dy / len) * pad + oy}" ` +
        'stroke="#ffd166" stroke-width="4" stroke-linecap="round" marker-end="url(#mini-arrow)"/>'
    );
  });

  card.tiles.forEach((t) => {
    const dash = t.color === C.gray ? "6 4" : "0";
    const textColor = t.color === C.red ? "#3a2400" : "#ffffff";
    parts.push(
      `<circle cx="${t.x}" cy="${t.y}" r="${size / 2}" fill="${t.color}" stroke="#ffffff" stroke-width="3" stroke-dasharray="${dash}"/>`
    );
    parts.push(`<text x="${t.x}" y="${t.y + 2}" class="mini-count" style="fill: ${textColor}">${t.n}</text>`);
    parts.push(`<text x="${t.x}" y="${t.y + size / 2 + 12}" class="mini-label">${t.label}</text>`);
  });

  return `<svg class="mini-map" viewBox="0 0 300 140">${parts.join("")}</svg>`;
}

// ---------- Screens ----------

function renderCard() {
  const card = RULE_CARDS[cardIndex];
  const lines = card.lines.map((l) => `<li>${l}</li>`).join("");
  cardBox.innerHTML = `
    <h2>${card.title}</h2>
    ${miniMap(card)}
    <ul class="rule-lines">${lines}</ul>`;

  cardCount.textContent = `${cardIndex + 1} of ${RULE_CARDS.length}`;
  backBtn.disabled = cardIndex === 0;
  nextBtn.textContent = cardIndex === RULE_CARDS.length - 1 ? "Done" : "Next";
}

function openHowTo(from) {
  returnTo = from;
  cardIndex = 0;
  renderCard();
  howtoScreen.classList.remove("hidden");
}

function closeHowTo() {
  howtoScreen.classList.add("hidden");
  if (returnTo === "home") homeScreen.classList.remove("hidden");
}

document.getElementById("play-btn").addEventListener("click", () => {
  homeScreen.classList.add("hidden");
});

document.getElementById("howto-btn").addEventListener("click", () => {
  homeScreen.classList.add("hidden");
  openHowTo("home");
});

document.getElementById("help-btn").addEventListener("click", () => {
  openHowTo("game");
});

document.getElementById("howto-close").addEventListener("click", closeHowTo);

backBtn.addEventListener("click", () => {
  if (cardIndex > 0) {
    cardIndex--;
    renderCard();
  }
});

nextBtn.addEventListener("click", () => {
  if (cardIndex < RULE_CARDS.length - 1) {
    cardIndex++;
    renderCard();
  } else {
    closeHowTo();
  }
});
