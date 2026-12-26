interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface ShockRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

export class WeatherAndEffects {
  private drops: RainDrop[] = [];
  private sparks: Spark[] = [];
  private rings: ShockRing[] = [];

  constructor(width: number, height: number, count = 160) {
    for (let i = 0; i < count; i++) {
      this.drops.push({
        x: Math.random() * width,
        y: Math.random() * height,
        len: 14 + Math.random() * 18,
        speed: 650 + Math.random() * 450,
      });
    }
  }

  public spawnImpact(x: number, y: number, intensity: number, color: string): void {
    const count = Math.round(10 * intensity);
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI * (0.1 + Math.random() * 0.8);
      const speed = (90 + Math.random() * 220) * intensity;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        color,
        size: 1.8 + Math.random() * 2.4,
      });
    }

    this.rings.push({
      x,
      y,
      radius: 6,
      maxRadius: 48 * intensity,
      life: 0.42,
      maxLife: 0.42,
      color,
    });
  }

  public update(dt: number, width: number, groundY: number, overdrive: boolean): void {
    const speedMult = overdrive ? 1.45 : 1;
    const wind = overdrive ? -210 : -110;

    for (const d of this.drops) {
      d.x += wind * dt;
      d.y += d.speed * speedMult * dt;
      if (d.y > groundY) {
        d.y = -20 - Math.random() * 120;
        d.x = Math.random() * (width + 240);
      }
      if (d.x < -40) {
        d.x += width + 80;
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 680 * dt;
      s.life -= dt;
      if (s.life <= 0) {
        this.sparks.splice(i, 1);
      }
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      const t = 1 - Math.max(0, r.life) / r.maxLife;
      r.radius = 6 + (r.maxRadius - 6) * t;
      if (r.life <= 0) {
        this.rings.splice(i, 1);
      }
    }
  }

  public draw(ctx: CanvasRenderingContext2D, overdrive: boolean): void {
    // Rain streaks
    ctx.save();
    ctx.strokeStyle = overdrive ? 'rgba(158, 240, 26, 0.25)' : 'rgba(0, 245, 212, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    const windOffset = overdrive ? -7 : -4;
    for (const d of this.drops) {
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x + windOffset, d.y + d.len);
    }
    ctx.stroke();

    // Puddle shockwave rings (squashed ellipse on asphalt)
    for (const r of this.rings) {
      const alpha = Math.max(0, r.life / r.maxLife);
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = alpha * 0.85;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y + 3, r.radius, r.radius * 0.24, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Sparks
    for (const s of this.sparks) {
      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      ctx.shadowColor = s.color;
      ctx.shadowBlur = 8;
      ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
    }

    ctx.restore();
  }
}
