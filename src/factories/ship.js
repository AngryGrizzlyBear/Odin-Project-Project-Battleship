const Ship = (length) => {
  if (!Number.isInteger(length) || length < 1) {
    throw new Error(`Invalid ship length: ${length}`);
  }
  let hitCount = 0;

  return {
    get length() {
      return length;
    },
    hit() {
      if (hitCount < length) hitCount += 1;
    },
    isSunk() {
      return hitCount >= length;
    },
  };
};

export default Ship;
