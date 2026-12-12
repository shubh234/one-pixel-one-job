// Shared difficulty multipliers: >1 means the CPU / game is tougher.
export const DIFF_MULT = { easy: 0.72, normal: 1, hard: 1.3 };
export const diffMult = (d) => DIFF_MULT[d] ?? 1;
