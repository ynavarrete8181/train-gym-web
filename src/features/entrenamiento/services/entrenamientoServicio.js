import { apiClient as api } from '../../../services/apiClient.js';

export const entrenamientoServicio = {
  obtenerDeportistasPlanificacion: async () => {
    const { data } = await api.get('/base/entrenamiento/planificacion/deportistas');
    return data;
  },
  obtenerRutinaDeportista: async (deportistaId, params) => {
    const { data } = await api.get(`/base/gimnasio/mi-entrenamiento/deportistas/${deportistaId}/rutina`, { params });
    return data;
  },
  asignarEntrenadorEjecutor: async (deportistaId, entrenadorId) => {
    const { data } = await api.put(`/base/entrenamiento/planificacion/deportistas/${deportistaId}/entrenador`, { entrenador_id: entrenadorId });
    return data;
  },
  crearPretemporada: async (deportistaId, payload) => {
    const { data } = await api.post(`/base/entrenamiento/planificacion/deportistas/${deportistaId}/pretemporada`, payload);
    return data;
  },
  obtenerSesiones: async (params = { page: 1 }) => {
    const { data } = await api.get('/base/entrenamiento/sesiones', { params });
    return data;
  },
  obtenerPizarra: async (params) => {
    const { data } = await api.get('/base/entrenamiento/pizarra', { params });
    return data;
  },
  obtenerPizarraGeneral: async (params) => {
    const { data } = await api.get('/base/entrenamiento/pizarra-general', { params });
    return data;
  },
  obtenerPizarraPublicada: async (params) => {
    const { data } = await api.get('/base/entrenamiento/pizarra-publicada', { params });
    return data;
  },
  publicarPizarra: async (payload) => {
    const { data } = await api.put('/base/entrenamiento/pizarra-publicada', payload);
    return data;
  },
  guardarPizarraGeneral: async (payload) => {
    const { data } = await api.post('/base/entrenamiento/pizarra-general', payload);
    return data;
  },
  copiarPizarraGeneral: async (payload) => {
    const { data } = await api.post('/base/entrenamiento/pizarra-general/copiar', payload);
    return data;
  },
  obtenerDeportistasEvaluaciones: async () => {
    const { data } = await api.get('/base/entrenamiento/evaluaciones-fisicas/deportistas');
    return data;
  },
  actualizarPruebaRendimiento: async (id, registro, payload) => {
    const { data } = await api.put(`/base/entrenamiento/deportistas/${id}/pruebas-rendimiento/${registro}`, payload);
    return data;
  },
  obtenerPruebasRendimiento: async (id) => {
    const { data } = await api.get(`/base/entrenamiento/deportistas/${id}/pruebas-rendimiento`);
    return data;
  },
  registrarPruebaRendimiento: async (id, payload) => {
    const { data } = await api.post(`/base/entrenamiento/deportistas/${id}/pruebas-rendimiento`, payload);
    return data;
  },
  anularPruebaRendimiento: async (id, registro) => {
    const { data } = await api.delete(`/base/entrenamiento/deportistas/${id}/pruebas-rendimiento/${registro}`);
    return data;
  },
  subirVideoEjercicio: async (id, archivo) => {
    const datos = new FormData();
    datos.append('video', archivo);
    const { data } = await api.post(`/base/entrenamiento/ejercicios/${id}/video`, datos);
    return data;
  },
  obtenerEjercicios: async (params = { page: 1 }) => {
    const { data } = await api.get('/base/entrenamiento/ejercicios', { params });
    return data;
  },
  crearEjercicio: async (payload) => {
    const { data } = await api.post('/base/entrenamiento/ejercicios', payload);
    return data;
  },
  actualizarEjercicio: async (id, payload) => {
    const { data } = await api.put(`/base/entrenamiento/ejercicios/${id}`, payload);
    return data;
  },
  obtenerPlanes: async (params = { page: 1 }) => {
    const { data } = await api.get('/base/entrenamiento/planes', { params });
    return data;
  },
  crearPlan: async (payload) => {
    const { data } = await api.post('/base/entrenamiento/planes', payload);
    return data;
  },
  actualizarPlan: async (id, payload) => {
    const { data } = await api.put(`/base/entrenamiento/planes/${id}`, payload);
    return data;
  },
  obtenerRutinas: async (params = { page: 1 }) => {
    const { data } = await api.get('/base/entrenamiento/rutinas', { params });
    return data;
  },
  crearRutina: async (payload) => {
    const { data } = await api.post('/base/entrenamiento/rutinas', payload);
    return data;
  },
  actualizarRutina: async (id, payload) => {
    const { data } = await api.put(`/base/entrenamiento/rutinas/${id}`, payload);
    return data;
  },
  // Armar rutina: sirve igual para el plan de un cliente y para una rutina modelo.
  obtenerRutinaPlan: async (planId) => {
    const { data } = await api.get(`/base/entrenamiento/planes/${planId}/rutina`);
    return data;
  },
  guardarDiaRutina: async (planId, payload) => {
    const { data } = await api.put(`/base/entrenamiento/planes/${planId}/rutina/dia`, payload);
    return data;
  },
  copiarRutina: async (planId, payload) => {
    const { data } = await api.post(`/base/entrenamiento/planes/${planId}/rutina/copiar`, payload);
    return data;
  },
  duplicarPlan: async (planId, payload) => {
    const { data } = await api.post(`/base/entrenamiento/planes/${planId}/duplicar`, payload);
    return data;
  },
  obtenerModelos: async (params = { page: 1 }) => {
    const { data } = await api.get('/base/entrenamiento/rutinas-modelo', { params });
    return data;
  },
  crearModelo: async (payload) => {
    const { data } = await api.post('/base/entrenamiento/rutinas-modelo', payload);
    return data;
  },
  actualizarModelo: async (id, payload) => {
    const { data } = await api.put(`/base/entrenamiento/rutinas-modelo/${id}`, payload);
    return data;
  },
  asignarModelo: async (id, payload) => {
    const { data } = await api.post(`/base/entrenamiento/rutinas-modelo/${id}/asignar`, payload);
    return data;
  },
  obtenerRegistrosRm: async (params = { page: 1 }) => {
    const { data } = await api.get('/base/entrenamiento/registros-rm', { params });
    return data;
  },
  obtenerUltimosRm: async (clienteId) => {
    const { data } = await api.get('/base/entrenamiento/registros-rm/ultimos', { params: { cliente_id: clienteId } });
    return data;
  },
  obtenerEvolucionRm: async (deportistaId) => {
    const { data } = await api.get(`/base/entrenamiento/deportistas/${deportistaId}/rm`);
    return data;
  },
  guardarMarcasRm: async (deportistaId, payload) => {
    const { data } = await api.post(`/base/entrenamiento/deportistas/${deportistaId}/rm`, payload);
    return data;
  },
  crearRegistroRm: async (payload) => {
    const { data } = await api.post('/base/entrenamiento/registros-rm', payload);
    return data;
  },
  actualizarRegistroRm: async (id, payload) => {
    const { data } = await api.put(`/base/entrenamiento/registros-rm/${id}`, payload);
    return data;
  },
  obtenerProgreso: async (params = { page: 1 }) => {
    const { data } = await api.get('/base/entrenamiento/progreso', { params });
    return data;
  },
  crearProgreso: async (payload) => {
    const { data } = await api.post('/base/entrenamiento/progreso', payload);
    return data;
  },
  actualizarProgreso: async (id, payload) => {
    const { data } = await api.put(`/base/entrenamiento/progreso/${id}`, payload);
    return data;
  },
};
