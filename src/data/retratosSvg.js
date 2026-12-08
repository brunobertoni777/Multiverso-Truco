const RETRATOS_CFG = {
  san_martin: {
    piel: '#e8be9e', pelo: '#2b211a', ropa: '#1b365d', detalle: '#c9a24b',
    sombrero: 'bicornio', barba: 'patillas', extra: 'charreteras'
  },
  sarmiento: {
    piel: '#ecd0b8', pelo: '#d6d3cd', ropa: '#222226', detalle: '#f2e6c9',
    sombrero: 'calvo', barba: 'ninguna', extra: 'lentes'
  },
  guemes: {
    piel: '#d9a47e', pelo: '#231710', ropa: '#8b1e24', detalle: '#1a1412',
    sombrero: 'gaucho', barba: 'completa', extra: 'poncho'
  },
  messi: {
    piel: '#e6b898', pelo: '#3b281e', ropa: '#74acdf', detalle: '#ffffff',
    sombrero: 'corto', barba: 'corta', extra: 'celeste_blanca'
  },
  dibu: {
    piel: '#e2b694', pelo: '#2d221c', ropa: '#1f7a4c', detalle: '#facc15',
    sombrero: 'corto', barba: 'sombreada', extra: 'guantes'
  },
  maradona: {
    piel: '#d89e76', pelo: '#171210', ropa: '#74acdf', detalle: '#ffffff',
    sombrero: 'rulos', barba: 'sombreada', extra: 'celeste_blanca'
  },
  momo: {
    piel: '#e8c1a3', pelo: '#3a281e', ropa: '#27272a', detalle: '#a855f7',
    sombrero: 'auriculares', barba: 'candado', extra: 'microfono'
  },
  spreen: {
    piel: '#f0cdb2', pelo: '#231c18', ropa: '#18181b', detalle: '#22d3ee',
    sombrero: 'oso', barba: 'ninguna', extra: 'auriculares'
  },
  davoo: {
    piel: '#e4baa0', pelo: '#231a15', ropa: '#00338d', detalle: '#facc15',
    sombrero: 'corto', barba: 'ninguna', extra: 'lentes_boca'
  },
  pinarello: {
    piel: '#e6bfa3', pelo: '#2b211c', ropa: '#1f1b24', detalle: '#f472b6',
    sombrero: 'corto', barba: 'corta', extra: 'lentes'
  },
  dross: {
    piel: '#d9c8be', pelo: '#1a1718', ropa: '#111113', detalle: '#b45309',
    sombrero: 'oscuro', barba: 'candado', extra: 'gafas_oscuras'
  },
  pombero: {
    piel: '#8c6b4a', pelo: '#1f2e1c', ropa: '#2d4a22', detalle: '#a3e635',
    sombrero: 'paja', barba: 'completa', extra: 'ojos_brillo'
  },
  luz_mala: {
    piel: '#e0f2fe', pelo: '#7dd3fc', ropa: '#0c4a6e', detalle: '#38bdf8',
    sombrero: 'espectro', barba: 'ninguna', extra: 'ojos_luz'
  },
  lobizon: {
    piel: '#524944', pelo: '#292524', ropa: '#3f2e21', detalle: '#dc2626',
    sombrero: 'lobo', barba: 'completa', extra: 'colmillos'
  }
};

export function dibujarRetratoSvg(rivalId) {
  const c = RETRATOS_CFG[rivalId] || RETRATOS_CFG.san_martin;

  const torso = c.extra === 'celeste_blanca'
    ? `<path d="M48,320 C48,225 208,225 208,320 Z" fill="${c.ropa}"/>
       <rect x="92" y="232" width="18" height="88" fill="#ffffff"/>
       <rect x="146" y="232" width="18" height="88" fill="#ffffff"/>`
    : `<path d="M48,320 C48,225 208,225 208,320 Z" fill="${c.ropa}"/>
       <path d="M105,232 L128,275 L151,232" fill="none" stroke="${c.detalle}" stroke-width="6"/>`;

  let peloOSombrero = '';
  if (c.sombrero === 'bicornio') {
    peloOSombrero = `<path d="M45,112 Q128,38 211,112 L190,122 Q128,96 66,122 Z" fill="#17253d" stroke="#c9a24b" stroke-width="4"/>`;
  } else if (c.sombrero === 'gaucho') {
    peloOSombrero = `<ellipse cx="128" cy="108" rx="82" ry="16" fill="#2b1a10" stroke="#c9a24b" stroke-width="3"/>
      <path d="M84,106 L94,64 H162 L172,106 Z" fill="#2b1a10"/>`;
  } else if (c.sombrero === 'paja') {
    peloOSombrero = `<ellipse cx="128" cy="108" rx="84" ry="15" fill="#d4b46a" stroke="#8a6508" stroke-width="2"/>
      <path d="M86,106 L96,68 H160 L170,106 Z" fill="#d4b46a"/>`;
  } else if (c.sombrero === 'oscuro') {
    peloOSombrero = `<ellipse cx="128" cy="106" rx="80" ry="14" fill="#141417"/>
      <path d="M86,104 L94,60 H162 L170,104 Z" fill="#141417"/>`;
  } else if (c.sombrero === 'rulos') {
    peloOSombrero = `<circle cx="82" cy="108" r="28" fill="${c.pelo}"/><circle cx="128" cy="86" r="34" fill="${c.pelo}"/><circle cx="174" cy="108" r="28" fill="${c.pelo}"/>`;
  } else if (c.sombrero === 'calvo') {
    peloOSombrero = `<circle cx="72" cy="136" r="16" fill="${c.pelo}"/><circle cx="184" cy="136" r="16" fill="${c.pelo}"/>`;
  } else if (c.sombrero === 'oso') {
    peloOSombrero = `<circle cx="84" cy="82" r="18" fill="#18181b" stroke="#22d3ee" stroke-width="2"/>
      <circle cx="172" cy="82" r="18" fill="#18181b" stroke="#22d3ee" stroke-width="2"/>
      <path d="M74,122 Q128,68 182,122 Z" fill="#18181b"/>`;
  } else if (c.sombrero === 'lobo') {
    peloOSombrero = `<polygon points="74,116 64,58 106,94" fill="#292524"/><polygon points="182,116 192,58 150,94" fill="#292524"/>`;
  } else {
    peloOSombrero = `<path d="M72,138 C72,78 184,78 184,138 C168,108 88,108 72,138 Z" fill="${c.pelo}"/>`;
  }

  let barba = '';
  if (c.barba === 'patillas') {
    barba = `<path d="M74,142 L84,184 L96,178 L86,142 Z M182,142 L172,184 L160,178 L170,142 Z" fill="${c.pelo}"/>`;
  } else if (c.barba === 'completa') {
    barba = `<path d="M76,162 Q128,236 180,162 L172,198 Q128,232 84,198 Z" fill="${c.pelo}"/>`;
  } else if (c.barba === 'corta' || c.barba === 'candado') {
    barba = `<path d="M92,174 Q128,214 164,174 Q128,202 92,174 Z" fill="${c.pelo}" opacity="0.85"/>`;
  }

  const lentes = (c.extra === 'lentes' || c.extra === 'lentes_boca' || c.extra === 'gafas_oscuras')
    ? `<circle cx="106" cy="144" r="14" fill="${c.extra === 'gafas_oscuras' ? '#09090b' : 'none'}" stroke="#c9a24b" stroke-width="3"/>
       <circle cx="150" cy="144" r="14" fill="${c.extra === 'gafas_oscuras' ? '#09090b' : 'none'}" stroke="#c9a24b" stroke-width="3"/>
       <line x1="120" y1="144" x2="136" y2="144" stroke="#c9a24b" stroke-width="3"/>`
    : '';

  const colorOjos = (c.extra === 'ojos_brillo' || c.extra === 'ojos_luz' || c.extra === 'colmillos') ? c.detalle : '#1a1412';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 320" width="256" height="320">
    <defs>
      <radialGradient id="aura" cx="50%" cy="42%" r="50%">
        <stop offset="0%" stop-color="${c.detalle}" stop-opacity="0.32"/>
        <stop offset="100%" stop-color="${c.detalle}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <circle cx="128" cy="145" r="115" fill="url(#aura)"/>
    ${torso}
    <rect x="112" y="195" width="32" height="38" rx="10" fill="${c.piel}"/>
    <ellipse cx="128" cy="148" rx="54" ry="62" fill="${c.piel}" stroke="#2b1a10" stroke-width="3"/>
    ${barba}
    <circle cx="106" cy="144" r="6" fill="${colorOjos}"/>
    <circle cx="150" cy="144" r="6" fill="${colorOjos}"/>
    <path d="M112,174 Q128,184 144,174" fill="none" stroke="#2b1a10" stroke-width="3.5" stroke-linecap="round"/>
    ${lentes}
    ${peloOSombrero}
  </svg>`;
}
