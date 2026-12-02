import { emit } from '../events.js';
import { gastarMonedas } from '../economy/monedas.js';

export function crearNivelCabeza() {
  return {
    nivel: 0,
    rondasDesdeBajada: 0,
    pedidaEnRonda: false
  };
}

export function avanzarRondaNivel(estadoNivel) {
  const nuevo = {
    ...estadoNivel,
    pedidaEnRonda: false,
    rondasDesdeBajada: estadoNivel.rondasDesdeBajada + 1
  };
  if (nuevo.rondasDesdeBajada >= 2) {
    nuevo.rondasDesdeBajada = 0;
    if (nuevo.nivel > 0) {
      const anterior = nuevo.nivel;
      nuevo.nivel = Math.max(0, nuevo.nivel - 1);
      emit('nivel_cabeza_cambiado', { nivel: nuevo.nivel, anterior });
    }
  }
  return nuevo;
}

export function pedirBebida(estadoNivel, bebida, eco, { entreRondas = true, barraSinAlcohol = false } = {}) {
  if (!bebida) return { ok: false, motivo: 'bebida_invalida', estado: estadoNivel };
  if (!entreRondas) return { ok: false, motivo: 'solo_entre_rondas', estado: estadoNivel };
  if (estadoNivel.pedidaEnRonda) return { ok: false, motivo: 'max_1_por_ronda', estado: estadoNivel };
  if (barraSinAlcohol && bebida.alcohol) return { ok: false, motivo: 'barra_sin_alcohol', estado: estadoNivel };
  if (bebida.alcohol && estadoNivel.nivel >= 8) {
    emit('bodegon_cerrado', { nivel: estadoNivel.nivel });
    return { ok: false, motivo: 'bodegon_cerrado', estado: estadoNivel };
  }
  if (!gastarMonedas(eco, bebida.precio, `bebida:${bebida.id}`)) {
    return { ok: false, motivo: 'saldo_insuficiente', estado: estadoNivel };
  }

  const anterior = estadoNivel.nivel;
  let siguiente = anterior;
  if (bebida.alcohol) {
    siguiente = Math.min(8, anterior + (bebida.pega || 0));
  } else {
    siguiente = Math.max(0, anterior - (bebida.baja || 0));
  }

  const nuevoEstado = {
    ...estadoNivel,
    nivel: siguiente,
    pedidaEnRonda: true
  };

  emit('bebida_pedida', { bebida });
  if (siguiente !== anterior) {
    emit('nivel_cabeza_cambiado', { nivel: siguiente, anterior });
  }
  if (siguiente >= 8) {
    emit('bodegon_cerrado', { nivel: siguiente });
  }

  return { ok: true, estado: nuevoEstado };
}
