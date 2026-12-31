export type Easing = (t: number) => number;

const clamp = (t: number): number => Math.min(1, Math.max(0, t));

export const linear: Easing = (t) => clamp(t);
export const easeInQuad: Easing = (t) => {
  const x = clamp(t);
  return x * x;
};
export const easeOutQuad: Easing = (t) => {
  const x = clamp(t);
  return 1 - (1 - x) * (1 - x);
};
export const easeInOutCubic: Easing = (t) => {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
};
export const easeOutBack: Easing = (t) => {
  const x = clamp(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2;
};
export const easeOutElastic: Easing = (t) => {
  const x = clamp(t);
  if (x === 0 || x === 1) return x;
  return 2 ** (-10 * x) * Math.sin((x * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
};
