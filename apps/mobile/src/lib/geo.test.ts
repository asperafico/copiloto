import { bearing, dist, fmtDist, relative, sideOf, type LatLon } from './geo';

// Driving east along Wilshire Blvd (prototype demo route, segment 18 -> 19).
const WILSHIRE_A: LatLon = [34.0627, -118.37];
const WILSHIRE_B: LatLon = [34.0625, -118.3613];

describe('dist', () => {
  it('is zero for the same point', () => {
    expect(dist(WILSHIRE_A, WILSHIRE_A)).toBe(0);
  });

  it('measures one degree of latitude as ~111 km', () => {
    expect(dist([0, 0], [1, 0])).toBeCloseTo(111195, -2);
  });
});

describe('bearing', () => {
  it('points north, east, south and west', () => {
    expect(bearing([0, 0], [1, 0])).toBeCloseTo(0);
    expect(bearing([0, 0], [0, 1])).toBeCloseTo(90);
    expect(bearing([0, 0], [-1, 0])).toBeCloseTo(180);
    expect(bearing([0, 0], [0, -1])).toBeCloseTo(270);
  });
});

describe('relative', () => {
  const car: LatLon = [34, -118];

  it('puts a point due north ahead when heading north', () => {
    const rel = relative(car, 0, [34.001, -118]);
    expect(rel.fwd).toBeCloseTo(110.54, 1);
    expect(rel.lat).toBeCloseTo(0, 5);
  });

  it('puts a point due east on the right when heading north', () => {
    expect(relative(car, 0, [34, -117.999]).lat).toBeGreaterThan(30);
  });

  it('puts the same eastern point on the left when heading south', () => {
    expect(relative(car, 180, [34, -117.999]).lat).toBeLessThan(-30);
  });
});

describe('sideOf', () => {
  it('uses the 30 m lateral threshold', () => {
    expect(sideOf({ fwd: 50, lat: 31 })).toBe('direita');
    expect(sideOf({ fwd: 50, lat: -31 })).toBe('esquerda');
    expect(sideOf({ fwd: 50, lat: 30 })).toBe('frente');
    expect(sideOf({ fwd: 50, lat: -30 })).toBe('frente');
  });

  it('reports behind only when further back than sideways', () => {
    expect(sideOf({ fwd: -60, lat: 20 })).toBe('atras');
    expect(sideOf({ fwd: -60, lat: 80 })).toBe('direita');
    expect(sideOf({ fwd: -40, lat: 0 })).toBe('frente');
  });

  it('matches the demo: Petersen on the right, LACMA on the left of Wilshire eastbound', () => {
    const heading = bearing(WILSHIRE_A, WILSHIRE_B);
    const car: LatLon = [34.0626, -118.3625];
    expect(sideOf(relative(car, heading, [34.0622, -118.3613]))).toBe('direita');
    expect(sideOf(relative(car, heading, [34.0639, -118.359]))).toBe('esquerda');
  });
});

describe('fmtDist', () => {
  it('rounds to 10 m below 950 m', () => {
    expect(fmtDist(484)).toBe('480 m');
    expect(fmtDist(949)).toBe('950 m');
  });

  it('switches to km with a decimal comma', () => {
    expect(fmtDist(1000)).toBe('1,0 km');
    expect(fmtDist(1234)).toBe('1,2 km');
  });
});
