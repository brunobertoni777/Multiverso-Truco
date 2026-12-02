import { RIVALES } from '../src/data/rivales.js';
import {
  PERSONAJES_3D,
  EVENTOS_TELL,
  validarPersonajes3d,
  obtenerPersonaje3D
} from '../src/data/personajes3d.js';
import {
  ANIMACIONES,
  ANIMACION_POR_EVENTO,
  calcularTinteTilt,
  evaluarTellPersonaje,
  crearPersonaje3d
} from '../src/ui3d/personajes.js';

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

// --- Mini THREE de prueba: alcanza para construir, animar y liberar. ---
const conteo = { geometrias: 0, materiales: 0 };

class Vector3 {
  constructor(x = 0, y = 0, z = 0) {
    this.x = x;
    this.y = y;
    this.z = z;
  }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  setScalar(v) { this.x = v; this.y = v; this.z = v; return this; }
  copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
  clone() { return new Vector3(this.x, this.y, this.z); }
  project(camara) {
    const z = this.z - (camara?.position?.z || 0);
    const factor = 1 / Math.max(0.1, Math.abs(z) + 1);
    this.x = this.x * factor;
    this.y = this.y * factor;
    this.z = z;
    return this;
  }
}

class Euler {
  constructor() { this.x = 0; this.y = 0; this.z = 0; }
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
  getWorldPosition(destino) {
    let actual = this;
    let x = 0;
    let y = 0;
    let z = 0;
    while (actual) {
      x += actual.position.x;
      y += actual.position.y;
      z += actual.position.z;
      actual = actual.parent;
    }
    return destino.set(x, y, z);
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
class PointLight extends Object3D {
  constructor(color, intensity, distance, decay) {
    super();
    this.color = color;
    this.intensity = intensity;
    this.distance = distance;
    this.decay = decay;
  }
}

class Color {
  constructor(hex = 0) { this.hex = hex; }
  setHex(hex) { this.hex = hex; return this; }
  getHex() { return this.hex; }
}

class Geometry {
  constructor() { this.disposed = false; }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    conteo.geometrias++;
  }
}

class Material {
  constructor(opciones = {}) {
    this.color = new Color(opciones.color || 0);
    this.emissive = new Color(opciones.emissive || 0);
    this.emissiveIntensity = opciones.emissiveIntensity || 0;
    this.opacity = opciones.opacity ?? 1;
    this.disposed = false;
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    conteo.materiales++;
  }
}

const THREE_FALSO = {
  Vector3,
  Group,
  Mesh,
  PointLight,
  MeshStandardMaterial: Material,
  Color,
  SphereGeometry: Geometry,
  CapsuleGeometry: Geometry,
  BoxGeometry: Geometry,
  CylinderGeometry: Geometry,
  ConeGeometry: Geometry,
  TorusGeometry: Geometry,
  PlaneGeometry: Geometry
};

function crearEscenaFalsa() {
  return {
    children: [],
    position: new Vector3(),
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
    }
  };
}

// 1. Registro y validación de los 14 personajes.
const validacion = validarPersonajes3d();
assert(validacion.ok, `Registro 3D válido (${validacion.errores.join('; ') || 'sin errores'})`);
assert(PERSONAJES_3D.length === 14, 'Hay 14 personajes 3D');
assert(
  PERSONAJES_3D.every((p) => RIVALES.some((r) => r.id === p.id)),
  'Cada personaje 3D corresponde a un rival existente'
);
assert(
  RIVALES.every((r) => PERSONAJES_3D.some((p) => p.id === r.id)),
  'Cada rival existente tiene su personaje 3D'
);
assert(EVENTOS_TELL.length === 4, 'Los tells se conectan a los 4 eventos 2D');
{
  const eventosCubiertos = new Set(PERSONAJES_3D.flatMap((p) => p.tell.eventos));
  assert(
    EVENTOS_TELL.every((evento) => eventosCubiertos.has(evento)),
    'Hay al menos un tell 3D para cada evento 2D'
  );
}

const accesoriosEsperados = {
  san_martin: ['sombrero_epoca', 'capa'],
  sarmiento: ['levita', 'libro'],
  guemes: ['poncho', 'sombrero_gaucho'],
  messi: ['camiseta_deportiva'],
  dibu: ['camiseta_deportiva', 'guante_izq', 'guante_der'],
  maradona: ['camiseta_generica', 'pelota'],
  momo: ['auriculares', 'microfono'],
  spreen: ['auriculares_gamer'],
  davoo: ['buzo', 'silbato'],
  pinarello: ['camara', 'anteojos'],
  dross: ['capucha_oscura'],
  pombero: ['sombrero_chico', 'silbato'],
  luz_mala: ['luz_flotante'],
  lobizon: ['orejas_lobo', 'garras_izq', 'garras_der']
};
for (const [id, esperados] of Object.entries(accesoriosEsperados)) {
  const personaje = obtenerPersonaje3D(id);
  const ids = (personaje.accesorios || []).map((a) => a.id);
  assert(
    esperados.every((accesorio) => ids.includes(accesorio)),
    `${id}: accesorios característicos presentes`
  );
}

// 2. Tell correcto atado al evento correcto y sólo cuando miente.
for (const personaje of PERSONAJES_3D) {
  const eventoCorrecto = personaje.tell.eventos[0];
  assert(
    evaluarTellPersonaje(personaje, eventoCorrecto, true) === personaje.tell.id,
    `${personaje.id}: tell correcto con ${eventoCorrecto}`
  );
  assert(
    evaluarTellPersonaje(personaje, eventoCorrecto, false) === null,
    `${personaje.id}: no hay tell si no miente`
  );
  const eventoIncorrecto = EVENTOS_TELL.find((e) => !personaje.tell.eventos.includes(e));
  assert(
    evaluarTellPersonaje(personaje, eventoIncorrecto, true) === null,
    `${personaje.id}: no dispara el tell con el evento equivocado`
  );
}

assert(
  ANIMACION_POR_EVENTO.envido === 'cantar' &&
  ANIMACION_POR_EVENTO.truco === 'cantar' &&
  ANIMACION_POR_EVENTO.carta === 'tirarCarta' &&
  ANIMACION_POR_EVENTO.ganar_partida === 'festejar' &&
  ANIMACION_POR_EVENTO.perder_partida === 'abatirse',
  'Los eventos del juego se mapean a las animaciones esperadas'
);

// 3. Los 14 cargan, se animan, disparan su tell y se liberan sin fugas.
for (const personaje of PERSONAJES_3D) {
  const escena = crearEscenaFalsa();
  const vista = crearPersonaje3d({
    THREE: THREE_FALSO,
    escena,
    personajeId: personaje.id,
    reducido: false
  });

  assert(vista.grupo.children.length > 0, `${personaje.id}: construye el grupo 3D`);
  assert(vista.estado.partes > 0, `${personaje.id}: tiene partes animables`);

  vista.actualizar(0.016);
  for (const animacion of ANIMACIONES) {
    vista.disparar(animacion);
    vista.actualizar(0.016);
    assert(
      vista.estado.clips.includes(animacion),
      `${personaje.id}: se anima con ${animacion}`
    );
  }

  const evento = personaje.tell.eventos[0];
  const resultado = vista.alEvento(evento, { mintiendo: true });
  assert(resultado.tell === personaje.tell.id, `${personaje.id}: alEvento dispara su tell`);
  assert(
    vista.estado.clips.includes(personaje.tell.id),
    `${personaje.id}: el tell queda activo en la animación`
  );

  vista.actualizar(0.1);
  const ancla = vista.obtenerAnclaCabeza();
  assert(
    Number.isFinite(ancla.x) && Number.isFinite(ancla.y) && ancla.y > 1,
    `${personaje.id}: ancla del globo sobre la cabeza`
  );

  const recursosAntes = conteo.geometrias + conteo.materiales;
  vista.dispose();
  const recursosDespues = conteo.geometrias + conteo.materiales;
  assert(
    recursosDespues > recursosAntes,
    `${personaje.id}: libera geometrías y materiales`
  );
  assert(vista.grupo.parent === null, `${personaje.id}: sale de la escena`);
  assert(vista.estado.recursos === 0, `${personaje.id}: registro de recursos vacío`);
  vista.dispose();
  assert(vista.estado.dispuesto, `${personaje.id}: dispose es idempotente`);
}

// 4. Tilt: postura, color de piel y temblor distintos al estado normal.
{
  const escena = crearEscenaFalsa();
  const vista = crearPersonaje3d({
    THREE: THREE_FALSO,
    escena,
    personajeId: 'san_martin'
  });
  vista.setTilteado(false);
  vista.actualizar(0.1);
  const normal = {
    color: vista.estado.colorPiel,
    cabeza: vista.estado.postura.cabeza,
    x: vista.estado.desplazamiento.x
  };

  vista.setTilteado(true);
  vista.actualizar(0.1);
  const tilt = {
    color: vista.estado.colorPiel,
    cabeza: vista.estado.postura.cabeza,
    x: vista.estado.desplazamiento.x
  };

  assert(tilt.color !== normal.color, 'Tilt: el color de piel se enrojece');
  assert(tilt.cabeza > normal.cabeza + 0.05, 'Tilt: la cabeza baja y cambia la postura');
  assert(tilt.x !== normal.x, 'Tilt: hay temblor leve lateral');
  assert(
    calcularTinteTilt(0xd8a37a) !== 0xd8a37a,
    'Tinte de tilt calculado de forma procedural'
  );
  assert(vista.estado.tilteado === true, 'El estado interno queda tilteado');
  vista.dispose();
}

// 5. Extensibilidad: un personaje nuevo se define sólo con datos.
{
  const base = PERSONAJES_3D[0];
  const nuevo = {
    ...base,
    id: 'personaje_nuevo',
    nombre: 'Personaje Nuevo',
    paleta: { ...base.paleta, ropa: 0x00ff00 },
    tell: {
      ...base.tell,
      id: 'tell_nuevo',
      eventos: ['truco'],
      evento: 'truco'
    }
  };
  const escena = crearEscenaFalsa();
  const vista = crearPersonaje3d({
    THREE: THREE_FALSO,
    escena,
    personaje: nuevo
  });
  assert(vista.grupo.name.includes('personaje_nuevo'), 'Personaje nuevo construido desde datos');
  assert(
    vista.alEvento('truco', { mintiendo: true }).tell === 'tell_nuevo',
    'El personaje nuevo usa su propio tell sin tocar la lógica'
  );
  vista.dispose();
}

console.log(`RESUMEN ETAPA 12B: ${ok} OK, ${fallo} FALLO`);
if (fallo > 0) process.exit(1);
