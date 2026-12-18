export const PORTS = [
  "Lumen Reach", "Aster Quay", "Brasswake", "Moonwell",
  "Cinderline", "Hushpoint", "Gilded Nook", "Vesper Gate",
  "Solace Pier", "Kitefall", "Echofall", "Starling Bay",
];

export const COLORS = {
  amber: { name: "Amber", mark: "◉", css: "amber" },
  teal: { name: "Teal", mark: "◆", css: "teal" },
  violet: { name: "Violet", mark: "✦", css: "violet" },
  rose: { name: "Rose", mark: "❀", css: "rose" },
};

const card = (id, name, rarity, cost, top, bottom) =>
  ({ id, name, rarity, cost, top, bottom });

export const STARTER_CARDS = [
  card("slipstream", "Slipstream", "common", 1, { type: "sail", value: 2 }, { type: "coins", value: 2 }),
  card("dockhand", "Dockhand's Due", "common", 1, { type: "load", value: 1 }, { type: "energy", value: 1 }),
  card("star-chart", "Star Chart", "common", 1, { type: "sail", value: 1 }, { type: "draw", value: 1 }),
  card("quiet-toll", "Quiet Toll", "common", 0, { type: "coins", value: 1 }, { type: "ward", value: 1 }),
  card("bright-cargo", "Bright Cargo", "common", 1, { type: "load", value: 1 }, { type: "draw", value: 1 }),
  card("night-current", "Night Current", "common", 1, { type: "sail", value: 2 }, { type: "ward", value: 1 }),
  card("pocket-comet", "Pocket Comet", "common", 0, { type: "energy", value: 1 }, { type: "coins", value: 2 }),
  card("tide-ledger", "Tide Ledger", "common", 1, { type: "coins", value: 3 }, { type: "draw", value: 1 }),
  card("cargo-kite", "Cargo Kite", "common", 1, { type: "load", value: 1 }, { type: "sail", value: 1 }),
  card("moonwake", "Moonwake", "uncommon", 2, { type: "sail", value: 3 }, { type: "energy", value: 1 }),
  card("safe-harbor", "Safe Harbor", "uncommon", 1, { type: "ward", value: 1 }, { type: "load", value: 1 }),
  card("lantern-run", "Lantern Run", "uncommon", 1, { type: "sail", value: 1 }, { type: "coins", value: 3 }),
  card("constellation", "Constellation", "uncommon", 2, { type: "draw", value: 2 }, { type: "load", value: 1 }),
  card("small-orbit", "Small Orbit", "common", 0, { type: "energy", value: 1 }, { type: "sail", value: 1 }),
];

export const RARE_CARDS = [
  card("aurora-express", "Aurora Express", "rare", 2, { type: "sail", value: 4 }, { type: "coins", value: 5 }),
  card("twin-comets", "Twin Comets", "rare", 2, { type: "draw", value: 3 }, { type: "sail", value: 2 }),
  card("reactor-bloom", "Reactor Bloom", "rare", 1, { type: "energy", value: 2 }, { type: "ward", value: 1 }),
  card("cargo-cascade", "Cargo Cascade", "rare", 2, { type: "load", value: 2 }, { type: "draw", value: 2 }),
  card("vault-of-dawn", "Vault of Dawn", "rare", 2, { type: "coins", value: 6 }, { type: "load", value: 1 }),
  card("ghost-lantern", "Ghost Lantern", "rare", 1, { type: "ward", value: 1 }, { type: "sail", value: 3 }),
];

export function seededRandom(seed) {
  let state = hashSeed(seed);
  return () => {
    state += 0x6D2B79F5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(value) {
  const text = String(value || "starpost");
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return hash >>> 0;
}

function shuffled(items, random) {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function portNeighbors(port) {
  const row = Math.floor(port / 4);
  const col = port % 4;
  return [
    ...(row > 0 ? [port - 4] : []),
    ...(row < 2 ? [port + 4] : []),
    ...(col > 0 ? [port - 1] : []),
    ...(col < 3 ? [port + 1] : []),
  ];
}

export function distance(a, b) {
  return Math.abs(Math.floor(a / 4) - Math.floor(b / 4)) + Math.abs((a % 4) - (b % 4));
}

export function reachablePorts(origin, range, blocked = -1) {
  const distances = new Map([[origin, 0]]);
  const queue = [origin];
  while (queue.length) {
    const port = queue.shift();
    const steps = distances.get(port);
    if (steps >= range) continue;
    for (const neighbor of portNeighbors(port)) {
      if (neighbor === blocked || distances.has(neighbor)) continue;
      distances.set(neighbor, steps + 1);
      queue.push(neighbor);
    }
  }
  distances.delete(origin);
  return distances;
}

export function createGame(seed = "starpost", difficulty = "standard") {
  const random = seededRandom(seed);
  const drawPile = shuffled(STARTER_CARDS.flatMap((c) => [structuredClone(c)]), random);
  const state = {
    seed: String(seed), random, screen: "play", difficulty,
    night: 1, turn: 1, turnLimit: difficulty === "calm" ? 10 : 8,
    nightRenown: 0, totalRenown: 0, target: 6, coins: 3, deliveries: 0,
    energy: 3, maxEnergy: 3, player: 0, rival: 11, storm: 6,
    stormWard: false, cargo: [], cargoCapacity: 4,
    drawPile, discardPile: [], hand: [], contracts: [], log: [],
    pending: null, shopUsed: [], draft: [], bestScore: 0,
    lastDelivery: null, soundOn: true, toast: "", toastUntil: 0,
    rivalTurn: 0, difficultyLabel: difficulty,
  };
  for (let i = 0; i < 5; i++) drawCard(state);
  for (let i = 0; i < 3; i++) state.contracts.push(makeContract(state));
  logEvent(state, "Your courier leaves Lumen Reach with an empty hold.", "quiet");
  return state;
}

export function drawCard(state) {
  if (!state.drawPile.length && state.discardPile.length) {
    state.drawPile = shuffled(state.discardPile, state.random);
    state.discardPile = [];
  }
  const next = state.drawPile.pop();
  if (next) state.hand.push(next);
  return Boolean(next);
}

function makeContract(state) {
  const colors = Object.keys(COLORS);
  let destination = Math.floor(state.random() * PORTS.length);
  if (destination === state.rival) destination = (destination + 1) % PORTS.length;
  const cargo = colors[Math.floor(state.random() * colors.length)];
  return {
    id: `${state.night}-${state.turn}-${Math.floor(state.random() * 1e9)}`,
    cargo, destination, renown: 2, coins: 3,
    expires: Math.max(3, state.turnLimit - state.turn + 2),
  };
}

function replaceContract(state, id) {
  state.contracts = state.contracts.filter((c) => c.id !== id);
  state.contracts.push(makeContract(state));
}

function logEvent(state, text, tone = "") {
  state.log.unshift({ text, tone });
  state.log.length = Math.min(state.log.length, 5);
}

function tell(state, text) {
  state.toast = text;
  state.toastUntil = Date.now() + 2600;
}

export function chooseHalf(state, cardIndex, half) {
  if (state.screen !== "play" || state.pending || !state.hand[cardIndex]) return false;
  const chosen = state.hand[cardIndex];
  if (state.energy < chosen.cost) {
    tell(state, "Not enough energy for that card.");
    return false;
  }
  state.energy -= chosen.cost;
  state.hand.splice(cardIndex, 1);
  state.discardPile.push(chosen);
  const action = chosen[half];
  if (action.type === "sail") {
    state.pending = { kind: "sail", range: action.value };
    tell(state, `Choose a highlighted port within ${action.value} jumps.`);
    return true;
  }
  if (action.type === "load") {
    const contract = state.contracts.find((c) => !state.cargo.includes(c.cargo));
    const color = contract?.cargo ?? Object.keys(COLORS)[Math.floor(state.random() * 4)];
    loadCargo(state, color, action.value);
  } else if (action.type === "draw") {
    for (let i = 0; i < action.value; i++) drawCard(state);
    logEvent(state, `You draw ${action.value} ${action.value === 1 ? "card" : "cards"} from the star-chart.`, "blue");
  } else if (action.type === "energy") {
    state.energy = Math.min(5, state.energy + action.value);
    logEvent(state, `Reactor charge +${action.value}.`, "gold");
  } else if (action.type === "coins") {
    state.coins += action.value;
    logEvent(state, `The courier collects ${action.value} star-coins.`, "gold");
  } else if (action.type === "ward") {
    state.stormWard = true;
    logEvent(state, "A storm ward shimmers around your hold.", "violet");
  }
  return true;
}

function loadCargo(state, color, amount = 1) {
  let loaded = 0;
  for (let i = 0; i < amount && state.cargo.length < state.cargoCapacity; i++) {
    state.cargo.push(color);
    loaded++;
  }
  if (loaded) logEvent(state, `Loaded ${loaded} ${COLORS[color].name.toLowerCase()} ${loaded === 1 ? "cargo" : "cargo"} aboard.`, COLORS[color].css);
  else tell(state, "Cargo hold full — deliver a crate first.");
}

export function sailTo(state, destination) {
  if (!state.pending || state.pending.kind !== "sail") return false;
  const reachable = reachablePorts(state.player, state.pending.range, state.storm);
  if (!reachable.has(destination)) return false;
  const distanceMoved = distance(state.player, destination);
  if (distanceMoved < 1) return false;
  state.player = destination;
  state.pending = null;
  logEvent(state, `You sail ${distanceMoved} ${distanceMoved === 1 ? "port" : "ports"} to ${PORTS[destination]}.`, "blue");
  deliverAtPort(state);
  return true;
}

function deliverAtPort(state) {
  const contract = state.contracts.find((c) => c.destination === state.player && state.cargo.includes(c.cargo));
  if (!contract) return;
  state.cargo.splice(state.cargo.indexOf(contract.cargo), 1);
  state.nightRenown += contract.renown;
  state.totalRenown += contract.renown;
  state.coins += contract.coins;
  state.deliveries++;
  state.lastDelivery = { color: contract.cargo, destination: contract.destination };
  logEvent(state, `DELIVERY · ${COLORS[contract.cargo].name} to ${PORTS[contract.destination]} · +${contract.renown} renown, +${contract.coins} coins.`, "delivery");
  tell(state, `Delivery complete! +${contract.renown} renown`);
  replaceContract(state, contract.id);
  checkNightComplete(state);
}

function checkNightComplete(state) {
  if (state.nightRenown < state.target || state.screen !== "play") return;
  if (state.night >= 3) {
    state.screen = "win";
    state.pending = null;
    return;
  }
  state.screen = "draft";
  state.pending = null;
  const options = shuffled(RARE_CARDS.map((c) => structuredClone(c)), state.random);
  state.draft = options.slice(0, 3);
  logEvent(state, `Night ${state.night} complete. Choose a rare card for the next run.`, "gold");
}

function moveRival(state) {
  const target = state.contracts.slice().sort((a, b) =>
    distance(state.rival, a.destination) - distance(state.rival, b.destination))[0];
  if (!target) return;
  let steps = 1;
  if (state.difficulty === "tempest" && state.random() < 0.38) steps = 2;
  for (let i = 0; i < steps; i++) {
    if (state.rival === target.destination) break;
    const neighbors = portNeighbors(state.rival).filter((port) => port !== state.storm);
    const next = neighbors.sort((a, b) => distance(a, target.destination) - distance(b, target.destination))[0];
    if (next !== undefined) state.rival = next;
  }
  const stolen = state.contracts.find((c) => c.destination === state.rival);
  if (stolen) {
    const name = PORTS[stolen.destination];
    replaceContract(state, stolen.id);
    logEvent(state, `Rival claimed a contract at ${name} before you could reach it.`, "rose");
  } else {
    logEvent(state, `Rival courier charts a course toward ${PORTS[target.destination]}.`, "quiet");
  }
}

function moveStorm(state) {
  const neighbors = portNeighbors(state.storm).filter((port) => port !== state.player);
  if (neighbors.length) state.storm = neighbors[Math.floor(state.random() * neighbors.length)];
  if (state.stormWard) {
    state.stormWard = false;
    logEvent(state, "Your ward holds; the storm passes without taking cargo.", "violet");
  } else if (state.cargo.length) {
    const lost = state.cargo.pop();
    logEvent(state, `The drifting storm shakes loose ${COLORS[lost].name.toLowerCase()} cargo.`, "rose");
  } else {
    logEvent(state, `The storm drifts to ${PORTS[state.storm]}; that port is blocked.`, "quiet");
  }
}

export function endTurn(state) {
  if (state.screen !== "play" || state.pending) return false;
  moveRival(state);
  moveStorm(state);
  state.contracts.forEach((c) => c.expires--);
  const expired = state.contracts.filter((c) => c.expires <= 0);
  for (const contract of expired) {
    logEvent(state, `A contract from ${PORTS[contract.destination]} expired at dawn.`, "rose");
    replaceContract(state, contract.id);
  }
  if (state.screen !== "play") return true;
  if (state.turn >= state.turnLimit) {
    state.screen = "loss";
    state.pending = null;
    return true;
  }
  state.turn++;
  state.energy = state.maxEnergy;
  state.shopUsed = [];
  while (state.hand.length < 5) drawCard(state);
  logEvent(state, `Night ${state.night} · turn ${state.turn}. Your reactor is recharged.`, "gold");
  return true;
}

export function buyAtShop(state, item) {
  const costs = { draw: 2, energy: 2, cargo: 3, ward: 2 };
  if (state.screen !== "play" || state.pending || state.shopUsed.includes(item)) return false;
  if (!(item in costs) || state.coins < costs[item]) {
    tell(state, state.shopUsed.includes(item) ? "Already used this turn." : "Not enough coins.");
    return false;
  }
  state.coins -= costs[item];
  state.shopUsed.push(item);
  if (item === "draw") {
    drawCard(state);
    logEvent(state, "Harbor shop · a card joins your hand.", "blue");
  } else if (item === "energy") {
    state.energy = Math.min(5, state.energy + 1);
    logEvent(state, "Harbor shop · reactor energy +1.", "gold");
  } else if (item === "cargo") {
    const contract = state.contracts.find((c) => !state.cargo.includes(c.cargo));
    loadCargo(state, contract?.cargo ?? "amber");
    logEvent(state, "Harbor shop · a needed crate comes aboard.", "gold");
  } else {
    state.stormWard = true;
    logEvent(state, "Harbor shop · storm ward activated.", "violet");
  }
  return true;
}

export function chooseDraft(state, cardId) {
  if (state.screen !== "draft") return false;
  const selected = state.draft.find((c) => c.id === cardId);
  if (!selected) return false;
  state.drawPile.push(structuredClone(selected));
  state.discardPile = shuffled(state.discardPile, state.random);
  state.night++;
  state.turn = 1;
  state.turnLimit = state.difficulty === "calm" ? 10 : state.night === 3 ? 9 : 8;
  state.nightRenown = 0;
  state.target = state.night === 2 ? 9 : 12;
  state.player = 0;
  state.rival = 11;
  state.storm = 6;
  state.energy = state.maxEnergy;
  state.cargo = [];
  state.contracts = [];
  for (let i = 0; i < 3; i++) state.contracts.push(makeContract(state));
  while (state.hand.length < 5) drawCard(state);
  state.draft = [];
  state.screen = "play";
  logEvent(state, `Night ${state.night} begins. ${selected.name} enters your deck.`, "gold");
  return true;
}

export function startSailTarget(state, range) {
  if (state.screen !== "play" || state.pending) return;
  state.pending = { kind: "sail", range };
}

export function useDemoState(state, mode) {
  if (mode === "play") {
    state.turn = 3;
    state.player = 5;
    state.rival = 10;
    state.storm = 2;
    state.nightRenown = 2;
    state.totalRenown = 2;
    state.coins = 7;
    state.cargo = ["amber", "teal"];
    state.contracts = [
      { id: "demo-a", cargo: "amber", destination: 9, renown: 2, coins: 3, expires: 5 },
      { id: "demo-b", cargo: "violet", destination: 1, renown: 2, coins: 3, expires: 3 },
      { id: "demo-c", cargo: "rose", destination: 11, renown: 2, coins: 3, expires: 6 },
    ];
    state.hand = STARTER_CARDS.slice(0, 5).map((c) => structuredClone(c));
    state.log = [
      { text: "Loaded amber cargo at Hushpoint.", tone: "amber" },
      { text: "Rival courier charts a course toward Starling Bay.", tone: "quiet" },
      { text: "Aster Quay contract refreshed · 4 turns remaining.", tone: "gold" },
    ];
  } else if (mode === "draft") {
    state.screen = "draft";
    state.night = 1;
    state.nightRenown = 6;
    state.totalRenown = 6;
    state.draft = RARE_CARDS.slice(0, 3).map((c) => structuredClone(c));
  } else if (mode === "win") {
    state.screen = "win";
    state.totalRenown = 29;
    state.coins = 17;
    state.deliveries = 9;
  } else if (mode === "loss") {
    state.screen = "loss";
    state.night = 2;
    state.turn = state.turnLimit;
    state.nightRenown = 4;
    state.target = 9;
  }
}
