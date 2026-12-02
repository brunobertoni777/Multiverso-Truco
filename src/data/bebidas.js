export const BEBIDAS = [
  // Con alcohol
  { id: 'cerveza', nombre: 'Cerveza tirada', emoji: '🍺', precio: 6, alcohol: true, pega: 1, baja: 0, descripcion: 'Espuma generosa, ideal para arrancar la primera.', categoria: 'con_alcohol' },
  { id: 'vino', nombre: 'Vino tinto de la casa', emoji: '🍷', precio: 6, alcohol: true, pega: 1, baja: 0, descripcion: 'En jarra pingüino, como manda el bodegón.', categoria: 'con_alcohol' },
  { id: 'vermu', nombre: 'Vermú con soda', emoji: '🥃', precio: 7, alcohol: true, pega: 1, baja: 0, descripcion: 'Con rodaja de naranja y sifón de la mesa.', categoria: 'con_alcohol' },
  { id: 'clerico', nombre: 'Clericó', emoji: '🍹', precio: 8, alcohol: true, pega: 1, baja: 0, descripcion: 'Fresco y traicionero si te confiás.', categoria: 'con_alcohol' },
  { id: 'fernet', nombre: 'Fernet con coca', emoji: '🥤', precio: 9, alcohol: true, pega: 2, baja: 0, descripcion: '70/30 reglamentario de sobremesa.', categoria: 'con_alcohol' },
  { id: 'amargo', nombre: 'Amargo con pomelo', emoji: '🍊', precio: 10, alcohol: true, pega: 2, baja: 0, descripcion: 'Amargo como perder con el ancho.', categoria: 'con_alcohol' },
  { id: 'cana', nombre: 'Caña con ruda', emoji: '🧉', precio: 12, alcohol: true, pega: 3, baja: 0, descripcion: 'Para espantar la mala suerte de agosto.', categoria: 'con_alcohol' },

  // Sin alcohol
  { id: 'agua', nombre: 'Agua', emoji: '💧', precio: 1, alcohol: false, pega: 0, baja: 1, descripcion: 'Fresca y cristalina para aclarar la mente.', categoria: 'sin_alcohol' },
  { id: 'soda', nombre: 'Soda de sifón', emoji: '🫧', precio: 2, alcohol: false, pega: 0, baja: 1, descripcion: 'Con la presión justa del sifón clásico.', categoria: 'sin_alcohol' },
  { id: 'cafe', nombre: 'Café', emoji: '☕', precio: 3, alcohol: false, pega: 0, baja: 2, descripcion: 'Cortado doble para volver al partido.', categoria: 'sin_alcohol' },
  { id: 'limonada', nombre: 'Limonada', emoji: '🍋', precio: 3, alcohol: false, pega: 0, baja: 0, descripcion: 'Con menta y jengibre, puro frescor.', categoria: 'sin_alcohol' },
  { id: 'mate_cocido', nombre: 'Mate cocido', emoji: '🍵', precio: 2, alcohol: false, pega: 0, baja: 1, descripcion: 'Calentito y rendidor como en el club.', categoria: 'sin_alcohol' }
];

export function obtenerBebida(id) {
  return BEBIDAS.find(b => b.id === id) || null;
}
