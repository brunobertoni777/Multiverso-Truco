export const DIALOGOS_BODEGON = {
  bebida: [
    '¡Salud! Que acompañe bien esa mano.',
    'Buen pedido, el bodegón tiene lo suyo.',
    'Mientras no te olvides de cantar el tanto, todo bien.'
  ],
  pasado: [
    'Me parece que estás viendo doble el siete de espadas…',
    'Ojo con el vaso que todavía falta la tercera baza.',
    '¡Estás más alegre que murga en carnaval!'
  ],
  hecho_pelota: [
    'Che, Don Casimiro, traele un café doble al amigo.',
    'Si me ganás así, te pago el próximo vermú.',
    '¡Pará un poco, que se te mueve la mesa sola!'
  ],
  gana_pasado: [
    '¡No te puedo creer! Me ganaste viendo dos mazos.',
    'Bueno, habrá que pedir lo mismo que vos.',
    'Te la bancaste como un campeón de bodegón.'
  ]
};

export function obtenerDialogoBodegon(categoria) {
  const lista = DIALOGOS_BODEGON[categoria] || DIALOGOS_BODEGON.bebida;
  return lista[Math.floor(Math.random() * lista.length)];
}
