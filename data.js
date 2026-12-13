// Continental Drift - map data, players and rules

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

// Test players for local hot-seat play
const PLAYERS = [
  { id: 0, name: "Red", color: "#d64545" },
  { id: 1, name: "Blue", color: "#3d7fd9" },
  { id: 2, name: "Green", color: "#3fa660" },
  { id: 3, name: "Purple", color: "#8e5cd9" }
];

const RULES = {
  startRegions: 3,       // regions each player starts with
  startTroops: 4,        // troops on each starting region
  neutralTroops: 2,      // troops on each neutral region
  maxRounds: 12,
  minReinforce: 3,       // minimum new troops per round
  regionsPerTroop: 3,    // 1 new troop per this many regions held
  flankBonus: 1,         // extra strength per additional attacking region
  digInMultiplier: 1.5   // defense multiplier for a region that sent nothing out
};