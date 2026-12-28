import { apiClient as api } from '../../../services/apiClient.js';

export const gimnasioServicio = {
  obtenerProvincias: async () => (await api.get('/base/gimnasio/geografia/provincias')).data,
  obtenerCantones: async (provincia_codigo) => (await api.get('/base/gimnasio/geografia/cantones', { params: { provincia_codigo } })).data,
  obtenerParroquias: async (canton_codigo) => (await api.get('/base/gimnasio/geografia/parroquias', { params: { canton_codigo } })).data,

  diagnosticarIdentidadCliente: async (id) => {
    const { data } = await api.get(`/base/gimnasio/clientes/${id}/diagnostico-identidad`);
    return data;
  },
  obtenerFichaInicial: async (id) => {
    const { data } = await api.get(`/base/gimnasio/clientes/${id}/ficha-inicial`);
    return data;
  },
  guardarFichaInicial: async (id, payload) => {
    const { data } = await api.put(`/base/gimnasio/clientes/${id}/ficha-inicial`, payload);
    return data;
  },
  obtenerUsuarios: async (parametros = {}) => {
    const esCatalogoDeportistas = String(parametros?.rol || '').toUpperCase() === 'DEPORTISTA';
    const endpoint = esCatalogoDeportistas
      ? '/base/gimnasio/clientes/usuarios-disponibles'
      : '/base/seguridad/usuarios';
    const { data } = await api.get(endpoint, { params: esCatalogoDeportistas ? {} : parametros });
    return data;
  },
  obtenerEstructuraOperativa: async () => {
    const { data } = await api.get('/base/institucional/estructura');
    return data;
  },

  // --- Entrenadores ---
  obtenerEntrenadores: async (parametros) => {
    const { data } = await api.get('/base/gimnasio/entrenadores', { params: parametros });
    return data;
  },
  obtenerServiciosEntrenadorCatalogo: async () => {
    const { data } = await api.get('/base/gimnasio/entrenadores/catalogos/servicios');
    return data;
  },
  obtenerConfiguracionEntrenador: async (entrenadorId) => {
    const { data } = await api.get(`/base/gimnasio/entrenadores/${entrenadorId}/configuracion`);
    return data;
  },
  obtenerTurnosEntrenador: async (entrenadorId, sedeId = null) => {
    const { data } = await api.get(`/base/gimnasio/entrenadores/${entrenadorId}/turnos`, { params: sedeId ? { sede_id: sedeId } : {} });
    return data;
  },
  obtenerHorariosDisponiblesEntrenador: async (entrenadorId) => {
    const { data } = await api.get(`/base/gimnasio/entrenadores/${entrenadorId}/horarios-disponibles`);
    return data;
  },
  asignarHorarioEntrenador: async (entrenadorId, horarioBloqueId) => {
    const { data } = await api.post(`/base/gimnasio/entrenadores/${entrenadorId}/turnos`, { horario_bloque_id: horarioBloqueId });
    return data;
  },
  eliminarTurnoEntrenador: async (entrenadorId, horarioBloqueId) => {
    const { data } = await api.delete(`/base/gimnasio/entrenadores/${entrenadorId}/turnos/${horarioBloqueId}`);
    return data;
  },
  obtenerMisDeportistasEntrenador: async () => {
    const { data } = await api.get('/base/gimnasio/mi-entrenamiento/deportistas');
    return data;
  },
  obtenerMiAgendaEntrenador: async () => {
    const { data } = await api.get('/base/gimnasio/mi-entrenamiento/agenda');
    return data;
  },
  obtenerCatalogosHorarioEntrenador: async () => {
    const { data } = await api.get('/base/gimnasio/entrenadores/horarios/catalogos');
    return data;
  },
  obtenerHorariosPersonalizadosEntrenador: async (entrenadorId) => {
    const { data } = await api.get(`/base/gimnasio/entrenadores/${entrenadorId}/horarios`);
    return data;
  },
  crearHorarioPersonalizadoEntrenador: async (entrenadorId, payload) => {
    const { data } = await api.post(`/base/gimnasio/entrenadores/${entrenadorId}/horarios`, payload);
    return data;
  },
  actualizarHorarioPersonalizadoEntrenador: async (entrenadorId, horarioId, payload) => {
    const { data } = await api.put(`/base/gimnasio/entrenadores/${entrenadorId}/horarios/${horarioId}`, payload);
    return data;
  },

  // --- Asignaciones entrenador - cliente ---
  obtenerAsignacionesEntrenador: async (params) => {
    const { data } = await api.get('/base/gimnasio/asignaciones-entrenador', { params });
    return data;
  },
  crearAsignacionEntrenador: async (datos) => {
    const { data } = await api.post('/base/gimnasio/asignaciones-entrenador', datos);
    return data;
  },
  actualizarObservacionesAsignacionEntrenador: async (id, observaciones) => {
    const { data } = await api.patch(`/base/gimnasio/asignaciones-entrenador/${id}/observaciones`, { observaciones });
    return data;
  },
  inactivarAsignacionEntrenador: async (id) => {
    const { data } = await api.patch(`/base/gimnasio/asignaciones-entrenador/${id}/inactivar`);
    return data;
  },
  finalizarAsignacionEntrenador: async (id) => {
    const { data } = await api.patch(`/base/gimnasio/asignaciones-entrenador/${id}/finalizar`);
    return data;
  },

  crearEntrenador: async (datos) => {
    const { data } = await api.post('/base/gimnasio/entrenadores', datos);
    return data;
  },
  actualizarEntrenador: async (id, datos) => {
    const { data } = await api.put(`/base/gimnasio/entrenadores/${id}`, datos);
    return data;
  },

  // --- Planes ---
  obtenerPlanes: async (params = {}) => {
    const { data } = await api.get('/base/gimnasio/planes', { params });
    return data;
  },
  obtenerPlanPorId: async (id) => {
    const { data } = await api.get(`/base/gimnasio/planes/${id}`);
    return data;
  },
  obtenerServiciosPlanCatalogo: async () => {
    const { data } = await api.get('/base/gimnasio/planes/catalogos/servicios');
    return data;
  },
  crearPlan: async (payload) => {
    const { data } = await api.post('/base/gimnasio/planes', payload);
    return data;
  },
  actualizarPlan: async (id, payload) => {
    const { data } = await api.put(`/base/gimnasio/planes/${id}`, payload);
    return data;
  },
  obtenerModalidadesPlan: async (planId) => {
    const { data } = await api.get(`/base/gimnasio/planes/${planId}/modalidades`);
    return data;
  },
  crearModalidadPlan: async (planId, payload) => {
    const { data } = await api.post(`/base/gimnasio/planes/${planId}/modalidades`, payload);
    return data;
  },
  actualizarModalidadPlan: async (planId, modalidadId, payload) => {
    const { data } = await api.put(`/base/gimnasio/planes/${planId}/modalidades/${modalidadId}`, payload);
    return data;
  },

  // --- Deportistas ---
  obtenerDeportistas: async (params = { page: 1 }) => {
    const { data } = await api.get('/base/gimnasio/clientes', { params });
    return data;
  },
  obtenerDeportistaPorId: async (id) => {
    const { data } = await api.get(`/base/gimnasio/clientes/${id}`);
    return data;
  },
  crearDeportista: async (payload) => {
    const { data } = await api.post('/base/gimnasio/clientes', payload);
    return data;
  },
  actualizarDeportista: async (id, payload) => {
    const { data } = await api.put(`/base/gimnasio/clientes/${id}`, payload);
    return data;
  },
  quitarTutorCliente: async (deportistaId, motivo) => {
    const { data } = await api.post(`/base/gimnasio/clientes/${deportistaId}/tutor/quitar`, { motivo: motivo || null });
    return data;
  },
  buscarTutores: async (q, excluirPersonaId) => {
    const { data } = await api.get('/base/gimnasio/tutores/buscar', {
      params: { q, ...(excluirPersonaId ? { excluir_persona_id: excluirPersonaId } : {}) },
    });
    return data;
  },
  obtenerTutor: async (id) => {
    const { data } = await api.get(`/base/gimnasio/tutores/${id}`);
    return data;
  },
  crearTutor: async (payload) => {
    const { data } = await api.post('/base/gimnasio/tutores', payload);
    return data;
  },
  actualizarTutor: async (id, payload) => {
    const { data } = await api.put(`/base/gimnasio/tutores/${id}`, payload);
    return data;
  },

  // --- Beneficios personalizados de membresías ---
  obtenerDescuentosDeportista: async (deportistaId) => {
    const { data } = await api.get('/base/gimnasio/descuentos-deportistas', { params: { deportista_id: deportistaId } });
    return data;
  },
  crearDescuentoDeportista: async (payload) => {
    const { data } = await api.post('/base/gimnasio/descuentos-deportistas', payload);
    return data;
  },
  actualizarDescuentoDeportista: async (id, payload) => {
    const { data } = await api.put(`/base/gimnasio/descuentos-deportistas/${id}`, payload);
    return data;
  },

  // --- Membresías ---
  obtenerMembresias: async (params = { page: 1 }) => {
    const { data } = await api.get('/base/gimnasio/membresias', { params });
    return data;
  },
  crearMembresia: async (payload) => {
    const { data } = await api.post('/base/gimnasio/membresias', payload);
    return data;
  },
  actualizarMembresia: async (id, payload) => {
    const { data } = await api.put(`/base/gimnasio/membresias/${id}`, payload);
    return data;
  },
  listarMotivosCicloVida: async (params = {}) => {
    const { data } = await api.get('/base/gimnasio/membresias/ciclo-vida/motivos', { params });
    return data.datos;
  },
  guardarMotivoCicloVida: async (payload) => {
    const ruta = '/base/gimnasio/membresias/ciclo-vida/motivos';
    const { data } = payload.id ? await api.put(`${ruta}/${payload.id}`, payload) : await api.post(ruta, payload);
    return data.datos;
  },
  obtenerCicloVidaMembresia: async (id) => {
    const { data } = await api.get(`/base/gimnasio/membresias/${id}/ciclo-vida`);
    return data.datos;
  },
  previsualizarCongelacion: async (id, payload) => {
    const { data } = await api.post(`/base/gimnasio/membresias/${id}/congelacion/preview`, payload);
    return data.datos;
  },
  programarCongelacionTiempo: async (id, payload) => {
    const { data } = await api.post(`/base/gimnasio/membresias/${id}/congelacion/programar`, payload);
    return data.datos;
  },
  previsualizarEdicionCongelacion: async (id, suspensionId, payload) => {
    const { data } = await api.post(
      `/base/gimnasio/membresias/${id}/congelacion/${suspensionId}/preview-edicion`, payload
    );
    return data.datos;
  },
  actualizarCongelacionProgramada: async (id, suspensionId, payload) => {
    const { data } = await api.put(
      `/base/gimnasio/membresias/${id}/congelacion/${suspensionId}/programacion`, payload
    );
    return data.datos;
  },
  cancelarCongelacionProgramada: async (id, suspensionId, motivo) => {
    const { data } = await api.post(`/base/gimnasio/membresias/${id}/congelacion/${suspensionId}/cancelar`, { motivo });
    return data.datos;
  },
  previsualizarProrrogaCongelacion: async (id, suspensionId, fechaFin) => {
    const { data } = await api.post(
      `/base/gimnasio/membresias/${id}/congelacion/${suspensionId}/preview-prorroga`,
      { fecha_fin: fechaFin }
    );
    return data.datos;
  },
  prorrogarCongelacion: async (id, suspensionId, payload) => {
    const { data } = await api.put(
      `/base/gimnasio/membresias/${id}/congelacion/${suspensionId}/prorroga`, payload
    );
    return data.datos;
  },
  congelarSinUso: async (id, payload) => {
    const { data } = await api.post(`/base/gimnasio/membresias/${id}/congelacion-sin-uso`, payload);
    return data.datos;
  },
  anularCongelacionSinUso: async (id, suspensionId, motivo) => {
    const { data } = await api.post(`/base/gimnasio/membresias/${id}/congelacion-sin-uso/${suspensionId}/anular`, { motivo });
    return data.datos;
  },
  congelarMembresia: async (id, payload) => {
    const { data } = await api.post(`/base/gimnasio/membresias/${id}/congelacion`, payload);
    return data.datos;
  },
  previsualizarReactivacion: async (id) => {
    const { data } = await api.get(`/base/gimnasio/membresias/${id}/reactivacion/preview`);
    return data.datos;
  },
  reactivarMembresia: async (id, motivo, motivoCodigo = null) => {
    const { data } = await api.post(`/base/gimnasio/membresias/${id}/reactivacion`,
      { motivo, motivo_codigo: motivoCodigo });
    return data.datos;
  },
  previsualizarCancelacionMembresia: async (id) => {
    const { data } = await api.get(`/base/gimnasio/membresias/${id}/cancelacion/preview`);
    return data.datos;
  },
  configurarPrecioRenovacion: async (id, payload) => {
    const { data } = await api.put(`/base/gimnasio/membresias/${id}/precio-renovacion`, payload);
    return data.datos;
  },
  cambiarPrecioMembresia: async (id, payload) => {
    const { data } = await api.put(`/base/gimnasio/membresias/${id}/precio`, payload);
    return data.datos;
  },
  obtenerContratosVigentesModalidad: async (planId, modalidadId, sedes) => {
    const { data } = await api.get(`/base/gimnasio/planes/${planId}/modalidades/${modalidadId}/contratos-vigentes`, { params: { sedes } });
    return data.datos || [];
  },
  obtenerHistorialTarifas: async (planId, modalidadId) => {
    const { data } = await api.get(`/base/gimnasio/planes/${planId}/modalidades/${modalidadId}/tarifas`);
    return data.datos || [];
  },
  editarVigenciaMembresia: async (id, payload) => {
    const { data } = await api.put(`/base/gimnasio/membresias/${id}/vigencia`, payload);
    return data.datos;
  },
  cancelarContratoMembresia: async (id, payload) => {
    const { data } = await api.post(`/base/gimnasio/membresias/${id}/cancelacion`, payload);
    return data.datos;
  },
  obtenerHistorialIntegralMembresia: async (id) => {
    const { data } = await api.get(`/base/gimnasio/membresias/${id}/historial-integral`);
    return data.datos;
  },
  obtenerExpedienteMembresia: async (id) => {
    const { data } = await api.get(`/base/gimnasio/membresias/${id}/expediente`);
    return data.datos;
  },
  actualizarConfiguracionMembresia: async (id, payload) => (await api.put(`/base/gimnasio/membresias/${id}/configuracion`, payload)).data.datos,
  obtenerResumenContratoPdf: async (id) => (await api.get(`/base/gimnasio/membresias/${id}/resumen-pdf`, { responseType: 'blob' })).data,
  actualizarSedesMembresia: async (id, payload) => (await api.put(`/base/gimnasio/membresias/${id}/sedes`, payload)).data.datos,
  obtenerDescuentosMembresia: async (id) => (await api.get(`/base/gimnasio/membresias/${id}/descuentos`)).data.datos,
  registrarDescuentoMembresia: async (id, payload) => (await api.post(`/base/gimnasio/membresias/${id}/descuentos`, payload)).data.datos,
  actualizarDescuentoMembresia: async (id, descuentoId, payload) => (await api.put(`/base/gimnasio/membresias/${id}/descuentos/${descuentoId}`, payload)).data.datos,
  finalizarDescuentoMembresia: async (id, descuentoId, motivo) => (await api.post(`/base/gimnasio/membresias/${id}/descuentos/${descuentoId}/finalizar`, { motivo })).data.datos,
  obtenerMembresia: async (id) => {
    const { data } = await api.get(`/base/gimnasio/membresias/${id}`);
    return data;
  },
  previsualizarReaperturaMembresia: async (id) => {
    const { data } = await api.get(`/base/gimnasio/membresias/${id}/reapertura/preview`);
    return data.datos;
  },
  reabrirMembresia: async (id, payload) => {
    const { data } = await api.post(`/base/gimnasio/membresias/${id}/reapertura`, payload);
    return data.datos;
  },
  previsualizarRenovacionProgramada: async (id, fechaInicio = null) => {
    const { data } = await api.get(`/base/gimnasio/membresias/${id}/renovacion-programada/preview`,
      { params: fechaInicio ? { fecha_inicio: fechaInicio } : {} });
    return data.datos;
  },
  // Contrato vencido hace pocos días: vista previa y renovación sobre el mismo contrato.
  previsualizarRenovacionVencida: async (id, desde = 'SIGUIENTE', fechaInicio = null) =>
    (await api.get(`/base/gimnasio/membresias/${id}/renovacion-vencida/preview`,
      { params: { desde, ...(fechaInicio ? { fecha_inicio: fechaInicio } : {}) } })).data.datos,
  renovarVencida: async (id, payload) =>
    (await api.post(`/base/gimnasio/membresias/${id}/renovacion-vencida`, payload)).data.datos,
  anularRenovacion: async (id, periodoId, payload) => (await api.post(`/base/gimnasio/membresias/${id}/renovaciones/${periodoId}/anular`, payload)).data.datos,
  registrarRenovacionProgramada: async (id, payload = {}) => {
    const { data } = await api.post(`/base/gimnasio/membresias/${id}/renovacion-programada`, payload);
    return data.datos;
  },
  // Emite por adelantado la venta de una renovación programada para cobrarla hoy en Ventas.
  cobrarRenovacionAnticipada: async (id, periodoId) =>
    (await api.post(`/base/gimnasio/membresias/${id}/renovaciones/${periodoId}/cobro-anticipado`)).data.datos,
  renovarMembresia: async (id) => {
    const { data } = await api.post(`/base/gimnasio/membresias/${id}/renovar`);
    return data;
  },

  obtenerFotosValoracion: async (id) => {
    const { data } = await api.get(`/base/gimnasio/clientes/${id}/fotos-valoracion`);
    return data;
  },
  subirFotoValoracion: async (id, archivo, registroId, vista, fecha, consentimiento) => {
    const datos = new FormData();
    datos.append('foto', archivo);
    datos.append('consentimiento_confirmado', consentimiento ? '1' : '0');
    datos.append('valoracion_registro_id', String(registroId));
    datos.append('vista', vista);
    datos.append('fecha_fotografia', fecha);
    const { data } = await api.post(`/base/gimnasio/clientes/${id}/fotos-valoracion`, datos);
    return data;
  },
  obtenerReporteValoraciones: async (id, params = {}) => {
    const { data } = await api.get(`/base/gimnasio/clientes/${id}/reporte-valoraciones`, { params });
    return data;
  },
  obtenerInformeProgreso: async (id) => {
    const { data } = await api.get(`/base/gimnasio/clientes/${id}/progreso-informe`);
    return data;
  },
  obtenerValoracionesDeportista: async (id, seccion) => {
    const { data } = await api.get(`/base/gimnasio/clientes/${id}/valoraciones`, { params: { seccion, incluir_inactivos: 1 } });
    return data;
  },
  crearValoracionDeportista: async (id, payload) => {
    const { data } = await api.post(`/base/gimnasio/clientes/${id}/valoraciones`, payload);
    return data;
  },
  actualizarValoracionDeportista: async (id, registro, payload) => {
    const { data } = await api.put(`/base/gimnasio/clientes/${id}/valoraciones/${registro}`, payload);
    return data;
  },
  cambiarEstadoValoracionDeportista: async (id, registro, activo) => {
    const { data } = await api.patch(`/base/gimnasio/clientes/${id}/valoraciones/${registro}/estado`, { activo });
    return data;
  },
  obtenerControlesDeportista: async (id) => {
    const { data } = await api.get(`/base/gimnasio/clientes/${id}/valoraciones/controles`);
    return data;
  },
  obtenerControlesValoracionPendientes: async (dias = 7) => {
    const { data } = await api.get('/base/gimnasio/valoraciones/controles-pendientes', { params: { dias } });
    return data;
  },

  // --- Configuración de Agenda ---
  obtenerJornadas: async (params = { page: 1 }) => {
    const { data } = await api.get('/base/gimnasio/agenda/jornadas', { params });
    return data;
  },
  crearJornada: async (payload) => {
    const { data } = await api.post('/base/gimnasio/agenda/jornadas', payload);
    return data;
  },
  actualizarJornada: async (id, payload) => {
    const { data } = await api.put(`/base/gimnasio/agenda/jornadas/${id}`, payload);
    return data;
  },
  obtenerRecesos: async (params = { page: 1 }) => {
    const { data } = await api.get('/base/gimnasio/agenda/recesos', { params });
    return data;
  },
  crearReceso: async (payload) => {
    const { data } = await api.post('/base/gimnasio/agenda/recesos', payload);
    return data;
  },
  actualizarReceso: async (id, payload) => {
    const { data } = await api.put(`/base/gimnasio/agenda/recesos/${id}`, payload);
    return data;
  },
  obtenerAsignacionesHorario: async (params = { page: 1 }) => {
    const { data } = await api.get('/base/gimnasio/agenda/asignaciones-horario', { params });
    return data;
  },
  obtenerCatalogosAsignacionHorario: async (params = {}) => {
    const { data } = await api.get('/base/gimnasio/agenda/asignaciones-horario/catalogos', { params });
    return data;
  },
  buscarEntrenadoresAgenda: async (params = {}) => {
    const { data } = await api.get('/base/gimnasio/agenda/asignaciones-horario/entrenadores', { params });
    return data;
  },
  crearAsignacionHorario: async (payload) => {
    const { data } = await api.post('/base/gimnasio/agenda/asignaciones-horario', payload);
    return data;
  },
  actualizarAsignacionHorario: async (id, payload) => {
    const { data } = await api.put(`/base/gimnasio/agenda/asignaciones-horario/${id}`, payload);
    return data;
  },

  buscarEntrenadoresDisponibilidad: async (params) => {
    const { data } = await api.get('/base/gimnasio/agenda/entrenadores-disponibilidad', { params });
    return data;
  },

  // --- Operación de Agenda ---
  obtenerCatalogosAgenda: async () => {
    const { data } = await api.get('/base/gimnasio/agenda/catalogos-operacion');
    return data;
  },
  obtenerServiciosDisponiblesAgenda: async (params) => {
    const { data } = await api.get('/base/gimnasio/agenda/servicios-disponibles', { params });
    return data;
  },
  obtenerDisponibilidadAgenda: async (params) => {
    const { data } = await api.get('/base/gimnasio/agenda/disponibilidad', { params });
    return data;
  },
  obtenerReservasAgenda: async (params = { page: 1 }) => {
    const { data } = await api.get('/base/gimnasio/agenda/reservas', { params });
    return data;
  },
  obtenerExcepcionesAgenda: async (params = { page: 1 }) => {
    const { data } = await api.get('/base/gimnasio/agenda/excepciones', { params });
    return data;
  },
  crearExcepcionAgenda: async (payload) => {
    const { data } = await api.post('/base/gimnasio/agenda/excepciones', payload);
    return data;
  },
  actualizarExcepcionAgenda: async (id, payload) => {
    const { data } = await api.put(`/base/gimnasio/agenda/excepciones/${id}`, payload);
    return data;
  },

  // --- Servicios y Agenda ---
  obtenerCategoriasServicio: async (params = { page: 1 }) => {
    const { data } = await api.get('/base/gimnasio/categorias-servicio', { params });
    return data;
  },
  crearCategoriaServicio: async (payload) => {
    const { data } = await api.post('/base/gimnasio/categorias-servicio', payload);
    return data;
  },
  actualizarCategoriaServicio: async (id, payload) => {
    const { data } = await api.put(`/base/gimnasio/categorias-servicio/${id}`, payload);
    return data;
  },
  obtenerServicios: async (params = { page: 1 }) => {
    const { data } = await api.get('/base/gimnasio/servicios', { params });
    return data;
  },
  crearServicio: async (payload) => {
    const { data } = await api.post('/base/gimnasio/servicios', payload);
    return data;
  },
  actualizarServicio: async (id, payload) => {
    const { data } = await api.put(`/base/gimnasio/servicios/${id}`, payload);
    return data;
  },
  obtenerHorarios: async (params = { page: 1 }) => {
    const { data } = await api.get('/base/gimnasio/horarios', { params });
    return data;
  },
  crearHorario: async (payload) => {
    const { data } = await api.post('/base/gimnasio/horarios', payload);
    return data;
  },
  actualizarHorario: async (id, payload) => {
    const { data } = await api.put(`/base/gimnasio/horarios/${id}`, payload);
    return data;
  },
  obtenerEntrenadoresDisponiblesHorario: async (params) => {
    const { data } = await api.get('/base/gimnasio/horarios-entrenadores-disponibles', { params });
    return data;
  },
  obtenerDetalleHorario: async (id) => {
    const { data } = await api.get(`/base/gimnasio/horarios/${id}/detalle`);
    return data;
  },
  desactivarHorario: async (id) => {
    const { data } = await api.patch(`/base/gimnasio/horarios/${id}/desactivar`);
    return data;
  },
  eliminarHorario: async (id) => {
    const { data } = await api.delete(`/base/gimnasio/horarios/${id}`);
    return data;
  },
  obtenerReservasDia: async (params = { page: 1 }) => {
    const { data } = await api.get('/base/gimnasio/reservas-dia', { params });
    return data;
  },
  crearReservaDia: async (payload) => {
    const { data } = await api.post('/base/gimnasio/reservas-dia', payload);
    return data;
  },
  actualizarReservaDia: async (id, payload) => {
    const { data } = await api.put(`/base/gimnasio/reservas-dia/${id}`, payload);
    return data;
  },
  obtenerTurnosReservaRecepcion: async (params) => {
    const { data } = await api.get('/base/gimnasio/reservas-dia-turnos', { params });
    return data;
  },
  marcarLlegadaReserva: async (id) => {
    const { data } = await api.post(`/base/gimnasio/reservas-dia/${id}/llegada`);
    return data;
  },
  obtenerResumenSemanaReserva: async (params) => {
    const { data } = await api.get('/base/gimnasio/reservas-dia-resumen-semana', { params });
    return data;
  },
};
