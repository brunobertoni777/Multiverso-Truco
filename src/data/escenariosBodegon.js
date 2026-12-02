export const VARIANTES_BODEGON = {
  san_martin: 'Sombrero de granadero apoyado sobre la barra',
  sarmiento: 'Libro abierto junto al sifón de soda',
  guemes: 'Poncho salteño doblado en el respaldo',
  messi: 'Mate y termo junto a la tablita de fósforos',
  dibu: 'Guantes de arquero colgados en la silla',
  maradona: 'Pelota número 5 bajo la silla',
  momo: 'Micrófono portátil sobre la mesa',
  spreen: 'Teclado mecánico compacto al costado',
  davoo: 'Pizarra táctica apoyada en el mostrador',
  pinarello: 'Cámara en trípode apuntando al paño',
  dross: 'Vela encendida en un candelabro viejo',
  pombero: 'Ramita de monte sobre el mantel',
  luz_mala: 'Farol antiguo con luz tenue',
  lobizon: 'Plato hondo con agua junto a la puerta'
};

export function elegirEscenarioConVariante(escenarioId, rivalId, probVariante = 0.25) {
  if (Math.random() < probVariante) {
    return {
      escenarioId: 'bodegon',
      esVarianteBodegon: true,
      detalleRival: VARIANTES_BODEGON[rivalId] || 'Un detalle criollo sobre la barra'
    };
  }
  return {
    escenarioId,
    esVarianteBodegon: false,
    detalleRival: null
  };
}
