(() => {
  "use strict";

  const board = document.getElementById("arcade-board");
  const title = document.getElementById("arcade-title");
  const scoreElement = document.getElementById("arcade-score");
  const personalBestElement = document.getElementById("arcade-personal-best");
  const bestOverallElement = document.getElementById("arcade-best-score");
  const instructions = document.getElementById("arcade-instructions");
  const touchControls = document.getElementById("arcade-touch-controls");
  const feedback = document.getElementById("arcade-feedback");
  const restartButton = document.getElementById("arcade-restart");
  const recordsElement = document.getElementById("arcade-records");
  const achievementsElement = document.getElementById("arcade-achievements");
  const dailyGameElement = document.getElementById("arcade-daily-game");
  const dailyDateElement = document.getElementById("arcade-daily-date");
  const dailyStreakElement = document.getElementById("arcade-daily-streak");
  const dailyPlayButton = document.getElementById("arcade-daily-play");
  const globalLeaderboard = document.getElementById("arcade-global-list");
  const globalLeaderboardStatus = document.getElementById("arcade-global-status");
  const globalGameFilter = document.getElementById("arcade-global-game");
  const globalOptInForm = document.getElementById("arcade-global-optin");
  const globalPlayerName = document.getElementById("arcade-global-name");
  const globalConsent = document.getElementById("arcade-global-consent");
  const globalOptInStatus = document.getElementById("arcade-global-optin-status");

  if (!board || !title || !scoreElement || !personalBestElement || !bestOverallElement || !instructions || !touchControls || !restartButton) return;

  const gameNames = {
    snake: "Snake",
    "2048": "2048",
    minesweeper: "Minesweeper",
    flappy: "Flappy Bird",
    tictactoe: "Tic-Tac-Toe",
    invaders: "Space Invaders"
  };
  const statsKey = "quefolio-arcade-stats-v1";
  const readStats = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(statsKey) || "{}");
      return {
        plays: Math.max(0, Math.floor(Number(saved.plays) || 0)),
        games: Array.isArray(saved.games) ? [...new Set(saved.games.filter(id => Object.prototype.hasOwnProperty.call(gameNames, id)))] : [],
        dailyDate: typeof saved.dailyDate === "string" ? saved.dailyDate : "",
        dailyStreak: Math.max(0, Math.floor(Number(saved.dailyStreak) || 0))
      };
    } catch {
      return { plays: 0, games: [], dailyDate: "", dailyStreak: 0 };
    }
  };
  const writeStats = stats => {
    try { localStorage.setItem(statsKey, JSON.stringify(stats)); } catch {}
  };
  const dateKey = date => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
  const today = new Date();
  const todayKey = dateKey(today);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = dateKey(yesterday);
  const dayNumber = Math.floor(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 86400000);
  const gameIds = Object.keys(gameNames);
  const dailyGame = gameIds[dayNumber % gameIds.length];

  const recordRun = (id, isDaily = false) => {
    const stats = readStats();
    stats.plays += 1;
    if (!stats.games.includes(id)) stats.games.push(id);
    if (isDaily && stats.dailyDate !== todayKey) {
      stats.dailyStreak = stats.dailyDate === yesterdayKey ? stats.dailyStreak + 1 : 1;
      stats.dailyDate = todayKey;
    }
    writeStats(stats);
  };

  if (dailyGameElement) dailyGameElement.textContent = gameNames[dailyGame];
  if (dailyDateElement) dailyDateElement.textContent = today.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" }) + " · a different game is featured each day.";

  const storageKey = id => "quefolio-arcade-best-" + id;
  const readBest = id => {
    try {
      const value = Number.parseInt(localStorage.getItem(storageKey(id)) || "0", 10);
      return Number.isFinite(value) && value > 0 ? value : 0;
    } catch {
      return 0;
    }
  };
  const writeBest = (id, value) => {
    try { localStorage.setItem(storageKey(id), String(value)); } catch {}
  };

  const globalOptInKey = "quefolio-arcade-community-sharing-v1";
  const readGlobalOptIn = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(globalOptInKey) || "null");
      return saved && saved.enabled === true && typeof saved.playerName === "string"
        ? { enabled: true, playerName: saved.playerName.slice(0, 18) }
        : { enabled: false, playerName: "" };
    } catch {
      return { enabled: false, playerName: "" };
    }
  };
  const storedOptIn = readGlobalOptIn();
  if (globalPlayerName) globalPlayerName.value = storedOptIn.playerName;
  if (globalConsent) globalConsent.checked = storedOptIn.enabled;

  const renderGlobalLeaderboard = (items) => {
    if (!globalLeaderboard) return;
    globalLeaderboard.replaceChildren();
    if (!items.length) {
      const empty = document.createElement("li");
      empty.className = "arcade-global-empty";
      empty.textContent = "No scores have been shared for this game yet.";
      globalLeaderboard.append(empty);
      return;
    }
    items.forEach((item, index) => {
      const row = document.createElement("li");
      row.className = "arcade-global-row";
      const rank = document.createElement("span");
      rank.className = "arcade-global-rank";
      rank.textContent = String(index + 1).padStart(2, "0");
      const player = document.createElement("strong");
      player.textContent = String(item.player_name || "Player");
      const score = document.createElement("b");
      score.textContent = Number(item.score).toLocaleString();
      row.append(rank, player, score);
      globalLeaderboard.append(row);
    });
  };

  const loadGlobalLeaderboard = async () => {
    if (!globalLeaderboard || !globalLeaderboardStatus) return;
    globalLeaderboard.setAttribute("aria-busy", "true");
    globalLeaderboardStatus.textContent = "Loading community scores…";
    try {
      const game = globalGameFilter?.value || "snake";
      const response = await fetch("/api/arcade/leaderboard?game=" + encodeURIComponent(game), {
        headers: { Accept: "application/json" }
      });
      const data = await response.json();
      if (!response.ok || data.configured !== true) {
        throw new Error(data.error || "The community leaderboard is unavailable.");
      }
      renderGlobalLeaderboard(Array.isArray(data.items) ? data.items : []);
      globalLeaderboardStatus.textContent = "Community scores for " + (gameNames[game] || game) + ".";
    } catch (error) {
      globalLeaderboard.replaceChildren();
      globalLeaderboardStatus.textContent = error.message || "The community leaderboard is unavailable.";
    } finally {
      globalLeaderboard.setAttribute("aria-busy", "false");
    }
  };

  const submitGlobalScore = async (game, score) => {
    const optIn = readGlobalOptIn();
    if (!optIn.enabled || !optIn.playerName || !Number.isSafeInteger(score) || score < 1) return;
    if (globalLeaderboardStatus) globalLeaderboardStatus.textContent = "Submitting your finished score…";
    try {
      const response = await fetch("/api/arcade/leaderboard", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ game, playerName: optIn.playerName, score })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Your score could not be submitted.");
      if (globalGameFilter && globalGameFilter.value === game) await loadGlobalLeaderboard();
      if (globalOptInStatus) globalOptInStatus.textContent = "Your finished score was shared.";
    } catch (error) {
      if (globalLeaderboardStatus) globalLeaderboardStatus.textContent = error.message || "Your score could not be submitted.";
    }
  };

  globalOptInForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const enabled = Boolean(globalConsent?.checked);
    const playerName = String(globalPlayerName?.value || "").normalize("NFC").trim();
    if (enabled && (!playerName || [...playerName].length > 18 || !/^[\\p{L}\\p{N} _.-]+$/u.test(playerName))) {
      if (globalOptInStatus) globalOptInStatus.textContent = "Enter a name with up to 18 letters, numbers, spaces, dots, underscores or hyphens.";
      globalPlayerName?.focus();
      return;
    }
    try {
      if (enabled) localStorage.setItem(globalOptInKey, JSON.stringify({ enabled: true, playerName }));
      else localStorage.removeItem(globalOptInKey);
      if (globalOptInStatus) globalOptInStatus.textContent = enabled ? "Score sharing is enabled. Only finished runs will be submitted." : "Score sharing is off.";
    } catch {
      if (globalOptInStatus) globalOptInStatus.textContent = "This browser could not save your participation settings.";
    }
  });

  globalGameFilter?.addEventListener("change", loadGlobalLeaderboard);

  let currentGame = "snake";
  let currentScore = 0;
  let runToken = 0;
  let intervalId = 0;
  let animationId = 0;
  let isOver = false;

  const announce = message => {
    if (feedback) feedback.textContent = message;
  };
  const bestTotal = () => Math.max(0, ...Object.keys(gameNames).map(readBest));
  const renderBest = () => {
    personalBestElement.textContent = String(readBest(currentGame));
    bestOverallElement.textContent = String(bestTotal());

    const stats = readStats();
    if (dailyStreakElement) dailyStreakElement.textContent = String(stats.dailyStreak);

    if (recordsElement) {
      recordsElement.replaceChildren();
      gameIds.forEach(id => {
        const row = document.createElement("div");
        row.className = "arcade-record-row";
        const name = document.createElement("span");
        name.textContent = gameNames[id];
        const score = document.createElement("strong");
        score.textContent = String(readBest(id));
        row.append(name, score);
        recordsElement.append(row);
      });
    }

    if (achievementsElement) {
      const achievements = [
        { title: "First run", detail: stats.plays ? "You have started a game." : "Start any game to unlock this.", unlocked: stats.plays > 0 },
        { title: "Full collection", detail: stats.games.length + " of " + gameIds.length + " games played.", unlocked: stats.games.length === gameIds.length },
        { title: "Personal best", detail: bestTotal() ? "A record score has been saved." : "Set a score to unlock this.", unlocked: bestTotal() > 0 },
        { title: "Daily regular", detail: stats.dailyStreak + " consecutive daily picks.", unlocked: stats.dailyStreak >= 3 }
      ];
      achievementsElement.replaceChildren();
      achievements.forEach(item => {
        const row = document.createElement("div");
        row.className = "arcade-achievement-row" + (item.unlocked ? " is-unlocked" : "");
        const mark = document.createElement("span");
        mark.textContent = item.unlocked ? "✓" : "·";
        const copy = document.createElement("div");
        const heading = document.createElement("strong");
        heading.textContent = item.title;
        const detail = document.createElement("small");
        detail.textContent = item.detail;
        copy.append(heading, detail);
        row.append(mark, copy);
        achievementsElement.append(row);
      });
    }
  };
  const setScore = value => {
    currentScore = Math.max(0, Math.floor(Number(value) || 0));
    scoreElement.textContent = "SCORE " + currentScore;
    const personalBest = readBest(currentGame);
    if (currentScore > personalBest) writeBest(currentGame, currentScore);
    renderBest();
  };
  const stopLoops = () => {
    runToken += 1;
    if (intervalId) window.clearInterval(intervalId);
    if (animationId) window.cancelAnimationFrame(animationId);
    intervalId = 0;
    animationId = 0;
  };
  const scheduleFrame = (callback, token) => {
    animationId = window.requestAnimationFrame(time => {
      animationId = 0;
      if (token === runToken && !isOver) callback(time);
    });
  };
  const endGame = (message, token) => {
    if (token !== runToken || isOver) return;
    isOver = true;
    void submitGlobalScore(currentGame, currentScore);
    if (intervalId) window.clearInterval(intervalId);
    if (animationId) window.cancelAnimationFrame(animationId);
    intervalId = 0;
    animationId = 0;
    board.querySelectorAll("button").forEach(button => { button.disabled = true; });
    announce(message);
    const result = document.createElement("p");
    result.className = "arcade-message";
    result.textContent = message + " Final score: " + currentScore + ".";
    const replay = document.createElement("button");
    replay.type = "button";
    replay.className = "arcade-action";
    replay.textContent = "PLAY AGAIN";
    replay.addEventListener("click", () => startGame(currentGame, "replay"));
    board.append(result, replay);
    replay.focus({ preventScroll: true });
  };

  const makeGrid = (columns, rows, className) => {
    const grid = document.createElement("div");
    grid.className = "arcade-grid " + (className || "");
    grid.style.gridTemplateColumns = "repeat(" + columns + ", minmax(0, 1fr))";
    grid.style.gridTemplateRows = "repeat(" + rows + ", minmax(0, 1fr))";
    grid.setAttribute("role", "grid");
    board.replaceChildren(grid);
    return grid;
  };

  function startSnake(token) {
    const size = 18;
    let body = [{ x: 8, y: 8 }, { x: 7, y: 8 }, { x: 6, y: 8 }];
    let direction = { x: 1, y: 0 };
    let nextDirection = { x: 1, y: 0 };
    let food = { x: 12, y: 8 };
    const grid = makeGrid(size, size, "arcade-snake-grid");
    const cells = [];
    for (let i = 0; i < size * size; i += 1) {
      const cell = document.createElement("i");
      cell.className = "arcade-cell";
      cell.setAttribute("role", "gridcell");
      cells.push(cell);
      grid.append(cell);
    }

    const placeFood = () => {
      const available = [];
      for (let y = 0; y < size; y += 1) {
        for (let x = 0; x < size; x += 1) {
          if (!body.some(part => part.x === x && part.y === y)) available.push({ x, y });
        }
      }
      if (!available.length) return false;
      food = available[Math.floor(Math.random() * available.length)];
      return true;
    };
    const draw = () => {
      cells.forEach((cell, index) => {
        const x = index % size;
        const y = Math.floor(index / size);
        cell.classList.toggle("filled", body.some(part => part.x === x && part.y === y));
        cell.classList.toggle("arcade-food", food.x === x && food.y === y);
        cell.setAttribute("aria-label", food.x === x && food.y === y ? "Food" : body.some(part => part.x === x && part.y === y) ? "Snake segment" : "Empty");
      });
    };
    const tick = () => {
      direction = nextDirection;
      const head = { x: body[0].x + direction.x, y: body[0].y + direction.y };
      const growing = head.x === food.x && head.y === food.y;
      const collisionBody = growing ? body : body.slice(0, -1);
      const hitWall = head.x < 0 || head.y < 0 || head.x >= size || head.y >= size;
      const hitBody = collisionBody.some(part => part.x === head.x && part.y === head.y);
      if (hitWall || hitBody) {
        endGame("Game over.", token);
        return;
      }
      body.unshift(head);
      if (growing) {
        setScore(currentScore + 10);
        if (!placeFood()) {
          draw();
          endGame("Board cleared.", token);
          return;
        }
      } else {
        body.pop();
      }
      draw();
    };
    window.arcadeDirection = value => {
      const vector = {
        up: { x: 0, y: -1 },
        down: { x: 0, y: 1 },
        left: { x: -1, y: 0 },
        right: { x: 1, y: 0 }
      }[value];
      if (!vector || (vector.x === -direction.x && vector.y === -direction.y)) return;
      nextDirection = vector;
    };
    instructions.textContent = "Use arrow keys or WASD. On mobile, use the directional pad.";
    announce("Snake is ready. Avoid the walls and your own tail.");
    draw();
    window.arcadeSnakeTick = tick;
    intervalId = window.setInterval(() => {
      if (token === runToken && !isOver) tick();
    }, 125);
  }

  function start2048(token) {
    const size = 4;
    let tiles = Array(size * size).fill(0);
    let won = false;
    const grid = makeGrid(size, size, "arcade-2048-grid");
    const spawn = () => {
      const empty = tiles.map((value, index) => value === 0 ? index : -1).filter(index => index >= 0);
      if (!empty.length) return false;
      const index = empty[Math.floor(Math.random() * empty.length)];
      tiles[index] = Math.random() < 0.9 ? 2 : 4;
      return true;
    };
    const draw = () => {
      grid.replaceChildren();
      tiles.forEach(value => {
        const cell = document.createElement("div");
        cell.className = "arcade-cell arcade-tile" + (value ? " filled" : "");
        cell.textContent = value ? String(value) : "";
        cell.setAttribute("role", "gridcell");
        cell.setAttribute("aria-label", value ? String(value) : "Empty");
        if (value) {
          const intensity = Math.min(0.12 + Math.log2(value) * 0.055, 0.64);
          cell.style.setProperty("--tile-opacity", String(intensity));
        }
        grid.append(cell);
      });
    };
    const canMove = () => {
      if (tiles.includes(0)) return true;
      for (let y = 0; y < size; y += 1) {
        for (let x = 0; x < size; x += 1) {
          const index = y * size + x;
          if (x < size - 1 && tiles[index] === tiles[index + 1]) return true;
          if (y < size - 1 && tiles[index] === tiles[index + size]) return true;
        }
      }
      return false;
    };
    const move = direction => {
      if (token !== runToken || isOver) return;
      const previous = tiles.join(",");
      let gained = 0;
      for (let lane = 0; lane < size; lane += 1) {
        let indices;
        if (direction === "left") indices = Array.from({ length: size }, (_, index) => lane * size + index);
        else if (direction === "right") indices = Array.from({ length: size }, (_, index) => lane * size + size - 1 - index);
        else if (direction === "up") indices = Array.from({ length: size }, (_, index) => index * size + lane);
        else indices = Array.from({ length: size }, (_, index) => (size - 1 - index) * size + lane);
        const values = indices.map(index => tiles[index]).filter(Boolean);
        const merged = [];
        for (let index = 0; index < values.length; index += 1) {
          if (values[index] === values[index + 1]) {
            const value = values[index] * 2;
            merged.push(value);
            gained += value;
            index += 1;
          } else {
            merged.push(values[index]);
          }
        }
        indices.forEach((index, position) => { tiles[index] = merged[position] || 0; });
      }
      if (previous === tiles.join(",")) return;
      setScore(currentScore + gained);
      spawn();
      draw();
      if (!won && tiles.some(value => value >= 2048)) {
        won = true;
        announce("You reached 2048. Keep playing or restart for another run.");
      }
      if (!canMove()) endGame("No moves left.", token);
    };

    window.arcadeMove2048 = move;
    instructions.textContent = "Use arrow keys or WASD, or swipe the board. Combine equal tiles.";
    announce("2048 is ready. Combine matching tiles.");
    spawn();
    spawn();
    draw();
  }

  function startMinesweeper(token) {
    const size = 9;
    const mineCount = 10;
    let mines = new Set();
    let opened = new Set();
    let flags = new Set();
    let placed = false;
    let suppressClick = false;
    const grid = makeGrid(size, size, "arcade-mines-grid");
    const cells = [];

    const neighbours = index => {
      const x = index % size;
      const y = Math.floor(index / size);
      const result = [];
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (!dx && !dy) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < size && ny < size) result.push(ny * size + nx);
        }
      }
      return result;
    };
    const countAround = index => neighbours(index).filter(neighbour => mines.has(neighbour)).length;
    const placeMines = safeIndex => {
      const protectedCells = new Set([safeIndex, ...neighbours(safeIndex)]);
      const available = Array.from({ length: size * size }, (_, index) => index).filter(index => !protectedCells.has(index));
      for (let index = available.length - 1; index > 0; index -= 1) {
        const swap = Math.floor(Math.random() * (index + 1));
        [available[index], available[swap]] = [available[swap], available[index]];
      }
      available.slice(0, mineCount).forEach(index => mines.add(index));
      placed = true;
    };
    const draw = revealAll => {
      cells.forEach((cell, index) => {
        const isOpen = opened.has(index);
        const isFlagged = flags.has(index);
        const value = isOpen ? countAround(index) : 0;
        cell.classList.toggle("filled", isOpen);
        cell.classList.toggle("arcade-mine", revealAll && mines.has(index));
        cell.textContent = isFlagged ? "⚑" : isOpen ? (value ? String(value) : "") : revealAll && mines.has(index) ? "✹" : "";
        cell.disabled = isOpen || isOver;
        cell.setAttribute("aria-label", isFlagged ? "Flagged tile" : isOpen ? (value ? value + " neighbouring mines" : "Empty safe tile") : "Covered tile");
      });
    };
    const toggleFlag = index => {
      if (token !== runToken || isOver || opened.has(index)) return;
      if (flags.has(index)) flags.delete(index);
      else if (flags.size < mineCount) flags.add(index);
      draw(false);
      announce(flags.size + " of " + mineCount + " flags placed.");
    };
    const reveal = index => {
      if (token !== runToken || isOver || flags.has(index) || opened.has(index)) return;
      if (!placed) placeMines(index);
      if (mines.has(index)) {
        draw(true);
        endGame("Mine hit.", token);
        return;
      }
      const queue = [index];
      while (queue.length) {
        const next = queue.pop();
        if (opened.has(next) || flags.has(next) || mines.has(next)) continue;
        opened.add(next);
        if (countAround(next) === 0) neighbours(next).forEach(neighbour => {
          if (!opened.has(neighbour)) queue.push(neighbour);
        });
      }
      draw(false);
      if (opened.size === size * size - mineCount) {
        setScore(1000 + Math.max(0, mineCount - flags.size) * 10);
        endGame("Board cleared.", token);
      } else {
        setScore(opened.size);
        announce(opened.size + " safe tiles revealed.");
      }
    };

    for (let index = 0; index < size * size; index += 1) {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "arcade-cell arcade-mine-cell";
      cell.setAttribute("role", "gridcell");
      cell.addEventListener("click", () => {
        if (suppressClick) {
          suppressClick = false;
          return;
        }
        reveal(index);
      });
      cell.addEventListener("contextmenu", event => {
        event.preventDefault();
        toggleFlag(index);
      });
      let pressTimer = 0;
      cell.addEventListener("pointerdown", event => {
        if (event.pointerType !== "touch") return;
        suppressClick = false;
        pressTimer = window.setTimeout(() => {
          toggleFlag(index);
          suppressClick = true;
        }, 430);
      });
      const cancelPress = () => {
        if (pressTimer) window.clearTimeout(pressTimer);
        pressTimer = 0;
      };
      cell.addEventListener("pointerup", cancelPress);
      cell.addEventListener("pointercancel", cancelPress);
      cell.addEventListener("pointerleave", cancelPress);
      cells.push(cell);
      grid.append(cell);
    }
    instructions.textContent = "Tap a tile to reveal it. Right-click or long-press to place a flag. Your first reveal is protected.";
    announce("Minesweeper is ready. Your first reveal and its neighbours are safe.");
    draw(false);
  }

  function startTicTacToe(token) {
    const marks = Array(9).fill("");
    let turn = "X";
    const winningLines = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6]
    ];
    const grid = document.createElement("div");
    grid.className = "arcade-ttt";
    grid.setAttribute("role", "group");
    grid.setAttribute("aria-label", "Tic-Tac-Toe board");
    board.replaceChildren(grid);
    const status = document.createElement("p");
    status.className = "arcade-message";
    board.append(status);
    const render = () => {
      status.textContent = turn + "'s turn";
      cells.forEach((button, index) => {
        button.textContent = marks[index];
        button.disabled = Boolean(marks[index]) || isOver;
        button.setAttribute("aria-label", "Cell " + (index + 1) + (marks[index] ? ", " + marks[index] : ", empty"));
      });
    };
    const cells = [];
    for (let index = 0; index < 9; index += 1) {
      const button = document.createElement("button");
      button.type = "button";
      button.addEventListener("click", () => {
        if (token !== runToken || isOver || marks[index]) return;
        marks[index] = turn;
        const won = winningLines.some(line => line.every(position => marks[position] === turn));
        if (won) {
          setScore(100);
          render();
          endGame(turn + " wins!", token);
          return;
        }
        if (marks.every(Boolean)) {
          render();
          endGame("It's a draw.", token);
          return;
        }
        turn = turn === "X" ? "O" : "X";
        render();
      });
      cells.push(button);
      grid.append(button);
    }
    instructions.textContent = "A local two-player game. Take turns and line up three marks to win.";
    announce("Tic-Tac-Toe is ready. X starts.");
    render();
  }

  function startFlappy(token) {
    const width = 520;
    const height = 390;
    const canvas = document.createElement("canvas");
    canvas.className = "arcade-canvas";
    canvas.width = width;
    canvas.height = height;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", "Flappy Bird game. Tap or press Space to flap through the gaps.");
    const context = canvas.getContext("2d");
    if (!context) {
      board.textContent = "Canvas is not available in this browser.";
      announce("This browser cannot start the game.");
      return;
    }
    board.replaceChildren(canvas);
    let birdY = 190;
    let velocity = 0;
    let frames = 0;
    let lastTime = 0;
    let pipes = [];
    const birdX = 112;
    const gapSize = 148;
    const flap = () => {
      if (!isOver && token === runToken) velocity = -5.6;
    };
    canvas.addEventListener("pointerdown", flap);
    const draw = () => {
      context.clearRect(0, 0, width, height);
      context.fillStyle = "#14213D";
      context.fillRect(0, 0, width, height);
      context.fillStyle = "rgba(244,237,224,.08)";
      for (let line = 0; line < 9; line += 1) context.fillRect(line * 65 + 30, 0, 1, height);
      context.fillStyle = "#FF6B5B";
      context.beginPath();
      context.arc(birdX, birdY, 12, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "#F4EDE0";
      pipes.forEach(pipe => {
        context.fillRect(pipe.x, 0, 48, pipe.gapTop);
        context.fillRect(pipe.x, pipe.gapTop + gapSize, 48, height - pipe.gapTop - gapSize);
      });
      context.fillStyle = "rgba(244,237,224,.65)";
      context.font = "12px monospace";
      context.fillText("SCORE " + currentScore, 18, 25);
    };
    const frame = time => {
      const delta = lastTime ? Math.min(2, (time - lastTime) / 16.667) : 1;
      lastTime = time;
      frames += 1;
      velocity += 0.28 * delta;
      birdY += velocity * delta;
      if (frames % 92 === 0) {
        const gapTop = 55 + Math.random() * (height - gapSize - 110);
        pipes.push({ x: width + 5, gapTop, passed: false });
      }
      pipes.forEach(pipe => {
        pipe.x -= 2.7 * delta;
        const overlaps = birdX + 10 > pipe.x && birdX - 10 < pipe.x + 48;
        if (overlaps && (birdY - 10 < pipe.gapTop || birdY + 10 > pipe.gapTop + gapSize)) {
          endGame("Run ended.", token);
        }
        if (!pipe.passed && pipe.x + 48 < birdX) {
          pipe.passed = true;
          setScore(currentScore + 1);
        }
      });
      pipes = pipes.filter(pipe => pipe.x > -55);
      if (birdY < 0 || birdY > height) {
        endGame("Run ended.", token);
      }
      draw();
      if (!isOver && token === runToken) scheduleFrame(frame, token);
    };
    instructions.textContent = "Tap or click the board, or press Space, to flap. Avoid the pipes.";
    announce("Flappy Bird is ready. Tap to start moving.");
    draw();
    scheduleFrame(frame, token);
    window.arcadeFlap = flap;
  }

  function startInvaders(token) {
    const width = 520;
    const height = 390;
    const canvas = document.createElement("canvas");
    canvas.className = "arcade-canvas";
    canvas.width = width;
    canvas.height = height;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", "Space Invaders. Move left and right and fire at the incoming formation.");
    const context = canvas.getContext("2d");
    if (!context) {
      board.textContent = "Canvas is not available in this browser.";
      announce("This browser cannot start the game.");
      return;
    }
    board.replaceChildren(canvas);
    const enemies = [];
    for (let row = 0; row < 3; row += 1) {
      for (let column = 0; column < 7; column += 1) {
        enemies.push({ x: 48 + column * 60, y: 42 + row * 42, alive: true });
      }
    }
    const shots = [];
    let playerX = width / 2;
    let direction = 1;
    let lastShot = 0;
    let frameCount = 0;
    const movePlayer = amount => {
      playerX = Math.max(18, Math.min(width - 18, playerX + amount));
    };
    const fire = () => {
      if (token !== runToken || isOver || frameCount - lastShot < 13) return;
      shots.push({ x: playerX, y: height - 42 });
      lastShot = frameCount;
    };
    const draw = () => {
      context.clearRect(0, 0, width, height);
      context.fillStyle = "#14213D";
      context.fillRect(0, 0, width, height);
      context.fillStyle = "rgba(244,237,224,.08)";
      for (let y = 20; y < height; y += 30) context.fillRect(0, y, width, 1);
      context.fillStyle = "#F4EDE0";
      enemies.forEach(enemy => {
        if (enemy.alive) context.fillRect(enemy.x, enemy.y, 23, 16);
      });
      context.fillStyle = "#FF6B5B";
      context.fillRect(playerX - 15, height - 30, 30, 12);
      context.fillStyle = "#F4EDE0";
      shots.forEach(shot => context.fillRect(shot.x - 2, shot.y, 4, 11));
      context.fillStyle = "rgba(244,237,224,.65)";
      context.font = "12px monospace";
      context.fillText("SCORE " + currentScore, 18, 22);
    };
    const frame = () => {
      frameCount += 1;
      const alive = enemies.filter(enemy => enemy.alive);
      if (alive.length) {
        const left = Math.min(...alive.map(enemy => enemy.x));
        const right = Math.max(...alive.map(enemy => enemy.x + 23));
        if ((direction > 0 && right >= width - 18) || (direction < 0 && left <= 18)) {
          direction *= -1;
          alive.forEach(enemy => { enemy.y += 17; });
        } else {
          alive.forEach(enemy => { enemy.x += 0.75 * direction; });
        }
      }
      shots.forEach(shot => { shot.y -= 6; });
      shots.forEach(shot => {
        const hit = enemies.find(enemy => enemy.alive && shot.x >= enemy.x - 2 && shot.x <= enemy.x + 25 && shot.y <= enemy.y + 17 && shot.y + 11 >= enemy.y);
        if (hit) {
          hit.alive = false;
          shot.y = -20;
          setScore(currentScore + 10);
        }
      });
      for (const enemy of enemies) {
        if (enemy.alive && enemy.y + 16 >= height - 40) {
          endGame("The formation reached your position.", token);
          break;
        }
      }
      for (let index = shots.length - 1; index >= 0; index -= 1) {
        if (shots[index].y < -15) shots.splice(index, 1);
      }
      if (enemies.every(enemy => !enemy.alive)) {
        setScore(currentScore + 100);
        endGame("Sector cleared.", token);
      }
      draw();
      if (!isOver && token === runToken) scheduleFrame(frame, token);
    };
    instructions.textContent = "Move with ← → or A/D. Press Space or the up button to fire.";
    announce("Space Invaders is ready. Clear the formation.");
    draw();
    window.arcadeMovePlayer = movePlayer;
    window.arcadeFire = fire;
    scheduleFrame(frame, token);
  }

  function startGame(id, source = "selection") {
    if (!Object.prototype.hasOwnProperty.call(gameNames, id)) return;
    if (source !== "initial") recordRun(id, source === "daily");
    stopLoops();
    window.arcadeDirection = null;
    window.arcadeSnakeTick = null;
    window.arcadeMove2048 = null;
    window.arcadeFlap = null;
    window.arcadeMovePlayer = null;
    window.arcadeFire = null;
    isOver = false;
    currentGame = id;
    setScore(0);
    title.textContent = gameNames[id];
    document.querySelectorAll("[data-game]").forEach(button => {
      const selected = button.dataset.game === id;
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
    touchControls.classList.toggle("is-visible", ["snake", "flappy", "invaders"].includes(id));
    board.tabIndex = 0;
    board.setAttribute("aria-label", gameNames[id] + " game board");
    const starters = {
      snake: startSnake,
      "2048": start2048,
      minesweeper: startMinesweeper,
      flappy: startFlappy,
      tictactoe: startTicTacToe,
      invaders: startInvaders
    };
    const token = runToken;
    starters[id](token);
    renderBest();
  }

  document.querySelectorAll("[data-game]").forEach(button => {
    button.type = "button";
    button.addEventListener("click", () => startGame(button.dataset.game, "selection"));
  });
  restartButton.addEventListener("click", () => startGame(currentGame, "restart"));
  dailyPlayButton?.addEventListener("click", () => startGame(dailyGame, "daily"));

  document.addEventListener("keydown", event => {
    if (event.target.closest("input, textarea, select, [contenteditable='true']")) return;
    const key = event.key.toLowerCase();
    const direction = {
      arrowup: "up", w: "up",
      arrowdown: "down", s: "down",
      arrowleft: "left", a: "left",
      arrowright: "right", d: "right"
    }[key];
    if (currentGame === "snake" && direction) {
      event.preventDefault();
      window.arcadeDirection && window.arcadeDirection(direction);
      return;
    }
    if (currentGame === "2048" && direction) {
      event.preventDefault();
      window.arcadeMove2048 && window.arcadeMove2048(direction);
      return;
    }
    if (currentGame === "flappy" && (event.code === "Space" || event.key === "ArrowUp")) {
      event.preventDefault();
      window.arcadeFlap && window.arcadeFlap();
      return;
    }
    if (currentGame === "invaders") {
      if (key === "arrowleft" || key === "a") {
        event.preventDefault();
        window.arcadeMovePlayer && window.arcadeMovePlayer(-22);
      } else if (key === "arrowright" || key === "d") {
        event.preventDefault();
        window.arcadeMovePlayer && window.arcadeMovePlayer(22);
      } else if (event.code === "Space" && !event.repeat) {
        event.preventDefault();
        window.arcadeFire && window.arcadeFire();
      }
    }
  });

  let swipeStart = null;
  board.addEventListener("pointerdown", event => {
    if (currentGame !== "2048") return;
    swipeStart = { x: event.clientX, y: event.clientY };
  });
  board.addEventListener("pointerup", event => {
    if (currentGame !== "2048" || !swipeStart) return;
    const dx = event.clientX - swipeStart.x;
    const dy = event.clientY - swipeStart.y;
    swipeStart = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return;
    const direction = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
    window.arcadeMove2048 && window.arcadeMove2048(direction);
  });
  board.addEventListener("pointercancel", () => { swipeStart = null; });

  touchControls.querySelectorAll("[data-direction]").forEach(button => {
    button.type = "button";
    button.addEventListener("click", () => {
      const direction = button.dataset.direction;
      if (currentGame === "snake") {
        window.arcadeDirection && window.arcadeDirection(direction);
      } else if (currentGame === "flappy" && direction === "up") {
        window.arcadeFlap && window.arcadeFlap();
      } else if (currentGame === "invaders") {
        if (direction === "left") window.arcadeMovePlayer && window.arcadeMovePlayer(-30);
        if (direction === "right") window.arcadeMovePlayer && window.arcadeMovePlayer(30);
        if (direction === "up") window.arcadeFire && window.arcadeFire();
      }
    });
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && intervalId && currentGame === "snake") {
      window.clearInterval(intervalId);
      intervalId = 0;
      announce("Snake paused while this tab is in the background.");
    } else if (!document.hidden && currentGame === "snake" && !isOver && !intervalId) {
      const token = runToken;
      intervalId = window.setInterval(() => {
        if (token === runToken && !isOver) window.arcadeSnakeTick && window.arcadeSnakeTick();
      }, 125);
    }
  });

  document.getElementById("arcade-game-count")?.replaceChildren(document.createTextNode(String(Object.keys(gameNames).length).padStart(2, "0")));
  announce("Choose a game to begin.");
  void loadGlobalLeaderboard();
  startGame("snake", "initial");
})();