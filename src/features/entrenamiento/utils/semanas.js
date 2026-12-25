import { hoyEcuador } from '../../../utils/fechaLocal.js';

export const sumarDias = (fecha, dias) => {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
};

/** Lunes de esta semana si es hoy; si no, el siguiente: las semanas de la rutina van de lunes a domingo. */
export const proximoLunes = () => {
  const hoy = hoyEcuador();
  return sumarDias(hoy, (8 - new Date(`${hoy}T12:00:00Z`).getUTCDay()) % 7);
};
