export function aplicarOverlayBorrachera(rootEl, efectos) {
  if (!rootEl || !efectos) return;
  rootEl.style.transition = 'filter 1s ease, transform 1s ease';
  rootEl.dataset.nivelCabeza = String(efectos.nivel);
  rootEl.style.setProperty('--borrachera-blur', `${efectos.blurPx}px`);
  rootEl.style.setProperty('--borrachera-oscilacion', `${efectos.oscilacionMesaDeg}deg`);
  rootEl.style.setProperty('--borrachera-doble-px', `${efectos.dobleVisionPx}px`);
}

export function iniciarTemporizadorApuesta(segundos, onVence, onTick) {
  if (!segundos || segundos <= 0) return () => {};
  let restante = segundos;
  if (onTick) onTick(restante);
  const id = setInterval(() => {
    restante -= 1;
    if (onTick) onTick(restante);
    if (restante <= 0) {
      clearInterval(id);
      if (onVence) onVence();
    }
  }, 1000);
  return () => clearInterval(id);
}
