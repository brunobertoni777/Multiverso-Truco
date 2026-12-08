// Runtime de escenarios 3D livianos.
// Construye la escena a partir del registro declarativo de
// src/data/escenarios3d.js, sin modelos ni texturas externas.
//
// Cada cambio de escenario libera geometrías, materiales, texturas y luces del
// anterior. El fondo, la niebla y las luces atmosféricas viven acá; la mesa, las
// cartas y los botones siguen siendo responsabilidad de escena.js/main3d.js.
//
// La transición visual dura TRANSICION_MS (600 ms): fundido del overlay que
// provee main3d y un desplazamiento breve de cámara. El ambiente sonoro no se
// toca desde este módulo: main3d conserva el evento de audio de la etapa 11D.

import {
  obtenerEscenario3d,
  TRANSICION_MS,
  MAX_OBJETOS_ANIMADOS
} from '../data/escenarios3d.js';

export { TRANSICION_MS, MAX_OBJETOS_ANIMADOS };

const SOMBRAS_POR_CALIDAD = { alta: true, media: true, baja: false };
const FACTOR_PARTICULAS = { alta: 1, media: 0.62, baja: 0.36 };

const PALETA_LED = [0xa855f7, 0x22d3ee, 0xf43f5e, 0x39ff88, 0xfacc15, 0xf472b6];
const PALETA_RGB = [0x22d3ee, 0xf43f5e, 0xa855f7, 0x39ff88, 0xfacc15];

function normalizarCalidad(calidad) {
  return Object.prototype.hasOwnProperty.call(SOMBRAS_POR_CALIDAD, calidad) ? calidad : 'alta';
}

function crearRegistroDisposables() {
  const recursos = new Set();
  return {
    agregar(recurso) {
      if (recurso && typeof recurso.dispose === 'function') recursos.add(recurso);
      return recurso;
    },
    agregarTodos(lista) {
      if (lista) for (const recurso of lista) this.agregar(recurso);
      return lista;
    },
    quitar(recurso) {
      recursos.delete(recurso);
      return recurso;
    },
    get tamano() {
      return recursos.size;
    },
    disponer() {
      for (const recurso of recursos) {
        try {
          recurso.dispose();
        } catch (_) {
          // Un recurso ya liberado no debe romper el cambio de escenario.
        }
      }
      recursos.clear();
    }
  };
}

function crearRng(semilla) {
  let s = (semilla >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function aplicarTransformacion(objeto, def) {
  if (!objeto) return;
  const [x, y, z] = def.pos || [0, 0, 0];
  const [rx, ry, rz] = def.rot || [0, 0, 0];
  const [sx, sy, sz] = def.escala || [1, 1, 1];
  objeto.position.set(x, y, z);
  objeto.rotation.set(rx, ry, rz);
  objeto.scale.set(sx, sy, sz);
  if (def.id) objeto.name = def.id;
  objeto.userData = { ...(objeto.userData || {}), ...(def.id ? { id: def.id } : {}) };
  if (def.rol) objeto.userData.rol = def.rol;
  if (def.animacion) objeto.userData.animacion = def.animacion;
}

function crearFabrica(THREE, registro) {
  const geometrias = new Map();
  const materiales = new Map();

  function geometria(forma, params = []) {
    const clave = `${forma}:${JSON.stringify(params)}`;
    if (geometrias.has(clave)) return geometrias.get(clave);

    let geo;
    try {
      switch (forma) {
        case 'esfera':
          geo = new THREE.SphereGeometry(params[0], params[1] ?? 10, params[2] ?? 8);
          break;
        case 'capsula':
          geo = new THREE.CapsuleGeometry
            ? new THREE.CapsuleGeometry(params[0], params[1], params[2] ?? 4, params[3] ?? 8)
            : new THREE.CylinderGeometry(params[0], params[0], params[1], params[3] ?? 8);
          break;
        case 'caja':
          geo = new THREE.BoxGeometry(params[0], params[1], params[2]);
          break;
        case 'cilindro':
          geo = new THREE.CylinderGeometry(
            params[0], params[1], params[2], params[3] ?? 10, 1, Boolean(params[4]),
            params[5] ?? 0, params[6] ?? Math.PI * 2
          );
          break;
        case 'cono':
          geo = new THREE.ConeGeometry(
            params[0], params[1], params[2] ?? 10, 1, Boolean(params[3]),
            params[4] ?? 0, params[5] ?? Math.PI * 2
          );
          break;
        case 'toro':
          geo = new THREE.TorusGeometry(
            params[0], params[1], params[2] ?? 6, params[3] ?? 12, params[4] ?? Math.PI * 2
          );
          break;
        case 'plano':
        default:
          geo = new THREE.PlaneGeometry(params[0], params[1]);
          break;
      }
    } catch (_) {
      geo = new THREE.BoxGeometry(0.05, 0.05, 0.05);
    }
    registro.agregar(geo);
    geometrias.set(clave, geo);
    return geo;
  }

  function material(color, opciones = {}) {
    const clave = `${color}:${opciones.emisivo || 0}:${opciones.emisivoIntensidad || 0}:${opciones.metal ? 1 : 0}:${opciones.transparente ? opciones.opacidad : 1}:${opciones.dobleCara ? 1 : 0}`;
    if (materiales.has(clave)) return materiales.get(clave);

    const base = {
      color,
      roughness: 0.84,
      metalness: 0.03,
      flatShading: true
    };
    if (opciones.metal) {
      base.roughness = 0.34;
      base.metalness = 0.55;
    }
    if (opciones.emisivo) {
      base.emissive = color;
      base.emissiveIntensity = opciones.emisivoIntensidad ?? 1.5;
      base.roughness = 0.42;
      base.metalness = 0.02;
    }
    if (opciones.transparente) {
      base.transparent = true;
      base.opacity = opciones.opacidad ?? 0.55;
      base.depthWrite = false;
    }
    if (opciones.dobleCara && THREE.DoubleSide !== undefined) {
      base.side = THREE.DoubleSide;
    }

    let mat;
    try {
      mat = THREE.MeshStandardMaterial
        ? new THREE.MeshStandardMaterial(base)
        : new THREE.MeshBasicMaterial(base);
    } catch (_) {
      mat = new THREE.MeshBasicMaterial(base);
    }
    registro.agregar(mat);
    materiales.set(clave, mat);
    return mat;
  }

  return { geometria, material };
}

function setColorMaterial(material, propiedad, color) {
  if (!material) return;
  const destino = material[propiedad];
  if (destino && typeof destino.setHex === 'function') destino.setHex(color);
  else material[propiedad] = color;
}

function crearParticulas(THREE, def, registro, calidad, ctx) {
  if (!def || !THREE.Points || !THREE.BufferGeometry) return null;
  const cantidad = Math.max(8, Math.round(def.cantidad * (FACTOR_PARTICULAS[calidad] || 1)));
  const [ax, ay, az] = def.area || [4, 2, 3];
  const [cx, cy, cz] = def.centro || [0, 1, -2];
  const rnd = crearRng(def.cantidad * 977 + 31);
  const posiciones = new Float32Array(cantidad * 3);
  const velocidades = new Float32Array(cantidad * 3);
  const fases = new Float32Array(cantidad);

  for (let i = 0; i < cantidad; i++) {
    posiciones[i * 3] = cx + (rnd() - 0.5) * ax;
    posiciones[i * 3 + 1] = cy + (rnd() - 0.5) * ay;
    posiciones[i * 3 + 2] = cz + (rnd() - 0.5) * az;
    const velocidad = def.velocidad ?? 0.1;
    velocidades[i * 3] = (rnd() - 0.5) * velocidad * 0.35;
    velocidades[i * 3 + 1] = (rnd() - 0.5) * velocidad;
    velocidades[i * 3 + 2] = (rnd() - 0.5) * velocidad * 0.3;
    fases[i] = rnd() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  let atributo = null;
  try {
    if (THREE.Float32BufferAttribute) {
      atributo = new THREE.Float32BufferAttribute(posiciones, 3);
      geo.setAttribute('position', atributo);
    } else if (THREE.BufferAttribute) {
      atributo = new THREE.BufferAttribute(posiciones, 3);
      geo.setAttribute('position', atributo);
    } else if (geo.setAttribute) {
      atributo = { array: posiciones, needsUpdate: false, count: cantidad };
      geo.setAttribute('position', atributo);
    }
  } catch (_) {
    // Un fake de Three sin atributos puede construir la escena igual.
  }
  registro.agregar(geo);
  if (atributo && typeof atributo !== 'object') atributo = null;

  let mat = null;
  try {
    mat = THREE.PointsMaterial
      ? new THREE.PointsMaterial({
        color: def.color,
        size: (def.tamano ?? 0.02) * 3.5,
        transparent: true,
        opacity: Math.min(1, (def.opacidad ?? 0.6) * 1.4),
        depthWrite: false,
        sizeAttenuation: true
      })
      : new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: def.opacidad ?? 0.6 });
  } catch (_) {
    mat = null;
  }
  registro.agregar(mat);

  let puntos;
  try {
    puntos = new THREE.Points(geo, mat);
  } catch (_) {
    puntos = new THREE.Mesh(geo, mat);
  }
  puntos.name = `particulas_${def.tipo}`;
  puntos.userData = { tipo: def.tipo, rol: 'particulas' };

  const estado = {
    tipo: def.tipo,
    cantidad,
    posiciones,
    velocidades,
    fases,
    atributo,
    centro: [cx, cy, cz],
    area: [ax, ay, az],
    puntos,
    material: mat,
    opacidadBase: def.opacidad ?? 0.6,
    edad: 0
  };
  ctx.particulas.push(estado);
  return puntos;
}

function actualizarParticulas(p, dt, tiempo) {
  const { cantidad, posiciones, velocidades, fases, centro, area, tipo } = p;
  const [cx, cy, cz] = centro;
  const [ax, ay, az] = area;
  const minY = cy - ay / 2;
  const maxY = cy + ay / 2;

  for (let i = 0; i < cantidad; i++) {
    const ix = i * 3;
    const fase = fases[i];
    if (tipo === 'luciernagas') {
      posiciones[ix] += Math.sin(tiempo * 1.7 + fase) * dt * 0.12;
      posiciones[ix + 1] += Math.cos(tiempo * 1.3 + fase) * dt * 0.08;
      posiciones[ix + 2] += Math.cos(tiempo * 0.9 + fase) * dt * 0.1;
    } else if (tipo === 'nieve') {
      posiciones[ix] += Math.sin(tiempo + fase) * dt * 0.06;
      posiciones[ix + 1] -= (0.35 + (fase % 0.4)) * dt;
      posiciones[ix + 2] += velocidades[ix + 2] * dt;
    } else if (tipo === 'brasas' || tipo === 'chispas') {
      posiciones[ix] += Math.sin(tiempo * 1.4 + fase) * dt * 0.08;
      posiciones[ix + 1] += (0.16 + (fase % 0.3)) * dt;
      posiciones[ix + 2] += Math.cos(tiempo + fase) * dt * 0.05;
    } else if (tipo === 'estrellas') {
      posiciones[ix] += Math.sin(tiempo * 0.25 + fase) * dt * 0.01;
    } else {
      posiciones[ix] += velocidades[ix] * dt;
      posiciones[ix + 1] += velocidades[ix + 1] * dt;
      posiciones[ix + 2] += velocidades[ix + 2] * dt;
    }

    if (posiciones[ix] < cx - ax / 2) posiciones[ix] = cx + ax / 2;
    if (posiciones[ix] > cx + ax / 2) posiciones[ix] = cx - ax / 2;
    if (posiciones[ix + 2] < cz - az / 2) posiciones[ix + 2] = cz + az / 2;
    if (posiciones[ix + 2] > cz + az / 2) posiciones[ix + 2] = cz - az / 2;
    if (posiciones[ix + 1] < minY) posiciones[ix + 1] = maxY;
    if (posiciones[ix + 1] > maxY) posiciones[ix + 1] = minY;
  }

  if (p.atributo) p.atributo.needsUpdate = true;
  if (p.material && (tipo === 'luciernagas' || tipo === 'flashes' || tipo === 'leds' || tipo === 'rgb')) {
    p.material.opacity = Math.max(
      0.12,
      Math.min(0.95, p.opacidadBase + Math.sin(tiempo * 2.4 + p.edad) * 0.08)
    );
  }
}

function crearLuces(THREE, defs, ctx, calidad, grupo) {
  const sombras = SOMBRAS_POR_CALIDAD[calidad];
  for (const def of defs || []) {
    let luzObj = null;
    if (def.tipo === 'ambiental') {
      const intensidad = Math.max(0.58, Number(def.intensidad) || 1);
      if (THREE.HemisphereLight) {
        luzObj = new THREE.HemisphereLight(def.color, 0x1a120c, intensidad);
      } else if (THREE.AmbientLight) {
        luzObj = new THREE.AmbientLight(def.color, intensidad);
      }
    } else if (def.tipo === 'principal') {
      const intensidad = Math.max(18, Number(def.intensidad) || 20);
      if (THREE.SpotLight) {
        luzObj = new THREE.SpotLight(def.color, intensidad, 14, 0.82, 0.58, 1.4);
        luzObj.position.set(0, 2.75, 0.35);
        if (luzObj.target) {
          luzObj.target.position.set(0, 0.78, 0);
          if (grupo && grupo.add) grupo.add(luzObj.target);
        }
        if (luzObj.shadow) {
          luzObj.shadow.bias = -0.0006;
          luzObj.castShadow = Boolean(sombras);
          if (luzObj.shadow.mapSize && typeof luzObj.shadow.mapSize.set === 'function') {
            luzObj.shadow.mapSize.set(sombras ? 1024 : 512, sombras ? 1024 : 512);
          }
        }
      } else if (THREE.PointLight) {
        luzObj = new THREE.PointLight(def.color, intensidad, 9, 1.2);
        luzObj.position.set(0, 2.5, 0.4);
      }
    } else if (def.tipo === 'puntual' && THREE.PointLight) {
      luzObj = new THREE.PointLight(def.color, Number(def.intensidad) || 1.5, def.distancia || 5, 1.6);
      const [x, y, z] = def.pos || [0, 1, 0];
      luzObj.position.set(x, y, z);
    }

    if (!luzObj) continue;
    luzObj.name = `luz_${def.tipo}`;
    if (def.tipo === 'principal' && luzObj.castShadow !== undefined) {
      luzObj.castShadow = Boolean(sombras);
    }
    if (grupo && grupo.add) grupo.add(luzObj);
    ctx.luces.push(luzObj);
    if (def.animacion) {
      ctx.lucesAnimadas.push({
        luz: luzObj,
        tipo: def.animacion,
        intensidadBase: Number(def.intensidad) || (luzObj.intensity || 1),
        fase: ctx.lucesAnimadas.length * 1.73
      });
    }
  }

  // Luz de seguridad sobre la zona de cartas: incluso en escenarios oscuros
  // mantiene el paño y las caras de las cartas con contraste suficiente.
  if (THREE.PointLight) {
    const seguridad = new THREE.PointLight(0xffe6bf, 1.15, 4.2, 1.8);
    seguridad.name = 'luz_cartas';
    seguridad.position.set(0, 1.55, 0.75);
    if (grupo && grupo.add) grupo.add(seguridad);
    ctx.luces.push(seguridad);
  }
}

function crearContenido(THREE, escenario, opciones = {}) {
  const { calidad = 'alta', detalleRival = null, escena = null } = opciones;
  const calidadNormal = normalizarCalidad(calidad);
  const registro = crearRegistroDisposables();
  const grupo = new THREE.Group();
  grupo.name = `escenario3d_${escenario.id}`;
  grupo.userData = { escenarioId: escenario.id, calidad: calidadNormal };

  const ctx = {
    tiempo: 0,
    grupo,
    registro,
    animados: [],
    emisivos: [],
    luces: [],
    lucesAnimadas: [],
    particulas: [],
    estadoJugador: { puntosJugador: 0, puntosRival: 0, objetivo: 30, ganando: false },
    pano: escenario.pano
  };
  const fabrica = crearFabrica(THREE, registro);
  const sombras = SOMBRAS_POR_CALIDAD[calidadNormal];

  function registrarAnimado(tipo, objeto, extra = {}) {
    if (!objeto || ctx.animados.length >= MAX_OBJETOS_ANIMADOS) return;
    ctx.animados.push({
      tipo,
      objeto,
      fase: ctx.animados.length * 0.91,
      basePos: [objeto.position.x, objeto.position.y, objeto.position.z],
      baseRot: [objeto.rotation.x, objeto.rotation.y, objeto.rotation.z],
      ...extra
    });
  }

  function crearNodo(def, padre) {
    if (!def) return null;

    if (Array.isArray(def.partes)) {
      const nuevo = new THREE.Group();
      aplicarTransformacion(nuevo, def);
      padre.add(nuevo);
      for (const hijo of def.partes) crearNodo(hijo, nuevo);
      if (def.animacion) {
        const extra = def.animacion === 'luzFantasma' ? { rol: 'luzFantasma' } : {};
        registrarAnimado(def.animacion, nuevo, extra);
      }
      return nuevo;
    }

    if (!def.forma) return null;
    const opcionesMaterial = {
      emisivo: def.emisivo,
      emisivoIntensidad: def.emisivoIntensidad,
      metal: def.metal,
      transparente: def.transparente,
      opacidad: def.opacidad,
      dobleCara: def.forma === 'plano' || def.transparente
    };
    const geo = fabrica.geometria(def.forma, def.params);
    const mat = fabrica.material(def.color, opcionesMaterial);
    const malla = new THREE.Mesh(geo, mat);
    aplicarTransformacion(malla, def);
    malla.castShadow = Boolean(sombras && def.forma !== 'plano');
    malla.receiveShadow = Boolean(sombras);
    padre.add(malla);

    if (def.emisivo || def.rol === 'pantalla' || def.rol === 'led' || def.rol === 'llama') {
      ctx.emisivos.push({
        objeto: malla,
        material: mat,
        colorBase: def.color,
        tipo: def.rol || (def.animacion || 'emisivo')
      });
    }
    if (def.luz && THREE.PointLight) {
      const luzParte = new THREE.PointLight(
        def.luz.color || def.color,
        def.luz.intensidad || 1,
        def.luz.distancia || 3,
        1.6
      );
      luzParte.name = `luz_parte_${def.id || def.forma}`;
      malla.add(luzParte);
      ctx.luces.push(luzParte);
    }
    if (def.animacion) registrarAnimado(def.animacion, malla);
    return malla;
  }

  for (const prop of escenario.props || []) crearNodo(prop, grupo);
  crearLuces(THREE, escenario.luces, ctx, calidadNormal, grupo);
  const puntos = crearParticulas(THREE, escenario.particulas, registro, calidadNormal, ctx);
  if (puntos) grupo.add(puntos);

  if (detalleRival && escenario.variantes && escenario.variantes[detalleRival]) {
    crearNodo(escenario.variantes[detalleRival], grupo);
  }

  if (escena) {
    try {
      if (THREE.Color) escena.background = new THREE.Color(escenario.fondo);
      else escena.background = escenario.fondo;
      if (escenario.niebla && THREE.Fog && calidadNormal !== 'baja') {
        escena.fog = new THREE.Fog(
          escenario.niebla.color,
          escenario.niebla.cerca,
          escenario.niebla.lejos
        );
      } else {
        escena.fog = null;
      }
    } catch (_) {
      // Una escena falsa de tests puede no implementar background/fog.
    }
    escena.add(grupo);
  }

  function aplicarAnimaciones(dt) {
    const t = ctx.tiempo;
    for (const rec of ctx.animados) {
      const obj = rec.objeto;
      const tipo = rec.tipo;
      if (!obj) continue;
      if (tipo === 'fogon' || tipo === 'velas' || tipo === 'lampara') {
        const pulso = 0.94 + Math.sin(t * 9 + rec.fase) * 0.04 + Math.sin(t * 23 + rec.fase) * 0.02;
        obj.scale.set(pulso, 0.96 + Math.sin(t * 13 + rec.fase) * 0.05, pulso);
      } else if (tipo === 'banderas' || tipo === 'ponchos') {
        obj.rotation.z = rec.baseRot[2] + Math.sin(t * 1.6 + rec.fase) * 0.055;
      } else if (tipo === 'ramas') {
        obj.rotation.z = rec.baseRot[2] + Math.sin(t * 0.8 + rec.fase) * 0.018;
      } else if (tipo === 'luna') {
        const pulso = 1 + Math.sin(t * 0.9 + rec.fase) * 0.012;
        obj.scale.set(pulso, pulso, pulso);
      } else if (tipo === 'aullido') {
        obj.rotation.z = rec.baseRot[2] + Math.sin(t * 0.65 + rec.fase) * 0.035;
        obj.position.y = rec.basePos[1] + Math.max(0, Math.sin(t * 0.65 + rec.fase)) * 0.018;
      } else if (tipo === 'reflectores') {
        obj.rotation.y = rec.baseRot[1] + Math.sin(t * 0.7 + rec.fase) * 0.035;
      } else if (tipo === 'nieblaBaja') {
        const pulso = 0.2 + Math.sin(t * 0.9 + rec.fase) * 0.04;
        obj.traverse?.((hijo) => {
          if (hijo.material && hijo.material.transparent) hijo.material.opacity = pulso;
        });
      } else if (tipo === 'luzFantasma') {
        const estado = ctx.estadoJugador;
        const objetivo = Math.max(1, estado.objetivo || 30);
        const diferencia = (estado.puntosJugador || 0) - (estado.puntosRival || 0);
        const progreso = Math.max(0, Math.min(1, (diferencia / (objetivo * 0.35)) + (estado.ganando ? 0.15 : 0)));
        const z = rec.basePos[2] + progreso * 3.55;
        obj.position.z += (z - obj.position.z) * Math.min(1, dt * 1.6);
        obj.position.y = rec.basePos[1] + Math.sin(t * 1.7 + rec.fase) * 0.1;
        obj.position.x = rec.basePos[0] + Math.sin(t * 0.8 + rec.fase) * (0.18 - progreso * 0.08);
        obj.rotation.y = Math.sin(t * 0.55 + rec.fase) * 0.25;
      }
    }

    for (const entrada of ctx.emisivos) {
      const mat = entrada.material;
      if (!mat) continue;
      if (entrada.tipo === 'llama') {
        setColorMaterial(mat, 'emissive', entrada.colorBase);
        if ('emissiveIntensity' in mat) {
          mat.emissiveIntensity = 1.8 + Math.sin(t * 11 + entrada.colorBase) * 0.35;
        }
      }
    }

    const paleta = ctx.animados.some((a) => a.tipo === 'rgb') ? PALETA_RGB : PALETA_LED;
    const colorCiclo = paleta[Math.floor(t * 2.2) % paleta.length];
    for (const rec of ctx.animados) {
      if (rec.tipo !== 'led' && rec.tipo !== 'rgb' && rec.tipo !== 'pantalla') continue;
      const objetivo = rec.tipo === 'pantalla'
        ? paleta[(Math.floor(t * 1.1) + rec.fase) % paleta.length]
        : colorCiclo;
      rec.objeto.traverse?.((hijo) => {
        if (!hijo.material || !hijo.material.emissive) return;
        setColorMaterial(hijo.material, 'emissive', objetivo);
        setColorMaterial(hijo.material, 'color', objetivo);
      });
    }

    for (const entrada of ctx.lucesAnimadas) {
      const luz = entrada.luz;
      if (!luz) continue;
      if (entrada.tipo === 'fogon' || entrada.tipo === 'velas') {
        luz.intensity = entrada.intensidadBase * (0.86 + Math.sin(t * 8.5 + entrada.fase) * 0.09);
      } else if (entrada.tipo === 'lampara') {
        luz.intensity = entrada.intensidadBase * (0.94 + Math.sin(t * 1.6 + entrada.fase) * 0.045);
      } else if (entrada.tipo === 'reflectores') {
        luz.intensity = entrada.intensidadBase * (0.9 + Math.sin(t * 2.2 + entrada.fase) * 0.12);
      } else if (entrada.tipo === 'luzFantasma') {
        const estado = ctx.estadoJugador;
        const objetivo = Math.max(1, estado.objetivo || 30);
        const diferencia = (estado.puntosJugador || 0) - (estado.puntosRival || 0);
        const progreso = Math.max(0, Math.min(1, (diferencia / (objetivo * 0.35)) + (estado.ganando ? 0.15 : 0)));
        luz.intensity = entrada.intensidadBase * (0.8 + progreso * 1.4 + Math.sin(t * 3.2) * 0.12);
      } else if (entrada.tipo === 'led' || entrada.tipo === 'rgb') {
        luz.intensity = entrada.intensidadBase * (0.9 + Math.sin(t * 2.6 + entrada.fase) * 0.1);
        if (luz.color && typeof luz.color.setHex === 'function') {
          luz.color.setHex(colorCiclo);
        }
      }
    }

    for (const p of ctx.particulas) actualizarParticulas(p, dt, t);
  }

  function actualizar(dt) {
    const paso = Math.max(0, Math.min(0.1, dt || 0));
    ctx.tiempo += paso;
    aplicarAnimaciones(paso);
  }

  let dispuesto = false;
  function dispose() {
    if (dispuesto) return;
    dispuesto = true;
    for (const luz of ctx.luces) {
      if (luz && luz.shadow && luz.shadow.map && typeof luz.shadow.map.dispose === 'function') {
        try { luz.shadow.map.dispose(); } catch (_) {}
      }
    }
    if (grupo.parent) grupo.parent.remove(grupo);
    registro.disponer();
    ctx.animados.length = 0;
    ctx.emisivos.length = 0;
    ctx.luces.length = 0;
    ctx.lucesAnimadas.length = 0;
    ctx.particulas.length = 0;
  }

  return {
    grupo,
    escenario,
    calidad: calidadNormal,
    animados: ctx.animados,
    luces: ctx.luces,
    particulas: ctx.particulas,
    emisivos: ctx.emisivos,
    actualizar,
    dispose,
    setEstadoJugador(nuevoEstado = {}) {
      ctx.estadoJugador = { ...ctx.estadoJugador, ...nuevoEstado };
      return ctx.estadoJugador;
    },
    get recursos() {
      return registro.tamano;
    },
    get dispuesto() {
      return dispuesto;
    },
    get estado() {
      return {
        id: escenario.id,
        calidad: calidadNormal,
        objetosAnimados: ctx.animados.length,
        particulas: ctx.particulas.length,
        luces: ctx.luces.length,
        recursos: registro.tamano,
        dispuesto
      };
    }
  };
}

// Construye una escena aislada. Es la unidad que usan los tests para verificar
// que los 15 escenarios cargan en las 3 calidades y liberan sus recursos.
export function construirEscenario3d(opciones = {}) {
  const {
    THREE,
    escenarioId = 'bodegon',
    escenario = null,
    calidad = 'alta',
    detalleRival = null,
    escena = null,
    registro = null
  } = opciones;

  if (!THREE) throw new Error('construirEscenario3d requiere un objeto THREE');
  const data = escenario || obtenerEscenario3d(escenarioId);
  return crearContenido(THREE, data, { calidad, detalleRival, escena, registro });
}

export function crearEscenarios3d(opciones = {}) {
  const {
    THREE,
    escena,
    escenarioId = 'bodegon',
    detalleRival = null,
    calidad = 'alta',
    reducido = false,
    overlay = null,
    alCambiar = null,
    registro = null
  } = opciones;

  if (!THREE) throw new Error('crearEscenarios3d requiere un objeto THREE');

  let calidadActual = normalizarCalidad(calidad);
  let actual = null;
  let idActual = null;
  let detalleActual = detalleRival;
  let transicion = null;
  let tiempo = 0;
  let dispuesto = false;
  const offset = { x: 0, y: 0, z: 0 };
  let estadoJugador = { puntosJugador: 0, puntosRival: 0, objetivo: 30, ganando: false };

  function fijarOverlay(valor) {
    if (overlay && overlay.style) overlay.style.opacity = String(Math.max(0, Math.min(1, valor)));
  }

  function construir(id, detalle, transicionActiva) {
    const escenario = obtenerEscenario3d(id);
    if (actual) actual.dispose();
    actual = crearContenido(THREE, escenario, {
      calidad: calidadActual,
      detalleRival: detalle,
      escena,
      registro
    });
    idActual = escenario.id;
    detalleActual = detalle;
    if (transicionActiva) {
      transicion = { tiempo: 0, duracion: TRANSICION_MS };
      fijarOverlay(1);
    } else {
      transicion = null;
      fijarOverlay(0);
    }
    if (typeof alCambiar === 'function') {
      alCambiar({ id: escenario.id, escenario, grupo: actual.grupo, detalleRival: detalle });
    }
    return actual;
  }

  function cambiarEscenario(id, nuevasOpciones = {}) {
    if (dispuesto) return actual;
    const siguienteId = id || 'bodegon';
    const siguienteDetalle = nuevasOpciones.detalleRival !== undefined
      ? nuevasOpciones.detalleRival
      : detalleActual;

    if (
      actual &&
      idActual === siguienteId &&
      detalleActual === siguienteDetalle &&
      !nuevasOpciones.forzar
    ) {
      return actual;
    }

    const conTransicion = nuevasOpciones.transicion !== false && !reducido;
    return construir(siguienteId, siguienteDetalle, conTransicion);
  }

  function setCalidad(nuevaCalidad) {
    const normalizada = normalizarCalidad(nuevaCalidad);
    if (normalizada === calidadActual && actual) return actual.estado;
    calidadActual = normalizada;
    if (actual) {
      const detalle = detalleActual;
      const id = idActual;
      construir(id, detalle, false);
    }
    return actual ? actual.estado : null;
  }

  function setEstadoJugador(nuevoEstado = {}) {
    estadoJugador = {
      ...estadoJugador,
      ...nuevoEstado
    };
    // El estado se inyecta en el contenido para que la animación lo lea.
    if (actual) {
      if (actual.setEstadoJugador) actual.setEstadoJugador(estadoJugador);
      if (actual.grupo) actual.grupo.userData.estadoJugador = estadoJugador;
    }
    return estadoJugador;
  }

  function actualizar(dt) {
    if (dispuesto) return;
    const dtReal = Math.max(0, Number(dt) || 0);
    const paso = Math.min(0.1, dtReal);
    tiempo += paso;
    if (actual) {
      // Compartimos el estado del jugador con el contenido actual.
      if (actual.setEstadoJugador) actual.setEstadoJugador(estadoJugador);
      if (actual.grupo && actual.grupo.userData) actual.grupo.userData.estadoJugador = estadoJugador;
      actual.actualizar(paso);
    }

    if (transicion) {
      transicion.tiempo += dtReal * 1000;
      const p = Math.min(1, transicion.tiempo / transicion.duracion);
      const curva = Math.sin(p * Math.PI);
      offset.x = curva * 0.14;
      offset.y = Math.sin(p * Math.PI * 2) * 0.025;
      offset.z = -curva * 0.12;
      fijarOverlay(1 - p);
      if (p >= 1) {
        transicion = null;
        offset.x = 0;
        offset.y = 0;
        offset.z = 0;
        fijarOverlay(0);
      }
    } else {
      offset.x = 0;
      offset.y = 0;
      offset.z = 0;
    }
  }

  function dispose() {
    if (dispuesto) return;
    dispuesto = true;
    if (actual) actual.dispose();
    actual = null;
    fijarOverlay(0);
    transicion = null;
    offset.x = 0;
    offset.y = 0;
    offset.z = 0;
  }

  // Construcción inicial sin transición: la carga ya muestra el velo de carga.
  construir(escenarioId, detalleRival, false);

  return {
    cambiarEscenario,
    setEscenario: cambiarEscenario,
    setCalidad,
    setEstadoJugador,
    actualizar,
    dispose,
    obtenerOffsetCamara: () => ({ ...offset }),
    get grupo() {
      return actual ? actual.grupo : null;
    },
    get escenario() {
      return actual ? actual.escenario : null;
    },
    get pano() {
      return actual ? actual.escenario.pano : null;
    },
    get estado() {
      return {
        id: idActual,
        calidad: calidadActual,
        objetosAnimados: actual ? actual.estado.objetosAnimados : 0,
        particulas: actual ? actual.estado.particulas : 0,
        luces: actual ? actual.estado.luces : 0,
        recursos: actual ? actual.estado.recursos : 0,
        transicionando: Boolean(transicion),
        progresoTransicion: transicion ? Math.min(1, transicion.tiempo / transicion.duracion) : 1,
        dispuesto
      };
    },
    get estadoJugador() {
      return { ...estadoJugador };
    },
    get dispuesto() {
      return dispuesto;
    }
  };
}
