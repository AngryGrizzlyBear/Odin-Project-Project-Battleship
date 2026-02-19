const BOARD_SIZE = 10;

const toKey = ({ x, y }) => `${x},${y}`;

const fromKey = (key) => {
  const [x, y] = key.split(',').map(Number);
  return { x, y };
};

const isInBounds = ({ x, y }) =>
  x >= 0 && x < BOARD_SIZE && y >= 0 && y < BOARD_SIZE;

export { toKey, fromKey, isInBounds, BOARD_SIZE };
