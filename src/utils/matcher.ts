import { DepositCell } from '../types/goal';

export function findBestBubbleCombination(
  cells: DepositCell[],
  budget: number
): DepositCell[] {
  const target = Math.floor(budget);
  if (target <= 0) return [];

  const candidates = cells
    .filter((c) => !c.completed && c.value <= target)
    .sort((a, b) => b.value - a.value);

  if (candidates.length === 0) return [];

  const exactSingle = candidates.find((c) => c.value === target);
  if (exactSingle) return [exactSingle];

  if (target <= 1000 && candidates.length <= 400) {
    const dp: (number[] | null)[] = Array(target + 1).fill(null);
    dp[0] = [];

    for (let i = 0; i < candidates.length; i++) {
      const val = Math.floor(candidates[i].value);
      if (val <= 0 || val > target) continue;

      for (let s = target; s >= val; s--) {
        const prev = dp[s - val];
        if (prev !== null) {
          const curr = dp[s];
          if (curr === null || prev.length + 1 < curr.length) {
            dp[s] = [...prev, i];
          }
        }
      }
    }

    for (let s = target; s >= 1; s--) {
      if (dp[s] !== null) {
        return dp[s]!.map((idx) => candidates[idx]);
      }
    }
    return [];
  }

  const result: DepositCell[] = [];
  let remaining = target;

  for (const cell of candidates) {
    if (cell.value <= remaining) {
      result.push(cell);
      remaining -= cell.value;
    }
    if (remaining === 0) break;
  }

  return result;
}
