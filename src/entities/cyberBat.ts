import type { Vec2 } from '../math/ik';

export interface CyberBat {
  id: number;
  x: number;
  y: number;
  baseY: number;
  vx: number;
  wingPhase: number;
  bobPhase: number;
  scale: number;
  accent: string;
  targeted: boolean;
  caught: boolean;
}

export class CyberBatManager {
  public bats: CyberBat[] = [];
  private nextId = 1;
  private spawnTimer = 2.2;

  public spawn(x: number, y: number, overdrive: boolean): CyberBat {
    const bat: CyberBat = {
      id: this.nextId++,
      x,
      y,
      baseY: y,
      vx: -(overdrive ? 320 : 210) - Math.random() * 60,
      wingPhase: Math.random() * Math.PI * 2,
      bobPhase: Math.random() * Math.PI * 2,
      scale: 0.95 + Math.random() * 0.25,
      accent: Math.random() > 0.45 ? '#ff2a85' : '#00f5d4',
      targeted: false,
      caught: false,
    };
    this.bats.push(bat);
    return bat;
  }

  public update(dt: number, width: number, groundY: number, overdrive: boolean): void {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      const minH = groundY - 220;
      const maxH = groundY - 120;
      const spawnY = minH + Math.random() * (maxH - minH);
      this.spawn(width + 60, spawnY, overdrive);
      this.spawnTimer = overdrive ? 2.6 + Math.random() * 1.8 : 4.2 + Math.random() * 2.5;
    }

    for (let i = this.bats.length - 1; i >= 0; i--) {
      const b = this.bats[i];
      b.x += b.vx * dt;
      b.wingPhase += dt * (overdrive ? 20 : 15);
      b.bobPhase += dt * 4.5;
      b.y = b.baseY + Math.sin(b.bobPhase) * 18;

      if (b.caught || b.x < -120) {
        this.bats.splice(i, 1);
      }
    }
  }

  public findClosestTarget(mouth: Vec2): CyberBat | null {
    let best: CyberBat | null = null;
    let bestDist = Infinity;
    for (const b of this.bats) {
      if (b.caught) continue;
      const d = Math.hypot(b.x - mouth.x, b.y - mouth.y);
      if (d < bestDist) {
        bestDist = d;
        best = b;
      }
    }
    return best;
  }

  public draw(ctx: CanvasRenderingContext2D): void {
    for (const b of this.bats) {
      this.drawBat(ctx, b);
    }
  }

  private drawBat(ctx: CanvasRenderingContext2D, b: CyberBat): void {
    const s = b.scale;
    const flap = Math.sin(b.wingPhase);
    const wingTipY = -22 * flap * s;
    const midWingY = -10 * flap * s;

    ctx.save();
    ctx.translate(b.x, b.y);

    // Subtle energy trail
    ctx.strokeStyle = b.accent;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(12 * s, 0);
    ctx.lineTo(38 * s, -flap * 4 * s);
    ctx.stroke();

    ctx.globalAlpha = 1;

    // Left & right cyber wings
    ctx.fillStyle = '#111c30';
    ctx.strokeStyle = b.accent;
    ctx.lineWidth = 1.8 * s;
    ctx.shadowColor = b.accent;
    ctx.shadowBlur = 10 * s;

    for (const dir of [-1, 1] as const) {
      ctx.beginPath();
      ctx.moveTo(0, -2 * s);
      ctx.quadraticCurveTo(dir * 16 * s, midWingY - 12 * s, dir * 32 * s, wingTipY);
      ctx.lineTo(dir * 20 * s, wingTipY * 0.4 + 8 * s);
      ctx.lineTo(dir * 10 * s, 7 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Core drone body
    ctx.fillStyle = '#09111e';
    ctx.beginPath();
    ctx.ellipse(0, 1 * s, 8 * s, 10 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pointy cyber ears
    ctx.beginPath();
    ctx.moveTo(-5 * s, -7 * s);
    ctx.lineTo(-7 * s, -15 * s);
    ctx.lineTo(-1 * s, -9 * s);
    ctx.moveTo(5 * s, -7 * s);
    ctx.lineTo(7 * s, -15 * s);
    ctx.lineTo(1 * s, -9 * s);
    ctx.fill();
    ctx.stroke();

    // Glowing eyes
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-3 * s, -2 * s, 1.8 * s, 0, Math.PI * 2);
    ctx.arc(3 * s, -2 * s, 1.8 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.restore();
  }
}
