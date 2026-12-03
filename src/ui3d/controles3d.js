// Interacción de la mesa 3D: Raycaster (clic/toque), hover, doble clic o
// pulsación larga para "azotar", y navegación por teclado (flechas + Enter).
// No conoce reglas: sólo llama a los callbacks que le pasa main3d.

const MS_DOBLE_CLIC = 340;
const MS_PULSACION_LARGA = 560;

export function crearControles3d({
  THREE,
  camara,
  domElement,
  obtenerJugables,
  obtenerIndice,
  alJugar,
  alHover,
  alCambiarSeleccion,
  alCartaMesa = null,
  obtenerCartasMesa = null,
  obtenerCartaMesa = null,
  reducido = false
} = {}) {
  const raycaster = new THREE.Raycaster();
  const puntero = new THREE.Vector2(-10, -10);
  const listeners = [];
  let jugables = [];
  let indiceHover = -1;
  let indiceSeleccion = -1;
  let temporizadorClick = null;
  let temporizadorLargo = null;
  let ultimoClick = { indice: -1, tiempo: 0 };
  let suprimirClickHasta = 0;
  let indicePresionado = -1;
  let largoDisparado = false;
  let activo = true;

  function escuchar(objetivo, evento, handler, opciones) {
    objetivo.addEventListener(evento, handler, opciones);
    listeners.push(() => objetivo.removeEventListener(evento, handler, opciones));
  }

  function objetosJugables() {
    return jugables.map((j) => j.objeto).filter(Boolean);
  }

  function indiceDesdeEvento(evento) {
    if (!domElement) return -1;
    const rect = domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return -1;
    puntero.x = ((evento.clientX - rect.left) / rect.width) * 2 - 1;
    puntero.y = -((evento.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(puntero, camara);
    const intersecciones = raycaster.intersectObjects(objetosJugables(), true);
    if (!intersecciones.length) return -1;
    return obtenerIndice ? obtenerIndice(intersecciones[0].object) : -1;
  }

  function actualizarHover(indice) {
    if (indice === indiceHover) return;
    indiceHover = indice;
    if (alHover) alHover(indice);
    if (domElement) domElement.style.cursor = indice >= 0 ? 'pointer' : 'default';
  }

  function limpiarTemporizadorClick() {
    if (temporizadorClick) {
      clearTimeout(temporizadorClick);
      temporizadorClick = null;
    }
  }

  function limpiarTemporizadorLargo() {
    if (temporizadorLargo) {
      clearTimeout(temporizadorLargo);
      temporizadorLargo = null;
    }
  }

  function jugar(indice, azotar) {
    if (!activo || indice < 0) return;
    if (!jugables.some((j) => j.indice === indice)) return;
    limpiarTemporizadorClick();
    if (alJugar) alJugar(indice, { azotar: Boolean(azotar) });
  }

  function onClick(evento) {
    if (!activo || performance.now() < suprimirClickHasta) return;
    const indice = indiceDesdeEvento(evento);
    if (indice < 0) {
      actualizarHover(-1);
      return;
    }
    const ahora = performance.now();
    if (ultimoClick.indice === indice && ahora - ultimoClick.tiempo < MS_DOBLE_CLIC) {
      // Segundo clic/toque: azotar en lugar de jugar suave.
      ultimoClick = { indice: -1, tiempo: 0 };
      jugar(indice, true);
      return;
    }

    ultimoClick = { indice, tiempo: ahora };
    limpiarTemporizadorClick();
    temporizadorClick = setTimeout(() => {
      temporizadorClick = null;
      jugar(indice, false);
    }, reducido ? 60 : MS_DOBLE_CLIC);
  }

  function onPointerMove(evento) {
    if (!activo) return;
    actualizarHover(evento.pointerType === 'touch' ? indiceHover : indiceDesdeEvento(evento));
    // ETAPA 12J: ampliar carta de la mesa en HUD.
    if (alCartaMesa && domElement) {
      const rect = domElement.getBoundingClientRect();
      puntero.x = ((evento.clientX - rect.left) / rect.width) * 2 - 1;
      puntero.y = -((evento.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(puntero, camara);
      const objetivos = obtenerCartasMesa ? obtenerCartasMesa() : [];
      const inter = objetivos.length ? raycaster.intersectObjects(objetivos, true) : [];
      const cartaInfo = inter.length && obtenerCartaMesa ? obtenerCartaMesa(inter[0].object) : null;
      alCartaMesa(cartaInfo ? cartaInfo.carta : null, evento.pointerType === 'touch' ? 'touch' : 'mouse');
    }
  }

  function onPointerLeave() {
    actualizarHover(-1);
    if (alCartaMesa) alCartaMesa(null);
  }

  function onPointerDown(evento) {
    if (!activo) return;
    limpiarTemporizadorLargo();
    largoDisparado = false;
    indicePresionado = indiceDesdeEvento(evento);
    if (indicePresionado < 0) return;
    longPress(evento);
  }

  function longPress(evento) {
    const indice = indicePresionado;
    temporizadorLargo = setTimeout(() => {
      temporizadorLargo = null;
      if (!activo || indice < 0 || !jugables.some((j) => j.indice === indice)) return;
      largoDisparado = true;
      suprimirClickHasta = performance.now() + 450;
      if (evento.pointerType === 'mouse') domElement.style.cursor = 'grabbing';
      jugar(indice, true);
    }, reducido ? 350 : MS_PULSACION_LARGA);
  }

  function onPointerUp() {
    limpiarTemporizadorLargo();
    indicePresionado = -1;
    if (domElement) domElement.style.cursor = indiceHover >= 0 ? 'pointer' : 'default';
    if (largoDisparado) {
      suprimirClickHasta = performance.now() + 350;
      largoDisparado = false;
    }
  }

  function onKeyDown(evento) {
    if (!activo) return;
    const activoEl = document.activeElement;
    const etiqueta = activoEl && activoEl.tagName;
    if (etiqueta === 'INPUT' || etiqueta === 'SELECT' || etiqueta === 'TEXTAREA' || etiqueta === 'BUTTON') return;

    if (evento.key === 'ArrowRight' || evento.key === 'ArrowDown') {
      if (!jugables.length) return;
      evento.preventDefault();
      const pos = jugables.findIndex((j) => j.indice === indiceSeleccion);
      const siguiente = jugables[(pos + 1) % jugables.length];
      indiceSeleccion = siguiente.indice;
      if (alCambiarSeleccion) alCambiarSeleccion(indiceSeleccion);
      return;
    }
    if (evento.key === 'ArrowLeft' || evento.key === 'ArrowUp') {
      if (!jugables.length) return;
      evento.preventDefault();
      const pos = jugables.findIndex((j) => j.indice === indiceSeleccion);
      const anterior = jugables[(pos <= 0 ? jugables.length : pos) - 1];
      indiceSeleccion = anterior.indice;
      if (alCambiarSeleccion) alCambiarSeleccion(indiceSeleccion);
      return;
    }
    if (evento.key === 'Enter') {
      if (!jugables.length) return;
      evento.preventDefault();
      const elegida = jugables.some((j) => j.indice === indiceSeleccion)
        ? indiceSeleccion
        : jugables[0].indice;
      jugar(elegida, evento.shiftKey);
      return;
    }
    if (evento.key === 'Escape') {
      indiceSeleccion = -1;
      if (alCambiarSeleccion) alCambiarSeleccion(-1);
    }
  }

  function setJugables(lista) {
    jugables = (lista || []).slice().sort((a, b) => a.indice - b.indice);
    if (!jugables.some((j) => j.indice === indiceSeleccion)) indiceSeleccion = -1;
    if (!jugables.some((j) => j.indice === indiceHover)) actualizarHover(-1);
  }

  escuchar(domElement, 'pointermove', onPointerMove);
  escuchar(domElement, 'pointerleave', onPointerLeave);
  escuchar(domElement, 'pointerdown', onPointerDown);
  escuchar(domElement, 'pointerup', onPointerUp);
  escuchar(domElement, 'pointercancel', onPointerUp);
  escuchar(domElement, 'click', onClick);
  escuchar(window, 'keydown', onKeyDown);

  function dispose() {
    activo = false;
    limpiarTemporizadorClick();
    limpiarTemporizadorLargo();
    for (const quitar of listeners) quitar();
    listeners.length = 0;
    if (domElement) domElement.style.cursor = 'default';
  }

  return {
    setJugables,
    dispose,
    get jugables() {
      return jugables;
    }
  };
}
