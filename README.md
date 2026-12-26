# MIMOKROKODIL // CYBER

> **100% Pure-Code Procedural Cyberpunk Crocodile Animation**  
> Built with TypeScript, HTML5 Canvas 2D, Analytic 2-Bone Inverse Kinematics, and Web Audio Synthesis — **zero external sprites, zero audio files, zero game engines.**

## Features

- **Analytic 2-Bone Inverse Kinematics (`src/math/ik.ts`)**: All four cyber-legs compute knee/elbow joints and ground-contact gait cycles in real time.
- **Procedural Cyber-Crocodile (`src/entities/crocodile.ts`)**: Segmented sinusoidal tail, dorsal neon scutes, mouse-tracking cyber-eye, jaw articulation, and a plasma laser roar.
- **Cyberpunk Parallax & Reflections (`src/world/city.ts`, `src/world/effects.ts`)**: Multi-layer skyline with neon billboards, wet asphalt reflections, perspective grid, slanted rain, puddle shockwaves, and glitch bursts.
- **Zero-Asset Web Audio Synth (`src/audio/synth.ts`)**: Real-time synthesized sub-bass footsteps and sawtooth/square laser roars via Web Audio API.
- **GitHub Profile SVG Exporter (`src/exportSvg.ts`)**: One-click export of an animated `mimo-krokodil-banner.svg` ready for your GitHub Profile `README.md`.

## Controls

| Input | Action |
| --- | --- |
| `Space` / `LASER ROAR` | Open jaw, fire plasma laser beam, trigger screen shake & glitch |
| `E` / `OVERDRIVE` | High-speed cyber sprint with acid-neon overdrive palette |
| `G` / `GLITCH` | Trigger CRT glitch burst |
| `M` / `SOUND` | Toggle real-time Web Audio synthesizer |
| `Mouse Move` | Guide the cyber-eye target |
| `Click` | Plasma jump stomp with shockwave |

## Quick Start

```bash
npm install
npm run dev
```

## Testing & Build

```bash
npm test
npm run build
```
