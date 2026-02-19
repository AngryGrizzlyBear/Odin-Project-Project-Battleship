import Gameboard from './gameboard';
import { toKey, fromKey, isInBounds, BOARD_SIZE } from '../helpers/coordinates';

const Player = (name, isComputer = false) => {
  const gameboard = Gameboard();

  // AI tracking state (only populated when isComputer is true)
  const availableMoves = new Set();
  const targetQueue = []; // Adjacent cells to try after a hit (FIFO order)

  if (isComputer) {
    for (let y = 0; y < BOARD_SIZE; y++) {
      for (let x = 0; x < BOARD_SIZE; x++) {
        availableMoves.add(toKey({ x, y }));
      }
    }
  }

  const getComputerMove = () => {
    // Try queued targets first (smart AI)
    while (targetQueue.length > 0) {
      const key = targetQueue.shift();
      if (availableMoves.has(key)) {
        availableMoves.delete(key);
        return key;
      }
    }

    // Fall back to random
    const moves = [...availableMoves];
    if (moves.length === 0) {
      throw new Error('Computer has no available moves remaining');
    }
    const key = moves[Math.floor(Math.random() * moves.length)];
    availableMoves.delete(key);
    return key;
  };

  const addNeighborsToQueue = ({ x, y }) => {
    const neighbors = [
      { x: x - 1, y },
      { x: x + 1, y },
      { x, y: y - 1 },
      { x, y: y + 1 },
    ];

    neighbors.forEach((n) => {
      if (isInBounds(n)) {
        const key = toKey(n);
        if (availableMoves.has(key)) {
          targetQueue.push(key);
        }
      }
    });
  };

  const attack = (enemyBoard, coord) => {
    if (isComputer) {
      const key = getComputerMove();
      const target = fromKey(key);
      const result = enemyBoard.receiveAttack(target);

      // On hit, queue unvisited adjacent cells for follow-up attacks
      if (result === 'hit') {
        addNeighborsToQueue(target);
      }

      return { result, coord: target };
    }

    return { result: enemyBoard.receiveAttack(coord), coord };
  };

  return {
    get name() {
      return name;
    },
    get isComputer() {
      return isComputer;
    },
    gameboard,
    attack,
  };
};

export default Player;
