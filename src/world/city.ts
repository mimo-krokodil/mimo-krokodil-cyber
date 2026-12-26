interface Building {
  x: number;
  width: number;
  height: number;
  layer: 0 | 1;
  accent: string;
  signText?: string;
  windows: Array<{ rx: number; ry: number; lit: boolean }>;
}

const SIGNS = ['MIMOKROKODIL', 'CYBER//2077', 'NEON.EXE', 'OVERDRIVE', 'KROK-01', 'SYS.OK'];

export class CyberCity {
  private buildings: Building[] = [];
  private scrollFar = 0;
  private scrollNear = 0;
  private worldWidth = 1920;

  constructor(width: number) {
    this.rebuild(width);
  }

  public rebuild(width: number): void {
    this.worldWidth = Math.max(width, 1280);
    this.buildings = [];

    for (const layer of [0, 1] as const) {
      let x = -100;
      const span = this.worldWidth * 1.6;
      while (x < span) {
        const w = layer === 0 ? 70 + Math.random() * 90 : 90 + Math.random() * 120;
        const h = layer === 0 ? 180 + Math.random() * 240 : 120 + Math.random() * 210;
        const accent = Math.random() > 0.5 ? '#00f5d4' : '#ff2a85';
        const signText =
          layer === 1 && Math.random() > 0.58
            ? SIGNS[Math.floor(Math.random() * SIGNS.length)]
            : undefined;

        const windows: Array<{ rx: number; ry: number; lit: boolean }> = [];
        const cols = Math.floor((w - 16) / 14);
        const rows = Math.floor((h - 24) / 18);
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if (Math.random() > 0.42) {
              windows.push({ rx: 10 + c * 14, ry: 14 + r * 18, lit: Math.random() > 0.35 });
            }
          }
        }

        this.buildings.push({ x, width: w, height: h, layer, accent, signText, windows });
        x += w + 12 + Math.random() * 26;
      }
    }
  }

  public update(dt: number, speed: number): void {
    this.scrollFar += speed * 0.18 * dt;
    this.scrollNear += speed * 0.45 * dt;
  }

  public drawSkyAndBuildings(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    groundY: number,
    overdrive: boolean
  ): void {
    // Deep cyber night sky
    const sky = ctx.createLinearGradient(0, 0, 0, groundY);
    sky.addColorStop(0, '#04060d');
    sky.addColorStop(0.55, overdrive ? '#160824' : '#091124');
    sky.addColorStop(1, overdrive ? '#2b0b2e' : '#101d36');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, groundY);

    // Glowing cyber moon / sun disc
    const moonX = width * 0.78;
    const moonY = groundY * 0.34;
    const moonR = Math.min(width, height) * 0.13;
    const moonGrad = ctx.createLinearGradient(moonX, moonY - moonR, moonX, moonY + moonR);
    moonGrad.addColorStop(0, overdrive ? '#ff2a85' : '#00f5d4');
    moonGrad.addColorStop(1, overdrive ? '#ff9e00' : '#7b2cbf');

    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = moonGrad;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Draw far & near parallax layers
    this.drawLayer(ctx, width, groundY, 0, this.scrollFar, '#080e1c');
    this.drawLayer(ctx, width, groundY, 1, this.scrollNear, '#0c1528');
  }

  private drawLayer(
    ctx: CanvasRenderingContext2D,
    width: number,
    groundY: number,
    layer: 0 | 1,
    scroll: number,
    fill: string
  ): void {
    const span = this.worldWidth * 1.6;
    for (const b of this.buildings) {
      if (b.layer !== layer) continue;
      let drawX = ((b.x - scroll) % span + span) % span - 160;
      if (drawX > width + 100) continue;

      const topY = groundY - b.height;
      ctx.fillStyle = fill;
      ctx.fillRect(drawX, topY, b.width, b.height);

      // Rooftop neon rim
      ctx.fillStyle = b.accent;
      ctx.globalAlpha = layer === 0 ? 0.25 : 0.55;
      ctx.fillRect(drawX, topY, b.width, 2);

      // Lit windows
      for (const win of b.windows) {
        if (!win.lit) continue;
        ctx.fillStyle = b.accent;
        ctx.globalAlpha = layer === 0 ? 0.14 : 0.28;
        ctx.fillRect(drawX + win.rx, topY + win.ry, 7, 10);
      }

      // Neon billboard
      if (b.signText) {
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = '#060a14';
        ctx.strokeStyle = b.accent;
        ctx.lineWidth = 1.5;
        ctx.fillRect(drawX + 8, topY + 18, b.width - 16, 22);
        ctx.strokeRect(drawX + 8, topY + 18, b.width - 16, 22);

        ctx.fillStyle = b.accent;
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.signText, drawX + b.width / 2, topY + 29);
      }

      ctx.globalAlpha = 1;
    }
  }

  public drawGround(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    groundY: number,
    overdrive: boolean
  ): void {
    const roadGrad = ctx.createLinearGradient(0, groundY, 0, height);
    roadGrad.addColorStop(0, '#091220');
    roadGrad.addColorStop(1, '#03050a');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(0, groundY, width, height - groundY);

    // Perspective cyber grid on the wet asphalt
    const neon = overdrive ? '#9ef01a' : '#00f5d4';
    ctx.save();
    ctx.strokeStyle = neon;
    ctx.globalAlpha = 0.18;
    ctx.lineWidth = 1;

    const horizonY = groundY;
    const roadH = height - groundY;
    for (let i = 1; i <= 6; i++) {
      const t = (i / 6) * (i / 6);
      const y = horizonY + t * roadH;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    const spacing = 90;
    const offset = ((this.scrollNear * 2.2) % spacing + spacing) % spacing;
    for (let x = -spacing; x < width + spacing * 2; x += spacing) {
      const topX = x - offset;
      const bottomX = width / 2 + (topX - width / 2) * 1.9;
      ctx.beginPath();
      ctx.moveTo(topX, horizonY);
      ctx.lineTo(bottomX, height);
      ctx.stroke();
    }

    // Crisp horizon neon line
    ctx.globalAlpha = 0.85;
    ctx.shadowColor = neon;
    ctx.shadowBlur = 14;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(width, groundY);
    ctx.stroke();
    ctx.restore();
  }
}
