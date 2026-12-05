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

export const PRACTICE_PROBLEM = {
  array: [3, 8, 12, 17, 23, 31, 38, 42, 56],
  target: 31,
  arrayDisplay: "[3, 8, 12, 17, 23, 31, 38, 42, 56]",
};

export const REFERENCE_ANSWER = {
  iterations: [
    { iteration: 1, low: 0, high: 8, mid: 4, array_mid: 23, decision: "31 > 23 → set low = 5" },
    { iteration: 2, low: 5, high: 8, mid: 6, array_mid: 38, decision: "31 < 38 → set high = 5" },
    { iteration: 3, low: 5, high: 5, mid: 5, array_mid: 31, decision: "31 = 31 → Target found!" },
  ],
  final_index: 5,
  middle_elements_inspected: 3,
  found: true,
};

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
