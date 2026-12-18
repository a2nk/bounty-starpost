import { COLORS, PORTS, distance, reachablePorts } from "./model.js";

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const actionText = (action) => ({
  sail: `Sail ${action.value} ${action.value === 1 ? "port" : "ports"}`,
  load: `Load ${action.value} cargo`,
  draw: `Draw ${action.value} ${action.value === 1 ? "card" : "cards"}`,
  energy: `Gain ${action.value} energy`,
  coins: `Gain ${action.value} coins`,
  ward: "Storm ward",
}[action.type] ?? "Unknown action");

const actionHint = (action) => ({
  sail: "Choose a highlighted port",
  load: "Needed cargo first",
  draw: "Refresh your options",
  energy: "Reactor charge",
  coins: "Add to your purse",
  ward: "Protect cargo this turn",
}[action.type] ?? "");

function cardMarkup(item, index, state) {
  const rarity = item.rarity || "common";
  const disabled = state.pending || state.energy < item.cost || state.screen !== "play";
  return `<article class="card ${rarity} ${state.selectedIndex === index ? "selected" : ""}" aria-label="${escapeHtml(item.name)}, ${rarity} card, ${item.cost} energy">
    <div class="card-top"><span class="energy-cost" aria-label="${item.cost} energy">${item.cost}</span><span class="rarity">${rarity}</span></div>
    <div class="card-name" title="${escapeHtml(item.name)}">${escapeHtml(item.name)}</div>
    <button class="half top" data-card="${index}" data-half="top" aria-label="Card ${index + 1}, ${escapeHtml(item.name)} top: ${actionText(item.top)}. ${actionHint(item.top)}. ${disabled ? "Unavailable" : ""}" ${disabled ? "disabled" : ""}>
      <span class="half-mark">T</span><span><span class="action-name">${actionText(item.top)}</span><span class="action-desc">${actionHint(item.top)}</span></span>
    </button>
    <button class="half bottom" data-card="${index}" data-half="bottom" aria-label="Card ${index + 1}, ${escapeHtml(item.name)} bottom: ${actionText(item.bottom)}. ${actionHint(item.bottom)}. ${disabled ? "Unavailable" : ""}" ${disabled ? "disabled" : ""}>
      <span class="half-mark">B</span><span><span class="action-name">${actionText(item.bottom)}</span><span class="action-desc">${actionHint(item.bottom)}</span></span>
    </button>
  </article>`;
}

function portMarkup(state, port) {
  const actors = [
    ...(state.player === port ? ['<span class="marker you" title="Your courier">Y</span>'] : []),
    ...(state.rival === port ? ['<span class="marker rival" title="Rival courier">R</span>'] : []),
    ...(state.storm === port ? ['<span class="marker storm" title="Drifting storm">✦</span>'] : []),
  ].join("");
  const reachable = state.pending?.kind === "sail" &&
    reachablePorts(state.player, state.pending.range, state.storm).has(port);
  const classes = ["port", state.player === port && "player-port", state.rival === port && "rival-port",
    state.storm === port && "storm-port", reachable && "targetable"].filter(Boolean).join(" ");
  const tooltip = `${PORTS[port]}${state.player === port ? ", your courier" : ""}${state.rival === port ? ", rival courier" : ""}${state.storm === port ? ", blocked by storm" : ""}${reachable ? ", sail destination" : ""}`;
  return `<div class="port-cell"><button class="${classes}" data-port="${port}" aria-label="${escapeHtml(tooltip)}" aria-disabled="${!reachable}"><span class="port-star">✦</span><span class="port-name">${PORTS[port]}</span><span class="port-coord">PORT ${String(port + 1).padStart(2, "0")}</span><span class="marker-row">${actors}</span></button></div>`;
}

function contractsMarkup(state) {
  return state.contracts.map((contract) => {
    const color = COLORS[contract.cargo];
    const distanceAway = distance(state.player, contract.destination);
    return `<article class="contract" aria-label="${color.name} delivery to ${PORTS[contract.destination]}, ${distanceAway} ports away">
      <span class="contract-clock">${contract.expires}T</span>
      <div class="contract-top"><span class="cargo-glyph glyph-${color.css}">${color.mark}</span><span class="contract-destination">${PORTS[contract.destination]}</span></div>
      <div class="contract-sub">${color.name} · ${distanceAway} ${distanceAway === 1 ? "jump" : "jumps"}</div>
      <div class="contract-reward">✦ ${contract.renown} renown &nbsp; ◈ ${contract.coins}</div>
    </article>`;
  }).join("");
}

function cargoMarkup(state) {
  return state.cargo.length
    ? state.cargo.map((cargo, i) => `<span class="cargo-piece glyph-${COLORS[cargo].css}" title="${COLORS[cargo].name} cargo ${i + 1}">${COLORS[cargo].mark}</span>`).join("")
    : '<span class="cargo-empty">Hold empty — load a crate for a contract</span>';
}

function shopMarkup(state) {
  const items = [
    ["draw", "✧ Draw card", 2],
    ["energy", "⚡ +1 energy", 2],
    ["cargo", "◆ Needed cargo", 3],
    ["ward", "◌ Storm ward", 2],
  ];
  return items.map(([id, name, cost]) => {
    const disabled = state.coins < cost || state.shopUsed.includes(id) || state.pending;
    return `<button class="shop-item" data-shop="${id}" aria-label="${name}, costs ${cost} coins${state.shopUsed.includes(id) ? ", already used" : ""}" ${disabled ? "disabled" : ""}><span class="shop-name">${name}</span><span class="shop-cost">◈ ${cost} coins</span></button>`;
  }).join("");
}

function routesMarkup() {
  let lines = "";
  for (let port = 0; port < PORTS.length; port++) {
    const row = Math.floor(port / 4);
    const col = port % 4;
    if (col < 3) lines += `<line class="route" x1="${12.5 + col * 25}%" y1="${16.7 + row * 33.3}%" x2="${37.5 + col * 25}%" y2="${16.7 + row * 33.3}%" />`;
    if (row < 2) lines += `<line class="route" x1="${12.5 + col * 25}%" y1="${16.7 + row * 33.3}%" x2="${12.5 + col * 25}%" y2="${49.9 + row * 33.3}%" />`;
  }
  return lines;
}

function titleScreen(seed, difficulty) {
  return `<div class="modal-screen"><section class="modal-card" aria-labelledby="title-heading">
    <div class="hero-emblem">✦</div><div class="modal-kicker">A courier's tale among the stars</div>
    <h1 class="hero-title" id="title-heading">STARPOST</h1><p class="hero-subtitle">Constellation Courier</p>
    <div class="hook">Every card has two ends. Play the top <em>or</em> the bottom — never both.</div>
    <div class="steps">
      <div class="step"><span class="step-num">01 · CHOOSE</span><strong>Read both ends</strong><p>Each card asks a question: sail, load, earn, or prepare?</p></div>
      <div class="step"><span class="step-num">02 · DELIVER</span><strong>Connect the stars</strong><p>Carry the right cargo to a port before your rival or the clock.</p></div>
      <div class="step"><span class="step-num">03 · ENDURE</span><strong>Outrun the night</strong><p>Meet three renown goals, draft a rare card, and reach dawn.</p></div>
    </div>
    <div class="difficulty-row"><span class="difficulty-label">Route</span>
      ${["calm", "standard", "tempest"].map((item) => `<button class="difficulty ${difficulty === item ? "selected" : ""}" data-difficulty="${item}" aria-pressed="${difficulty === item}">${item[0].toUpperCase()}${item.slice(1)}</button>`).join("")}
    </div>
    <button class="start-button" data-start>Begin the voyage&nbsp; →</button>
    <div class="modal-foot">DAILY STAR CHART · ${escapeHtml(seed)} &nbsp; / &nbsp; T=top · E=bottom · SPACE=end turn</div>
  </section></div>`;
}

function draftScreen(state) {
  return `<div class="modal-screen"><section class="modal-card" aria-labelledby="draft-title">
    <div class="modal-kicker">Night ${state.night} complete · ${state.nightRenown} renown earned</div>
    <h1 class="hero-title" id="draft-title" style="font-size:34px">A rare find</h1>
    <p class="hero-subtitle">Choose one two-ended card to add to your deck for the journey ahead.</p>
    <div class="draft-cards">${state.draft.map((item) => `<button class="draft-choice" data-draft="${item.id}" aria-label="Draft ${item.name}, costs ${item.cost}; top ${actionText(item.top)}, bottom ${actionText(item.bottom)}">
      <span class="rarity">✦ RARE · ${item.cost} ENERGY</span><h2 class="draft-name">${item.name}</h2>
      <div class="draft-half"><b>TOP · ${actionText(item.top)}</b>${actionHint(item.top)}</div>
      <div class="draft-half"><b>BOTTOM · ${actionText(item.bottom)}</b>${actionHint(item.bottom)}</div>
    </button>`).join("")}</div>
    <div class="modal-foot">THE CHOSEN CARD IS SHUFFLED INTO YOUR DECK</div>
  </section></div>`;
}

function resultScreen(state) {
  const best = state.bestScore || 0;
  if (state.screen === "win") {
    const score = state.totalRenown * 100 + state.coins * 10 + state.deliveries * 50;
    return `<div class="modal-screen"><section class="modal-card" aria-labelledby="result-title">
      <div class="hero-emblem">✧</div><div class="modal-kicker">The last port shines behind you</div>
      <h1 class="hero-title" id="result-title" style="font-size:38px">A constellation made</h1>
      <p class="result-line">Three nights delivered. The starways remember your name.</p><div class="result-score">${score.toLocaleString()} <span style="font-size:14px">pts</span></div>
      <div class="result-stats"><div class="result-stat"><b>${state.totalRenown}</b><span>Total renown</span></div><div class="result-stat"><b>${state.deliveries}</b><span>Deliveries</span></div><div class="result-stat"><b>${state.coins}</b><span>Coins aboard</span></div></div>
      <div class="modal-foot">PERSONAL BEST · ${Math.max(best, score).toLocaleString()} PTS</div><br><button class="start-button" data-restart>Chart a new voyage&nbsp; ↻</button>
    </section></div>`;
  }
  return `<div class="modal-screen"><section class="modal-card" aria-labelledby="result-title">
    <div class="loss-mark">☾</div><div class="modal-kicker">The stars turn pale</div>
    <h1 class="hero-title" id="result-title" style="font-size:38px">Dawn came too soon</h1>
    <p class="result-line">Night ${state.night} closed at ${state.nightRenown} of ${state.target} renown. The route is not forgotten.</p>
    <div class="result-stats"><div class="result-stat"><b>${state.totalRenown}</b><span>Total renown</span></div><div class="result-stat"><b>${state.deliveries}</b><span>Deliveries</span></div><div class="result-stat"><b>${state.night}/${state.turnLimit}</b><span>Night / turn</span></div></div>
    <div class="modal-foot">BEST VOYAGE · ${best.toLocaleString()} PTS</div><br><button class="start-button" data-restart>Try another route&nbsp; ↻</button>
  </section></div>`;
}

export function render(state, view) {
  if (state.screen === "title") return view.app.innerHTML = titleScreen(state.seed, state.difficulty);
  if (state.screen === "draft") return view.app.innerHTML = draftScreen(state);
  if (state.screen === "win" || state.screen === "loss") return view.app.innerHTML = resultScreen(state);

  const progress = Math.min(100, state.nightRenown / state.target * 100);
  const seed = escapeHtml(state.seed);
  const announce = state.pending ? `<span class="ward-pill">Choose a glowing port · Esc to cancel</span>` : "";
  view.app.innerHTML = `<div class="shell">
    <header class="topbar"><div class="brand"><span class="brand-mark">✦</span><span>Starpost<small>Constellation Courier</small></span></div>
      <div class="top-actions"><span class="seed-label">STAR CHART · ${seed}</span><button class="text-button" data-mute aria-label="${state.soundOn ? "Mute" : "Unmute"} delivery sounds">${state.soundOn ? "♫ Sound" : "♪ Muted"}</button></div>
    </header>
    <section class="hud" aria-label="Voyage status">
      <div class="hud-box"><span class="hud-icon">✧</span><div><div class="hud-label">Night ${state.night} · Turn ${state.turn}/${state.turnLimit}</div><div class="hud-value">${state.energy}<span style="font:11px sans-serif;color:#9da9b6"> / ${state.maxEnergy} energy</span></div></div></div>
      <div class="hud-box progress-box"><span class="hud-icon">✦</span><div class="progress-wrap"><div style="display:flex;justify-content:space-between"><span class="hud-label">Renown · night ${state.night}</span><span class="hud-sub">${state.nightRenown} / ${state.target} target</span></div><div class="progress-track"><div class="progress-fill" style="width:${progress}%"></div></div></div></div>
      <div class="hud-box"><span class="hud-icon">◈</span><div><div class="hud-label">Star-coins</div><div class="hud-value">${state.coins}</div></div></div>
      <div class="hud-box"><span class="hud-icon">▤</span><div><div class="hud-label">Deck · discard</div><div class="hud-value">${state.drawPile.length}<span style="font:12px sans-serif;color:#9da9b6"> · ${state.discardPile.length}</span></div></div></div>
      <div class="hud-box"><button class="turn-button" data-end-turn ${state.pending ? "disabled" : ""}>End turn&nbsp; ⏎</button></div>
    </section>
    <section class="table-grid">
      <section class="panel map-panel" aria-label="Constellation map">
        <div class="panel-head"><div><div class="eyebrow">The starways · 12 ports</div><div class="panel-title">Outer Reach</div></div>
          <div class="map-legend"><span class="legend-item"><span class="legend-dot" style="color:#eac775">●</span>You</span><span class="legend-item"><span class="legend-dot" style="color:#ff8eaa">●</span>Rival</span><span class="legend-item"><span class="legend-dot" style="color:#c19bff">✦</span>Storm</span></div>
        </div>
        <div class="constellation"><svg class="routes" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${routesMarkup()}</svg><div class="ports">${PORTS.map((_, i) => portMarkup(state, i)).join("")}</div></div>
        <div class="map-note">DASHED ROUTES · ORTHOGONAL JUMPS · ${announce || "THE STORM BLOCKS ONE PORT"}</div>
      </section>
      <aside class="side-stack" aria-label="Contracts and harbor">
        <section class="panel side-section"><div class="section-title"><h2>Open contracts</h2><span class="tiny-note">Deliver matching cargo · automatic</span></div><div class="contract-list">${contractsMarkup(state)}</div></section>
        <section class="panel side-section"><div class="section-title"><h2>Cargo hold</h2><span class="capacity">${state.cargo.length} / ${state.cargoCapacity}${state.stormWard ? '<span class="ward-pill">WARD</span>' : ""}</span></div><div class="cargo-row"><div class="cargo-hold">${cargoMarkup(state)}</div><span class="tiny-note">◉ ◆ ✦ ❀</span></div></section>
        <section class="panel side-section"><div class="section-title"><h2>Harbor shop</h2><span class="tiny-note">Each item once / turn</span></div><div class="shop-row">${shopMarkup(state)}</div></section>
        <section class="panel side-section"><div class="section-title"><h2>Captain's log</h2><span class="tiny-note">Last ${state.log.length} entries</span></div><div class="log-list">${state.log.slice(0,4).map((entry) => `<div class="log-line ${entry.tone}">${escapeHtml(entry.text)}</div>`).join("")}</div></section>
      </aside>
    </section>
    <section class="hand-section" aria-label="Your hand">
      <div class="hand-head"><span class="hand-title">Your hand <span style="font-size:10px;color:#788b98">(${state.hand.length})</span></span><span class="hand-help">1–5 select · Q top · E bottom · Esc cancel · Space end turn</span></div>
      <div class="hand">${state.hand.map((item, index) => cardMarkup(item, index, state)).join("")}</div>
    </section>
    <footer class="bottomline"><span>Night ${state.night} · ${state.totalRenown} total renown · ${state.deliveries} deliveries</span><span class="brand-foot">Starpost · an original card game by Aanx Code</span><span>Deck ${state.drawPile.length} &nbsp; Discard ${state.discardPile.length}</span></footer>
    ${state.toast && Date.now() < state.toastUntil ? `<div class="toast" role="status">${escapeHtml(state.toast)}</div>` : ""}
  </div>`;
}

export function announce(text) {
  const status = document.getElementById("announcer");
  if (status) status.textContent = text;
}
