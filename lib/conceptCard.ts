import { BinarySearchProblem, IterationRow } from "./types";

// The Binary Search Concept Card — single source of truth for the AI
// All AI responses must be grounded exclusively in this content.

export const CONCEPT_CARD = `
## Binary Search — Concept Card

### What is Binary Search?
Binary Search is an efficient searching algorithm used to find an element in a sorted collection.
Instead of checking every element one by one, it repeatedly divides the search range into two halves.

### How does it work?
For an array sorted in ascending order:
1. Initialise low to the first index (0) and high to the last index (array.length - 1).
2. Calculate the middle index: mid = floor((low + high) / 2)
3. Compare the middle element with the target:
   - If array[mid] === target → element found, return mid.
   - If array[mid] < target → search the right half: set low = mid + 1.
   - If array[mid] > target → search the left half: set high = mid - 1.
4. Repeat while low <= high.
5. If low > high, the target is not present — return -1.

### Important points
- The input array MUST be sorted in ascending order.
- Array indexing starts from zero.
- Each iteration eliminates approximately half of the remaining search range.
- Time complexity: O(log n).
- Auxiliary space for the iterative approach: O(1).
- All array elements are distinct.
`;

export const PROBLEM_BANK: BinarySearchProblem[] = [
  {
    id: "classic-31",
    title: "Classic Mid-Right Search",
    difficulty: "Standard",
    array: [3, 8, 12, 17, 23, 31, 38, 42, 56],
    target: 31,
  },
  {
    id: "left-half-14",
    title: "Left-Half Narrowing",
    difficulty: "Standard",
    array: [2, 7, 14, 21, 29, 35, 44, 52, 68],
    target: 14,
  },
  {
    id: "edge-first-5",
    title: "First Element Boundary",
    difficulty: "Edge Case",
    array: [5, 11, 19, 24, 33, 41, 49, 60],
    target: 5,
  },
  {
    id: "edge-last-92",
    title: "Last Element Boundary",
    difficulty: "Edge Case",
    array: [10, 18, 27, 36, 45, 58, 71, 84, 92],
    target: 92,
  },
  {
    id: "absent-25",
    title: "Missing Target (-1)",
    difficulty: "Target Absent",
    array: [4, 9, 15, 22, 28, 37, 46, 55, 63],
    target: 25,
  },
];

const solutionCache = new Map<
  string,
  {
    iterations: IterationRow[];
    final_index: number;
    middle_elements_inspected: number;
    found: boolean;
  }
>();

export function solveBinarySearch(array: number[], target: number): {
  iterations: IterationRow[];
  final_index: number;
  middle_elements_inspected: number;
  found: boolean;
} {
  const cacheKey = `${array.join(",")}:${target}`;
  const cached = solutionCache.get(cacheKey);
  if (cached) return cached;

  const iterations: IterationRow[] = [];
  let low = 0;
  let high = array.length - 1;
  let iter = 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const val = array[mid];
    if (val === target) {
      iterations.push({
        iteration: iter,
        low,
        high,
        mid,
        array_mid: val,
        decision: `${target} = ${val} → Target found!`,
      });
      const result = {
        iterations,
        final_index: mid,
        middle_elements_inspected: iterations.length,
        found: true,
      };
      if (solutionCache.size < 200) solutionCache.set(cacheKey, result);
      return result;
    } else if (val < target) {
      iterations.push({
        iteration: iter,
        low,
        high,
        mid,
        array_mid: val,
        decision: `${target} > ${val} → set low = ${mid + 1}`,
      });
      low = mid + 1;
    } else {
      iterations.push({
        iteration: iter,
        low,
        high,
        mid,
        array_mid: val,
        decision: `${target} < ${val} → set high = ${mid - 1}`,
      });
      high = mid - 1;
    }
    iter++;
  }

  const result = {
    iterations,
    final_index: -1,
    middle_elements_inspected: iterations.length,
    found: false,
  };
  if (solutionCache.size < 200) solutionCache.set(cacheKey, result);
  return result;
}

export function generateRandomProblem(): BinarySearchProblem {
  const length = 7 + Math.floor(Math.random() * 4); // 7 to 10 elements
  const array: number[] = [];
  let current = 2 + Math.floor(Math.random() * 7);
  for (let i = 0; i < length; i++) {
    array.push(current);
    current += 4 + Math.floor(Math.random() * 9);
  }

  const shouldExist = Math.random() > 0.25;
  let target: number;
  let difficulty: BinarySearchProblem["difficulty"] = "Standard";

  if (shouldExist) {
    const idx = Math.floor(Math.random() * length);
    target = array[idx];
    if (idx === 0 || idx === length - 1) difficulty = "Edge Case";
  } else {
    // Pick a value guaranteed not to be in the array
    const midIdx = Math.floor(length / 2);
    target = array[midIdx] + 1;
    if (array.includes(target)) target = array[length - 1] + 5;
    difficulty = "Target Absent";
  }

  return {
    id: `custom-${Date.now()}`,
    title: shouldExist ? `Generated Challenge (${length} items)` : "Generated Missing Target",
    difficulty,
    array,
    target,
  };
}

// Default exports preserved for backward compatibility and unit tests
export const PRACTICE_PROBLEM = {
  array: PROBLEM_BANK[0].array,
  target: PROBLEM_BANK[0].target,
  arrayDisplay: `[${PROBLEM_BANK[0].array.join(", ")}]`,
};

export const REFERENCE_ANSWER = solveBinarySearch(
  PROBLEM_BANK[0].array,
  PROBLEM_BANK[0].target
);

export const EVALUATION_CHECKPOINTS = `
A COMPLETE correct answer must include ALL of the following:
1. Initial values: low = 0, high = 8
2. Iteration 1: mid = 4, array[4] = 23, 31 > 23 so low = 5
3. Iteration 2: mid = 6, array[6] = 38, 31 < 38 so high = 5
4. Iteration 3: mid = 5, array[5] = 31, target found at index 5
5. Total middle elements inspected: 3
6. Final index: 5

A PARTIAL answer might have the first mid correct but skip subsequent iterations, 
or state the final index without showing all updates to low/high, or miss the iteration count.

An INCORRECT answer describes checking elements one by one (linear search), 
or uses wrong mid formula, or gives wrong final index.
`;

export const HINT_PROGRESSION = {
  hint1: `Guide the learner to find the FIRST mid index only.
    Help them apply: mid = floor((low + high) / 2) with low=0, high=8.
    Ask them what array[mid] is, and how it compares to the target 31.
    Do NOT tell them what low or high become after this step.
    Do NOT reveal mid = 4 directly — ask them to calculate it.`,

  hint2: `The learner now knows mid=4, array[4]=23, and 31 > 23 so low becomes 5.
    Help them apply the NEXT iteration only: with low=5, high=8.
    Ask them to calculate the new mid and compare with target.
    Do NOT reveal the final answer (index 5).
    Do NOT tell them how many total iterations remain.`,
};
