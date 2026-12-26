import { describe, expect, it } from 'vitest';
import { sampleGaitFoot, solveTwoBoneIK } from '../src/math/ik';

describe('solveTwoBoneIK', () => {
  it('preserves bone lengths for reachable targets', () => {
    const root = { x: 0, y: 0 };
    const target = { x: 40, y: 30 };
    const len1 = 35;
    const len2 = 35;

    const result = solveTwoBoneIK(root, target, len1, len2, 1);

    const d1 = Math.hypot(result.joint.x - root.x, result.joint.y - root.y);
    const d2 = Math.hypot(result.end.x - result.joint.x, result.end.y - result.joint.y);

    expect(d1).toBeCloseTo(len1, 3);
    expect(d2).toBeCloseTo(len2, 3);
    expect(result.end.x).toBeCloseTo(target.x, 3);
    expect(result.end.y).toBeCloseTo(target.y, 3);
  });

  it('clamps unreachable targets to maximum limb extension', () => {
    const root = { x: 10, y: 10 };
    const target = { x: 500, y: 10 };
    const len1 = 30;
    const len2 = 25;

    const result = solveTwoBoneIK(root, target, len1, len2, -1);
    const reach = Math.hypot(result.end.x - root.x, result.end.y - root.y);

    expect(reach).toBeLessThanOrEqual(len1 + len2);
    expect(reach).toBeGreaterThan(len1 + len2 - 0.1);
  });
});

describe('sampleGaitFoot', () => {
  it('keeps foot planted on ground during stance phase and lifts during swing phase', () => {
    const hip = { x: 100, y: 200 };
    const groundY = 260;

    const stance = sampleGaitFoot(hip, groundY, 0.2, 80, 25);
    expect(stance.isAirborne).toBe(false);
    expect(stance.target.y).toBe(groundY);

    const swing = sampleGaitFoot(hip, groundY, Math.PI * 1.5, 80, 25);
    expect(swing.isAirborne).toBe(true);
    expect(swing.target.y).toBeLessThan(groundY);
  });
});
