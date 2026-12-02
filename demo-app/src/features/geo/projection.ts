/** Lambert azimuthal equal-area projection used by the country-selection map (same as scripts/geo/build-countries.mjs). */
const LON0 = 12, LAT0 = 52, SCALE = 1000;
const rad = Math.PI / 180;
export function project(lon: number, lat: number): [number, number] {
  const l = (lon - LON0) * rad, p = lat * rad, p0 = LAT0 * rad;
  const k = Math.sqrt(2 / (1 + Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l)));
  return [k * Math.cos(p) * Math.sin(l) * SCALE, -k * (Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l)) * SCALE];
}
