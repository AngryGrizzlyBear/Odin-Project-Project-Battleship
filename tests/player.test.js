import Player from '../src/factories/player';
import Gameboard from '../src/factories/gameboard';

describe('Player factory', () => {
  test('creates human player with gameboard', () => {
    const player = Player('Alice');
    expect(player.name).toBe('Alice');
    expect(player.isComputer).toBe(false);
    expect(player.gameboard).toBeDefined();
  });

  test('creates computer player', () => {
    const cpu = Player('Computer', true);
    expect(cpu.isComputer).toBe(true);
  });

  test('human can attack enemy board', () => {
    const human = Player('Alice');
    const enemyBoard = Gameboard();
    enemyBoard.placeShip(3, { x: 0, y: 0 }, 'horizontal');

    const { result } = human.attack(enemyBoard, { x: 0, y: 0 });
    expect(result).toBe('hit');
  });

  test('computer makes valid attack', () => {
    const cpu = Player('Computer', true);
    const enemyBoard = Gameboard();
    enemyBoard.placeShip(3, { x: 0, y: 0 }, 'horizontal');

    const { result, coord } = cpu.attack(enemyBoard);
    expect(['hit', 'miss']).toContain(result);
    expect(coord.x).toBeGreaterThanOrEqual(0);
    expect(coord.y).toBeGreaterThanOrEqual(0);
  });

  test('computer never attacks same cell twice', () => {
    const cpu = Player('Computer', true);
    const enemyBoard = Gameboard();
    const attacked = new Set();

    for (let i = 0; i < 100; i++) {
      const { coord } = cpu.attack(enemyBoard);
      const key = `${coord.x},${coord.y}`;
      expect(attacked.has(key)).toBe(false);
      attacked.add(key);
    }
  });

  test('smart AI targets adjacent cells after a hit', () => {
    // Mock Math.random so the first CPU move lands on (5,5)
    // availableMoves has 100 entries (0,0)...(9,9); index 55 = key "5,5"
    const spy = jest.spyOn(Math, 'random').mockReturnValueOnce(55 / 100);

    const cpu = Player('Computer', true);
    const enemyBoard = Gameboard();
    enemyBoard.placeShip(3, { x: 5, y: 5 }, 'horizontal');

    // First attack should hit (5,5)
    const { result, coord: hitCoord } = cpu.attack(enemyBoard);
    expect(result).toBe('hit');
    expect(hitCoord).toEqual({ x: 5, y: 5 });

    spy.mockRestore();

    // After the hit, the next attack must be adjacent (Manhattan distance 1)
    const { coord: nextCoord } = cpu.attack(enemyBoard);
    const dx = Math.abs(nextCoord.x - hitCoord.x);
    const dy = Math.abs(nextCoord.y - hitCoord.y);
    expect(dx + dy).toBe(1);
  });

  test('smart AI reverts to random after sinking a ship area', () => {
    const cpu = Player('Computer', true);
    const enemyBoard = Gameboard();
    // Place a single length-1 ship
    enemyBoard.placeShip(1, { x: 5, y: 5 }, 'horizontal');

    // Attack until we sink it
    let sunk = false;
    for (let i = 0; i < 100 && !sunk; i++) {
      cpu.attack(enemyBoard);
      sunk = enemyBoard.allSunk();
    }

    expect(sunk).toBe(true);
    // After sinking, CPU should still be able to attack without errors
    const { result } = cpu.attack(enemyBoard);
    expect(['miss', 'already attacked']).toContain(result);
  });
});
