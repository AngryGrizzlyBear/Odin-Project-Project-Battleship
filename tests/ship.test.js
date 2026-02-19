import Ship from '../src/factories/ship';

describe('Ship factory', () => {
  test('creates ship with correct length', () => {
    const ship = Ship(3);
    expect(ship.length).toBe(3);
  });

  test('hit() advances toward sinking', () => {
    const ship = Ship(2);
    expect(ship.isSunk()).toBe(false);
    ship.hit();
    expect(ship.isSunk()).toBe(false);
    ship.hit();
    expect(ship.isSunk()).toBe(true);
  });

  test('isSunk() returns false when hits < length', () => {
    const ship = Ship(3);
    ship.hit();
    expect(ship.isSunk()).toBe(false);
  });

  test('isSunk() returns true when hits === length', () => {
    const ship = Ship(3);
    ship.hit();
    ship.hit();
    ship.hit();
    expect(ship.isSunk()).toBe(true);
  });

  test('length-1 ship sinks after one hit', () => {
    const ship = Ship(1);
    expect(ship.isSunk()).toBe(false);
    ship.hit();
    expect(ship.isSunk()).toBe(true);
  });

  test('isSunk() remains true after being hit more times than length', () => {
    const ship = Ship(2);
    ship.hit();
    ship.hit();
    ship.hit();
    expect(ship.isSunk()).toBe(true);
  });

  test('throws on invalid length', () => {
    expect(() => Ship(0)).toThrow('Invalid ship length');
    expect(() => Ship(-1)).toThrow('Invalid ship length');
    expect(() => Ship(1.5)).toThrow('Invalid ship length');
  });
});
