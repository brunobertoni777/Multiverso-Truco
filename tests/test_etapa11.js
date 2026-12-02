import { DIALOGOS_BODEGON, obtenerDialogoBodegon } from '../src/dialogs/dialogosBodegon.js';
import { frecuenciaFiltroNivel } from '../src/audio/audioBodegon.js';
import { LOGROS, desbloquearLogro } from '../src/modes/logros.js';
import { crearEconomia, registrarLogroMonedas } from '../src/economy/monedas.js';
import { crearProgreso } from '../src/modes/extensiones.js';

let ok = 0;
let fallo = 0;
function assert(cond, msg) {
  if (cond) {
    ok++;
    console.log(`OK: ${msg}`);
  } else {
    fallo++;
    console.error(`FALLO: ${msg}`);
  }
}

// 1. Diálogos nuevos: mínimo 3 líneas por categoría
const cats = ['bebida', 'pasado', 'hecho_pelota', 'gana_pasado'];
assert(cats.every(c => Array.isArray(DIALOGOS_BODEGON[c]) && DIALOGOS_BODEGON[c].length >= 3), 'Diálogos de bodegón tienen >=3 líneas por categoría');
assert(typeof obtenerDialogoBodegon('pasado') === 'string', 'obtenerDialogoBodegon retorna texto');

// 2. Filtro pasa-bajos según nivel de cabeza
assert(frecuenciaFiltroNivel(0) > frecuenciaFiltroNivel(8), 'Filtro pasa-bajos baja el brillo del ambiente según el nivel');

// 3. 6 logros nuevos en registro + pago por sistema 11A
const nuevos = ['primer_trago', 'mozo_vip', 'sobrio_de_ley', 'cabeza_fria', 'se_la_banca', 'abstemio'];
const prog = crearProgreso();
const eco = crearEconomia(0);
for (const id of nuevos) {
  assert(LOGROS.some(l => l.id === id), `Logro ${id} registrado`);
  desbloquearLogro(prog, id);
  registrarLogroMonedas(eco, id);
}
assert(eco.saldo === nuevos.length * 20, `6 logros nuevos pagan ${nuevos.length * 20} monedas`);

console.log(`RESUMEN ETAPA 11D: ${ok} OK, ${fallo} FALLO`);
if (fallo > 0) process.exit(1);
