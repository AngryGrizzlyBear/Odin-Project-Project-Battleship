import Player from '../factories/player';
import { BOARD_SIZE } from '../helpers/coordinates';

const FLEET = [
  { name: 'Carrier', length: 5 },
  { name: 'Battleship', length: 4 },
  { name: 'Destroyer', length: 3 },
  { name: 'Submarine', length: 3 },
  { name: 'Patrol Boat', length: 2 },
];

const GameController = () => {
  let phase = 'setup';
  let player1 = null;
  let player2 = null;
  let shipQueue = [];
  let winner = null;
  let mode = 'vs-computer'; // 'vs-computer' or 'vs-player' — controls turn flow in playTurn()
  let currentTurn = null; // Tracks whose turn it is; toggled only in vs-player mode

  const randomizeShips = (gameboard) => {
    const orientations = ['horizontal', 'vertical'];

    FLEET.forEach(({ length }) => {
      let placed = false;
      let attempts = 0;

      while (!placed && attempts < 1000) {
        attempts++;
        const orientation =
          orientations[Math.floor(Math.random() * orientations.length)];
        const x = Math.floor(Math.random() * BOARD_SIZE);
        const y = Math.floor(Math.random() * BOARD_SIZE);

        try {
          gameboard.placeShip(length, { x, y }, orientation);
          placed = true;
        } catch (err) {
          const expected =
            err.message === 'Ship placement out of bounds' ||
            err.message === 'Ship overlaps with another ship';
          if (!expected) throw err;
        }
      }

      if (!placed) {
        throw new Error(`Failed to place ship of length ${length} after ${attempts} attempts`);
      }
    });
  };

  const startGame = (player1Name, player2Name) => {
    if (player2Name) {
      mode = 'vs-player';
      player1 = Player(player1Name);
      player2 = Player(player2Name);
      currentTurn = player1;
    } else {
      mode = 'vs-computer';
      player1 = Player(player1Name);
      player2 = Player('Computer', true);
      randomizeShips(player2.gameboard);
      currentTurn = player1;
    }

    phase = 'setup';
    shipQueue = [...FLEET];
    winner = null;
  };

  const placeShip = (length, coord, orientation, player) => {
    if (phase !== 'setup') throw new Error('Not in setup phase');
    const target = player || player1;
    return target.gameboard.placeShip(length, coord, orientation);
  };

  const isSetupComplete = (player) => {
    const target = player || player1;
    return target.gameboard.ships.length >= FLEET.length;
  };

  const beginPlaying = () => {
    phase = 'playing';
    currentTurn = player1;
  };

  const playTurn = (coord) => {
    if (phase !== 'playing') throw new Error('Game is not in playing phase');

    if (mode === 'vs-computer') {
      const humanAttack = player1.attack(player2.gameboard, coord);

      if (humanAttack.result === 'already attacked') {
        return { humanAttack, computerAttack: null, gameOver: false, winner: null };
      }

      if (player2.gameboard.allSunk()) {
        phase = 'gameOver';
        winner = player1;
        return { humanAttack, computerAttack: null, gameOver: true, winner: player1 };
      }

      const computerAttack = player2.attack(player1.gameboard);

      if (player1.gameboard.allSunk()) {
        phase = 'gameOver';
        winner = player2;
        return { humanAttack, computerAttack, gameOver: true, winner: player2 };
      }

      return { humanAttack, computerAttack, gameOver: false, winner: null };
    }

    // 2-player mode
    const attacker = currentTurn;
    const defender = currentTurn === player1 ? player2 : player1;
    const attackResult = attacker.attack(defender.gameboard, coord);

    if (defender.gameboard.allSunk()) {
      phase = 'gameOver';
      winner = attacker;
      return { attackResult, gameOver: true, winner: attacker };
    }

    currentTurn = defender;
    return { attackResult, gameOver: false, winner: null };
  };

  const getState = () => ({
    phase,
    player1,
    player2,
    winner,
    shipQueue,
    mode,
    currentTurn,
  });

  return {
    startGame,
    placeShip,
    randomizeShips,
    isSetupComplete,
    beginPlaying,
    playTurn,
    getState,
    get FLEET() {
      return FLEET;
    },
  };
};

export default GameController;
export { FLEET };
