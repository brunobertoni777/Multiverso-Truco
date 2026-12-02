import { on, emit } from '../events.js';

export function crearEconomia(saldoInicial = 0) {
  return {
    version: 2,
    saldo: saldoInicial,
    logrosPagados: [],
    partida: {
      totalGanado: 0,
      mentiraExitosa: 0,
      cacharMentira: 0,
      cartaBaja: 0
    }
  };
}

export function reiniciarContadoresPartida(eco) {
  eco.partida = {
    totalGanado: 0,
    mentiraExitosa: 0,
    cacharMentira: 0,
    cartaBaja: 0
  };
}

function sumarConTopePartida(eco, cantidad, motivo) {
  const disponible = Math.max(0, 40 - eco.partida.totalGanado);
  const delta = Math.min(cantidad, disponible);
  if (delta <= 0) return 0;
  eco.saldo += delta;
  eco.partida.totalGanado += delta;
  emit('monedas_cambiadas', { saldo: eco.saldo, delta, motivo });
  return delta;
}

export function sumarMonedasDirectas(eco, cantidad, motivo) {
  if (cantidad <= 0) return 0;
  eco.saldo += cantidad;
  emit('monedas_cambiadas', { saldo: eco.saldo, delta: cantidad, motivo });
  return cantidad;
}

export function gastarMonedas(eco, cantidad, motivo = 'compra') {
  if (cantidad <= 0 || eco.saldo < cantidad) return false;
  eco.saldo -= cantidad;
  emit('monedas_cambiadas', { saldo: eco.saldo, delta: -cantidad, motivo });
  return true;
}

export function registrarPremioPartida(eco, gano, dificultadRival = 1) {
  const monto = gano ? (10 + 5 * dificultadRival) : 2;
  return sumarConTopePartida(eco, monto, gano ? 'partida_ganada' : 'partida_perdida');
}

export function registrarVivezaMonedas(eco, tipo) {
  if (tipo === 'mentira_exitosa' && eco.partida.mentiraExitosa < 3) {
    eco.partida.mentiraExitosa += 1;
    return sumarConTopePartida(eco, 4, 'mentira_exitosa');
  }
  if (tipo === 'cachar_mentira' && eco.partida.cacharMentira < 3) {
    eco.partida.cacharMentira += 1;
    return sumarConTopePartida(eco, 3, 'cachar_mentira');
  }
  if (tipo === 'carta_baja' && eco.partida.cartaBaja < 2) {
    eco.partida.cartaBaja += 1;
    return sumarConTopePartida(eco, 2, 'carta_baja');
  }
  return 0;
}

export function registrarLogroMonedas(eco, logroId) {
  if (eco.logrosPagados.includes(logroId)) return 0;
  eco.logrosPagados.push(logroId);
  return sumarMonedasDirectas(eco, 20, `logro:${logroId}`);
}

export function registrarCopaCategoriaMonedas(eco, categoria) {
  return sumarMonedasDirectas(eco, 25, `copa:${categoria}`);
}

export function exportarProgresoConMonedas(progreso, eco) {
  const payload = {
    version: 2,
    ...progreso,
    saldo: eco.saldo,
    logrosPagados: eco.logrosPagados
  };
  return btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
}

export function importarProgresoConMonedas(codigo) {
  try {
    const obj = JSON.parse(decodeURIComponent(escape(atob(codigo.trim()))));
    if (!obj || !Array.isArray(obj.categoriasVencidas)) return null;
    // Compatibilidad con códigos viejos sin version ni saldo
    return {
      version: obj.version || 1,
      categoriasVencidas: obj.categoriasVencidas,
      reversoActivo: obj.reversoActivo || 'Clásico',
      panoActivo: obj.panoActivo || 'Bodegón',
      logros: Array.isArray(obj.logros) ? obj.logros : [],
      saldo: typeof obj.saldo === 'number' ? obj.saldo : 0,
      logrosPagados: Array.isArray(obj.logrosPagados) ? obj.logrosPagados : []
    };
  } catch (_) {
    return null;
  }
}

export function conectarEconomiaBus(eco) {
  const unsub1 = on('logro:desbloqueado', ({ id }) => registrarLogroMonedas(eco, id));
  const unsub2 = on('copa:categoria_ganada', ({ categoria }) => registrarCopaCategoriaMonedas(eco, categoria));
  const unsub3 = on('partida:nueva', () => reiniciarContadoresPartida(eco));
  return () => { unsub1(); unsub2(); unsub3(); };
}
