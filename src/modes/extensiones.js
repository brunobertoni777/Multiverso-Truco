export const ESCALERA_COPA = ['Streamers', 'YouTubers', 'Deportistas', 'Próceres', 'Mitos'];

export const DESBLOQUEABLES = {
  Streamers: { reverso: 'RGB Gamer', pano: 'Neoprene LED' },
  YouTubers: { reverso: 'Aro de Luz', pano: 'Terciopelo Oscuro' },
  Deportistas: { reverso: 'Celeste y Blanca', pano: 'Césped Lusail' },
  Próceres: { reverso: 'Granaderos', pano: 'Manta de Campamento' },
  Mitos: { reverso: 'Fosforescente', pano: 'Musgo Nocturno' }
};

export function crearProgreso() {
  return {
    categoriasVencidas: [],
    reversoActivo: 'Clásico',
    panoActivo: 'Bodegón'
  };
}

export function exportarProgreso(progreso) {
  return btoa(unescape(encodeURIComponent(JSON.stringify(progreso))));
}

export function importarProgreso(codigo) {
  try {
    const obj = JSON.parse(decodeURIComponent(escape(atob(codigo.trim()))));
    if (!obj || !Array.isArray(obj.categoriasVencidas)) return null;
    return obj;
  } catch (_) {
    return null;
  }
}

export function aplicarSena(tipo, percepcion = 0.5) {
  const probCambio = (1 - percepcion) * 0.5;
  const cambia = Math.random() < probCambio;
  const sesgo = tipo === 'guino' ? 0.15 : -0.15;
  return { cambia, sesgo: cambia ? sesgo : 0, probCambio };
}

export function ejecutarHabilidadArcade(rival, estado, { onTimerDibu, onOcultarCarta, onMensaje } = {}) {
  if (!rival) return null;
  if (rival.id === 'dibu' && onTimerDibu) {
    onTimerDibu(8000);
    return { tipo: 'timer', ms: 8000 };
  }
  if (rival.id === 'pombero' && onOcultarCarta) {
    onOcultarCarta(0);
    return { tipo: 'ocultar_carta', indice: 0 };
  }
  if (rival.id === 'davoo' && onMensaje) {
    const manoIA = estado.manos[1] || [];
    const tieneFigura = manoIA.some(c => c.valor >= 10);
    const msg = tieneFigura ? 'Davoo: "Tengo al menos una figura en la mano."' : 'Davoo: "No tengo figuras en esta mano."';
    onMensaje(msg);
    return { tipo: 'dato_parcial', msg };
  }
  if (onMensaje && rival.habilidad) {
    const msg = `${rival.nombre}: ${rival.habilidad.descripcion}`;
    onMensaje(msg);
    return { tipo: 'habilidad', msg };
  }
  return null;
}
