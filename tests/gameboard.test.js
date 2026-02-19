import Gameboard from '../src/factories/gameboard';

describe('Gameboard factory', () => {
  let board;

  beforeEach(() => {
    board = Gameboard();
  });

  test('places ship horizontally', () => {
    expect(() => board.placeShip(3, { x: 0, y: 0 }, 'horizontal')).not.toThrow();
  });

  test('places ship vertically', () => {
    expect(() => board.placeShip(3, { x: 0, y: 0 }, 'vertical')).not.toThrow();
  });

  test('throws on out-of-bounds horizontal placement', () => {
    expect(() => board.placeShip(3, { x: 8, y: 0 }, 'horizontal')).toThrow(
      'out of bounds'
    );
  });

  test('throws on out-of-bounds vertical placement', () => {
    expect(() => board.placeShip(3, { x: 0, y: 8 }, 'vertical')).toThrow(
      'out of bounds'
    );
  });

  test('throws on overlapping ships', () => {
    board.placeShip(3, { x: 0, y: 0 }, 'horizontal');
    expect(() => board.placeShip(3, { x: 1, y: 0 }, 'horizontal')).toThrow(
      'overlaps'
    );
  });

  test('receiveAttack records miss on empty cell', () => {
    expect(board.receiveAttack({ x: 5, y: 5 })).toBe('miss');
  });

  test('receiveAttack records hit on ship cell', () => {
    board.placeShip(3, { x: 0, y: 0 }, 'horizontal');
    expect(board.receiveAttack({ x: 1, y: 0 })).toBe('hit');
  });

  test('receiveAttack returns "already attacked" for duplicate miss', () => {
    board.receiveAttack({ x: 0, y: 0 });
    expect(board.receiveAttack({ x: 0, y: 0 })).toBe('already attacked');
  });

  test('receiveAttack returns "already attacked" for duplicate hit', () => {
    board.placeShip(3, { x: 0, y: 0 }, 'horizontal');
    board.receiveAttack({ x: 0, y: 0 });
    expect(board.receiveAttack({ x: 0, y: 0 })).toBe('already attacked');
  });

  test('getMissedAttacks returns correct miss coordinates', () => {
    board.receiveAttack({ x: 0, y: 0 });
    board.receiveAttack({ x: 1, y: 1 });
    const misses = board.getMissedAttacks();
    expect(misses).toHaveLength(2);
    expect(misses).toContain('0,0');
    expect(misses).toContain('1,1');
  });

  test('places ship at right edge exactly fitting', () => {
    expect(() => board.placeShip(3, { x: 7, y: 0 }, 'horizontal')).not.toThrow();
  });

  test('places ship at bottom edge exactly fitting', () => {
    expect(() => board.placeShip(3, { x: 0, y: 7 }, 'vertical')).not.toThrow();
  });

  test('placeShip returns a ship with the correct length', () => {
    const ship = board.placeShip(4, { x: 0, y: 0 }, 'horizontal');
    expect(ship.length).toBe(4);
    expect(ship.isSunk()).toBe(false);
  });

  test('hit on ship makes it sinkable via allSunk', () => {
    board.placeShip(1, { x: 0, y: 0 }, 'horizontal');
    board.receiveAttack({ x: 0, y: 0 });
    expect(board.allSunk()).toBe(true);
  });

  test('allSunk returns false when ships remain afloat', () => {
    board.placeShip(2, { x: 0, y: 0 }, 'horizontal');
    board.receiveAttack({ x: 0, y: 0 });
    expect(board.allSunk()).toBe(false);
  });

  test('allSunk returns true when all ships sunk', () => {
    board.placeShip(2, { x: 0, y: 0 }, 'horizontal');
    board.placeShip(1, { x: 5, y: 5 }, 'horizontal');
    board.receiveAttack({ x: 0, y: 0 });
    board.receiveAttack({ x: 1, y: 0 });
    board.receiveAttack({ x: 5, y: 5 });
    expect(board.allSunk()).toBe(true);
  });

  test('multiple ships placed without overlap', () => {
    board.placeShip(3, { x: 0, y: 0 }, 'horizontal');
    board.placeShip(3, { x: 0, y: 1 }, 'horizontal');
    board.placeShip(3, { x: 0, y: 2 }, 'horizontal');
    expect(board.ships).toHaveLength(3);
  });

  test('clear() removes all ships, hits, and misses', () => {
    board.placeShip(3, { x: 0, y: 0 }, 'horizontal');
    board.receiveAttack({ x: 0, y: 0 });
    board.receiveAttack({ x: 5, y: 5 });
    board.clear();
    expect(board.ships).toHaveLength(0);
    expect(board.getMissedAttacks()).toHaveLength(0);
    expect(board.allSunk()).toBe(false);
    // Can place ships again in cleared area
    expect(() => board.placeShip(3, { x: 0, y: 0 }, 'horizontal')).not.toThrow();
  });

  test('ships getter returns a copy, not the internal array', () => {
    board.placeShip(2, { x: 0, y: 0 }, 'horizontal');
    const shipsCopy = board.ships;
    shipsCopy.push('fake');
    expect(board.ships).toHaveLength(1);
  });

  test('allSunk returns false on empty board', () => {
    expect(board.allSunk()).toBe(false);
  });

  test('receiveAttack throws on out-of-bounds coordinates', () => {
    expect(() => board.receiveAttack({ x: -1, y: 0 })).toThrow('out of bounds');
    expect(() => board.receiveAttack({ x: 0, y: 10 })).toThrow('out of bounds');
  });

  test('getBoard returns 100 cells with correct statuses', () => {
    board.placeShip(2, { x: 0, y: 0 }, 'horizontal');
    board.receiveAttack({ x: 0, y: 0 });
    board.receiveAttack({ x: 5, y: 5 });
    const cells = board.getBoard();
    expect(cells).toHaveLength(100);
    expect(cells.find((c) => c.x === 0 && c.y === 0).status).toBe('hit');
    expect(cells.find((c) => c.x === 1 && c.y === 0).status).toBe('ship');
    expect(cells.find((c) => c.x === 5 && c.y === 5).status).toBe('miss');
    expect(cells.find((c) => c.x === 9 && c.y === 9).status).toBe('empty');
  });
});
