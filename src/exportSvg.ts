export function generateProfileSvg(username = 'MimoKrokodil-cyber'): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 220" width="880" height="220">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#05070e"/>
      <stop offset="100%" stop-color="#0e1a30"/>
    </linearGradient>
    <linearGradient id="neonLine" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#00f5d4"/>
      <stop offset="50%" stop-color="#ff2a85"/>
      <stop offset="100%" stop-color="#00f5d4"/>
    </linearGradient>
    <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="3" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
  </defs>

  <rect width="880" height="220" rx="12" fill="url(#sky)"/>
  <line x1="0" y1="175" x2="880" y2="175" stroke="url(#neonLine)" stroke-width="2" filter="url(#glow)"/>

  <text x="28" y="42" fill="#00f5d4" font-family="monospace" font-size="13" letter-spacing="3" opacity="0.85">
    PROCEDURAL CYBER MASCOT // ${username.toUpperCase()}
  </text>

  <!-- Scrolling cyber grid -->
  <g stroke="#00f5d4" stroke-opacity="0.16" stroke-width="1">
    <line x1="0" y1="190" x2="880" y2="190"/>
    <line x1="0" y1="206" x2="880" y2="206"/>
  </g>

  <!-- Animated walking MimoKrokodil -->
  <g transform="translate(260, 128)">
    <animateTransform attributeName="transform" type="translate" values="250,128; 250,123; 250,128" dur="0.7s" repeatCount="indefinite"/>

    <!-- Tail -->
    <path d="M-75,6 Q-130,2 -175,14 Q-130,22 -75,18 Z" fill="#112233" stroke="#00f5d4" stroke-width="1.5">
      <animate attributeName="d" values="M-75,6 Q-130,2 -175,14 Q-130,22 -75,18 Z; M-75,6 Q-130,18 -175,6 Q-130,26 -75,18 Z; M-75,6 Q-130,2 -175,14 Q-130,22 -75,18 Z" dur="1.1s" repeatCount="indefinite"/>
    </path>

    <!-- Torso -->
    <path d="M-80,-4 C-45,-28 35,-28 78,-10 L74,22 C25,30 -40,28 -78,16 Z" fill="#17324a" stroke="#00f5d4" stroke-width="1.5"/>

    <!-- Dorsal spikes -->
    <polygon points="-45,-19 -38,-31 -30,-19" fill="#00f5d4" filter="url(#glow)"/>
    <polygon points="-15,-22 -8,-35 0,-22" fill="#ff2a85" filter="url(#glow)"/>
    <polygon points="15,-21 22,-33 30,-21" fill="#00f5d4" filter="url(#glow)"/>
    <polygon points="45,-16 52,-27 59,-16" fill="#ff2a85" filter="url(#glow)"/>

    <!-- Head & Jaw -->
    <path d="M74,-12 L145,-4 Q154,3 142,10 L74,10 Z" fill="#1a3954" stroke="#00f5d4" stroke-width="1.4"/>
    <path d="M74,11 L136,12 Q142,17 134,21 L74,21 Z" fill="#0e2030"/>
    <circle cx="96" cy="-4" r="4" fill="#ff2a85" filter="url(#glow)"/>

    <!-- Walking legs -->
    <line x1="-45" y1="18" x2="-52" y2="47" stroke="#00f5d4" stroke-width="7" stroke-linecap="round">
      <animate attributeName="x2" values="-62;-32;-62" dur="0.7s" repeatCount="indefinite"/>
    </line>
    <line x1="48" y1="18" x2="55" y2="47" stroke="#00f5d4" stroke-width="7" stroke-linecap="round">
      <animate attributeName="x2" values="38;68;38" dur="0.7s" repeatCount="indefinite"/>
    </line>
  </g>
</svg>`;
}

export function downloadSvgFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
