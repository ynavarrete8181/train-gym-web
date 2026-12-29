/** Ejercicio que se hace enseguida del principal: sentadilla y luego 6 saltos al cajón. */
export const MODOS_TRANSFERENCIA = { DESPUES_DE_SERIE: 'Después de cada serie', AL_TERMINAR: 'Al terminar el ejercicio' };
export const UNIDADES_TRANSFERENCIA = { repeticiones: 'Repeticiones', tiempo_segundos: 'Segundos', distancia_metros: 'Metros' };
const SUFIJOS = { repeticiones: '', tiempo_segundos: ' s de', distancia_metros: ' m de' };

const unidadDe = (t) => Object.keys(UNIDADES_TRANSFERENCIA).find((u) => t?.[u] != null && t[u] !== '');

/** «6 Saltos al cajón», «20 s de Plancha» o «10 m de Sprint». */
export function textoTransferencia(t) {
  const nombre = t.ejercicio_nombre || t.nombre;
  const medida = t.series?.[0] || t;
  const unidad = unidadDe(medida);
  if (!unidad) return nombre;
  const cantidad = unidad === 'repeticiones' ? medida[unidad] : Number(medida[unidad]);
  return `${cantidad}${SUFIJOS[unidad]} ${nombre}`;
}

export const transferenciaVacia = () => ({ ejercicio_id: '', modo_aplicacion: 'DESPUES_DE_SERIE', unidad: 'repeticiones', cantidad: '', observaciones: null });
export const aTransferencias = (lista) => (lista || []).map((t) => {
  const unidad = unidadDe(t) || 'repeticiones';
  return { ejercicio_id: t.ejercicio_id, modo_aplicacion: t.modo_aplicacion, unidad, cantidad: t[unidad] == null ? '' : String(t[unidad]), observaciones: t.observaciones ?? null };
});
export const transferenciasParaGuardar = (lista) => lista.map((t) => ({
  ejercicio_id: Number(t.ejercicio_id), modo_aplicacion: t.modo_aplicacion, observaciones: t.observaciones,
  [t.unidad]: t.unidad === 'repeticiones' ? String(t.cantidad).trim() : Number(t.cantidad),
}));
