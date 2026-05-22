const DEFAULT_PLAYER = {
  life: 20,
  mana: 0,
  fire: 0,
  water: 0,
  earth: 0,
  air: 0
};

const STORAGE_KEY = "sorcery-helper-state";
const MAX_PLAYERS = 4;

const playersEl = document.querySelector("#players");
const playerTemplate = document.querySelector("#playerTemplate");
const firstResultEl = document.querySelector("#firstResult");
const playerCountLabelEl = document.querySelector("#playerCountLabel");
const appShellEl = document.querySelector(".app-shell");

let state = loadState();

function loadState() {
  const fallback = {
    playerCount: 2,
    firstPlayerIndex: null,
    players: Array.from({ length: MAX_PLAYERS }, (_, index) => ({
      name: `Player ${index + 1}`,
      ...DEFAULT_PLAYER
    }))
  };

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || !Array.isArray(saved.players)) {
      return fallback;
    }

    const players = Array.from({ length: MAX_PLAYERS }, (_, index) => ({
      name: saved.players[index]?.name || `Player ${index + 1}`,
      ...DEFAULT_PLAYER,
      ...pickStats(saved.players[index])
    }));

    return {
      playerCount: clamp(Number(saved.playerCount) || 2, 1, MAX_PLAYERS),
      firstPlayerIndex: Number.isInteger(saved.firstPlayerIndex) ? saved.firstPlayerIndex : null,
      players
    };
  } catch {
    return fallback;
  }
}

function pickStats(player = {}) {
  return Object.keys(DEFAULT_PLAYER).reduce((stats, key) => {
    if (player[key] !== undefined) {
      stats[key] = clamp(Number(player[key]) || 0, 0, 99);
    }
    return stats;
  }, {});
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function resetGame() {
  state = {
    playerCount: state.playerCount,
    firstPlayerIndex: null,
    players: state.players.map((player, index) => ({
      name: player.name || `Player ${index + 1}`,
      ...DEFAULT_PLAYER
    }))
  };
  saveState();
  render();
}

function render() {
  document.querySelectorAll(".segment").forEach((button) => {
    button.classList.toggle("is-active", Number(button.dataset.count) === state.playerCount);
  });
  playerCountLabelEl.textContent = `${state.playerCount}P`;

  const firstPlayer = state.firstPlayerIndex === null ? null : state.players[state.firstPlayerIndex];
  firstResultEl.classList.toggle("is-empty", !firstPlayer);
  firstResultEl.textContent = firstPlayer
    ? `${firstPlayer.name} goes first.`
    : "";

  playersEl.innerHTML = "";
  playersEl.classList.toggle("table-mode", state.playerCount > 1);
  appShellEl.classList.toggle("table-shell", state.playerCount > 1);
  for (let count = 1; count <= MAX_PLAYERS; count += 1) {
    playersEl.classList.toggle(`count-${count}`, state.playerCount === count);
  }

  state.players.slice(0, state.playerCount).forEach((player, index) => {
    const node = playerTemplate.content.firstElementChild.cloneNode(true);
    node.dataset.player = index;
    node.classList.toggle("is-deaths-door", player.life === 0);

    const nameInput = node.querySelector(".player-name");
    nameInput.value = player.name;
    nameInput.dataset.player = index;

    node.querySelector(".status-pill").textContent = player.life === 0 ? "Death's Door" : "Alive";

    Object.keys(DEFAULT_PLAYER).forEach((stat) => {
      node.querySelector(`.${stat}-value`).textContent = player[stat];
    });

    playersEl.append(node);
  });
}

function changeStat(playerIndex, stat, delta) {
  const player = state.players[playerIndex];
  const max = stat === "life" ? 99 : 20;
  player[stat] = clamp(player[stat] + delta, 0, max);
  saveState();
  render();
}

function randomizeFirstPlayer() {
  const contenders = state.players.slice(0, state.playerCount);
  const winner = Math.floor(Math.random() * contenders.length);
  state.firstPlayerIndex = winner;
  saveState();
  render();
}

document.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) {
    return;
  }

  const action = button.dataset.action;

  if (action === "players") {
    state.playerCount = Number(button.dataset.count);
    state.firstPlayerIndex = null;
    saveState();
    render();
    button.closest(".player-menu")?.removeAttribute("open");
    return;
  }

  if (action === "randomize") {
    randomizeFirstPlayer();
    return;
  }

  if (action === "reset") {
    resetGame();
    return;
  }

  const stat = button.dataset.stat;
  if (stat) {
    const card = button.closest(".player-card");
    changeStat(Number(card.dataset.player), stat, Number(button.dataset.delta));
  }
});

document.addEventListener("input", (event) => {
  if (!event.target.classList.contains("player-name")) {
    return;
  }

  const playerIndex = Number(event.target.dataset.player);
  state.players[playerIndex].name = event.target.value.trim() || `Player ${playerIndex + 1}`;
  saveState();

  if (state.firstPlayerIndex !== null) {
    const player = state.players[state.firstPlayerIndex];
    firstResultEl.textContent = `${player.name} goes first.`;
  }
});

render();
