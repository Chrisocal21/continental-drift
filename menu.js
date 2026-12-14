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