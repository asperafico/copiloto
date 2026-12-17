import { isDrivingSpeed, reduceFix } from './locationStore';

const start = { heading: 0, speed: 0, anchor: null };

describe('reduceFix', () => {
  it('keeps heading until the device has moved 8 m, then derives it', () => {
    const a = reduceFix(start, { position: [34, -118], heading: null, speed: null, timestamp: 0 });
    expect(a.heading).toBe(0);
    const b = reduceFix(a, {
      position: [34, -117.999],
      heading: null,
      speed: null,
      timestamp: 10_000,
    });
    expect(b.heading).toBeCloseTo(90, 0);
    expect(b.speed).toBeCloseTo(9.2, 0);
  });

  it('prefers the GPS heading and speed when valid', () => {
    const a = reduceFix(start, { position: [34, -118], heading: null, speed: null, timestamp: 0 });
    const b = reduceFix(a, { position: [34.001, -118], heading: 10, speed: 14, timestamp: 5000 });
    expect(b.heading).toBe(10);
    expect(b.speed).toBe(14);
  });

  it('ignores the -1 "invalid" values some devices report', () => {
    const a = reduceFix(start, { position: [34, -118], heading: -1, speed: -1, timestamp: 0 });
    expect(a.speed).toBe(0);
  });
});

describe('isDrivingSpeed', () => {
  it('uses the 10 km/h threshold', () => {
    expect(isDrivingSpeed(2.7)).toBe(false);
    expect(isDrivingSpeed(2.8)).toBe(true);
  });
});
