import Ship from './ship';
import { toKey, isInBounds, BOARD_SIZE } from '../helpers/coordinates';

const Gameboard = () => {
  const ships = [];
  const shipMap = new Map(); // "x,y" → Ship instance (one Ship stored under every coordinate it occupies)
  const hits = new Set();
  const misses = new Set();

  const placeShip = (length, { x, y }, orientation = 'horizontal') => {
    const coords = [];

    for (let i = 0; i < length; i++) {
      const coord =
        orientation === 'horizontal' ? { x: x + i, y } : { x, y: y + i };

      if (!isInBounds(coord)) {
        throw new Error('Ship placement out of bounds');
      }

      const key = toKey(coord);
      if (shipMap.has(key)) {
        throw new Error('Ship overlaps with another ship');
      }

      coords.push(key);
    }

    const ship = Ship(length);
    ships.push(ship);
    coords.forEach((key) => shipMap.set(key, ship));

    return ship;
  };

  // Returns: 'hit' | 'miss' | 'already attacked'
  const receiveAttack = ({ x, y }) => {
    if (!isInBounds({ x, y })) {
      throw new Error(`Attack out of bounds: (${x}, ${y})`);
    }
    const key = toKey({ x, y });

    if (hits.has(key) || misses.has(key)) {
      return 'already attacked';
    }

    if (shipMap.has(key)) {
      hits.add(key);
      shipMap.get(key).hit();
      return 'hit';
    }

    misses.add(key);
    return 'miss';
  };

  // Guard: every() returns true for empty arrays, so require at least one ship
  const allSunk = () => ships.length > 0 && ships.every((s) => s.isSunk());

  const getMissedAttacks = () => [...misses];

  const clear = () => {
    ships.length = 0;
    shipMap.clear();
    hits.clear();
    misses.clear();
  };

  const getBoard = () => {
    const board = [];
    for (let y = 0; y < BOARD_SIZE; y++) {
      for (let x = 0; x < BOARD_SIZE; x++) {
        const key = toKey({ x, y });
        let status = 'empty';
        if (hits.has(key)) status = 'hit';
        else if (misses.has(key)) status = 'miss';
        else if (shipMap.has(key)) status = 'ship';
        board.push({ x, y, status });
      }
    }
    return board;
  };

  return {
    placeShip,
    receiveAttack,
    allSunk,
    getMissedAttacks,
    getBoard,
    clear,
    get ships() {
      return [...ships];
    },
  };
};

export default Gameboard;
