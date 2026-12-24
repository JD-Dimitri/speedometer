export interface Scale { top: number; step: number; n: number }
const TOPS = [0.5, 1, 2, 3, 5, 10, 20, 40, 60, 80, 120, 160, 200, 240, 300, 400, 600, 800, 1200, 1600, 2000, 3000, 4000, 6000, 8000, 12000, 20000, 30000, 60000];
const STEPS = [-1, 0, 1, 2, 3, 4].flatMap((e) => [1, 2, 5].map((m) => m * 10 ** e)).reverse();

/** Échelle ronde de 5 à 12 graduations couvrant la valeur v. */
export function scaleFor(v: number): Scale {
  const top = TOPS.find((x) => x >= v) ?? TOPS.at(-1)!;
  const step = STEPS.find((s) => top / s >= 4.999 && Math.abs(top / s - Math.round(top / s)) < 1e-6) ?? top / 5;
  return { top, step, n: Math.round(top / step) };
}
