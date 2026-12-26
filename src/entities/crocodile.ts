import { clamp, lerp, sampleGaitFoot, solveTwoBoneIK, type Vec2 } from '../math/ik';

export interface StepImpactEvent {
  x: number;
  y: number;
  intensity: number;
}

export interface CyberCrocodileOptions {
  onStepImpact?: (event: StepImpactEvent) => void;
  onRoarStart?: () => void;
}

interface LegSpec {
  hipOffsetX: number;
  hipOffsetY: number;
  phaseOffset: number;
  bend: 1 | -1;
  isFront: boolean;
  isFar: boolean;
  wasAirborne: boolean;
}

export class CyberCrocodile {
  public x = 0;
  public y = 0;
  public scale = 1;
  public phase = 0;
  public overdrive = false;
  public speed = 175;

  public roarTimer = 0;
  public huntTimer = 0;
  public chompTimer = 0;
  public chargeTimer = 0;
  public jumpOffset = 0;
  public jumpVelocity = 0;
  public eyeTarget: Vec2 = { x: 0, y: 0 };

  private readonly onStepImpact?: (event: StepImpactEvent) => void;
  private readonly onRoarStart?: () => void;

  private readonly legs: LegSpec[] = [
    // Far legs (rendered behind body)
    { hipOffsetX: -72, hipOffsetY: 16, phaseOffset: Math.PI, bend: -1, isFront: false, isFar: true, wasAirborne: false },
    { hipOffsetX: 66, hipOffsetY: 14, phaseOffset: 0, bend: 1, isFront: true, isFar: true, wasAirborne: false },
    // Near legs (rendered in front of body)
    { hipOffsetX: -62, hipOffsetY: 20, phaseOffset: 0, bend: -1, isFront: false, isFar: false, wasAirborne: false },
    { hipOffsetX: 76, hipOffsetY: 18, phaseOffset: Math.PI, bend: 1, isFront: true, isFar: false, wasAirborne: false },
  ];

  constructor(options: CyberCrocodileOptions = {}) {
    this.onStepImpact = options.onStepImpact;
    this.onRoarStart = options.onRoarStart;
  }

  public triggerRoar(): void {
    this.roarTimer = 1.05;
    if (this.jumpOffset <= 2) {
      this.jumpVelocity = 260;
    }
    this.onRoarStart?.();
  }

  public triggerStomp(): void {
    if (this.jumpOffset <= 2) {
      this.jumpVelocity = 340;
    }
  }

  public triggerHuntJump(targetY: number, groundY: number): void {
    if (this.jumpOffset > 6) return;
    const baseMouthY = groundY - 70 * this.scale;
    const neededHeight = clamp(baseMouthY - targetY + 12 * this.scale, 80, 260);
    // v = sqrt(2 * g * h) where g = 1150
    this.jumpVelocity = Math.sqrt(2 * 1150 * neededHeight);
    this.huntTimer = 0.65;
  }

  public triggerChomp(): void {
    this.huntTimer = 0;
    this.chompTimer = 0.28;
    this.chargeTimer = 1.4;
  }

  public getMouthPosition(): Vec2 {
    return {
      x: this.x + 178 * this.scale,
      y: this.y - 4 * this.scale,
    };
  }

  public update(dt: number, centerX: number, groundY: number): void {
    const targetSpeed = this.overdrive ? 360 : 175;
    this.speed = lerp(this.speed, targetSpeed, clamp(dt * 5, 0, 1));

    const cycleRate = this.overdrive ? 7.6 : 4.1;
    this.phase += dt * cycleRate;

    if (this.roarTimer > 0) {
      this.roarTimer = Math.max(0, this.roarTimer - dt);
    }
    if (this.huntTimer > 0) {
      this.huntTimer = Math.max(0, this.huntTimer - dt);
    }
    if (this.chompTimer > 0) {
      this.chompTimer = Math.max(0, this.chompTimer - dt);
    }
    if (this.chargeTimer > 0) {
      this.chargeTimer = Math.max(0, this.chargeTimer - dt);
    }

    // Jump physics
    if (this.jumpOffset > 0 || this.jumpVelocity > 0) {
      this.jumpOffset += this.jumpVelocity * dt;
      this.jumpVelocity -= 1150 * dt;
      if (this.jumpOffset <= 0) {
        this.jumpOffset = 0;
        this.jumpVelocity = 0;
        this.onStepImpact?.({ x: centerX + 20 * this.scale, y: groundY, intensity: 1.5 });
      }
    }

    // Subtle body bob synced with gait
    const bodyBob = Math.sin(this.phase * 2) * (this.overdrive ? 6 : 3.5);
    this.x = centerX;
    this.y = groundY - 62 * this.scale - this.jumpOffset + bodyBob * this.scale;

    // Detect foot plant events for particles & audio
    for (const leg of this.legs) {
      const hip: Vec2 = {
        x: this.x + leg.hipOffsetX * this.scale,
        y: this.y + leg.hipOffsetY * this.scale,
      };
      const stride = (this.overdrive ? 92 : 68) * this.scale;
      const stepHeight = (this.overdrive ? 36 : 24) * this.scale;
      const sample = sampleGaitFoot(hip, groundY, this.phase + leg.phaseOffset, stride, stepHeight);

      if (leg.wasAirborne && !sample.isAirborne && this.jumpOffset < 6) {
        this.onStepImpact?.({
          x: sample.target.x,
          y: groundY,
          intensity: this.overdrive ? 1.15 : 0.75,
        });
      }
      leg.wasAirborne = sample.isAirborne;
    }
  }

  public draw(ctx: CanvasRenderingContext2D, groundY: number, isReflection = false): void {
    const primaryNeon = this.chargeTimer > 0 ? '#ffffff' : this.overdrive ? '#9ef01a' : '#00f5d4';
    const secondaryNeon = this.chargeTimer > 0 ? '#00f5d4' : '#ff2a85';

    ctx.save();
    if (isReflection) {
      ctx.translate(0, groundY * 2);
      ctx.scale(1, -1);
      ctx.globalAlpha = 0.24;
    }

    // 1. Far legs
    for (const leg of this.legs) {
      if (leg.isFar) {
        this.drawLeg(ctx, leg, groundY, '#0d1b2a', '#0a3d42');
      }
    }

    // 2. Articulated tail
    this.drawTail(ctx, primaryNeon, secondaryNeon);

    // 3. Armored torso & dorsal scutes
    this.drawTorso(ctx, primaryNeon, secondaryNeon);

    // 4. Head, jaw, cyber-eye & laser roar
    this.drawHead(ctx, primaryNeon, secondaryNeon, isReflection);

    // 5. Near legs
    for (const leg of this.legs) {
      if (!leg.isFar) {
        this.drawLeg(ctx, leg, groundY, '#142b3c', primaryNeon);
      }
    }

    ctx.restore();
  }

  private drawLeg(
    ctx: CanvasRenderingContext2D,
    leg: LegSpec,
    groundY: number,
    armorColor: string,
    neonColor: string
  ): void {
    const s = this.scale;
    const hip: Vec2 = {
      x: this.x + leg.hipOffsetX * s,
      y: this.y + leg.hipOffsetY * s,
    };

    const stride = (this.overdrive ? 92 : 68) * s;
    const stepHeight = (this.overdrive ? 36 : 24) * s;
    const { target } = sampleGaitFoot(
      hip,
      groundY - this.jumpOffset * 0.25,
      this.phase + leg.phaseOffset,
      stride,
      stepHeight
    );

    const len1 = 36 * s;
    const len2 = 34 * s;
    const ik = solveTwoBoneIK(hip, target, len1, len2, leg.bend);

    // Upper limb
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = armorColor;
    ctx.lineWidth = 17 * s;
    ctx.beginPath();
    ctx.moveTo(hip.x, hip.y);
    ctx.lineTo(ik.joint.x, ik.joint.y);
    ctx.stroke();

    // Lower limb
    ctx.lineWidth = 13 * s;
    ctx.beginPath();
    ctx.moveTo(ik.joint.x, ik.joint.y);
    ctx.lineTo(ik.end.x, ik.end.y);
    ctx.stroke();

    // Neon cyber-hydraulic line
    ctx.strokeStyle = neonColor;
    ctx.lineWidth = 2.2 * s;
    ctx.shadowColor = neonColor;
    ctx.shadowBlur = 10 * s;
    ctx.beginPath();
    ctx.moveTo(hip.x, hip.y);
    ctx.lineTo(ik.joint.x, ik.joint.y);
    ctx.lineTo(ik.end.x, ik.end.y);
    ctx.stroke();

    // Knee servo node
    ctx.fillStyle = '#070b14';
    ctx.beginPath();
    ctx.arc(ik.joint.x, ik.joint.y, 5.5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cyber claws
    ctx.fillStyle = neonColor;
    for (let c = 0; c < 3; c++) {
      const cx = ik.end.x + (6 + c * 5) * s;
      const cy = ik.end.y + 2 * s;
      ctx.beginPath();
      ctx.moveTo(ik.end.x + c * 3 * s, ik.end.y - 3 * s);
      ctx.lineTo(cx + 6 * s, cy);
      ctx.lineTo(ik.end.x + c * 3 * s, ik.end.y + 3 * s);
      ctx.closePath();
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  }

  private drawTail(ctx: CanvasRenderingContext2D, primaryNeon: string, secondaryNeon: string): void {
    const s = this.scale;
    const segments = 11;
    const points: Vec2[] = [];

    const startX = this.x - 95 * s;
    const startY = this.y + 6 * s;

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const wave =
        Math.sin(this.phase * 1.4 - t * 4.2) * (8 + t * 18) * s +
        Math.sin(this.phase * 0.7 - t * 2) * 4 * s;
      points.push({
        x: startX - i * 20 * s,
        y: startY + wave + t * 12 * s,
      });
    }

    // Tail body polygon
    ctx.fillStyle = '#112233';
    ctx.strokeStyle = '#1e3a52';
    ctx.lineWidth = 2 * s;

    ctx.beginPath();
    for (let i = 0; i < points.length; i++) {
      const t = i / segments;
      const radius = lerp(22, 3.5, t) * s;
      const p = points[i];
      if (i === 0) ctx.moveTo(p.x, p.y - radius);
      else ctx.lineTo(p.x, p.y - radius);
    }
    for (let i = points.length - 1; i >= 0; i--) {
      const t = i / segments;
      const radius = lerp(20, 3.5, t) * s;
      const p = points[i];
      ctx.lineTo(p.x, p.y + radius);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing dorsal spikes along the tail
    for (let i = 1; i < points.length - 1; i++) {
      const t = i / segments;
      const radius = lerp(22, 4, t) * s;
      const p = points[i];
      const spikeH = lerp(14, 5, t) * s;

      ctx.fillStyle = i % 2 === 0 ? primaryNeon : secondaryNeon;
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 10 * s;
      ctx.beginPath();
      ctx.moveTo(p.x + 6 * s, p.y - radius + 2 * s);
      ctx.lineTo(p.x - 4 * s, p.y - radius - spikeH);
      ctx.lineTo(p.x - 9 * s, p.y - radius + 2 * s);
      ctx.closePath();
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  }

  private drawTorso(ctx: CanvasRenderingContext2D, primaryNeon: string, secondaryNeon: string): void {
    const s = this.scale;
    const cx = this.x;
    const cy = this.y;

    // Main armored chassis
    const grad = ctx.createLinearGradient(cx - 100 * s, cy - 35 * s, cx + 100 * s, cy + 35 * s);
    grad.addColorStop(0, '#12263a');
    grad.addColorStop(0.55, '#19354d');
    grad.addColorStop(1, '#0e1d2d');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx - 105 * s, cy - 8 * s);
    ctx.bezierCurveTo(cx - 60 * s, cy - 38 * s, cx + 45 * s, cy - 38 * s, cx + 102 * s, cy - 16 * s);
    ctx.lineTo(cx + 96 * s, cy + 26 * s);
    ctx.bezierCurveTo(cx + 35 * s, cy + 36 * s, cx - 50 * s, cy + 34 * s, cx - 102 * s, cy + 20 * s);
    ctx.closePath();
    ctx.fill();

    // Underbelly cyber plates
    ctx.fillStyle = '#09131f';
    ctx.beginPath();
    ctx.moveTo(cx - 88 * s, cy + 16 * s);
    ctx.quadraticCurveTo(cx, cy + 36 * s, cx + 88 * s, cy + 20 * s);
    ctx.lineTo(cx + 80 * s, cy + 10 * s);
    ctx.quadraticCurveTo(cx, cy + 22 * s, cx - 80 * s, cy + 8 * s);
    ctx.closePath();
    ctx.fill();

    // Dorsal cyber-osteoderms
    for (let i = -3; i <= 3; i++) {
      const sx = cx + i * 24 * s;
      const sy = cy - 28 * s + Math.abs(i) * 2.2 * s;
      ctx.fillStyle = i % 2 === 0 ? primaryNeon : secondaryNeon;
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 12 * s;
      ctx.beginPath();
      ctx.moveTo(sx - 8 * s, sy + 4 * s);
      ctx.lineTo(sx - 2 * s, sy - 13 * s);
      ctx.lineTo(sx + 8 * s, sy + 4 * s);
      ctx.closePath();
      ctx.fill();
    }

    // Glowing circuit trace along flank
    ctx.strokeStyle = primaryNeon;
    ctx.lineWidth = 2.4 * s;
    ctx.shadowColor = primaryNeon;
    ctx.shadowBlur = 12 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 82 * s, cy + 2 * s);
    ctx.lineTo(cx - 42 * s, cy + 2 * s);
    ctx.lineTo(cx - 26 * s, cy - 10 * s);
    ctx.lineTo(cx + 32 * s, cy - 10 * s);
    ctx.lineTo(cx + 48 * s, cy + 2 * s);
    ctx.lineTo(cx + 86 * s, cy + 2 * s);
    ctx.stroke();

    // "MIMO-01" cyber core badge on flank
    ctx.fillStyle = '#050911';
    ctx.strokeStyle = secondaryNeon;
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.roundRect(cx - 18 * s, cy - 4 * s, 38 * s, 16 * s, 4 * s);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = primaryNeon;
    ctx.font = `bold ${Math.round(8.5 * s)}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CYBER', cx + 1 * s, cy + 4.5 * s);
    ctx.shadowBlur = 0;
  }

  private drawHead(
    ctx: CanvasRenderingContext2D,
    primaryNeon: string,
    secondaryNeon: string,
    isReflection: boolean
  ): void {
    const s = this.scale;
    const neckX = this.x + 96 * s;
    const neckY = this.y - 8 * s;

    const roarFactor =
      this.roarTimer > 0
        ? Math.sin(Math.min(1, (1.05 - this.roarTimer) * 3) * Math.PI * 0.5) *
          Math.min(1, this.roarTimer * 2.5)
        : 0;
    const huntOpen = this.huntTimer > 0 ? 0.52 : 0;
    const chompSnap = this.chompTimer > 0 ? -0.05 : 0;
    const jawOpen =
      Math.max(0.02, 0.06 + roarFactor * 0.52 + huntOpen + chompSnap) +
      Math.sin(this.phase * 2) * 0.015;

    ctx.save();
    ctx.translate(neckX, neckY);

    // Lower jaw
    ctx.save();
    ctx.rotate(jawOpen);
    ctx.fillStyle = '#0f2030';
    ctx.beginPath();
    ctx.moveTo(0, 6 * s);
    ctx.lineTo(106 * s, 8 * s);
    ctx.quadraticCurveTo(116 * s, 14 * s, 102 * s, 21 * s);
    ctx.lineTo(4 * s, 22 * s);
    ctx.closePath();
    ctx.fill();

    // Lower teeth
    ctx.fillStyle = '#e8f7ff';
    for (let t = 18; t <= 96; t += 15) {
      ctx.beginPath();
      ctx.moveTo(t * s, 7 * s);
      ctx.lineTo((t + 3.5) * s, -2 * s);
      ctx.lineTo((t + 7) * s, 7 * s);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Upper skull & snout
    ctx.save();
    ctx.rotate(-jawOpen * 0.45);
    ctx.fillStyle = '#18344c';
    ctx.beginPath();
    ctx.moveTo(-8 * s, 6 * s);
    ctx.lineTo(12 * s, -22 * s);
    ctx.lineTo(42 * s, -24 * s);
    ctx.lineTo(62 * s, -12 * s);
    ctx.lineTo(114 * s, -6 * s);
    ctx.quadraticCurveTo(124 * s, 2 * s, 112 * s, 8 * s);
    ctx.lineTo(0, 8 * s);
    ctx.closePath();
    ctx.fill();

    // Upper teeth
    ctx.fillStyle = '#ffffff';
    for (let t = 22; t <= 104; t += 14) {
      ctx.beginPath();
      ctx.moveTo(t * s, 7 * s);
      ctx.lineTo((t + 3.5) * s, 17 * s);
      ctx.lineTo((t + 7) * s, 7 * s);
      ctx.closePath();
      ctx.fill();
    }

    // Cyber visor & glowing tracking eye
    const eyeX = 28 * s;
    const eyeY = -12 * s;
    ctx.fillStyle = '#050811';
    ctx.strokeStyle = secondaryNeon;
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.roundRect(eyeX - 11 * s, eyeY - 7 * s, 22 * s, 14 * s, 4 * s);
    ctx.fill();
    ctx.stroke();

    const angleToMouse = Math.atan2(this.eyeTarget.y - neckY, this.eyeTarget.x - (neckX + eyeX));
    const pupilX = eyeX + Math.cos(angleToMouse) * 4 * s;
    const pupilY = eyeY + Math.sin(angleToMouse) * 2.5 * s;

    ctx.fillStyle = roarFactor > 0.2 ? secondaryNeon : primaryNeon;
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 14 * s;
    ctx.beginPath();
    ctx.arc(pupilX, pupilY, 4.2 * s, 0, Math.PI * 2);
    ctx.fill();

    // Nostril neon vent
    ctx.fillStyle = secondaryNeon;
    ctx.beginPath();
    ctx.arc(108 * s, -3 * s, 2.5 * s, 0, Math.PI * 2);
    ctx.fill();

    // Laser beam from mouth during ROAR!
    if (roarFactor > 0.25 && !isReflection) {
      const beamLen = 1400;
      const beamWidth = (8 + roarFactor * 26) * s;

      const beamGrad = ctx.createLinearGradient(75 * s, 10 * s, beamLen, 10 * s);
      beamGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      beamGrad.addColorStop(0.15, secondaryNeon);
      beamGrad.addColorStop(1, 'rgba(255, 42, 133, 0)');

      ctx.fillStyle = beamGrad;
      ctx.shadowColor = secondaryNeon;
      ctx.shadowBlur = 32;
      ctx.beginPath();
      ctx.moveTo(70 * s, 10 * s - beamWidth * 0.2);
      ctx.lineTo(beamLen, 10 * s - beamWidth);
      ctx.lineTo(beamLen, 10 * s + beamWidth);
      ctx.lineTo(70 * s, 10 * s + beamWidth * 0.2);
      ctx.closePath();
      ctx.fill();

      // Core plasma flash
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(76 * s, 12 * s, 14 * s * roarFactor, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.shadowBlur = 0;
    ctx.restore();
    ctx.restore();
  }
}
