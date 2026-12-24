/** Primer mensaje de validación del API o, si no hay, el general. */
export const mensajeDeError = (error, generico) => {
  const datos = error?.response?.data || {};
  const errores = datos.errors || datos.errores;
  return (errores ? Object.values(errores).flat().find(Boolean) : null) || datos.mensaje || datos.message || generico;
};
