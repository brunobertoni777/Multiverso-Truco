export const CHAMUYOS = [
  { id: 'tengo_todo', texto: 'Tengo todo, jugá nomás', sesgoFuerza: 0.20 },
  { id: 'esta_dificil', texto: 'Esto está difícil…', sesgoFuerza: -0.18 },
  { id: 'ya_se', texto: 'Me parece que ya sé qué tenés', sesgoFuerza: 0.12 },
  { id: 'dale_canta', texto: 'Dale, cantá', sesgoFuerza: 0.15 }
];

export function crearMemoriaRival() {
  return {
    mentirasTuyasDescubiertas: 0,
    mentirasTuyasSospechadas: 0,
    vecesQueTeCreyo: 0,
    rachaDeVerdades: 0
  };
}

export function calcularReputacion(memoria) {
  if (!memoria) return 0.2;
  const base = 0.2;
  const sube = memoria.mentirasTuyasDescubiertas * 0.22 + memoria.mentirasTuyasSospechadas * 0.08;
  const baja = memoria.rachaDeVerdades * 0.07;
  return Math.max(0, Math.min(1, base + sube - baja));
}

export function factorPagoSospechoso(memoria, ingenuidad) {
  const rep = calcularReputacion(memoria);
  return rep * (1 - (ingenuidad ?? 0.3));
}

export function registrarRevelacion(memoria, { mintio, cartasVisibles, creyo }) {
  const m = { ...memoria };
  if (creyo) m.vecesQueTeCreyo += 1;
  if (mintio) {
    if (cartasVisibles) {
      m.mentirasTuyasDescubiertas += 1;
    } else {
      m.mentirasTuyasSospechadas += 1;
    }
    m.rachaDeVerdades = 0;
  } else {
    m.rachaDeVerdades += 1;
  }
  return m;
}

export function crearEstadoChamuyo() {
  return { usadosEnRonda: new Set(), sesgoActual: 0 };
}

export function usarChamuyo(estadoChamuyo, id, percepcion = 0.5) {
  if (estadoChamuyo.usadosEnRonda.has(id)) {
    return { ok: false, estado: estadoChamuyo };
  }
  const item = CHAMUYOS.find(c => c.id === id);
  if (!item) return { ok: false, estado: estadoChamuyo };

  const nuevosUsados = new Set(estadoChamuyo.usadosEnRonda);
  nuevosUsados.add(id);
  const sesgo = item.sesgoFuerza * (1 - percepcion * 0.5);
  return {
    ok: true,
    texto: item.texto,
    estado: { usadosEnRonda: nuevosUsados, sesgoActual: sesgo }
  };
}
