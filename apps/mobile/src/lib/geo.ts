/** Geographic helpers ported from the validated prototype (SPEC §4). */

export type LatLon = readonly [lat: number, lon: number];

export type Side = 'direita' | 'esquerda' | 'frente' | 'atras';

export interface RelativePosition {
  /** Metres ahead of the car (negative = behind). */
  fwd: number;
  /** Metres to the side (positive = right, negative = left). */
  lat: number;
}

const EARTH_RADIUS_M = 6371000;
const METERS_PER_DEG_LON = 111320;
const METERS_PER_DEG_LAT = 110540;

const rad = (d: number): number => (d * Math.PI) / 180;
const deg = (r: number): number => (r * 180) / Math.PI;

/** Haversine distance in metres. */
export function dist(a: LatLon, b: LatLon): number {
  const dLat = rad(b[0] - a[0]);
  const dLon = rad(b[1] - a[1]);
  const x =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(x));
}

/** Initial bearing from a to b, in degrees clockwise from north [0, 360). */
export function bearing(a: LatLon, b: LatLon): number {
  const y = Math.sin(rad(b[1] - a[1])) * Math.cos(rad(b[0]));
  const x =
    Math.cos(rad(a[0])) * Math.sin(rad(b[0])) -
    Math.sin(rad(a[0])) * Math.cos(rad(b[0])) * Math.cos(rad(b[1] - a[1]));
  return (deg(Math.atan2(y, x)) + 360) % 360;
}

/** Position of `place` relative to a car at `car` heading `headingDeg`. */
export function relative(car: LatLon, headingDeg: number, place: LatLon): RelativePosition {
  const dx = (place[1] - car[1]) * Math.cos(rad(car[0])) * METERS_PER_DEG_LON;
  const dy = (place[0] - car[0]) * METERS_PER_DEG_LAT;
  const s = Math.sin(rad(headingDeg));
  const c = Math.cos(rad(headingDeg));
  return { fwd: dx * s + dy * c, lat: dx * c - dy * s };
}

/** Which side of the car a relative position falls on (SPEC §4). */
export function sideOf(rel: RelativePosition): Side {
  if (rel.fwd < -40 && Math.abs(rel.lat) < Math.abs(rel.fwd)) return 'atras';
  if (rel.lat > 30) return 'direita';
  if (rel.lat < -30) return 'esquerda';
  return 'frente';
}

/** "480 m" below 950 m, otherwise "1,2 km" (pt-BR decimal comma). */
export function fmtDist(meters: number): string {
  return meters < 950
    ? `${Math.round(meters / 10) * 10} m`
    : `${(meters / 1000).toFixed(1).replace('.', ',')} km`;
}
