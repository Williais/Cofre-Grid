import { DepositCell, GoalMode } from '../types/goal';

const BASE_VALUES = [
  1, 2, 3, 5, 7, 10, 12, 15, 17, 20, 25, 30, 35, 40, 45, 50, 60, 70, 75, 80, 90, 100, 120, 150, 200, 250, 300, 500,
];

function shuffleArray(items: number[]): number[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function generateCells(
  targetAmount: number,
  mode: GoalMode,
  minVal: number,
  maxVal: number,
  fixedVal: number
): DepositCell[] {
  const amounts: number[] = [];
  const cleanTarget = Math.max(1, Math.floor(targetAmount));

  if (mode === 'fixed') {
    const step = Math.max(1, Math.floor(fixedVal));
    const fullCount = Math.floor(cleanTarget / step);
    const remainder = cleanTarget % step;

    for (let i = 0; i < fullCount; i++) {
      amounts.push(step);
    }
    if (remainder > 0) {
      amounts.push(remainder);
    }
  } else {
    const safeMin = Math.max(1, Math.floor(minVal));
    const safeMax = Math.max(safeMin, Math.floor(maxVal));

    const palette = BASE_VALUES.filter((v) => v >= safeMin && v <= safeMax);
    if (!palette.includes(safeMin)) palette.unshift(safeMin);
    if (!palette.includes(safeMax)) palette.push(safeMax);

    let remaining = cleanTarget;

    while (remaining > 0) {
      if (remaining <= safeMax) {
        amounts.push(remaining);
        remaining = 0;
        break;
      }

      const validChoices = palette.filter((v) => v <= remaining);
      const randomIndex = Math.floor(Math.random() * validChoices.length);
      const chosen = validChoices[randomIndex];

      amounts.push(chosen);
      remaining -= chosen;
    }
  }

  const finalValues = mode === 'variable' ? shuffleArray(amounts) : amounts;

  return finalValues.map((value, index) => ({
    id: `${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
    value,
    completed: false,
    completedAt: null,
  }));
}
