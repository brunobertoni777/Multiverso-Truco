// ETAPA 12K — Globo de diálogo anclado a la cabeza del rival.
// Capa exclusivamente visual: no importa motor, IA ni economía.
// La posición se recalcula cada cuadro con la proyección que entrega main3d.

export const GLOBO_ANCHO_MAX = 260;
export const GLOBO_ANCHO_MAX_MOVIL = 200;
export const GLOBO_MARGEN = 12;
export const GLOBO_DISTANCIA_CABEZA = 28;
export const GLOBO_DISTANCIA_VERTICAL = 24;
export const GLOBO_RADIO_CABEZA = 56;
export const GLOBO_DURACION_MS = 150;
export const GLOBO_ALTO_PENSANDO = 42;
export const GLOBO_ANCHO_PENSANDO = 58;

function limitar(valor, min, max) {
  return Math.min(max, Math.max(min, valor));
}

function rectangulo(x, y, ancho, alto) {
  return { x, y, ancho: Math.max(0, ancho), alto: Math.max(0, alto) };
}

export function areaInterseccion(a, b) {
  const x = Math.max(0, Math.min(a.x + a.ancho, b.x + b.ancho) - Math.max(a.x, b.x));
  const y = Math.max(0, Math.min(a.y + a.alto, b.y + b.alto) - Math.max(a.y, b.y));
  return x * y;
}

function fueraDePantalla(r, ancho, alto, margen) {
  let fuera = 0;
  if (r.x < margen) fuera += margen - r.x;
  if (r.y < margen) fuera += margen - r.y;
  if (r.x + r.ancho > ancho - margen) fuera += r.x + r.ancho - (ancho - margen);
  if (r.y + r.alto > alto - margen) fuera += r.y + r.alto - (alto - margen);
  return Math.max(0, fuera);
}

function colaHaciaRostro(lado, x, y, ancho, alto, rostro) {
  // La cola es un rombo de 14 px; se posiciona desde su esquina superior izquierda.
  const mitad = 7;
  if (lado === 'derecha') {
    return { x: 0, y: limitar(rostro.y - y - mitad, 8, Math.max(8, alto - 22)) };
  }
  if (lado === 'izquierda') {
    return { x: ancho, y: limitar(rostro.y - y - mitad, 8, Math.max(8, alto - 22)) };
  }
  if (lado === 'arriba') {
    return { x: limitar(rostro.x - x - mitad, 8, Math.max(8, ancho - 22)), y: alto };
  }
  return { x: limitar(rostro.x - x - mitad, 8, Math.max(8, ancho - 22)), y: 0 };
}

function ladoDelHueco(r, ax, cara) {
  if (r.y + r.alto <= cara.y) return 'arriba';
  if (r.y >= cara.y + cara.alto) return 'abajo';
  return (r.x + r.ancho / 2) < ax ? 'izquierda' : 'derecha';
}

function prioridadHueco(r, cara, ladoPreferido) {
  const solapaY = r.y < cara.y + cara.alto && r.y + r.alto > cara.y;
  const izquierda = r.x + r.ancho <= cara.x;
  const derecha = r.x >= cara.x + cara.ancho;
  if (solapaY && izquierda) return ladoPreferido === 'izquierda' ? 0 : 1;
  if (solapaY && derecha) return ladoPreferido === 'derecha' ? 0 : 1;
  if (r.y + r.alto <= cara.y) return 2;
  if (r.y >= cara.y + cara.alto) return 3;
  return 10;
}

// Último recurso real: si ningún candidato fijo queda libre, se busca un hueco
// libre en la pantalla (grilla + bordes de obstáculos). Así el globo nunca tapa
// la cara, las cartas ni el HUD aunque el rival esté bajo y la pantalla angosta.
function buscarHuecoLibre({
  xMin, xMax, yMin, yMax, bw, bh, obstaculos, cara, ax, rostro, ladoPreferido
}) {
  const xs = new Set([xMin, xMax]);
  const ys = new Set([yMin, yMax]);
  for (let x = xMin; x <= xMax; x += 8) xs.add(x);
  for (let y = yMin; y <= yMax; y += 8) ys.add(y);
  for (const o of obstaculos) {
    xs.add(limitar(o.x + o.ancho, xMin, xMax));
    xs.add(limitar(o.x - bw, xMin, xMax));
    ys.add(limitar(o.y + o.alto, yMin, yMax));
    ys.add(limitar(o.y - bh, yMin, yMax));
  }

  let mejor = null;
  for (const y of ys) {
    for (const x of xs) {
      const r = rectangulo(x, y, bw, bh);
      let solape = 0;
      for (const o of obstaculos) {
        solape += areaInterseccion(r, o);
        if (solape > 0) break;
      }
      if (solape > 0) continue;
      const lado = ladoDelHueco(r, ax, cara);
      const dx = (r.x + r.ancho / 2) - ax;
      const dy = (r.y + r.alto / 2) - rostro.y;
      const distancia = Math.sqrt(dx * dx + dy * dy);
      const puntaje = prioridadHueco(r, cara, ladoPreferido) * 10 + distancia * 0.05;
      if (!mejor || puntaje < mejor.puntaje) {
        mejor = { ...r, lado, puntaje, solape: 0 };
      }
    }
  }
  return mejor;
}

/**
 * Calcula el mejor lugar para el globo sin tapar la cara, las cartas ni el HUD.
 * Es una función pura para poder probarla sin DOM.
 *
 * Prioridad: costado con más espacio (derecho si está centrado), arriba, abajo
 * y, como último recurso, la esquina superior del lado en el que está el rival.
 * Cualquier solape con un obstáculo pesa muchísimo más que la preferencia.
 */
export function calcularPosicionGlobo({
  ancho = 1,
  alto = 1,
  ancla = { x: 0, y: 0 },
  burbuja = { ancho: GLOBO_ANCHO_MAX, alto: 72 },
  obstaculos = [],
  margen = GLOBO_MARGEN,
  distancia = GLOBO_DISTANCIA_CABEZA,
  radioCabeza = GLOBO_RADIO_CABEZA,
  posicion = 'lado',
  zonaInferior = 0
} = {}) {
  const w = Math.max(1, ancho);
  const h = Math.max(1, alto);
  const bw = Math.max(1, burbuja.ancho || GLOBO_ANCHO_MAX);
  const bh = Math.max(1, burbuja.alto || 72);
  const ax = limitar(Number(ancla.x) || 0, 0, w);
  const ay = limitar(Number(ancla.y) || 0, 0, h);
  // El ancla de personajes.js está sobre la cabeza: la cara queda por debajo.
  const rostro = { x: ax, y: ay + radioCabeza * 0.55 };
  const cara = rectangulo(ax - radioCabeza, ay - 8, radioCabeza * 2, radioCabeza * 1.45);
  const obstaculosConCara = [...obstaculos, cara];

  const xMin = margen;
  const xMax = Math.max(margen, w - margen - bw);
  const yMin = margen;
  const yMax = Math.max(margen, h - margen - bh);
  const ajustar = (x, y) => rectangulo(
    limitar(x, xMin, xMax),
    limitar(y, yMin, yMax),
    bw,
    bh
  );

  const candidatos = [];
  const agregar = (x, y, lado, prioridad) => candidatos.push({ x, y, lado, prioridad });

  const espacioDerecha = w - margen - (ax + radioCabeza + distancia);
  const espacioIzquierda = ax - margen - (radioCabeza + distancia);
  // Centrado: ambos lados empatan y gana el derecho. Si el rival está a la
  // derecha, el izquierdo tiene más espacio y se prefiere ese.
  const ladoPreferido = espacioDerecha >= espacioIzquierda ? 'derecha' : 'izquierda';

  if (posicion === 'abajo') {
    // Subtítulos: abajo, por encima del HUD; si no entra, arriba de la cabeza.
    const yBase = h - margen - bh - Math.max(0, zonaInferior);
    agregar((w - bw) / 2, yBase, 'abajo', 0);
    agregar((w - bw) / 2, cara.y - bh - GLOBO_DISTANCIA_VERTICAL, 'arriba', 1);
    agregar(margen, margen, 'izquierda', 2);
    agregar(w - margen - bw, margen, 'derecha', 3);
  } else {
    const lados = ladoPreferido === 'derecha'
      ? ['derecha', 'izquierda']
      : ['izquierda', 'derecha'];

    lados.forEach((lado, i) => {
      const x = lado === 'derecha'
        ? ax + radioCabeza + distancia
        : ax - radioCabeza - distancia - bw;
      agregar(x, rostro.y - bh / 2, lado, i);
    });

    agregar(ax - bw / 2, cara.y - bh - GLOBO_DISTANCIA_VERTICAL, 'arriba', 2);
    agregar(ax - bw / 2, cara.y + cara.alto + GLOBO_DISTANCIA_VERTICAL, 'abajo', 3);

    // Último recurso: esquina superior del lado en el que está el rival.
    const esRivalIzquierda = ax < w / 2;
    agregar(margen, margen, 'izquierda', esRivalIzquierda ? 10 : 12);
    agregar(w - margen - bw, margen, 'derecha', esRivalIzquierda ? 12 : 10);
  }

  let mejor = null;
  for (const candidato of candidatos) {
    const r = ajustar(candidato.x, candidato.y);
    let solape = 0;
    for (const obstaculo of obstaculosConCara) solape += areaInterseccion(r, obstaculo);
    const dx = (r.x + r.ancho / 2) - ax;
    const dy = (r.y + r.alto / 2) - rostro.y;
    const distanciaAlRostro = Math.sqrt(dx * dx + dy * dy);
    // 1 px² de solape (1000) siempre pesa más que la preferencia de lado (10).
    const puntaje = candidato.prioridad * 10 + solape * 1000 + distanciaAlRostro * 0.01;
    if (!mejor || puntaje < mejor.puntaje) {
      mejor = { ...candidato, ...r, solape, puntaje };
    }
  }

  if (mejor && mejor.solape > 0) {
    const hueco = buscarHuecoLibre({
      xMin, xMax, yMin, yMax,
      bw, bh,
      obstaculos: obstaculosConCara,
      cara,
      ax,
      rostro,
      ladoPreferido
    });
    if (hueco) mejor = hueco;
  }

  return {
    x: mejor.x,
    y: mejor.y,
    lado: mejor.lado,
    cola: colaHaciaRostro(mejor.lado, mejor.x, mejor.y, bw, bh, rostro),
    dentro: fueraDePantalla(rectangulo(mejor.x, mejor.y, bw, bh), w, h, margen) === 0
  };
}

function medirElemento(el, anchoMax) {
  if (!el) return { ancho: anchoMax || GLOBO_ANCHO_MAX, alto: 72 };
  const estaba = el.classList.contains('globo-rival--visible');
  if (!estaba) el.classList.add('globo-rival--medicion');
  const ancho = el.offsetWidth || anchoMax || GLOBO_ANCHO_MAX;
  const alto = el.offsetHeight || 72;
  if (!estaba) el.classList.remove('globo-rival--medicion');
  return { ancho, alto };
}

export function crearGloboRival({
  root,
  nombre = 'Rival',
  estilo = 'toon',
  posicion = 'lado',
  reducido = false,
  onCerrar = null,
  obtenerAncla = null,
  obtenerObstaculos = null,
  obtenerZonaInferior = null
} = {}) {
  if (!root || typeof document === 'undefined') {
    return {
      el: null,
      mostrar() {},
      ocultar() {},
      ocultarInmediato() {},
      actualizar() {},
      setPensando() {},
      setNombre() {},
      setEstilo() {},
      setPosicion() {},
      dispose() {}
    };
  }

  const doc = root.ownerDocument || document;
  const el = doc.createElement('div');
  el.id = 'globo-ia';
  el.className = 'mesa3d-globo globo-rival';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.setAttribute('aria-atomic', 'true');
  el.setAttribute('aria-hidden', 'true');
  el.setAttribute('title', 'Tocar para cerrar');

  const cola = doc.createElement('span');
  cola.className = 'globo-rival-cola';
  cola.setAttribute('aria-hidden', 'true');
  const nombreEl = doc.createElement('div');
  nombreEl.className = 'globo-rival-nombre';
  const textoEl = doc.createElement('div');
  textoEl.className = 'globo-rival-texto';
  el.appendChild(cola);
  el.appendChild(nombreEl);
  el.appendChild(textoEl);

  const pensandoEl = doc.createElement('div');
  pensandoEl.id = 'globo-ia-pensando';
  pensandoEl.className = 'globo-rival-pensando';
  pensandoEl.setAttribute('aria-hidden', 'true');
  pensandoEl.textContent = '…';

  root.appendChild(el);
  root.appendChild(pensandoEl);

  let visible = false;
  let pensandoActivo = false;
  let pensandoSolicitado = false;
  let ocultarTimer = null;
  let textoActual = '';
  let nombreActual = nombre;
  let estiloActual = estilo === 'retro' ? 'retro' : 'toon';
  let posicionActual = posicion === 'abajo' ? 'abajo' : 'lado';
  let medidaBurbuja = null;
  let ultimoAnchoRoot = 0;

  function aplicarEstilo() {
    el.classList.toggle('globo-rival--retro', estiloActual === 'retro');
    pensandoEl.classList.toggle('globo-rival-pensando--retro', estiloActual === 'retro');
    el.classList.toggle('globo-rival--reducido', Boolean(reducido));
    el.dataset.modo = posicionActual === 'abajo' ? 'subtitulo' : 'globo';
    medidaBurbuja = null;
  }

  function aplicarPosicion(elemento, calculo) {
    elemento.style.left = `${calculo.x}px`;
    elemento.style.top = `${calculo.y}px`;
    elemento.dataset.lado = calculo.lado;
    elemento.style.setProperty('--cola-x', `${calculo.cola.x}px`);
    elemento.style.setProperty('--cola-y', `${calculo.cola.y}px`);
  }

  function medirRoot() {
    const rectRoot = root.getBoundingClientRect();
    return {
      ancho: rectRoot.width || root.clientWidth || 1,
      alto: rectRoot.height || root.clientHeight || 1
    };
  }

  function actualizar() {
    if (!visible && !pensandoActivo) return;
    if (typeof obtenerAncla !== 'function') return;
    const ancla = obtenerAncla();
    if (!ancla || ancla.visible === false) {
      el.classList.add('globo-rival--fuera');
      pensandoEl.classList.add('globo-rival--fuera');
      return;
    }
    el.classList.remove('globo-rival--fuera');
    pensandoEl.classList.remove('globo-rival--fuera');

    const { ancho, alto } = medirRoot();
    if (ancho !== ultimoAnchoRoot) {
      ultimoAnchoRoot = ancho;
      medidaBurbuja = null;
    }
    const obstaculos = typeof obtenerObstaculos === 'function' ? (obtenerObstaculos() || []) : [];
    const zonaInferior = typeof obtenerZonaInferior === 'function' ? (obtenerZonaInferior() || 0) : 0;

    if (visible) {
      if (!medidaBurbuja) medidaBurbuja = medirElemento(el, GLOBO_ANCHO_MAX);
      const calculo = calcularPosicionGlobo({
        ancho,
        alto,
        ancla,
        burbuja: medidaBurbuja,
        obstaculos,
        posicion: posicionActual,
        zonaInferior
      });
      aplicarPosicion(el, calculo);
    }

    if (pensandoActivo && !visible) {
      const calculo = calcularPosicionGlobo({
        ancho,
        alto,
        ancla,
        burbuja: { ancho: GLOBO_ANCHO_PENSANDO, alto: GLOBO_ALTO_PENSANDO },
        obstaculos,
        posicion: posicionActual,
        zonaInferior
      });
      aplicarPosicion(pensandoEl, calculo);
    }
  }

  function mostrar(mensaje = {}) {
    const texto = typeof mensaje === 'string' ? mensaje : mensaje.texto;
    if (!texto) return;
    textoActual = String(texto);
    nombreActual = (typeof mensaje === 'object' && mensaje.nombre) || nombreActual || 'Rival';
    nombreEl.textContent = nombreActual ? `${nombreActual}:` : '';
    nombreEl.hidden = !nombreActual;
    textoEl.textContent = textoActual;
    el.classList.toggle('globo-rival--grito', Boolean(mensaje.grito));
    el.classList.remove('globo-rival--visible', 'globo-rival--oculto-inmediato');
    // Fuerza un reflow para que la transición de 150 ms se vea al reaparecer.
    void el.offsetWidth;
    el.classList.add('globo-rival--visible');
    el.setAttribute('aria-hidden', 'false');
    el.setAttribute('aria-label', `${nombreActual}: ${textoActual}`);
    visible = true;
    pensandoActivo = false;
    pensandoEl.classList.remove('globo-rival-pensando--visible');
    if (ocultarTimer) { clearTimeout(ocultarTimer); ocultarTimer = null; }
    medidaBurbuja = medirElemento(el, GLOBO_ANCHO_MAX);
    actualizar();
  }

  function ocultar() {
    if (!visible) return;
    visible = false;
    el.classList.remove('globo-rival--visible');
    el.setAttribute('aria-hidden', 'true');
    if (ocultarTimer) clearTimeout(ocultarTimer);
    ocultarTimer = setTimeout(() => {
      el.classList.remove('globo-rival--grito');
      ocultarTimer = null;
    }, reducido ? 0 : GLOBO_DURACION_MS);
    // Si la IA sigue pensando cuando termina el mensaje, aparece la burbuja.
    if (pensandoSolicitado) {
      pensandoActivo = true;
      pensandoEl.classList.add('globo-rival-pensando--visible');
      actualizar();
    }
  }

  function setPensando(activo) {
    pensandoSolicitado = Boolean(activo);
    pensandoActivo = pensandoSolicitado && !visible;
    pensandoEl.classList.toggle('globo-rival-pensando--visible', pensandoActivo);
    if (pensandoActivo) actualizar();
  }

  function ocultarInmediato() {
    if (ocultarTimer) { clearTimeout(ocultarTimer); ocultarTimer = null; }
    visible = false;
    pensandoActivo = false;
    el.classList.remove('globo-rival--visible');
    el.classList.add('globo-rival--oculto-inmediato');
    el.setAttribute('aria-hidden', 'true');
    pensandoEl.classList.remove('globo-rival-pensando--visible');
  }

  function setNombre(nuevo) {
    nombreActual = nuevo || 'Rival';
    if (visible) nombreEl.textContent = `${nombreActual}:`;
  }

  function setEstilo(nuevo) {
    estiloActual = nuevo === 'retro' ? 'retro' : 'toon';
    aplicarEstilo();
  }

  function setPosicion(nueva) {
    posicionActual = nueva === 'abajo' ? 'abajo' : 'lado';
    aplicarEstilo();
    actualizar();
  }

  function alTocar() {
    if (typeof onCerrar === 'function') onCerrar();
  }

  el.addEventListener('click', alTocar);
  aplicarEstilo();

  return {
    el,
    mostrar,
    ocultar,
    ocultarInmediato,
    actualizar,
    setPensando,
    setNombre,
    setEstilo,
    setPosicion,
    get visible() { return visible; },
    get texto() { return textoActual; },
    dispose() {
      el.removeEventListener('click', alTocar);
      if (ocultarTimer) clearTimeout(ocultarTimer);
      ocultarTimer = null;
      if (el.parentNode) el.parentNode.removeChild(el);
      if (pensandoEl.parentNode) pensandoEl.parentNode.removeChild(pensandoEl);
    }
  };
}
