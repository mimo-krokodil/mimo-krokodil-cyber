import { CyberAudioSynth } from './audio/synth';
import { CyberBatManager } from './entities/cyberBat';
import { CyberCrocodile } from './entities/crocodile';
import { downloadSvgFile, generateProfileSvg } from './exportSvg';
import { CyberCity } from './world/city';
import { WeatherAndEffects } from './world/effects';

const canvas = document.getElementById('scene') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;

const fpsEl = document.getElementById('fps')!;
const batsEl = document.getElementById('bats-count')!;
const modeEl = document.getElementById('mode-label')!;
const btnRoar = document.getElementById('btn-roar')!;
const btnOverdrive = document.getElementById('btn-overdrive')!;
const btnGlitch = document.getElementById('btn-glitch')!;
const btnSound = document.getElementById('btn-sound')!;
const btnSvg = document.getElementById('btn-svg')!;

const audio = new CyberAudioSynth();
let width = window.innerWidth;
let height = window.innerHeight;
let dpr = Math.min(window.devicePixelRatio || 1, 2);

const city = new CyberCity(width);
const weather = new WeatherAndEffects(width, height, 170);
const batManager = new CyberBatManager();

let batsCaught = 0;
let shakeTime = 0;
let shakeIntensity = 0;
let glitchTime = 0;

const croc = new CyberCrocodile({
  onStepImpact: ({ x, y, intensity }) => {
    const color = croc.overdrive ? '#9ef01a' : '#00f5d4';
    weather.spawnImpact(x, y, intensity, color);
    audio.playStep(intensity);
    if (intensity > 1.1) {
      shakeTime = 0.14;
      shakeIntensity = 6 * intensity;
    }
  },
  onRoarStart: () => {
    shakeTime = 0.45;
    shakeIntensity = 12;
    glitchTime = 0.25;
    audio.playRoar();
  },
});

function resize(): void {
  width = window.innerWidth;
  height = window.innerHeight;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  croc.scale = Math.max(0.68, Math.min(1.22, width / 1100));
  city.rebuild(width);
}

window.addEventListener('resize', resize);
resize();

window.addEventListener('mousemove', (e) => {
  croc.eyeTarget = { x: e.clientX, y: e.clientY };
});

canvas.addEventListener('click', (e) => {
  croc.eyeTarget = { x: e.clientX, y: e.clientY };
  const groundY = Math.round(height * 0.76);
  if (e.clientY < groundY - 30) {
    batManager.spawn(Math.max(e.clientX, croc.x + 260), e.clientY, croc.overdrive);
  } else {
    croc.triggerStomp();
  }
});

function toggleOverdrive(): void {
  croc.overdrive = !croc.overdrive;
  btnOverdrive.classList.toggle('active', croc.overdrive);
  modeEl.textContent = croc.overdrive ? 'OVERDRIVE // MAX' : 'CRUISE MODE';
  modeEl.style.color = croc.overdrive ? '#9ef01a' : '#00f5d4';
  glitchTime = 0.18;
}

function toggleSound(): void {
  const on = audio.toggle();
  btnSound.innerHTML = `<span class="key">M</span> SOUND: ${on ? 'ON' : 'OFF'}`;
  btnSound.classList.toggle('active', on);
}

btnRoar.addEventListener('click', () => croc.triggerRoar());
btnOverdrive.addEventListener('click', toggleOverdrive);
btnGlitch.addEventListener('click', () => {
  glitchTime = 0.4;
});
btnSound.addEventListener('click', toggleSound);
btnSvg.addEventListener('click', () => {
  downloadSvgFile('mimo-krokodil-banner.svg', generateProfileSvg());
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    croc.triggerRoar();
  } else if (e.key === 'e' || e.key === 'E' || e.key === 'у' || e.key === 'У') {
    toggleOverdrive();
  } else if (e.key === 'g' || e.key === 'G' || e.key === 'п' || e.key === 'П') {
    glitchTime = 0.4;
  } else if (e.key === 'm' || e.key === 'M' || e.key === 'ь' || e.key === 'Ь') {
    toggleSound();
  }
});

let lastTime = performance.now();
let fpsFrames = 0;
let fpsAccum = 0;

function drawGlitchOverlay(ctx2d: CanvasRenderingContext2D): void {
  const slices = 7;
  for (let i = 0; i < slices; i++) {
    const sy = Math.random() * height;
    const sh = 6 + Math.random() * 28;
    const dx = (Math.random() - 0.5) * 44;
    ctx2d.fillStyle = Math.random() > 0.5 ? 'rgba(0, 245, 212, 0.14)' : 'rgba(255, 42, 133, 0.16)';
    ctx2d.fillRect(dx, sy, width, sh);
  }
}

function frame(now: number): void {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  fpsFrames++;
  fpsAccum += dt;
  if (fpsAccum >= 0.5) {
    fpsEl.textContent = `${Math.round(fpsFrames / fpsAccum)} FPS`;
    fpsFrames = 0;
    fpsAccum = 0;
  }

  const groundY = Math.round(height * 0.76);
  const centerX = width * 0.44;

  city.update(dt, croc.speed);
  croc.update(dt, centerX, groundY);
  batManager.update(dt, width, groundY, croc.overdrive);
  weather.update(dt, width, groundY, croc.overdrive);

  // Auto-hunt: track approaching cyber-bat, leap to catch, and swallow with energy burst
  const mouth = croc.getMouthPosition();
  const targetBat = batManager.findClosestTarget(mouth);
  if (targetBat) {
    const dx = targetBat.x - mouth.x;
    if (dx > -20 && dx < 260) {
      croc.eyeTarget = { x: targetBat.x, y: targetBat.y };
    }
    if (!targetBat.targeted && dx > 35 && dx < 145) {
      targetBat.targeted = true;
      croc.triggerHuntJump(targetBat.y, groundY);
    }
    if (Math.hypot(targetBat.x - mouth.x, targetBat.y - mouth.y) < 54 * croc.scale) {
      targetBat.caught = true;
      batsCaught++;
      batsEl.textContent = `BATS: ${batsCaught}`;
      croc.triggerChomp();
      weather.spawnImpact(mouth.x, mouth.y, 1.35, targetBat.accent);
      audio.playChomp();
      shakeTime = 0.16;
      shakeIntensity = 6;
    }
  }

  if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
  if (glitchTime > 0) glitchTime = Math.max(0, glitchTime - dt);

  ctx.save();
  ctx.scale(dpr, dpr);

  if (shakeTime > 0) {
    const mag = shakeIntensity * (shakeTime / 0.45);
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }

  city.drawSkyAndBuildings(ctx, width, height, groundY, croc.overdrive);
  city.drawGround(ctx, width, height, groundY, croc.overdrive);

  // Wet asphalt reflection of the cyber-crocodile
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, groundY, width, height - groundY);
  ctx.clip();
  croc.draw(ctx, groundY, true);
  ctx.restore();

  // Main cyber-crocodile & flying cyber-bats
  croc.draw(ctx, groundY, false);
  batManager.draw(ctx);

  // Rain, sparks, and puddle shockwaves
  weather.draw(ctx, croc.overdrive);

  // Subtle CRT scanlines + active glitch bursts
  ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
  for (let y = 0; y < height; y += 4) {
    ctx.fillRect(0, y, width, 1);
  }
  if (glitchTime > 0) {
    drawGlitchOverlay(ctx);
  }

  ctx.restore();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
