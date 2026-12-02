const DIALOGOS_POR_RIVAL = {
  san_martin: {
    inicio: ['En la cordillera no se improvisa. A jugar.', 'Orden y estrategia sobre el paño.'],
    reparto: ['Cada carta tiene su lugar en la formación.'],
    envido: ['Envido. La táctica manda.', 'Envido, con la altura de los Andes.'],
    truco: ['Truco. Avance firme.', 'Truco, sin retroceder.'],
    quiero: ['Quiero. Acepto el desafío.'],
    no_quiero: ['No quiero. Hay que saber retirarse a tiempo.'],
    tilt: ['Esto exige máxima disciplina.'],
    ganar_partida: ['La estrategia prevaleció en la montaña.'],
    perder_partida: ['Bien jugado. Reconozco una buena maniobra.']
  },
  sarmiento: {
    inicio: ['¡Abran las escuelas y las cartas!', 'En el Cabildo se debate con naipes.'],
    envido: ['¡Envido! ¡Y no me tiembla la pluma!'],
    truco: ['¡Truco! ¡Civilización o barbarie!', '¡Truco ya mismo!'],
    quiero: ['¡Quiero! ¡Que hable la razón!'],
    no_quiero: ['No quiero, pero esto sigue.'],
    tilt: ['¡Esto es un escándalo!'],
    ganar_partida: ['¡Triunfo de la educación y el carácter!'],
    perder_partida: ['Me ganaste el debate, pero volveré.']
  },
  guemes: {
    inicio: ['En Salta nadie pasa sin permiso.', 'Atardecer en la quebrada, ideal para un envido.'],
    envido: ['Envido, ¡y ojo con la emboscada!', 'Envido desde los cerros colorados.'],
    truco: ['Truco, a lo gaucho.', 'Truco, firme en la montura.'],
    quiero: ['Quiero, ¡venga nomás!'],
    no_quiero: ['No quiero, me guardo para la próxima.'],
    tilt: ['¡No me vas a madrugar en mi tierra!'],
    ganar_partida: ['¡Salta defiende el paño!'],
    perder_partida: ['Buena jugada, paisano.']
  },
  messi: {
    inicio: ['Tranquilo, vamos jugando de a poco.', 'Linda noche en el estadio para unas manos.'],
    envido: ['Envido. Vamos a ver qué hay.'],
    truco: ['Truco. Tranquilo.', 'Truco, con calma.'],
    quiero: ['Quiero, dale.'],
    no_quiero: ['No quiero, está bien.'],
    tilt: ['Bueno, ahora sí me pongo serio.'],
    ganar_partida: ['Se dio al final, lindo partido.'],
    perder_partida: ['A veces no entra, bien jugado.']
  },
  dibu: {
    inicio: ['Mirá que te como, eh.', 'En el arco no se achica nadie.'],
    envido: ['Envido. ¡Te estoy mirando fijo!'],
    truco: ['¡Truco! ¡A ver si te animás!', 'Truco, ¡como en los penales!'],
    quiero: ['¡Quiero! ¡Venite!'],
    no_quiero: ['No quiero, te la dejo pasar.'],
    tilt: ['¡Ahora vas a ver quién ataja acá!'],
    ganar_partida: ['¡Te lo dije! ¡Mirá que te comí!'],
    perder_partida: ['Me la clavaste al ángulo, bien ahí.']
  },
  maradona: {
    inicio: ['¡Qué lindo potrero para tirar magia!', 'Acá se juega con el corazón.'],
    envido: ['¡Envido! ¡Con la mano de Dios!'],
    truco: ['¡Truco! ¡La pelota no se mancha!', '¡Truco, papá!'],
    quiero: ['¡Quiero! ¡A todo o nada!'],
    no_quiero: ['No quiero, pero la próxima te la clavo.'],
    tilt: ['¡Me la están cobrando mal, eh!'],
    ganar_partida: ['¡Barrilete cósmico! ¡Ganamos!'],
    perder_partida: ['Me ganaste bien, tenés magia.']
  },
  momo: {
    inicio: ['Arrancamos el stream, gente. Dato: el truco viene de España.', 'Buenas noches al chat, hoy se juega serio.'],
    envido: ['Envido. Sabían que en 1810 ya se cantaba tanto?'],
    truco: ['Truco, y no me discutan el reglamento.', 'Truco, anoten este dato.'],
    quiero: ['Quiero, por el contenido.'],
    no_quiero: ['No quiero, el chat me banca.'],
    tilt: ['¡Basta chat, no me mufeen!'],
    ganar_partida: ['¡Clipéenlo! Victoria histórica.'],
    perder_partida: ['Bueno gente, F en el chat.']
  },
  spreen: {
    inicio: ['Speedrun de truco, dale.', 'Setup prendido, jugá rápido.'],
    envido: ['Envido, rápido.'],
    truco: ['Truco. Vale Cuatro si querés.', 'Truco al toque.'],
    quiero: ['Quiero, obvio.'],
    no_quiero: ['No quiero, next.'],
    tilt: ['¿Cómo me vas a ganar eso? Dale.'],
    ganar_partida: ['GG, nuevo récord.'],
    perder_partida: ['GG, se resetea la run.']
  },
  davoo: {
    inicio: ['Hoy analizamos cada carta como una final.', 'Desde el palco se ve todo claro.'],
    envido: ['Envido. Esto es táctica pura.'],
    truco: ['Truco, línea de cuatro y a presionar.', 'Truco, ¡partidazo!'],
    quiero: ['Quiero, hay que tener jerarquía.'],
    no_quiero: ['No quiero, replanteamos el segundo tiempo.'],
    tilt: ['¡No podés jugar así, es un robo táctico!'],
    ganar_partida: ['¡Análisis perfecto, tres puntos a casa!'],
    perder_partida: ['Nos faltó definición en la tercera baza.']
  },
  pinarello: {
    inicio: ['Bienvenidos a Te Lo Resumo Así Nomás: Truco Edition.', 'Prendemos el aro de luz y arrancamos.'],
    envido: ['Envido, así nomás.'],
    truco: ['Truco, con música de suspenso.', 'Truco, ¡inserte meme aquí!'],
    quiero: ['Quiero, total es gratis.'],
    no_quiero: ['No quiero, fin del resumen.'],
    tilt: ['Esto ya parece una secuela innecesaria.'],
    ganar_partida: ['Y colorín colorado, te gané.'],
    perder_partida: ['Le doy un 7/10 a tu partida.']
  },
  dross: {
    inicio: ['Bienvenido a este cuarto oscuro…', 'Las velas tiemblan cuando empieza la ronda.'],
    envido: ['Envido… aunque quizá ya sepa tu número.'],
    truco: ['Truco. Algo perturbador se acerca.', 'Truco… ¿escuchaste eso?'],
    quiero: ['Quiero. Veamos qué escondes.'],
    no_quiero: ['No quiero. Prefiero observar desde las sombras.'],
    tilt: ['Esto… no estaba en mis planes.'],
    ganar_partida: ['El terror ha triunfado sobre el paño.'],
    perder_partida: ['Interesante… volveremos a vernos en la oscuridad.']
  },
  pombero: {
    inicio: ['*Silbido suave desde el monte*', 'Entre los árboles te estoy mirando.'],
    envido: ['Envido… *silbido*'],
    truco: ['Truco, cuidado con el 7 bravo.', 'Truco desde la espesura.'],
    quiero: ['Quiero, el monte responde.'],
    no_quiero: ['No quiero, me escondo en la sombra.'],
    tilt: ['*Silbido furioso* ¡No te burles del monte!'],
    ganar_partida: ['El monte nunca pierde.'],
    perder_partida: ['Te salvaste por esta noche…']
  },
  luz_mala: {
    inicio: ['Una luz flota en la pampa…', 'No me mires fijo que te encandilo.'],
    envido: ['Envido desde la niebla.'],
    truco: ['Truco… la luz se acerca.', 'Truco en el campo abierto.'],
    quiero: ['Quiero, vení hacia la luz.'],
    no_quiero: ['No quiero, me desvanezco.'],
    tilt: ['¡La luz arde con más fuerza!'],
    ganar_partida: ['Te perdiste en la noche pampeana.'],
    perder_partida: ['La luz se apaga… por ahora.']
  },
  lobizon: {
    inicio: ['La luna llena ilumina el rancho…', 'Cuando llegues a 25, cuidate.'],
    envido: ['Envido. *gruñido bajo*'],
    truco: ['Truco, bajo la luna llena.', '¡Truco! ¡Auuu!'],
    quiero: ['Quiero, ¡no retrocedo!'],
    no_quiero: ['No quiero, espero la próxima luna.'],
    tilt: ['¡Auuu! ¡Se desató la bestia!'],
    ganar_partida: ['La noche es del Lobizón.'],
    perder_partida: ['*Aullido lejano* Bien peleado.']
  }
};

export const TELLS = {
  san_martin: 'animate-pulse',
  sarmiento: 'animate-bounce',
  guemes: 'animate-pulse',
  messi: 'opacity-90',
  dibu: 'animate-bounce',
  maradona: 'animate-pulse',
  momo: 'animate-pulse',
  spreen: 'animate-ping',
  davoo: 'animate-pulse',
  pinarello: 'animate-pulse',
  dross: 'opacity-75',
  pombero: 'animate-pulse',
  luz_mala: 'animate-ping',
  lobizon: 'animate-bounce'
};

let ultimoTexto = {};

export function obtenerDialogo(rivalId, evento) {
  const banco = DIALOGOS_POR_RIVAL[rivalId] || DIALOGOS_POR_RIVAL.san_martin;
  const lista = banco[evento] || banco.inicio;
  if (!lista || lista.length === 0) return '';
  if (lista.length === 1) return lista[0];
  let elegido = lista[Math.floor(Math.random() * lista.length)];
  if (elegido === ultimoTexto[rivalId]) {
    elegido = lista[(lista.indexOf(elegido) + 1) % lista.length];
  }
  ultimoTexto[rivalId] = elegido;
  return elegido;
}

export function evaluarTell(rivalId, estaMintiendo) {
  const prob = estaMintiendo ? 0.78 : 0.15;
  if (Math.random() < prob) {
    return TELLS[rivalId] || 'animate-pulse';
  }
  return '';
}
