import GameController from '../src/modules/gameController';

const placeFullFleet = (game, player) => {
  game.placeShip(5, { x: 0, y: 0 }, 'horizontal', player);
  game.placeShip(4, { x: 0, y: 1 }, 'horizontal', player);
  game.placeShip(3, { x: 0, y: 2 }, 'horizontal', player);
  game.placeShip(3, { x: 0, y: 3 }, 'horizontal', player);
  game.placeShip(2, { x: 0, y: 4 }, 'horizontal', player);
};

describe('GameController', () => {
  let game;

  beforeEach(() => {
    game = GameController();
  });

  test('startGame creates two players', () => {
    game.startGame('Alice');
    const state = game.getState();
    expect(state.player1.name).toBe('Alice');
    expect(state.player2.name).toBe('Computer');
  });

  test('randomizeShips places all 5 ships', () => {
    game.startGame('Alice');
    const state = game.getState();
    // Computer ships already randomized by startGame
    expect(state.player2.gameboard.ships).toHaveLength(5);
  });

  test('playTurn returns hit/miss results for both sides', () => {
    game.startGame('Alice');
    placeFullFleet(game);
    game.beginPlaying();

    const result = game.playTurn({ x: 0, y: 0 });
    expect(result.humanAttack).toBeDefined();
    expect(result.humanAttack.result).toMatch(/hit|miss/);
    expect(result.computerAttack).toBeDefined();
    expect(result.computerAttack.result).toMatch(/hit|miss/);
  });

  test('playTurn detects game over', () => {
    game.startGame('Alice');
    placeFullFleet(game);
    game.beginPlaying();

    // Attack every cell on the computer board to guarantee sinking all ships
    let gameOver = false;
    for (let y = 0; y < 10 && !gameOver; y++) {
      for (let x = 0; x < 10 && !gameOver; x++) {
        const result = game.playTurn({ x, y });
        if (result.gameOver) {
          gameOver = true;
          expect(result.winner).toBeDefined();
        }
      }
    }
    expect(gameOver).toBe(true);
  });

  test('rejects attacks during setup phase', () => {
    game.startGame('Alice');
    expect(() => game.playTurn({ x: 0, y: 0 })).toThrow('not in playing');
  });

  test('rejects attacks after game over', () => {
    game.startGame('Alice');
    placeFullFleet(game);
    game.beginPlaying();

    // Force game over
    for (let y = 0; y < 10; y++) {
      for (let x = 0; x < 10; x++) {
        const state = game.getState();
        if (state.phase === 'gameOver') break;
        try {
          game.playTurn({ x, y });
        } catch {
          // might hit 'already attacked' — that's fine
        }
      }
    }

    expect(game.getState().phase).toBe('gameOver');
    expect(() => game.playTurn({ x: 0, y: 0 })).toThrow('not in playing');
  });

  test('rejects already-attacked cells gracefully', () => {
    game.startGame('Alice');
    placeFullFleet(game);
    game.beginPlaying();

    game.playTurn({ x: 0, y: 0 });
    const result = game.playTurn({ x: 0, y: 0 });
    expect(result.humanAttack.result).toBe('already attacked');
  });

  test('isSetupComplete returns false before all ships placed', () => {
    game.startGame('Alice');
    game.placeShip(5, { x: 0, y: 0 }, 'horizontal');
    expect(game.isSetupComplete()).toBe(false);
  });

  test('isSetupComplete returns true after all 5 ships placed', () => {
    game.startGame('Alice');
    placeFullFleet(game);
    expect(game.isSetupComplete()).toBe(true);
  });

  test('rejects ship placement during playing phase', () => {
    game.startGame('Alice');
    placeFullFleet(game);
    game.beginPlaying();
    expect(() => game.placeShip(2, { x: 5, y: 5 }, 'horizontal')).toThrow('Not in setup phase');
  });
});

describe('GameController — 2-player mode', () => {
  let game;

  beforeEach(() => {
    game = GameController();
  });

  test('startGame with two names creates vs-player mode', () => {
    game.startGame('Alice', 'Bob');
    const state = game.getState();
    expect(state.mode).toBe('vs-player');
    expect(state.player1.name).toBe('Alice');
    expect(state.player2.name).toBe('Bob');
    expect(state.player1.isComputer).toBe(false);
    expect(state.player2.isComputer).toBe(false);
  });

  test('playTurn returns attackResult (not humanAttack/computerAttack)', () => {
    game.startGame('Alice', 'Bob');
    placeFullFleet(game, game.getState().player1);
    placeFullFleet(game, game.getState().player2);
    game.beginPlaying();

    const result = game.playTurn({ x: 9, y: 9 });
    expect(result.attackResult).toBeDefined();
    expect(result.humanAttack).toBeUndefined();
    expect(result.computerAttack).toBeUndefined();
  });

  test('turns alternate between players', () => {
    game.startGame('Alice', 'Bob');
    placeFullFleet(game, game.getState().player1);
    placeFullFleet(game, game.getState().player2);
    game.beginPlaying();

    expect(game.getState().currentTurn.name).toBe('Alice');
    game.playTurn({ x: 9, y: 9 });
    expect(game.getState().currentTurn.name).toBe('Bob');
    game.playTurn({ x: 9, y: 9 });
    expect(game.getState().currentTurn.name).toBe('Alice');
  });

  test('detects game over in 2-player mode', () => {
    game.startGame('Alice', 'Bob');
    placeFullFleet(game, game.getState().player1);
    placeFullFleet(game, game.getState().player2);
    game.beginPlaying();

    // Alice attacks all of Bob's ships (placed at rows 0-4, cols 0-4)
    let gameOver = false;
    for (let y = 0; y < 5 && !gameOver; y++) {
      for (let x = 0; x < 5 && !gameOver; x++) {
        const result = game.playTurn({ x, y }); // Alice attacks
        if (result.gameOver) {
          gameOver = true;
          expect(result.winner.name).toBe('Alice');
          break;
        }
        // Bob attacks somewhere irrelevant
        game.playTurn({ x: 9, y: 9 - y });
      }
    }
    expect(gameOver).toBe(true);
  });
});
