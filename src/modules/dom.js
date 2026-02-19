import { toKey } from '../helpers/coordinates';

const DOM = (game) => {
  const app = document.getElementById('app');
  let orientation = 'horizontal';
  let currentShipIndex = 0;
  let setupPlayer = null; // for 2P mode: which player is setting up

  // ── Utility ──────────────────────────────────────────────

  const el = (tag, classes = [], text = '') => {
    const element = document.createElement(tag);
    classes.forEach((c) => element.classList.add(c));
    if (text) element.textContent = text;
    return element;
  };

  // ── Board Rendering ──────────────────────────────────────

  const createBoard = (boardData, opts = {}) => {
    const { onClick, showShips = false, label = '', enableDrop = false } = opts;
    const wrapper = el('div', ['board-wrapper']);
    if (label) {
      wrapper.appendChild(el('h2', ['board-label'], label));
    }

    const grid = el('div', ['board']);

    // Corner
    grid.appendChild(el('div', ['board__corner']));
    for (let x = 0; x < 10; x++) {
      grid.appendChild(
        el('div', ['board__col-label'], String.fromCharCode(65 + x))
      );
    }

    for (let y = 0; y < 10; y++) {
      grid.appendChild(el('div', ['board__row-label'], `${y + 1}`));

      for (let x = 0; x < 10; x++) {
        const cell = el('div', ['cell']);
        const cellData = boardData.find((c) => c.x === x && c.y === y);

        cell.dataset.x = x;
        cell.dataset.y = y;

        if (cellData) {
          if (cellData.status === 'hit') {
            cell.classList.add('cell--hit');
          } else if (cellData.status === 'miss') {
            cell.classList.add('cell--miss');
          } else if (cellData.status === 'ship' && showShips) {
            cell.classList.add('cell--ship');
          }
        }

        if (onClick) {
          cell.addEventListener('click', () => onClick({ x, y }, cell));
        }

        if (enableDrop) {
          cell.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            // Show preview on dragover
            const shipIndex = parseInt(e.dataTransfer.types.find((t) => t.startsWith('shipindex/'))?.split('/')[1] ?? currentShipIndex);
            const fleet = game.FLEET;
            if (shipIndex < fleet.length) {
              clearPreview(grid);
              previewShip(grid, x, y, fleet[shipIndex].length, orientation);
            }
          });

          cell.addEventListener('dragleave', () => {
            clearPreview(grid);
          });

          cell.addEventListener('drop', (e) => {
            e.preventDefault();
            clearPreview(grid);
            const shipIndex = parseInt(e.dataTransfer.getData('shipIndex'));
            if (isNaN(shipIndex)) return;
            const fleet = game.FLEET;
            const state = game.getState();
            const isP2Mode = state.mode === 'vs-player';
            const activePlayer = isP2Mode ? setupPlayer : state.player1;
            const ship = fleet[shipIndex];
            try {
              game.placeShip(ship.length, { x, y }, orientation, activePlayer);
              currentShipIndex++;
              renderSetup();
            } catch (err) {
              showStatus(err.message, 'error');
            }
          });
        }

        grid.appendChild(cell);
      }
    }

    wrapper.appendChild(grid);
    return wrapper;
  };

  // ── Mode Selection Screen ────────────────────────────────

  const renderModeSelect = () => {
    app.innerHTML = '';
    const container = el('div', ['screen', 'screen--mode']);

    const title = el('h1', ['title'], 'BATTLESHIP');
    const subtitle = el('p', ['subtitle'], 'Choose your game mode');

    const btnGroup = el('div', ['btn-group']);

    const vsComputerBtn = el('button', ['btn', 'btn--primary'], 'vs Computer');
    vsComputerBtn.addEventListener('click', () => {
      game.startGame('Player');
      currentShipIndex = 0;
      orientation = 'horizontal';
      renderSetup();
    });

    const vsPlayerBtn = el('button', ['btn', 'btn--secondary'], 'vs Player');
    vsPlayerBtn.addEventListener('click', () => {
      game.startGame('Player 1', 'Player 2');
      currentShipIndex = 0;
      orientation = 'horizontal';
      setupPlayer = game.getState().player1;
      renderSetup();
    });

    btnGroup.appendChild(vsComputerBtn);
    btnGroup.appendChild(vsPlayerBtn);

    container.appendChild(title);
    container.appendChild(subtitle);
    container.appendChild(btnGroup);
    app.appendChild(container);
  };

  // ── Setup Screen ─────────────────────────────────────────

  const renderSetup = () => {
    app.innerHTML = '';
    const state = game.getState();
    const isP2Mode = state.mode === 'vs-player';
    const activePlayer = isP2Mode ? setupPlayer : state.player1;

    const container = el('div', ['screen', 'screen--setup']);

    const header = el('div', ['setup-header']);
    const playerLabel = el(
      'h1',
      ['title'],
      isP2Mode ? `${activePlayer.name} — Place Your Ships` : 'Place Your Ships'
    );
    header.appendChild(playerLabel);

    const instructions = el('p', ['subtitle'], 'Click board or drag ships. Right-click / R to rotate.');
    header.appendChild(instructions);

    // Ship queue (draggable)
    const fleet = game.FLEET;
    const queue = el('div', ['ship-queue']);

    fleet.forEach((ship, i) => {
      const item = el('div', ['ship-queue__item']);
      if (i < currentShipIndex) item.classList.add('ship-queue__item--placed');
      if (i === currentShipIndex) item.classList.add('ship-queue__item--active');

      const nameSpan = el('span', ['ship-queue__name'], ship.name);
      const sizeSpan = el('span', ['ship-queue__size'], `(${ship.length})`);
      item.appendChild(nameSpan);
      item.appendChild(sizeSpan);

      // Ship visual (draggable for unplaced ships)
      const visual = el('div', ['ship-queue__visual']);
      if (i >= currentShipIndex) {
        visual.draggable = true;
        visual.classList.add('ship-queue__visual--draggable');
        visual.addEventListener('dragstart', (e) => {
          if (i !== currentShipIndex) {
            e.preventDefault();
            return;
          }
          e.dataTransfer.setData('shipIndex', i.toString());
          // Encode ship index in MIME type because getData() is unavailable during dragover (browser security restriction)
          e.dataTransfer.setData(`shipindex/${i}`, '');
          e.dataTransfer.effectAllowed = 'move';
          visual.classList.add('ship-queue__visual--dragging');
        });
        visual.addEventListener('dragend', () => {
          visual.classList.remove('ship-queue__visual--dragging');
        });
      }

      for (let s = 0; s < ship.length; s++) {
        visual.appendChild(el('div', ['ship-queue__block']));
      }
      item.appendChild(visual);
      queue.appendChild(item);
    });

    // Controls
    const controls = el('div', ['setup-controls']);
    const rotateBtn = el('button', ['btn', 'btn--small'], `↻ ${orientation}`);
    rotateBtn.addEventListener('click', () => {
      orientation = orientation === 'horizontal' ? 'vertical' : 'horizontal';
      rotateBtn.textContent = `↻ ${orientation}`;
    });

    const randomizeBtn = el('button', ['btn', 'btn--small'], 'Randomize');
    randomizeBtn.addEventListener('click', () => {
      activePlayer.gameboard.clear();
      game.randomizeShips(activePlayer.gameboard);
      currentShipIndex = fleet.length;
      renderSetup();
    });

    controls.appendChild(rotateBtn);
    controls.appendChild(randomizeBtn);

    // Start button
    const startBtn = el('button', ['btn', 'btn--primary', 'btn--start'], 'Start Game');
    startBtn.disabled = currentShipIndex < fleet.length;
    startBtn.addEventListener('click', () => {
      if (isP2Mode && setupPlayer === state.player1) {
        setupPlayer = state.player2;
        currentShipIndex = 0;
        orientation = 'horizontal';
        renderPassDevice(state.player2.name, () => renderSetup());
        return;
      }
      game.beginPlaying();
      if (isP2Mode) {
        renderPassDevice(game.getState().currentTurn.name, () => renderGame());
      } else {
        renderGame();
      }
    });
    controls.appendChild(startBtn);

    // Board (with click + drag-drop)
    const boardData = activePlayer.gameboard.getBoard();
    const board = createBoard(boardData, {
      showShips: true,
      label: 'Your Board',
      enableDrop: true,
      onClick: ({ x, y }) => {
        if (currentShipIndex >= fleet.length) return;
        const ship = fleet[currentShipIndex];
        try {
          game.placeShip(ship.length, { x, y }, orientation, activePlayer);
          currentShipIndex++;
          renderSetup();
        } catch (err) {
          showStatus(err.message, 'error');
        }
      },
    });

    // Hover preview for click-to-place
    const boardGrid = board.querySelector('.board');
    boardGrid.addEventListener('mouseover', (e) => {
      clearPreview(boardGrid);
      const cell = e.target.closest('.cell');
      if (!cell || currentShipIndex >= fleet.length) return;
      const cx = +cell.dataset.x;
      const cy = +cell.dataset.y;
      const ship = fleet[currentShipIndex];
      previewShip(boardGrid, cx, cy, ship.length, orientation);
    });
    boardGrid.addEventListener('mouseleave', () => clearPreview(boardGrid));

    // Right-click to rotate
    boardGrid.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      orientation = orientation === 'horizontal' ? 'vertical' : 'horizontal';
      rotateBtn.textContent = `↻ ${orientation}`;
      // Re-preview with new orientation
      const cell = e.target.closest('.cell');
      if (cell && currentShipIndex < fleet.length) {
        clearPreview(boardGrid);
        previewShip(boardGrid, +cell.dataset.x, +cell.dataset.y, fleet[currentShipIndex].length, orientation);
      }
    });

    // R key to rotate
    cleanupKeyListeners();
    const handleKeyDown = (e) => {
      if (e.key === 'r' || e.key === 'R') {
        orientation = orientation === 'horizontal' ? 'vertical' : 'horizontal';
        rotateBtn.textContent = `↻ ${orientation}`;
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    activeKeydownHandler = handleKeyDown;

    container.appendChild(header);
    container.appendChild(queue);
    container.appendChild(controls);
    container.appendChild(board);
    app.appendChild(container);
  };

  const previewShip = (boardGrid, x, y, length, orient) => {
    const cells = boardGrid.querySelectorAll('.cell');
    for (let i = 0; i < length; i++) {
      const px = orient === 'horizontal' ? x + i : x;
      const py = orient === 'horizontal' ? y : y + i;
      if (px >= 10 || py >= 10) return;
      const cell = [...cells].find(
        (c) => +c.dataset.x === px && +c.dataset.y === py
      );
      if (cell) cell.classList.add('cell--preview');
    }
  };

  const clearPreview = (boardGrid) => {
    boardGrid
      .querySelectorAll('.cell--preview')
      .forEach((c) => c.classList.remove('cell--preview'));
  };

  // ── Pass Device Screen (2P) ──────────────────────────────

  const renderPassDevice = (playerName, callback) => {
    cleanupKeyListeners();
    app.innerHTML = '';
    const container = el('div', ['screen', 'screen--pass']);
    const msg = el('h1', ['title'], `Pass device to ${playerName}`);
    const sub = el('p', ['subtitle'], 'Don\'t peek!');
    const readyBtn = el('button', ['btn', 'btn--primary'], 'Ready');
    readyBtn.addEventListener('click', callback);
    container.appendChild(msg);
    container.appendChild(sub);
    container.appendChild(readyBtn);
    app.appendChild(container);
  };

  // ── Game Screen ──────────────────────────────────────────

  const renderGame = () => {
    cleanupKeyListeners();
    app.innerHTML = '';
    const state = game.getState();
    const isP2Mode = state.mode === 'vs-player';
    const activePlayer = isP2Mode ? state.currentTurn : state.player1;
    const opponent =
      isP2Mode
        ? state.currentTurn === state.player1
          ? state.player2
          : state.player1
        : state.player2;

    const container = el('div', ['screen', 'screen--game']);

    const status = el('div', ['status'], isP2Mode ? `${activePlayer.name}'s Turn` : 'Your turn — attack!');
    status.id = 'status';

    const boards = el('div', ['boards']);

    // Player board (show ships)
    const playerBoard = createBoard(activePlayer.gameboard.getBoard(), {
      showShips: true,
      label: isP2Mode ? `${activePlayer.name}'s Board` : 'Your Board',
    });

    // Enemy board (click to attack)
    const enemyBoard = createBoard(opponent.gameboard.getBoard(), {
      showShips: false,
      label: isP2Mode ? `${opponent.name}'s Board` : 'Enemy Board',
      onClick: ({ x, y }) => handleAttack({ x, y }),
    });

    boards.appendChild(playerBoard);
    boards.appendChild(enemyBoard);
    container.appendChild(status);
    container.appendChild(boards);
    app.appendChild(container);
  };

  let isProcessing = false;

  const handleAttack = ({ x, y }) => {
    if (isProcessing) return;
    const state = game.getState();
    if (state.phase !== 'playing') return;

    let result;
    try {
      result = game.playTurn({ x, y });
    } catch (err) {
      showStatus(err.message, 'error');
      return;
    }

    if (state.mode === 'vs-computer') {
      if (result.humanAttack.result === 'already attacked') {
        showStatus('Already attacked that cell!', 'error');
        return;
      }

      isProcessing = true;

      const hitMsg = result.humanAttack.result === 'hit' ? 'Hit!' : 'Miss!';
      showStatus(hitMsg, result.humanAttack.result);

      if (result.gameOver) {
        setTimeout(() => { isProcessing = false; renderGameOver(result.winner); }, 600);
        return;
      }

      setTimeout(() => {
        const cpuMsg =
          result.computerAttack.result === 'hit'
            ? `Computer hits ${coordLabel(result.computerAttack.coord)}!`
            : `Computer misses ${coordLabel(result.computerAttack.coord)}.`;
        showStatus(cpuMsg, result.computerAttack.result);

        if (result.gameOver) {
          setTimeout(() => { isProcessing = false; renderGameOver(result.winner); }, 600);
          return;
        }

        isProcessing = false;
        renderGame();
      }, 400);
    } else {
      if (result.attackResult.result === 'already attacked') {
        showStatus('Already attacked that cell!', 'error');
        return;
      }

      isProcessing = true;

      const hitMsg = result.attackResult.result === 'hit' ? 'Hit!' : 'Miss!';
      showStatus(hitMsg, result.attackResult.result);

      if (result.gameOver) {
        setTimeout(() => { isProcessing = false; renderGameOver(result.winner); }, 600);
        return;
      }

      setTimeout(() => {
        isProcessing = false;
        renderPassDevice(game.getState().currentTurn.name, () => renderGame());
      }, 800);
    }
  };

  const coordLabel = ({ x, y }) =>
    `${String.fromCharCode(65 + x)}${y + 1}`;

  const showStatus = (message, type = '') => {
    const status = document.getElementById('status');
    if (!status) return;
    status.textContent = message;
    status.className = 'status';
    if (type) status.classList.add(`status--${type}`);
  };

  // ── Cleanup ──────────────────────────────────────────────

  let activeKeydownHandler = null;

  const cleanupKeyListeners = () => {
    if (activeKeydownHandler) {
      document.removeEventListener('keydown', activeKeydownHandler);
      activeKeydownHandler = null;
    }
  };

  // ── Game Over Screen ─────────────────────────────────────

  const renderGameOver = (winner) => {
    cleanupKeyListeners();
    app.innerHTML = '';
    const container = el('div', ['screen', 'screen--gameover']);
    const title = el('h1', ['title'], `${winner.name} Wins!`);
    const sub = el('p', ['subtitle'], 'All enemy ships have been sunk.');
    const playAgainBtn = el('button', ['btn', 'btn--primary'], 'Play Again');
    playAgainBtn.addEventListener('click', () => {
      currentShipIndex = 0;
      orientation = 'horizontal';
      setupPlayer = null;
      renderModeSelect();
    });
    container.appendChild(title);
    container.appendChild(sub);
    container.appendChild(playAgainBtn);
    app.appendChild(container);
  };

  // ── Init ─────────────────────────────────────────────────

  const init = () => {
    renderModeSelect();
  };

  return { init };
};

export default DOM;
