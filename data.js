// Map size matches assets/art/board.jpg (2400 x 1600). Land positions are in those pixels.
const MAP = { width: 2400, height: 1600 };

const CONTINENTS = {
  na: { name: "North America", color: "#e07a5f", bonus: 3, home: ["usa", "canada"] },
  sa: { name: "South America", color: "#81b29a", bonus: 2, home: ["brazil", "colombia"] },
  eu: { name: "Europe", color: "#7aa6e0", bonus: 3, home: ["weurope", "britain"] },
  af: { name: "Africa", color: "#f2cc8f", bonus: 3, home: ["nafrica", "egypt"] },
  as: { name: "Asia", color: "#c38fd6", bonus: 4, home: ["china", "india"] },
  oc: { name: "Oceania", color: "#5fc9c0", bonus: 2, home: ["australia", "indonesia"] }
};

const REGIONS = [
  { id: "alaska", name: "Alaska", short: "Alaska", continent: "na", x: 150, y: 330 },
  { id: "canada", name: "Canada", short: "Canada", continent: "na", x: 440, y: 350 },
  { id: "usa", name: "United States", short: "USA", continent: "na", x: 400, y: 560 },
  { id: "mexico", name: "Mexico", short: "Mexico", continent: "na", x: 320, y: 750 },
  { id: "colombia", name: "Colombia", short: "Colombia", continent: "sa", x: 500, y: 920 },
  { id: "brazil", name: "Brazil", short: "Brazil", continent: "sa", x: 660, y: 1020 },
  { id: "argentina", name: "Argentina", short: "Argentina", continent: "sa", x: 540, y: 1270 },
  { id: "britain", name: "Britain", short: "Britain", continent: "eu", x: 1030, y: 330 },
  { id: "nordics", name: "Scandinavia", short: "Nordics", continent: "eu", x: 1320, y: 255 },
  { id: "weurope", name: "Western Europe", short: "W. Europe", continent: "eu", x: 1160, y: 560 },
  { id: "eeurope", name: "Eastern Europe", short: "E. Europe", continent: "eu", x: 1420, y: 430 },
  { id: "nafrica", name: "North Africa", short: "N. Africa", continent: "af", x: 1010, y: 780 },
  { id: "egypt", name: "Egypt", short: "Egypt", continent: "af", x: 1270, y: 740 },
  { id: "cafrica", name: "Central Africa", short: "C. Africa", continent: "af", x: 1220, y: 980 },
  { id: "safrica", name: "South Africa", short: "S. Africa", continent: "af", x: 1240, y: 1230 },
  { id: "russia", name: "Russia", short: "Russia", continent: "as", x: 1760, y: 340 },
  { id: "siberia", name: "Siberia", short: "Siberia", continent: "as", x: 2140, y: 310 },
  { id: "mideast", name: "Middle East", short: "Mid East", continent: "as", x: 1460, y: 650 },
  { id: "china", name: "China", short: "China", continent: "as", x: 1940, y: 580 },
  { id: "india", name: "India", short: "India", continent: "as", x: 1700, y: 740 },
  { id: "japan", name: "Japan", short: "Japan", continent: "as", x: 2200, y: 580 },
  { id: "indonesia", name: "Indonesia", short: "Indonesia", continent: "oc", x: 2060, y: 980 },
  { id: "australia", name: "Australia", short: "Australia", continent: "oc", x: 1940, y: 1210 },
  { id: "nz", name: "New Zealand", short: "N. Zealand", continent: "oc", x: 2250, y: 1380 }
];

const LINKS = [
  ["alaska", "canada"], ["canada", "usa"], ["canada", "britain"], ["usa", "mexico"],
  ["mexico", "colombia"], ["colombia", "brazil"], ["colombia", "argentina"], ["brazil", "argentina"],
  ["brazil", "nafrica"], ["britain", "nordics"], ["britain", "weurope"], ["nordics", "eeurope"],
  ["weurope", "eeurope"], ["weurope", "nafrica"], ["eeurope", "russia"], ["eeurope", "mideast"],
  ["nafrica", "egypt"], ["nafrica", "cafrica"], ["egypt", "cafrica"], ["egypt", "mideast"],
  ["cafrica", "safrica"], ["russia", "siberia"], ["russia", "mideast"], ["russia", "china"],
  ["siberia", "china"], ["siberia", "japan"], ["mideast", "india"], ["china", "india"],
  ["china", "japan"], ["india", "indonesia"], ["indonesia", "australia"], ["australia", "nz"]
];

const WRAP_LINKS = [["alaska", "siberia"]];

// Special lands. Capitals are set during the game (each player's first home land).
const SPECIAL = {
  mountains: ["canada", "argentina", "weurope", "cafrica", "china", "nz"],
  ports: ["usa", "brazil", "britain", "egypt", "japan", "australia"]
};

// Test players for practice mode on one device
const PLAYERS = [
  { id: 0, name: "Player 1", color: "#d64545" },
  { id: 1, name: "Player 2", color: "#3d7fd9" },
  { id: 2, name: "Player 3", color: "#3fa660" },
  { id: 3, name: "Player 4", color: "#8e5cd9" }
];

const RULES = {
  setupTroops: 10,       // starting army, split across your 2 home lands
  neutralTroops: 2,      // troops on each neutral land
  maxRounds: 12,
  reserveCap: 10,        // most troops you can save for later
  minReinforce: 3,       // minimum new troops per round
  regionsPerTroop: 3,    // 1 new troop per this many lands
  flankBonus: 1,         // extra strength per additional attacking land
  digInMultiplier: 1.5,  // defense multiplier for a land that sent nothing out
  mountainBonus: 2,      // extra defense on a mountain
  capitalBonus: 1        // extra troops per round for each capital you hold
};