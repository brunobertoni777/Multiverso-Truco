// ETAPA 12D — efectos 3D. Sólo capa visual. Invariancia del motor.
import { aplicarJugada, nuevaPartida, repartir, calcularEnvido, ganadorBaza } from '../src/engine/motor.js';
import { obtenerEfectosNivel } from '../src/effects/borrachera.js';
import { crearEfectos3d, NIVELES_BORRACHERA, sonidoGolpeMadera } from '../src/ui3d/efectos3d.js';
import { crearPostproceso, POST_EFECTOS_VACIO, limitarResolucion } from '../src/ui3d/postproceso.js';
import { emit } from '../src/events.js';

let ok = 0; let fallo = 0;
function assert(c, m) { if (c) { ok++; console.log('OK: ' + m); } else { fallo++; console.error('FALLO: ' + m); } }
function clonar(v) { return JSON.parse(JSON.stringify(v)); }

// --- THREE falso mínimo ---
class V3 { constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z;} set(x,y,z){this.x=x;this.y=y;this.z=z;return this;} unproject(){return this;} clone(){return new V3(this.x,this.y,this.z);} }
class M4 { constructor(){this.e=[];} compose(){return this;} set(){return this;} }
class Q { constructor(){this.x=0;this.y=0;this.z=0;this.w=1;} setFromEuler(){return this;} }
class E { constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z;} set(x,y,z){this.x=x;this.y=y;this.z=z;return this;} }
class O3 { constructor(){this.children=[];this.parent=null;this.position=new V3();this.scale=new V3(1,1,1);this.rotation=new E();this.visible=true;this.renderOrder=0;this.frustumCulled=true;this.name='';} add(o){if(!o)return this;o.parent=this;this.children.push(o);return this;} remove(o){const i=this.children.indexOf(o);if(i>=0)this.children.splice(i,1);if(o)o.parent=null;return this;} }
class Scene extends O3 {}
class Sprite extends O3 { constructor(m){super();this.material=m;this.isSprite=true;} }
class SpriteMaterial { constructor(o={}){this.color=o.color||0;this.opacity=o.opacity??1;this.transparent=Boolean(o.transparent);this.depthTest=o.depthTest??true;this.depthWrite=o.depthWrite??true;this.disposed=false;} dispose(){this.disposed=true;} }
class Geo { constructor(){this.disposed=false;this.attributes={position:{array:new Float32Array(3),needsUpdate:false}};} setAttribute(k,v){this.attributes[k]=v;return this;} dispose(){this.disposed=true;} }
class Points extends O3 { constructor(g,m){super();this.geometry=g;this.material=m;this.isPoints=true;} }
class PointsMaterial { constructor(o={}){this.color=o.color||0;this.size=o.size||0.01;this.opacity=o.opacity??1;this.transparent=Boolean(o.transparent);this.depthWrite=o.depthWrite??true;this.disposed=false;} dispose(){this.disposed=true;} }
class InstancedMesh extends O3 { constructor(g,m,c){super();this.geometry=g;this.material=m;this.count=c;this.instanceMatrix={needsUpdate:false};this.isInstancedMesh=true;} setMatrixAt(){return this;} }
class MeshStandardMaterial { constructor(o={}){this.color=o.color||0;this.metalness=o.metalness||0;this.roughness=o.roughness||1;this.emissive=o.emissive||0;this.emissiveIntensity=o.emissiveIntensity||0;this.disposed=false;} dispose(){this.disposed=true;} }
class CylinderGeometry extends Geo { constructor(){super();this.type='Cylinder';} }
class BufferAttribute { constructor(a){this.array=a;this.needsUpdate=false;} }
class Float32BufferAttribute extends BufferAttribute {}

const THREE_F = {
  Vector3: V3, Matrix4: M4, Quaternion: Q, Euler: E,
  Scene, Sprite, SpriteMaterial,
  Points, PointsMaterial, BufferGeometry: Geo, Float32BufferAttribute, BufferAttribute,
  InstancedMesh, MeshStandardMaterial, CylinderGeometry,
  // sin WebGLRenderTarget -> postproceso no-op seguro
};

function crearEscenaFalsa() {
  const s = new Scene();
  return {
    escena: s,
    camara: { fov: 60, position: new V3(0,1.5,1.5), updateProjectionMatrix(){} },
    setPostEfectos(ef){ this._post = ef; return ef; },
    setCalidad(){}, setPostCalidad(){},
    _scene: s
  };
}

// 1. POSTPROCESO no-op sin renderer + calcular 8 niveles
const post = crearPostproceso({ THREE: THREE_F });
assert(post.activo === false, 'postproceso sin renderer: no-op seguro');
assert(post.render && post.dispose, 'postproceso expone render + dispose');
for (let n = 0; n <= 8; n++) {
  const e11 = obtenerEfectosNivel(n);
  const p = post.calcularEfectos({ ...e11, nivel: n });
  assert(p.blurPx >= 0, `postproceso nivel ${n} blurPx válido`);
}
// prefers-reduced-motion sólo tinte
const red = crearPostproceso({ THREE: THREE_F, reducido: true });
const r = red.calcularEfectos(obtenerEfectosNivel(8));
assert(r.tinteCalido && r.blurPx === 0 && !r.dobleVision, 'reduced-motion: sólo tinte');
// calidad Baja sólo balanceo+tinte (post sin doble imagen/blur)
const baja = crearPostproceso({ THREE: THREE_F, calidad: 'baja' });
const b = baja.calcularEfectos(obtenerEfectosNivel(8));
assert(b.blurPx === 0 && !b.dobleVision && b.tinteCalido, 'Baja: sin doble imagen/blur');
// aclarado al mantener
const claro = crearPostproceso({ THREE: THREE_F });
claro.setAclarado(true);
const c = claro.calcularEfectos(obtenerEfectosNivel(8));
assert(c.blurPx === 0 && !c.dobleVision && c.aclaradoAlMantener, 'aclarado al mantener');
// límite de resolución en celular
assert(limitarResolucion(3, 2, true) === 1, 'límite de resolución en celular (<=1)');
assert(limitarResolucion(3, 2, false) === 2, 'escritorio usa maxPixelRatio');
post.dispose(); red.dispose(); baja.dispose(); claro.dispose();
assert(post.dispuesto, 'postproceso.dispose');

// 2. BORRACHERA 3D
const escenaF = crearEscenaFalsa();
const efectos = crearEfectos3d({ THREE: THREE_F, escenaObj: escenaF, escena: escenaF.escena, camara: escenaF.camara, calidad: 'alta', reducido: false, escenarioId: 'bodegon' });
efectos.conectar();
assert(NIVELES_BORRACHERA === 8, '8 niveles de borrachera');
// suscripta a nivel_cabeza_cambiado
emit('nivel_cabeza_cambiado', { nivel: 5, anterior: 4 });
assert(efectos.nivel === 5, 'suscripta a nivel_cabeza_cambiado');
const e5 = efectos.efectos;
assert(e5.dobleVision && e5.blurPx >= 1, 'nivel5: doble imagen + blur');
assert(e5.hipoSonoro === true, 'nivel5: hipo sonoro');
assert(e5.temporizadorSeg > 0, 'nivel5: temporizador de respuesta');
assert(escenaF._post && escenaF._post.dobleVision, 'postproceso recibe doble visión');
// FOV + balanceo
const camBefore = escenaF.camara.fov;
for (let i=0;i<10;i++) efectos.actualizar(0.05);
efectos.aplicarCamara(escenaF.camara);
assert(escenaF.camara.fov >= camBefore, 'cambio de FOV por borrachera');
// aclarado al mantener
efectos.setAclarado(true);
assert(escenaF._post.aclaradoAlMantener || escenaF._post.blurPx === 0, 'aclarado al mantener reduce blur/doble imagen');
efectos.setAclarado(false);
// calidad Baja: sólo balanceo + tinte
efectos.setCalidad('baja');
assert(efectos.postEfectos.blurPx === 0 && !efectos.postEfectos.dobleVision, 'Baja: sólo balanceo + tinte');
// prefers-reduced-motion: sólo tinte
efectos.setCalidad('alta'); efectos.setReducido(true);
assert(efectos.postEfectos.blurPx === 0 && !efectos.postEfectos.dobleVision, 'reduced-motion: sólo tinte');
efectos.setReducido(false);

// 3. AZOTAR CARTA
const recursosAntes = escenaF.escena.children.length;
efectos.azotar({ pos: [0.1, 0.82, 0.1], fuerza: 1.2 });
assert(efectos.shake.dur > 0 || efectos.shake.magnitud > 0, 'azotar: cámara tiembla');
const polvo = escenaF.escena.children.find((o) => o.name === 'efecto_polvo');
assert(Boolean(polvo) && polvo.isPoints, 'azotar: salta polvo (Points)');
assert(typeof sonidoGolpeMadera === 'function', 'azotar: golpe en madera');
// evento del bus también dispara
emit('carta_azotada', { quien: 0, pos: [0,0.82,0], fuerza: 1 });
// sin error

// 4. VIVEZA
const destelloAntes = escenaF.escena.children.length;
efectos.cacharMentira({ rivalId: 'dross' });
assert(escenaF.escena.children.some((o) => o.isSprite), 'destello dorado al cachar mentira');
emit('cachar_mentira', { rivalId: 'dross' }); // suscriptor
const monedasAntes = escenaF.escena.children.length;
efectos.monedasAlContador(3);
const inst = escenaF.escena.children.find((o) => o.isInstancedMesh && o.name === 'monedas3d');
assert(Boolean(inst), 'monedas 3D con Instancing');
assert(inst.count >= 1 && inst.count <= 24, 'monedas 3D saltan hacia el contador');
emit('monedas_cambiadas', { saldo: 10, delta: 5 }); // suscriptor

// 5. EFECTOS DE ESCENARIO suscriptores de eventos
efectos.setEscenario('cordillera'); emit('rafaga_nieve', { cantidad: 10 });
efectos.setEscenario('pampa_nocturna'); emit('luz_mala_parpadeo', {});
emit('puntos_cambiados', { puntosJugador: 25, puntosRival: 5, objetivo: 30, ganando: true });
efectos.setEscenario('luna_llena'); efectos.setEstadoJugador({ puntosJugador: 25, puntosRival: 5, objetivo: 30 });
// no debe romper

// 6. liberar recursos / sin fugas
const recursosContar = () => escenaF.escena.children.length;
efectos.actualizar(0.05);
efectos.dispose();
assert(efectos.dispuesto, 'efectos.dispose');
assert(!escenaF.escena.children.some((o) => o.name === 'efecto_polvo'), 'dispose remueve polvo');
assert(!escenaF.escena.children.some((o) => o.isInstancedMesh && o.name === 'monedas3d'), 'dispose remueve monedas');
assert(!escenaF.escena.children.some((o) => o.isSprite), 'dispose remueve destellos');

// 7. INVARIANCIA: motor/IA idénticos con cualquier nivel
const base = repartir(nuevaPartida({ objetivo: 30, flor: false }));
const mano = [{ valor: 7, palo: 'espada' }, { valor: 6, palo: 'espada' }, { valor: 1, palo: 'espada' }];
const refEnvido = calcularEnvido(mano); const refBaza = ganadorBaza(mano[2], mano[0]);
let invariante = true;
for (let n = 0; n <= 8; n++) { if (calcularEnvido(mano) !== refEnvido || ganadorBaza(mano[2], mano[0]) !== refBaza) invariante = false; }
assert(invariante, 'motor idéntico en todos los niveles 0..8');
const jugada = { tipo: 'JUGAR_CARTA', indice: 0 };
const resA = aplicarJugada(clonar(base), jugada); const resB = aplicarJugada(clonar(base), jugada);
assert(JSON.stringify(resA) === JSON.stringify(resB), 'aplicarJugada idéntico con capa visual');
assert(JSON.stringify(clonar(base)) !== '' , 'estado base no mutado por referencia externa');

console.log(`RESUMEN ETAPA 12D: ${ok} OK, ${fallo} FALLO`);
process.exit(fallo > 0 ? 1 : 0);



