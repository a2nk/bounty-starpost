import {
  buyAtShop, chooseDraft, chooseHalf, createGame, endTurn, sailTo, useDemoState,
} from "./model.js";
import { announce, render } from "./ui.js";

const app = document.getElementById("app");
const params = new URLSearchParams(location.search);
const daily = new Date().toISOString().slice(0, 10).replaceAll("-", "");
let seed = params.get("seed") || `STAR-${daily}`;
let difficulty = params.get("difficulty") || "standard";
let state = createGame(seed, difficulty);
state.screen = "title";
state.bestScore = readBest();
if (params.has("demo")) {
  state.screen = "play";
  useDemoState(state, params.get("demo"));
  if (state.screen === "win") saveBest(state.totalRenown * 100 + state.coins * 10 + state.deliveries * 50);
}
let selectedIndex = 0;
let lastDeliveryCount = state.deliveries;
let audioContext;

const view = { app };

function readBest() {
  try { return Number(localStorage.getItem("starpost-best") || 0); }
  catch { return 0; }
}

function saveBest(score) {
  state.bestScore = Math.max(state.bestScore, score);
  try { localStorage.setItem("starpost-best", String(state.bestScore)); }
  catch { /* Local storage may be disabled in private browsing. */ }
}

function playDeliverySound() {
  if (!state.soundOn) return;
  try {
    audioContext ??= new AudioContext();
    const now = audioContext.currentTime;
    [523.25, 659.25, 783.99].forEach((frequency, index) => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, now + index * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.08, now + index * 0.11 + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.11 + 0.25);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(now + index * 0.11);
      oscillator.stop(now + index * 0.11 + 0.27);
    });
  } catch {
    // Audio is decorative; browser audio permissions can vary.
  }
}

function update() {
  state.selectedIndex = Math.min(selectedIndex, Math.max(0, state.hand.length - 1));
  if (state.deliveries > lastDeliveryCount) {
    playDeliverySound();
    lastDeliveryCount = state.deliveries;
  }
  if (state.screen === "win") saveBest(state.totalRenown * 100 + state.coins * 10 + state.deliveries * 50);
  render(state, view);
}

function newVoyage() {
  seed = `STAR-${daily}`;
  if (params.has("seed")) seed = params.get("seed");
  state = createGame(seed, difficulty);
  state.bestScore = readBest();
  selectedIndex = 0;
  lastDeliveryCount = 0;
  state.screen = "play";
  update();
}

function playCard(index, half) {
  selectedIndex = index;
  const played = chooseHalf(state, index, half);
  if (played) announce(`${half === "top" ? "Top" : "Bottom"} half played.`);
  else announce(state.toast || "That card cannot be played now.");
  update();
}

app.addEventListener("click", (event) => {
  const target = event.target.closest("button");
  if (!target) return;
  if (target.dataset.start !== undefined) {
    state.screen = "play";
    update();
  } else if (target.dataset.difficulty) {
    difficulty = target.dataset.difficulty;
    state.difficulty = difficulty;
    state.turnLimit = difficulty === "calm" ? 10 : 8;
    update();
  } else if (target.dataset.card !== undefined) {
    playCard(Number(target.dataset.card), target.dataset.half);
  } else if (target.dataset.port !== undefined) {
    if (sailTo(state, Number(target.dataset.port))) {
      announce(`Arrived at ${target.getAttribute("aria-label")}.`);
    }
    update();
  } else if (target.dataset.shop) {
    buyAtShop(state, target.dataset.shop);
    update();
  } else if (target.dataset.endTurn !== undefined) {
    endTurn(state);
    update();
  } else if (target.dataset.draft) {
    chooseDraft(state, target.dataset.draft);
    update();
  } else if (target.dataset.mute !== undefined) {
    state.soundOn = !state.soundOn;
    update();
  } else if (target.dataset.restart !== undefined) {
    state = createGame(`STAR-${daily}`, difficulty);
    state.bestScore = readBest();
    selectedIndex = 0;
    lastDeliveryCount = 0;
    state.screen = "title";
    update();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key.toLowerCase() === "m") {
    state.soundOn = !state.soundOn;
    update();
    return;
  }
  if (state.screen !== "play") return;
  if (event.key === "Escape" && state.pending) {
    state.pending = null;
    announce("Sailing cancelled.");
    update();
    return;
  }
  if (event.code === "Space") {
    event.preventDefault();
    if (endTurn(state)) update();
    return;
  }
  if (/^[1-5]$/.test(event.key)) {
    selectedIndex = Number(event.key) - 1;
    update();
    const card = document.querySelector(`[data-card="${selectedIndex}"][data-half]`);
    card?.closest(".card")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    return;
  }
  if (event.key.toLowerCase() === "q" && state.hand[selectedIndex]) playCard(selectedIndex, "top");
  if (event.key.toLowerCase() === "e" && state.hand[selectedIndex]) playCard(selectedIndex, "bottom");
});

setInterval(() => {
  if (state.toast && Date.now() >= state.toastUntil) {
    state.toast = "";
    update();
  }
}, 500);

update();

