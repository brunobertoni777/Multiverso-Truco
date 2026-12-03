import { RIVALES } from '../src/data/rivales.js';
import { ESCENARIOS } from '../src/data/escenarios.js';
import {
  ESCENARIOS_3D,
  ESCENARIOS_3D_POR_ID,
  ANIMACIONES_AMBIENTE,
  TIPOS_PARTICULAS,
  TRANSICION_MS,
  MAX_OBJETOS_ANIMADOS,
  COLOR_CARTA_3D,
  COLOR_BOTON_3D,
  COLOR_TEXTO_BOTON_3D,
  validarEscenarios3d,
  validarLegibilidadEscenarios,
  calcularContraste,
  obtenerEscenario3d
} from '../src/data/escenarios3d.js';
import { VARIANTES_BODEGON } from '../src/data/escenariosBodegon.js';
import {
  crearEscenarios3d,
  construirEscenario3d
} from '../src/ui3d/escenarios3d.js';
import { obtenerAjustesCalidad } from '../src/ui3d/escena.js';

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

// --- Mini THREE de prueba: construye, anima, transiciona y libera. ---
const conteo = { geometrias: 0, materiales: 0, disposiciones: 0 };

class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
  clone() { return new Vector3(this.x, this.y, this.z); }
}

class Euler {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
}

class Object3D {
  constructor() {
    this.children = [];
    this.parent = null;
    this.position = new Vector3();
    this.rotation = new Euler();
    this.scale = new Vector3(1, 1, 1);
    this.userData = {};
    this.name = '';
  }
  add(...objetos) {
    for (const objeto of objetos) {
      if (!objeto) continue;
      if (objeto.parent) objeto.parent.remove(objeto);
      objeto.parent = this;
      this.children.push(objeto);
    }
    return this;
  }
  remove(objeto) {
    const indice = this.children.indexOf(objeto);
    if (indice >= 0) this.children.splice(indice, 1);
    if (objeto) objeto.parent = null;
    return this;
  }
  traverse(fn) {
    fn(this);
    for (const hijo of this.children) hijo.traverse(fn);
  }
}

class Group extends Object3D {}
class Mesh extends Object3D {
  constructor(geometry, material) {
    super();
    this.geometry = geometry;
    this.material = material;
    this.isMesh = true;
    this.castShadow = false;
    this.receiveShadow = false;
  }
}
class Points extends Mesh {
  constructor(geometry, material) {
    super(geometry, material);
    this.isPoints = true;
  }
}
class Color {
  constructor(hex = 0) { this.hex = hex; }
  setHex(hex) { this.hex = hex; return this; }
  getHex() { return this.hex; }
}
class Geometry {
  constructor() { this.disposed = false; }
  setAttribute(nombre, atributo) { this[nombre] = atributo; return this; }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    conteo.geometrias++;
    conteo.disposiciones++;
  }
}
class Material {
  constructor(opciones = {}) {
    this.color = new Color(opciones.color || 0);
    this.emissive = new Color(opciones.emissive || 0);
    this.emissiveIntensity = opciones.emissiveIntensity || 0;
    this.opacity = opciones.opacity ?? 1;
    this.transparent = Boolean(opciones.transparent);
    this.disposed = false;
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    conteo.materiales++;
    conteo.disposiciones++;
  }
}
class Light extends Object3D {
  constructor(color, intensity, distance) {
    super();
    this.color = new Color(color || 0);
    this.intensity = intensity ?? 1;
    this.distance = distance;
    this.castShadow = false;
    this.shadow = {
      bias: 0,
      map: null,
      mapSize: { x: 0, y: 0, set(x, y) { this.x = x; this.y = y; } }
    };
  }
}
class SpotLight extends Light {
  constructor(color, intensity, distance) {
    super(color, intensity, distance);
    this.target = new Object3D();
  }
}

const THREE_FALSO = {
  Vector3,
  Group,
  Mesh,
  Points,
  PointLight: Light,
  SpotLight,
  HemisphereLight: Light,
  AmbientLight: Light,
  MeshStandardMaterial: Material,
  MeshBasicMaterial: Material,
  PointsMaterial: Material,
  BufferGeometry: Geometry,
  Float32BufferAttribute: class { constructor(array) { this.array = array; this.needsUpdate = false; } },
  Color,
  Fog: class { constructor(color, near, far) { this.color = color; this.near = near; this.far = far; } },
  SphereGeometry: Geometry,
  CapsuleGeometry: Geometry,
  BoxGeometry: Geometry,
  CylinderGeometry: Geometry,
  ConeGeometry: Geometry,
  TorusGeometry: Geometry,
  PlaneGeometry: Geometry,
  DoubleSide: 2
};

function crearEscenaFalsa() {
  return {
    children: [],
    background: null,
    fog: null,
    add(objeto) {
      if (!this.children.includes(objeto)) {
        this.children.push(objeto);
        objeto.parent = this;
      }
      return this;
    },
    remove(objeto) {
      const indice = this.children.indexOf(objeto);
      if (indice >= 0) this.children.splice(indice, 1);
      if (objeto) objeto.parent = null;
      return this;
    },
    traverse(fn) {
      fn(this);
      for (const hijo of this.children) hijo.traverse(fn);
    }
  };
}

function buscarPorNombre(raiz, nombre) {
  let encontrado = null;
  raiz.traverse((objeto) => {
    if (!encontrado && objeto.name === nombre) encontrado = objeto;
  });
  return encontrado;
}

// 1. Registro: 15 escenarios (14 rivales + bodegón) y datos completos.
const validacion = validarEscenarios3d();
assert(validacion.ok, `Registro 3D válido (${validacion.errores.join('; ') || 'sin errores'})`);
assert(ESCENARIOS_3D.length === 15, 'Hay 15 escenarios 3D');
assert(new Set(ESCENARIOS_3D.map((e) => e.id)).size === 15, 'Los ids de escenario son únicos');
assert(
  RIVALES.every((r) => ESCENARIOS_3D.some((e) => e.id === r.escenarioId)),
  'Cada rival tiene su escenario 3D'
);
assert(
  ESCENARIOS.filter((e) => e.id !== 'bodegon').every((e) => ESCENARIOS_3D_POR_ID[e.id]),
  'Todos los escenarios 2D existentes tienen su versión 3D'
);
for (const escenario of ESCENARIOS_3D) {
  const claves = ['id', 'fondo', 'niebla', 'luces', 'props', 'particulas', 'animacionesAmbiente', 'pano', 'variantes'];
  assert(
    claves.every((clave) => clave in escenario),
    `${escenario.id}: contiene el contrato de datos completo`
  );
  assert(
    escenario.animacionesAmbiente.every((animacion) => ANIMACIONES_AMBIENTE.includes(animacion)),
    `${escenario.id}: animaciones de ambiente conocidas`
  );
  assert(
    escenario.particulas && TIPOS_PARTICULAS.includes(escenario.particulas.tipo),
    `${escenario.id}: usa Points con un tipo de partícula válido (${escenario.particulas.tipo})`
  );
}
assert(
  Object.keys(VARIANTES_BODEGON).every((id) => ESCENARIOS_3D_POR_ID.bodegon.variantes[id]),
  'El bodegón tiene el detalle 3D de los 14 personajes'
);
assert(
  ESCENARIOS_3D.every((e) => e.id === 'bodegon' || Object.keys(e.variantes).length === 0),
  'Sólo el bodegón define variantes de personaje'
);
assert(TRANSICION_MS === 600, 'La transición entre escenarios dura 600 ms');
assert(MAX_OBJETOS_ANIMADOS === 30, 'El presupuesto de objetos animados es 30');

// 2. Los 15 escenarios cargan en las 3 calidades con sus luces y partículas.
for (const calidad of ['alta', 'media', 'baja']) {
  const ajustes = obtenerAjustesCalidad(calidad);
  for (const escenario of ESCENARIOS_3D) {
    const escena = crearEscenaFalsa();
    const vista = construirEscenario3d({
      THREE: THREE_FALSO,
      escenarioId: escenario.id,
      calidad,
      escena
    });
    assert(vista.grupo.children.length > 0, `${escenario.id}/${calidad}: carga sin errores`);
    assert(vista.estado.objetosAnimados <= MAX_OBJETOS_ANIMADOS, `${escenario.id}/${calidad}: respeta el máximo de 30 animados (${vista.estado.objetosAnimados})`);
    assert(vista.estado.particulas === 1, `${escenario.id}/${calidad}: construye partículas con Points`);
    assert(vista.estado.luces >= 2, `${escenario.id}/${calidad}: tiene luz ambiental y principal`);
    assert(vista.grupo.parent === escena, `${escenario.id}/${calidad}: se agrega a la escena`);
    let sombras = 0;
    vista.grupo.traverse((objeto) => {
      if (objeto.castShadow) sombras++;
    });
    if (ajustes.sombras) {
      assert(sombras > 0, `${escenario.id}/${calidad}: usa sombras en calidad ${calidad}`);
    } else {
      assert(sombras === 0, `${escenario.id}/${calidad}: no usa sombras en calidad Baja`);
    }
    if (calidad === 'baja') {
      assert(escena.fog === null, `${escenario.id}/baja: desactiva la niebla de calidad`);
    } else {
      assert(escena.fog !== null, `${escenario.id}/${calidad}: aplica la niebla del escenario`);
    }
    vista.actualizar(0.016);
    const recursosAntes = vista.recursos;
    assert(recursosAntes > 0, `${escenario.id}/${calidad}: registra recursos para liberar`);
    vista.dispose();
    assert(vista.recursos === 0, `${escenario.id}/${calidad}: libera todos sus recursos`);
    assert(vista.grupo.parent === null, `${escenario.id}/${calidad}: sale de la escena`);
    assert(vista.dispuesto, `${escenario.id}/${calidad}: dispose es idempotente`);
    vista.dispose();
  }
}

// 3. Cambiar de rival/escenario libera el anterior, no acumula escenas.
{
  const escena = crearEscenaFalsa();
  const overlay = { style: { opacity: '0' } };
  const control = crearEscenarios3d({
    THREE: THREE_FALSO,
    escena,
    escenarioId: 'cordillera',
    calidad: 'alta',
    overlay
  });
  const anterior = control.grupo;
  const recursosAnteriores = control.estado.recursos;
  const disposicionesAntes = conteo.disposiciones;
  control.cambiarEscenario('estadio_inexistente');
  assert(control.estado.id === 'bodegon', 'Un escenario desconocido cae en el bodegón');
  assert(anterior.parent === null, 'Cambiar de rival saca la escena anterior');
  assert(conteo.disposiciones > disposicionesAntes, 'Cambiar de rival libera recursos del anterior');
  assert(!escena.children.includes(anterior), 'La escena anterior no queda colgada de la escena');
  assert(escena.children.includes(control.grupo), 'Sólo la escena nueva permanece en la escena');
  assert(recursosAnteriores > 0 && control.estado.recursos > 0, 'La escena nueva vuelve a registrar sus propios recursos');

  // Transición de 600 ms: overlay, cámara y fin.
  const antes = control.estado;
  control.cambiarEscenario('monte', { transicion: true });
  assert(control.estado.transicionando, 'Cambiar de escenario inicia la transición');
  control.actualizar(0.3);
  const aMitad = control.obtenerOffsetCamara();
  assert(
    Math.abs(aMitad.x) > 0.01 || Math.abs(aMitad.z) > 0.01,
    'La transición mueve brevemente la cámara'
  );
  const p = Number(overlay.style.opacity);
  assert(p > 0 && p < 1, 'La transición hace fundido con el overlay');
  control.actualizar(0.35);
  assert(!control.estado.transicionando, 'La transición termina a los 600 ms');
  assert(control.estado.progresoTransicion === 1, 'La transición llega al 100%');
  assert(control.obtenerOffsetCamara().x === 0, 'La cámara vuelve a su posición base');
  assert(antes.id !== control.estado.id, 'El control quedó en el escenario nuevo');
  control.dispose();
  assert(control.dispuesto && control.grupo === null, 'El control libera la escena al desmontarse');
}

// 4. Calidad conmutable sin fugas.
{
  const escena = crearEscenaFalsa();
  const control = crearEscenarios3d({
    THREE: THREE_FALSO,
    escena,
    escenarioId: 'cordillera',
    calidad: 'alta'
  });
  const grupoAlta = control.grupo;
  control.setCalidad('baja');
  assert(control.estado.calidad === 'baja', 'El escenario cambia a calidad Baja');
  assert(grupoAlta.parent === null, 'Cambiar de calidad libera la escena anterior');
  let sombras = 0;
  control.grupo.traverse((objeto) => { if (objeto.castShadow) sombras++; });
  assert(sombras === 0, 'En Baja no hay sombras tras cambiar la calidad');
  control.setCalidad('media');
  assert(control.estado.calidad === 'media', 'El escenario vuelve a calidad Media');
  control.dispose();
}

// 5. Variante bodegón con el detalle 3D de cada personaje.
for (const rival of RIVALES) {
  const escena = crearEscenaFalsa();
  const vista = construirEscenario3d({
    THREE: THREE_FALSO,
    escenarioId: 'bodegon',
    detalleRival: rival.id,
    calidad: 'media',
    escena
  });
  assert(
    Boolean(buscarPorNombre(vista.grupo, `detalle_${rival.id}`)),
    `Bodegón: incluye el detalle 3D de ${rival.id}`
  );
  vista.dispose();
}

// 6. La Luz Mala se acerca cuando el jugador va ganando.
{
  const escena = crearEscenaFalsa();
  const control = crearEscenarios3d({
    THREE: THREE_FALSO,
    escena,
    escenarioId: 'pampa_nocturna',
    calidad: 'alta'
  });
  const luz = buscarPorNombre(control.grupo, 'luz_fantasma');
  assert(Boolean(luz), 'Campo de la Luz Mala: existe la luz fantasma');
  const zInicial = luz.position.z;
  control.setEstadoJugador({ puntosJugador: 0, puntosRival: 15, objetivo: 30, ganando: false });
  for (let i = 0; i < 40; i++) control.actualizar(0.05);
  const zPerdiendo = luz.position.z;
  control.setEstadoJugador({ puntosJugador: 28, puntosRival: 5, objetivo: 30, ganando: true });
  for (let i = 0; i < 120; i++) control.actualizar(0.05);
  assert(luz.position.z > zPerdiendo, 'La Luz Mala se acerca al jugador cuando va ganando');
  assert(luz.position.z > zInicial, 'La luz fantasma avanza desde el fondo del campo');
  control.dispose();
}

// 7. Legibilidad: cartas y botones con contraste suficiente en los 15 escenarios.
const legibilidad = validarLegibilidadEscenarios();
assert(legibilidad.ok, `Cartas y botones legibles en todos los escenarios (${legibilidad.errores.join('; ') || 'sin errores'})`);
for (const escenario of ESCENARIOS_3D) {
  const contrasteCarta = calcularContraste(COLOR_CARTA_3D, escenario.fondo);
  const contrasteBoton = calcularContraste(COLOR_TEXTO_BOTON_3D, COLOR_BOTON_3D);
  assert(contrasteCarta >= 4.5, `${escenario.id}: cartas con contraste ${contrasteCarta.toFixed(2)}`);
  assert(contrasteBoton >= 4.5, `${escenario.id}: botones con contraste ${contrasteBoton.toFixed(2)}`);
}
assert(
  ESCENARIOS_3D.every((e) => e.luces.some((l) => l.tipo === 'principal')),
  'Todos los escenarios tienen luz principal sobre la zona de cartas'
);

// 8. Los ambientes sonoros de 11D siguen disponibles por evento, sin cambios.
for (const escenario of ESCENARIOS) {
  assert(Boolean(escenario.ambiente), `${escenario.id}: conserva su ambiente sonoro de 11D`);
}
assert(
  obtenerEscenario3d('inexistente').id === 'bodegon',
  'Un id inválido cae en el bodegón sin romper la carga'
);

console.log(`RESUMEN ETAPA 12C: ${ok} OK, ${fallo} FALLO`);
if (fallo > 0) process.exit(1);
