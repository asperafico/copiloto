import { bearing, dist, type LatLon } from '@/lib/geo';

export interface SimRoute {
  points: readonly LatLon[];
  /** Cumulative metres from the start for each point. */
  cumulative: readonly number[];
  /** Street names as [index of the first point on that street, name]. */
  streets: readonly (readonly [number, string])[];
  total: number;
}

export function makeRoute(
  points: readonly LatLon[],
  streets: readonly (readonly [number, string])[] = [[0, '']],
): SimRoute {
  const cumulative = [0];
  for (let i = 1; i < points.length; i++) {
    cumulative.push((cumulative[i - 1] ?? 0) + dist(points[i - 1]!, points[i]!));
  }
  return { points, cumulative, streets, total: cumulative[cumulative.length - 1] ?? 0 };
}

export function streetAt(route: SimRoute, segment: number): string {
  let street = '';
  for (const [from, name] of route.streets) if (segment >= from) street = name;
  return street;
}

export interface RoutePoint {
  position: LatLon;
  heading: number;
  street: string;
}

/** Position, heading and street after travelling `metres` along the route. */
export function pointAt(route: SimRoute, metres: number): RoutePoint {
  const { points, cumulative } = route;
  let i = 1;
  while (i < cumulative.length - 1 && (cumulative[i] ?? 0) < metres) i++;
  const a = points[i - 1]!;
  const b = points[i]!;
  const start = cumulative[i - 1] ?? 0;
  const length = (cumulative[i] ?? 0) - start || 1;
  const t = Math.min(1, Math.max(0, (metres - start) / length));
  return {
    position: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
    heading: bearing(a, b),
    street: streetAt(route, i - 1),
  };
}
