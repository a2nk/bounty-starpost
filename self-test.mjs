import assert from "node:assert/strict";
import {
  STARTER_CARDS, chooseDraft, chooseHalf, createGame, endTurn, sailTo,
} from "./game/src/model.js";

const checks = [];
function check(name, run) {
  run();
  checks.push(name);
}

function setupSail(state, renownBefore = 0) {
  state.screen = "play";
  state.pending = null;
  state.energy = 3;
  state.player = 0;
  state.storm = 6;
  state.cargo = ["amber"];
  state.nightRenown = renownBefore;
  state.totalRenown = renownBefore;
  state.target = 99;
  state.contracts = [
    { id: "deliver", cargo: "amber", destination: 1, renown: 2, coins: 3, expires: 5 },
    { id: "other-1", cargo: "violet", destination: 4, renown: 2, coins: 3, expires: 5 },
    { id: "other-2", cargo: "rose", destination: 9, renown: 2, coins: 3, expires: 5 },
  ];
  state.hand = [structuredClone(STARTER_CARDS.find((item) => item.id === "slipstream"))];
  return state;
}

check("seeded opening hand has five cards and three contracts", () => {
  const state = createGame("test-seed", "standard");
  assert.equal(state.hand.length, 5);
  assert.equal(state.contracts.length, 3);
});

check("sail card enters targeting mode and marks legal destination by rules", () => {
  const state = setupSail(createGame("sail-seed"));
  assert.equal(chooseHalf(state, 0, "top"), true);
  assert.deepEqual(state.pending, { kind: "sail", range: 2 });
  assert.equal(state.player, 0);
  state.storm = 1;
  assert.equal(sailTo(state, 2), false);
  state.storm = 6;
  assert.equal(sailTo(state, 1), true);
  assert.equal(state.player, 1);
  assert.equal(state.pending, null);
});

check("arrival delivers matching cargo and awards renown", () => {
  const state = setupSail(createGame("delivery-seed"), 4);
  state.target = 99;
  chooseHalf(state, 0, "top");
  sailTo(state, 1);
  assert.equal(state.nightRenown, 6);
  assert.equal(state.totalRenown, 6);
  assert.equal(state.deliveries, 1);
  assert.deepEqual(state.cargo, []);
  assert.equal(state.contracts.length, 3);
  assert.equal(state.coins, 6);
});

check("ending a turn advances the clock and refills energy", () => {
  const state = setupSail(createGame("turn-seed"));
  state.pending = null;
  state.turn = 2;
  state.energy = 0;
  state.cargo = [];
  assert.equal(endTurn(state), true);
  assert.equal(state.turn, 3);
  assert.equal(state.energy, 3);
});

check("night target offers a rare draft and chosen card is kept into night two", () => {
  const state = setupSail(createGame("draft-seed"), 4);
  state.target = 6;
  chooseHalf(state, 0, "top");
  sailTo(state, 1);
  assert.equal(state.screen, "draft");
  assert.equal(state.draft.length, 3);
  const chosen = state.draft[1];
  assert.equal(chooseDraft(state, chosen.id), true);
  assert.equal(state.screen, "play");
  assert.equal(state.night, 2);
  assert.ok([...state.drawPile, ...state.discardPile, ...state.hand].some((item) => item.id === chosen.id));
});

check("three-night campaign reaches the win screen", () => {
  const state = setupSail(createGame("win-seed"), 4);
  state.target = 6;
  chooseHalf(state, 0, "top");
  sailTo(state, 1);
  assert.equal(state.screen, "draft");
  chooseDraft(state, state.draft[0].id);
  state.nightRenown = 7;
  state.totalRenown = 13;
  setupSail(state, 7);
  state.night = 2;
  state.target = 9;
  chooseHalf(state, 0, "top");
  sailTo(state, 1);
  assert.equal(state.screen, "draft");
  chooseDraft(state, state.draft[0].id);
  state.nightRenown = 10;
  setupSail(state, 23);
  state.night = 3;
  state.target = 12;
  chooseHalf(state, 0, "top");
  sailTo(state, 1);
  assert.equal(state.screen, "win");
});

check("dawn below the target ends the campaign in loss", () => {
  const state = createGame("loss-seed");
  state.turn = state.turnLimit;
  state.nightRenown = 2;
  state.cargo = [];
  assert.equal(endTurn(state), true);
  assert.equal(state.screen, "loss");
});

console.log(`STARPOST SELF-TEST · ${checks.length}/${checks.length} passed`);
for (const name of checks) console.log(`✓ ${name}`);
