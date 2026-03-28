import { Difficulty } from '../store/useGameStore';

export type Shape = number[][];

export const SHAPES: Shape[] = [
  [[1]], // 1x1
  [[1, 1]], // 1x2
  [[1], [1]], // 2x1
  [[1, 1, 1]], // 1x3
  [[1], [1], [1]], // 3x1
  [[1, 1, 1, 1]], // 1x4
  [[1], [1], [1], [1]], // 4x1
  [[1, 1], [1, 1]], // 2x2
  [[1, 1, 1], [1, 1, 1], [1, 1, 1]], // 3x3
  [[1, 1, 1], [1, 0, 0], [1, 0, 0]], // L-shape 3x3
  [[1, 1, 1], [0, 0, 1], [0, 0, 1]], // L-shape 3x3 reversed
  [[1, 0, 0], [1, 0, 0], [1, 1, 1]], // L-shape 3x3 bottom
  [[0, 0, 1], [0, 0, 1], [1, 1, 1]], // L-shape 3x3 bottom reversed
  [[1, 1], [1, 0]], // L-shape 2x2
  [[1, 1], [0, 1]], // L-shape 2x2 reversed
  [[1, 0], [1, 1]], // L-shape 2x2 bottom
  [[0, 1], [1, 1]], // L-shape 2x2 bottom reversed
  [[1, 1, 1], [0, 1, 0]], // T-shape
  [[0, 1, 0], [1, 1, 1]], // T-shape bottom
  [[1, 0], [1, 1], [1, 0]], // T-shape left
  [[0, 1], [1, 1], [0, 1]], // T-shape right
];

// Check if a shape can fit anywhere on the grid
export const canFitAnywhere = (grid: number[][], shape: Shape): boolean => {
  return findValidPlacement(grid, shape) !== null;
};

// Find a valid placement for a shape on the grid
export const findValidPlacement = (grid: number[][], shape: Shape): {r: number, c: number} | null => {
  const rows = grid.length;
  const cols = grid[0].length;
  const shapeRows = shape.length;
  const shapeCols = shape[0].length;

  for (let r = 0; r <= rows - shapeRows; r++) {
    for (let c = 0; c <= cols - shapeCols; c++) {
      let canFit = true;
      for (let sr = 0; sr < shapeRows; sr++) {
        for (let sc = 0; sc < shapeCols; sc++) {
          if (shape[sr][sc] === 1 && grid[r + sr][c + sc] !== 0) {
            canFit = false;
            break;
          }
        }
        if (!canFit) break;
      }
      if (canFit) return { r, c };
    }
  }
  return null;
};

// Generate a shape using 70/30 logic
export const generateShape = (grid: number[][]): Shape => {
  const is70 = Math.random() < 0.7;
  if (is70) {
    const fittingShapes = SHAPES.filter(shape => canFitAnywhere(grid, shape));
    if (fittingShapes.length > 0) {
      return fittingShapes[Math.floor(Math.random() * fittingShapes.length)];
    }
  }
  return SHAPES[Math.floor(Math.random() * SHAPES.length)];
};

export const getObstacleCount = (level: number, difficulty: Difficulty): number => {
  if (level === 1) return 0;
  const multiplier = difficulty === 'easy' ? 1 : difficulty === 'medium' ? 2 : 3;
  return (level - 1) * multiplier;
};

// Generate initial grid for a level
export const generateLevelGrid = (level: number, difficulty: Difficulty = 'medium'): number[][] => {
  const grid = Array(8).fill(0).map(() => Array(8).fill(0));
  // Add obstacles based on level and difficulty
  const numObstacles = getObstacleCount(level, difficulty);
  let placed = 0;
  while (placed < numObstacles) {
    const r = Math.floor(Math.random() * 8);
    const c = Math.floor(Math.random() * 8);
    if (grid[r][c] === 0) {
      grid[r][c] = 2; // 2 represents an obstacle
      placed++;
    }
  }
  return grid;
};

export const getLevelDescription = (level: number, difficulty: Difficulty = 'medium'): string => {
  const obstacles = getObstacleCount(level, difficulty);
  
  if (level === 1) return "A gentle introduction. No obstacles, just pure classic wood block puzzle fun. Get comfortable with the shapes!";
  if (obstacles === 0) return "A smooth ride. No obstacles here, just keep clearing those lines!";
  if (obstacles <= 2) return `Things are heating up. ${obstacles} wooden pegs have been placed on the board. Plan your moves carefully around them.`;
  if (obstacles <= 4) return `The challenge grows. ${obstacles} obstacles block your path. You'll need to think ahead to clear the board.`;
  if (obstacles <= 6) return `Getting crowded! ${obstacles} obstacles are scattered across the grid. Precision is key.`;
  if (obstacles <= 8) return `Expert territory. ${obstacles} obstacles stand between you and victory. Every move counts.`;
  
  return `Master level challenge. ${obstacles} obstacles are on the board. Only the best wood block puzzlers can survive this.`;
};
