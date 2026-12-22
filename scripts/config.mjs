// Emprise et repère. x = est, y = altitude, z = sud (repère Three.js), en mètres, origine à la cathédrale.
export const ORIGIN = { lon: 6.1757, lat: 49.1201, E: 931771.98, N: 6895805.07 };
export const ZONE = { minE: -450, maxE: 800, minN: -560, maxN: 315 }; // 1250 x 875 m
export const TILE = 125;
export const COLS = 10, ROWS = 7;
export const MARGIN = 300; // couronne de décor non jouable
export const UA = 'metz3d-data-pipeline/1.0';
export const l93 = (m = 0) => ({
  minE: ORIGIN.E + ZONE.minE - m, maxE: ORIGIN.E + ZONE.maxE + m,
  minN: ORIGIN.N + ZONE.minN - m, maxN: ORIGIN.N + ZONE.maxN + m });
