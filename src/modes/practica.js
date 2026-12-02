import { jugadasLegales, calcularEnvido } from '../engine/motor.js';

export function puntosEnvidoJugador(estado) {
  return calcularEnvido(estado.cartasIniciales[0] || []);
}

export function explicarJugadaNoDisponible(estado, tipo) {
  const legales = jugadasLegales(estado, 0);
  if (legales.some(j => j.tipo === tipo)) return null;

  if (tipo.includes('ENVIDO')) {
    if (estado.bazas.length > 0) return 'No disponible: el envido solo se canta en la 1ª baza.';
    if (estado.envido.estado !== 'pendiente') return 'No disponible: el envido ya fue resuelto o anulado.';
  }
  if (tipo === 'CANTAR_RETRUCO' || tipo === 'CANTAR_VALE_CUATRO') {
    if (estado.truco.cantadoPor === 0) return 'No disponible: no podés escalar un truco que vos cantaste.';
  }
  return 'No disponible en este turno o fase.';
}
