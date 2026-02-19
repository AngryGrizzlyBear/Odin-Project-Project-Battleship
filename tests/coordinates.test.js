import { toKey, fromKey, isInBounds, BOARD_SIZE } from '../src/helpers/coordinates';

describe('Coordinate helpers', () => {
  test('BOARD_SIZE is 10', () => {
    expect(BOARD_SIZE).toBe(10);
  });

  test('toKey serializes {x, y} to "x,y" string', () => {
    expect(toKey({ x: 0, y: 0 })).toBe('0,0');
    expect(toKey({ x: 3, y: 7 })).toBe('3,7');
    expect(toKey({ x: 9, y: 9 })).toBe('9,9');
  });

  test('fromKey deserializes "x,y" string to {x, y}', () => {
    expect(fromKey('0,0')).toEqual({ x: 0, y: 0 });
    expect(fromKey('3,7')).toEqual({ x: 3, y: 7 });
    expect(fromKey('9,9')).toEqual({ x: 9, y: 9 });
  });

  test('toKey and fromKey are inverses', () => {
    for (let x = 0; x < 10; x++) {
      for (let y = 0; y < 10; y++) {
        expect(fromKey(toKey({ x, y }))).toEqual({ x, y });
      }
    }
  });

  test('isInBounds returns true for all four corners', () => {
    expect(isInBounds({ x: 0, y: 0 })).toBe(true);
    expect(isInBounds({ x: 9, y: 0 })).toBe(true);
    expect(isInBounds({ x: 0, y: 9 })).toBe(true);
    expect(isInBounds({ x: 9, y: 9 })).toBe(true);
  });

  test('isInBounds returns false for out-of-bounds coordinates', () => {
    expect(isInBounds({ x: -1, y: 0 })).toBe(false);
    expect(isInBounds({ x: 10, y: 0 })).toBe(false);
    expect(isInBounds({ x: 0, y: -1 })).toBe(false);
    expect(isInBounds({ x: 0, y: 10 })).toBe(false);
  });
});
