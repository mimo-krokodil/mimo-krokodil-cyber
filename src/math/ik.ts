export interface Vec2 {
  x: number;
  y: number;
}

export interface IKResult {
  joint: Vec2;
  end: Vec2;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Analytic 2-bone Inverse Kinematics solver.
 * Computes the intermediate joint (knee/elbow) and clamped end effector
 * given root, target, bone lengths, and bend direction (+1 or -1).
 */
export function solveTwoBoneIK(
  root: Vec2,
  target: Vec2,
  len1: number,
  len2: number,
  bendDirection: 1 | -1 = 1
): IKResult {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const rawDist = Math.hypot(dx, dy);

  const minReach = Math.abs(len1 - len2) + 0.001;
  const maxReach = len1 + len2 - 0.001;
  const dist = clamp(rawDist, minReach, maxReach);

  const baseAngle = rawDist > 1e-6 ? Math.atan2(dy, dx) : Math.PI / 2;

  const cosAngle1 = clamp(
    (len1 * len1 + dist * dist - len2 * len2) / (2 * len1 * dist),
    -1,
    1
  );
  const angle1 = baseAngle + bendDirection * Math.acos(cosAngle1);

  const joint: Vec2 = {
    x: root.x + Math.cos(angle1) * len1,
    y: root.y + Math.sin(angle1) * len1,
  };

  const end: Vec2 = {
    x: root.x + Math.cos(baseAngle) * dist,
    y: root.y + Math.sin(baseAngle) * dist,
  };

  return { joint, end };
}

/**
 * Computes a foot target position for a cyclic walking gait.
 * Returns both the world-relative foot position and whether the foot just planted.
 */
export function sampleGaitFoot(
  hip: Vec2,
  groundY: number,
  phase: number,
  strideLength: number,
  stepHeight: number
): { target: Vec2; stanceRatio: number; isAirborne: boolean } {
  const norm = ((phase % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const progress = norm / (Math.PI * 2); // [0, 1)

  // Stance phase: [0, 0.55), Swing phase: [0.55, 1.0)
  const stanceSplit = 0.55;
  if (progress < stanceSplit) {
    const t = progress / stanceSplit;
    const offsetX = lerp(strideLength * 0.5, -strideLength * 0.5, t);
    return {
      target: { x: hip.x + offsetX, y: groundY },
      stanceRatio: t,
      isAirborne: false,
    };
  }

  const t = (progress - stanceSplit) / (1 - stanceSplit);
  const smoothX = lerp(-strideLength * 0.5, strideLength * 0.5, t);
  const lift = Math.sin(t * Math.PI) * stepHeight;
  return {
    target: { x: hip.x + smoothX, y: groundY - lift },
    stanceRatio: 0,
    isAirborne: true,
  };
}
