(function () {
  "use strict";

  const LEVELS = {
    easy: 3,
    medium: 4,
    hard: 5,
  };

  const SHUFFLE_MOVES = {
    easy: 300,
    medium: 800,
    hard: 1500,
  };

  // 9 images: indices 0–2 Easy, 3–5 Medium, 6–8 Hard. One is chosen randomly per level.
  const PUZZLE_IMAGES = [
    "data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20width%3D%27800%27%20height%3D%27800%27%3E%3Cdefs%3E%3ClinearGradient%20id%3D%27g%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%271%27%20y2%3D%271%27%3E%3Cstop%20stop-color%3D%27%23ff7a59%27/%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%237b2ff7%27/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect%20width%3D%27800%27%20height%3D%27800%27%20fill%3D%27url%28%23g%29%27/%3E%3Ccircle%20cx%3D%27640%27%20cy%3D%27150%27%20r%3D%2790%27%20fill%3D%27%23fff%27%20opacity%3D%27.35%27/%3E%3Cpath%20d%3D%27M0%20800L260%20500L470%20800Z%27%20fill%3D%27%23000%27%20opacity%3D%27.25%27/%3E%3Ctext%20x%3D%27400%27%20y%3D%27430%27%20font-size%3D%27380%27%20text-anchor%3D%27middle%27%20dominant-baseline%3D%27middle%27%3E%F0%9F%9A%80%3C/text%3E%3C/svg%3E",
    "data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20width%3D%27800%27%20height%3D%27800%27%3E%3Cdefs%3E%3ClinearGradient%20id%3D%27g%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%271%27%20y2%3D%271%27%3E%3Cstop%20stop-color%3D%27%2312c2e9%27/%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%23f64f59%27/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect%20width%3D%27800%27%20height%3D%27800%27%20fill%3D%27url%28%23g%29%27/%3E%3Ccircle%20cx%3D%27640%27%20cy%3D%27150%27%20r%3D%2790%27%20fill%3D%27%23fff%27%20opacity%3D%27.35%27/%3E%3Cpath%20d%3D%27M0%20800L260%20500L470%20800Z%27%20fill%3D%27%23000%27%20opacity%3D%27.25%27/%3E%3Ctext%20x%3D%27400%27%20y%3D%27430%27%20font-size%3D%27380%27%20text-anchor%3D%27middle%27%20dominant-baseline%3D%27middle%27%3E%F0%9F%90%99%3C/text%3E%3C/svg%3E",
    "data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20width%3D%27800%27%20height%3D%27800%27%3E%3Cdefs%3E%3ClinearGradient%20id%3D%27g%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%271%27%20y2%3D%271%27%3E%3Cstop%20stop-color%3D%27%2311998e%27/%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%2338ef7d%27/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect%20width%3D%27800%27%20height%3D%27800%27%20fill%3D%27url%28%23g%29%27/%3E%3Ccircle%20cx%3D%27640%27%20cy%3D%27150%27%20r%3D%2790%27%20fill%3D%27%23fff%27%20opacity%3D%27.35%27/%3E%3Cpath%20d%3D%27M0%20800L260%20500L470%20800Z%27%20fill%3D%27%23000%27%20opacity%3D%27.25%27/%3E%3Ctext%20x%3D%27400%27%20y%3D%27430%27%20font-size%3D%27380%27%20text-anchor%3D%27middle%27%20dominant-baseline%3D%27middle%27%3E%F0%9F%8C%B5%3C/text%3E%3C/svg%3E",
    "data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20width%3D%27800%27%20height%3D%27800%27%3E%3Cdefs%3E%3ClinearGradient%20id%3D%27g%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%271%27%20y2%3D%271%27%3E%3Cstop%20stop-color%3D%27%23fc466b%27/%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%233f5efb%27/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect%20width%3D%27800%27%20height%3D%27800%27%20fill%3D%27url%28%23g%29%27/%3E%3Ccircle%20cx%3D%27640%27%20cy%3D%27150%27%20r%3D%2790%27%20fill%3D%27%23fff%27%20opacity%3D%27.35%27/%3E%3Cpath%20d%3D%27M0%20800L260%20500L470%20800Z%27%20fill%3D%27%23000%27%20opacity%3D%27.25%27/%3E%3Ctext%20x%3D%27400%27%20y%3D%27430%27%20font-size%3D%27380%27%20text-anchor%3D%27middle%27%20dominant-baseline%3D%27middle%27%3E%F0%9F%A6%8A%3C/text%3E%3C/svg%3E",
    "data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20width%3D%27800%27%20height%3D%27800%27%3E%3Cdefs%3E%3ClinearGradient%20id%3D%27g%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%271%27%20y2%3D%271%27%3E%3Cstop%20stop-color%3D%27%23f7971e%27/%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%23ffd200%27/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect%20width%3D%27800%27%20height%3D%27800%27%20fill%3D%27url%28%23g%29%27/%3E%3Ccircle%20cx%3D%27640%27%20cy%3D%27150%27%20r%3D%2790%27%20fill%3D%27%23fff%27%20opacity%3D%27.35%27/%3E%3Cpath%20d%3D%27M0%20800L260%20500L470%20800Z%27%20fill%3D%27%23000%27%20opacity%3D%27.25%27/%3E%3Ctext%20x%3D%27400%27%20y%3D%27430%27%20font-size%3D%27380%27%20text-anchor%3D%27middle%27%20dominant-baseline%3D%27middle%27%3E%F0%9F%90%9D%3C/text%3E%3C/svg%3E",
    "data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20width%3D%27800%27%20height%3D%27800%27%3E%3Cdefs%3E%3ClinearGradient%20id%3D%27g%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%271%27%20y2%3D%271%27%3E%3Cstop%20stop-color%3D%27%230f2027%27/%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%232c5364%27/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect%20width%3D%27800%27%20height%3D%27800%27%20fill%3D%27url%28%23g%29%27/%3E%3Ccircle%20cx%3D%27640%27%20cy%3D%27150%27%20r%3D%2790%27%20fill%3D%27%23fff%27%20opacity%3D%27.35%27/%3E%3Cpath%20d%3D%27M0%20800L260%20500L470%20800Z%27%20fill%3D%27%23000%27%20opacity%3D%27.25%27/%3E%3Ctext%20x%3D%27400%27%20y%3D%27430%27%20font-size%3D%27380%27%20text-anchor%3D%27middle%27%20dominant-baseline%3D%27middle%27%3E%F0%9F%AA%90%3C/text%3E%3C/svg%3E",
    "data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20width%3D%27800%27%20height%3D%27800%27%3E%3Cdefs%3E%3ClinearGradient%20id%3D%27g%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%271%27%20y2%3D%271%27%3E%3Cstop%20stop-color%3D%27%238e2de2%27/%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%234a00e0%27/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect%20width%3D%27800%27%20height%3D%27800%27%20fill%3D%27url%28%23g%29%27/%3E%3Ccircle%20cx%3D%27640%27%20cy%3D%27150%27%20r%3D%2790%27%20fill%3D%27%23fff%27%20opacity%3D%27.35%27/%3E%3Cpath%20d%3D%27M0%20800L260%20500L470%20800Z%27%20fill%3D%27%23000%27%20opacity%3D%27.25%27/%3E%3Ctext%20x%3D%27400%27%20y%3D%27430%27%20font-size%3D%27380%27%20text-anchor%3D%27middle%27%20dominant-baseline%3D%27middle%27%3E%F0%9F%A6%84%3C/text%3E%3C/svg%3E",
    "data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20width%3D%27800%27%20height%3D%27800%27%3E%3Cdefs%3E%3ClinearGradient%20id%3D%27g%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%271%27%20y2%3D%271%27%3E%3Cstop%20stop-color%3D%27%23ee0979%27/%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%23ff6a00%27/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect%20width%3D%27800%27%20height%3D%27800%27%20fill%3D%27url%28%23g%29%27/%3E%3Ccircle%20cx%3D%27640%27%20cy%3D%27150%27%20r%3D%2790%27%20fill%3D%27%23fff%27%20opacity%3D%27.35%27/%3E%3Cpath%20d%3D%27M0%20800L260%20500L470%20800Z%27%20fill%3D%27%23000%27%20opacity%3D%27.25%27/%3E%3Ctext%20x%3D%27400%27%20y%3D%27430%27%20font-size%3D%27380%27%20text-anchor%3D%27middle%27%20dominant-baseline%3D%27middle%27%3E%F0%9F%8D%89%3C/text%3E%3C/svg%3E",
    "data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20width%3D%27800%27%20height%3D%27800%27%3E%3Cdefs%3E%3ClinearGradient%20id%3D%27g%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%271%27%20y2%3D%271%27%3E%3Cstop%20stop-color%3D%27%2356ccf2%27/%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%232f80ed%27/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect%20width%3D%27800%27%20height%3D%27800%27%20fill%3D%27url%28%23g%29%27/%3E%3Ccircle%20cx%3D%27640%27%20cy%3D%27150%27%20r%3D%2790%27%20fill%3D%27%23fff%27%20opacity%3D%27.35%27/%3E%3Cpath%20d%3D%27M0%20800L260%20500L470%20800Z%27%20fill%3D%27%23000%27%20opacity%3D%27.25%27/%3E%3Ctext%20x%3D%27400%27%20y%3D%27430%27%20font-size%3D%27380%27%20text-anchor%3D%27middle%27%20dominant-baseline%3D%27middle%27%3E%F0%9F%90%B3%3C/text%3E%3C/svg%3E",
  ];

  const IMAGE_INDEX_BY_LEVEL = {
    easy: [0, 1, 2],
    medium: [3, 4, 5],
    hard: [6, 7, 8],
  };

  let state = {
    level: "easy",
    size: 4,
    grid: [],
    emptyIndex: 0,
    moves: 0,
    currentImageUrl: "",
  };

  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => el.querySelectorAll(sel);

  function getNeighbors(index, size) {
    const n = size;
    const row = Math.floor(index / n);
    const col = index % n;
    const neighbors = [];
    if (row > 0) neighbors.push(index - n);
    if (row < n - 1) neighbors.push(index + n);
    if (col > 0) neighbors.push(index - 1);
    if (col < n - 1) neighbors.push(index + 1);
    return neighbors;
  }

  function createSolvablePuzzle(size) {
    const n = size * size;
    const grid = [];
    for (let i = 1; i < n; i++) grid.push(i);
    grid.push(0);
    let emptyIndex = n - 1;
    const movesCount = SHUFFLE_MOVES[state.level] || 500;
    for (let i = 0; i < movesCount; i++) {
      const neighbors = getNeighbors(emptyIndex, size);
      const next = neighbors[Math.floor(Math.random() * neighbors.length)];
      [grid[emptyIndex], grid[next]] = [grid[next], grid[emptyIndex]];
      emptyIndex = next;
    }
    return { grid, emptyIndex };
  }

  function startNewGame() {
    state.size = LEVELS[state.level];
    const indices = IMAGE_INDEX_BY_LEVEL[state.level];
    state.currentImageUrl = PUZZLE_IMAGES[indices[Math.floor(Math.random() * indices.length)]];
    const { grid, emptyIndex } = createSolvablePuzzle(state.size);
    state.grid = grid;
    state.emptyIndex = emptyIndex;
    state.moves = 0;
    render();
    $("#winOverlay").classList.add("hidden");
  }

  function isAdjacentToEmpty(index) {
    return getNeighbors(state.emptyIndex, state.size).includes(index);
  }

  function moveTile(index) {
    if (!isAdjacentToEmpty(index)) return;
    const empty = state.emptyIndex;
    [state.grid[empty], state.grid[index]] = [state.grid[index], state.grid[empty]];
    state.emptyIndex = index;
    state.moves += 1;
    render();
    if (checkWin()) {
      $("#winMoves").textContent = "Moves: " + state.moves;
      $("#winOverlay").classList.remove("hidden");
    }
  }

  function checkWin() {
    const n = state.grid.length;
    for (let i = 0; i < n - 1; i++) {
      if (state.grid[i] !== i + 1) return false;
    }
    return state.grid[n - 1] === 0;
  }

  function render() {
    const board = $("#board");
    const size = state.size;
    board.className = "board size-" + size;
    board.innerHTML = "";
    const n = size * size;
    for (let i = 0; i < n; i++) {
      const value = state.grid[i];
      const tile = document.createElement("div");
      tile.className = "tile" + (value === 0 ? " empty" : " tile-image");
      tile.dataset.index = i;
      tile.setAttribute("role", "gridcell");
      if (value !== 0) {
        const pieceIndex = value - 1;
        const row = Math.floor(pieceIndex / size);
        const col = pieceIndex % size;
        tile.style.backgroundImage = "url(" + state.currentImageUrl + ")";
        tile.style.backgroundSize = size * 100 + "% " + size * 100 + "%";
        tile.style.backgroundRepeat = "no-repeat";
        if (size > 1) {
          const xPct = (col / (size - 1)) * 100;
          const yPct = (row / (size - 1)) * 100;
          tile.style.backgroundPosition = xPct + "% " + yPct + "%";
        } else {
          tile.style.backgroundPosition = "0% 0%";
        }
        tile.addEventListener("click", () => moveTile(i));
      }
      board.appendChild(tile);
    }
    $("#moves").textContent = "Moves: " + state.moves;
  }

  function startGame(level) {
    state.level = level;
    state.size = LEVELS[level];
    $("#levelScreen").classList.add("hidden");
    $("#gameScreen").classList.remove("hidden");
    $("#levelBadge").textContent = level.charAt(0).toUpperCase() + level.slice(1);
    startNewGame();
  }

  function goToLevelScreen() {
    $("#gameScreen").classList.add("hidden");
    $("#winOverlay").classList.add("hidden");
    $("#levelScreen").classList.remove("hidden");
  }

  document.addEventListener("DOMContentLoaded", () => {
    $$(".level-btn").forEach((btn) => {
      btn.addEventListener("click", () => startGame(btn.dataset.level));
    });
    $("#newGameBtn").addEventListener("click", startNewGame);
    $("#changeLevelBtn").addEventListener("click", goToLevelScreen);
    $("#playAgainBtn").addEventListener("click", () => {
      $("#winOverlay").classList.add("hidden");
      startNewGame();
    });
    $("#changeLevelFromWinBtn").addEventListener("click", () => {
      $("#winOverlay").classList.add("hidden");
      goToLevelScreen();
    });
    $("#helpBtnLevel").addEventListener("click", showHelp);
    $("#helpBtnGame").addEventListener("click", showHelp);
    $("#helpClose").addEventListener("click", hideHelp);
    $("#helpOverlay").addEventListener("click", (e) => {
      if (e.target.id === "helpOverlay") hideHelp();
    });
  });

  function showHelp() {
    $("#helpOverlay").classList.remove("hidden");
    $("#helpOverlay").setAttribute("aria-hidden", "false");
  }

  function hideHelp() {
    $("#helpOverlay").classList.add("hidden");
    $("#helpOverlay").setAttribute("aria-hidden", "true");
  }
})();
