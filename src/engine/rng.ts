/**
 * Generador pseudoaleatorio en [0, 1).
 */
export type Rng = () => number;

/**
 * RNG por defecto basado en Math.random().
 */
export const defaultRng: Rng = () => Math.random();

/**
 * RNG determinista (mulberry32) para pruebas unitarias y convergencia reproducible.
 */
export function createSeededRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Lanza un dado d6 (entero uniforme en 1..6).
 */
export function rollD6(rng: Rng): number {
  return Math.floor(rng() * 6) + 1;
}

