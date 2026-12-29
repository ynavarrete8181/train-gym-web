/** Cómo se tomó un RM (la API guarda el código). */
export const TIPOS_RM = {
  INICIAL: 'A ojo (punto de partida)',
  DIRECTO: 'Directo (1 repetición)',
  ESTIMADO: 'Estimado (2 a 10 repeticiones)',
};
export const TIPOS_RM_CORTOS = { INICIAL: 'A ojo', DIRECTO: 'Directo', ESTIMADO: 'Estimado', DEPORTISTA: 'Puesto por el deportista' };
export const AYUDA_RM = { INICIAL: 'Es el peso que pones a ojo', DIRECTO: 'Es el peso levantado', ESTIMADO: 'Peso × (1 + repeticiones / 30)' };

/** Al corregir el RM que puso el deportista pasa a ser del entrenador: «a ojo» mientras no lo mida. */
export const tipoRmEditable = (tipo) => (tipo in TIPOS_RM ? tipo : 'INICIAL');

/** Misma fórmula que el backend (Epley), que es quien calcula al guardar. */
export function calcularRm({ tipo_registro: tipo, peso, repeticiones }) {
  const kg = Number(peso);
  if (!kg) return null;
  if (tipo !== 'ESTIMADO') return kg;
  const reps = Number(repeticiones);
  return reps >= 1 && reps <= 10 ? kg * (1 + reps / 30) : null;
}

export const kilos = (valor) => `${Number(valor).toLocaleString('es-EC', { maximumFractionDigits: 1 })} kg`;
export const fechaCorta = (valor) => new Date(`${String(valor).slice(0, 10)}T12:00:00`).toLocaleDateString('es-EC', { day: 'numeric', month: 'short', year: 'numeric' });
