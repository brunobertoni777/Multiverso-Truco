export const LOGROS = [
  { id: 'caza_mentiras', nombre: 'Cazador de Mentiras', descripcion: 'Descubrí 3 mentiras en una partida.' },
  { id: 'ganar_con_4', nombre: 'Milagro del 4', descripcion: 'Ganá una ronda cerrando con un 4.' },
  { id: 'sin_mentir', nombre: 'Palabra Santa', descripcion: 'Ganá una partida sin que te descubran mintiendo.' },
  { id: 'copa_streamers', nombre: 'Rey del Chat', descripcion: 'Vencé la categoría Streamers en la Copa.' },
  { id: 'copa_youtubers', nombre: 'Tendencia #1', descripcion: 'Vencé la categoría YouTubers en la Copa.' },
  { id: 'copa_deportistas', nombre: 'Campeón del Mundo', descripcion: 'Vencé la categoría Deportistas en la Copa.' },
  { id: 'copa_proceres', nombre: 'Padre de la Patria', descripcion: 'Vencé la categoría Próceres en la Copa.' },
  { id: 'copa_mitos', nombre: 'Leyenda Criolla', descripcion: 'Vencé la categoría Mitos en la Copa.' },
  { id: 'falta_envido', nombre: 'A Todo o Nada', descripcion: 'Ganá una Falta Envido.' },
  { id: 'multiverso', nombre: 'Viajero del Multiverso', descripcion: 'Ganá en al menos 5 escenarios distintos.' },
  { id: 'primer_trago', nombre: 'Primer trago', descripcion: 'Pedí tu primera bebida en la barra del bodegón.' },
  { id: 'mozo_vip', nombre: 'Mozo VIP', descripcion: 'Gastá 100 monedas en la barra.' },
  { id: 'sobrio_de_ley', nombre: 'Sobrio de ley', descripcion: 'Ganá una partida sin pedir ninguna bebida con alcohol.' },
  { id: 'cabeza_fria', nombre: 'Cabeza fría', descripcion: 'Ganá una partida en nivel 5 o más.' },
  { id: 'se_la_banca', nombre: 'Se la banca', descripcion: 'Llegá a nivel 8 y ganá la ronda siguiente.' },
  { id: 'abstemio', nombre: 'Abstemio', descripcion: 'Ganá 3 partidas seguidas en modo sin alcohol.' }
];

export function desbloquearLogro(progreso, id) {
  if (!progreso.logros) progreso.logros = [];
  if (progreso.logros.includes(id)) return false;
  if (!LOGROS.some(l => l.id === id)) return false;
  progreso.logros.push(id);
  return true;
}
