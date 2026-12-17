/**
 * Abre la vista TV de la pizarra en otra ventana. Siempre usa la misma ventana
 * («revive-pizarra-tv»): si la TV ya está abierta, cambia lo que muestra.
 * Ejemplos: { modo: 'plan', plan_id: 7, semana: 1, dia: 'HOY' } · { modo: 'general', sede_id: 1, fecha: 'HOY' }
 */
export function abrirPizarraTv(parametros) {
  const consulta = new URLSearchParams(Object.entries(parametros).filter(([, v]) => v !== null && v !== undefined && v !== ''));
  window.open(`/pizarra-tv?${consulta}`, 'revive-pizarra-tv');
}
