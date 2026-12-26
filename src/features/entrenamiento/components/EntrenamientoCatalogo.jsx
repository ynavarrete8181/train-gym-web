import { useEffect, useMemo, useState } from 'react';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import FitnessCenterOutlinedIcon from '@mui/icons-material/FitnessCenterOutlined';
import MonitorWeightOutlinedIcon from '@mui/icons-material/MonitorWeightOutlined';
import ViewWeekOutlinedIcon from '@mui/icons-material/ViewWeekOutlined';
import { Box, Button, Chip, IconButton, MenuItem, Paper, TableBody, TableCell, TableHead, TableRow, TextField, Tooltip, Typography } from '@mui/material';
import { AccionesFormulario } from '../../../components/common/AccionesFormulario.jsx';
import { BotonVolver } from '../../../components/common/BotonVolver.jsx';
import { NotificacionSnackbar } from '../../../components/common/NotificacionSnackbar.jsx';
import { PageHeader } from '../../../components/common/PageHeader.jsx';
import { StatusChip } from '../../../components/common/StatusChip.jsx';
import { FilterHeaderCell } from '../../../components/tables/FilterHeaderCell.jsx';
import { GestionToolbar } from '../../../components/tables/GestionToolbar.jsx';
import { TablaEstadoFila } from '../../../components/tables/TablaEstadoFila.jsx';
import { TablaGestion } from '../../../components/tables/TablaGestion.jsx';
import { dbanuStyles } from '../../../styles/dbanuStyles.js';
import { formStyles } from '../../../styles/formStyles.js';
import { entrenamientoServicio } from '../services/entrenamientoServicio.js';
import { CampoActivo } from '../../../components/common/CampoActivo.jsx';
import { hoyEcuador } from '../../../utils/fechaLocal.js';
import { AYUDA_RM, calcularRm, TIPOS_RM, TIPOS_RM_CORTOS, tipoRmEditable } from '../utils/rm.js';
import { ArmarRutina } from './ArmarRutina.jsx';
import { DuplicarPlanModal } from './DuplicarPlanModal.jsx';

const diasSemana = ['LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO', 'DOMINGO'];
const estadosPlan = ['BORRADOR', 'ACTIVO', 'PAUSADO', 'FINALIZADO'];
const tiposCarga = ['LIBRE', 'KG', 'PORCENTAJE_RM', 'RPE'];
// Etiquetas legibles (la API guarda el código).
const etiquetasCarga = { LIBRE: 'Libre', KG: 'Peso fijo (kg)', PORCENTAJE_RM: '% del RM', RPE: 'RPE (esfuerzo 1-10)' };
const ayudaCarga = { LIBRE: 'Sin carga indicada', KG: 'Kilos a levantar', PORCENTAJE_RM: 'Porcentaje del RM del cliente (ej. 75)', RPE: 'Esfuerzo percibido de 1 a 10' };
const textoCarga = (item) => {
  if (item.carga_objetivo == null || item.carga_objetivo === '') return etiquetasCarga[item.tipo_carga] || item.tipo_carga;
  const valor = Number(item.carga_objetivo);
  if (item.tipo_carga === 'PORCENTAJE_RM') return `${valor} % del RM`;
  if (item.tipo_carga === 'KG') return `${valor} kg`;
  if (item.tipo_carga === 'RPE') return `RPE ${valor}`;
  return String(valor);
};
const rmCalculado = (data) => calcularRm(data)?.toFixed(2) || '';
const hoy = () => hoyEcuador();
const fecha = (valor) => valor ? String(valor).slice(0, 10) : '';
const opciones = (valores = []) => valores.map((valor) => ({ value: String(valor), label: String(valor) }));
const estadoBool = (valor) => (valor ? 'activo' : 'cerrado');
const youtubeId = (url = '') => String(url).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([^?&/]{11})/)?.[1] || null;

const configs = {
  ejercicios: {
    titulo: 'Ejercicios',
    singular: 'Ejercicio',
    descripcion: 'Catálogo técnico para rutinas, RM y seguimiento físico.',
    icono: <FitnessCenterOutlinedIcon />,
    obtener: 'obtenerEjercicios',
    crear: 'crearEjercicio',
    actualizar: 'actualizarEjercicio',
    inicial: { id: null, nombre: '', grupo_muscular: '', equipamiento: 'Peso corporal', tipo_entrenamiento: '', instrucciones: '', url_recurso: '', mide_rm: false, activo: true },
  },
  planes: {
    titulo: 'Planes de entrenamiento',
    singular: 'Plan',
    descripcion: 'Planifica objetivos, vigencias y responsable técnico por cliente.',
    icono: <AssignmentOutlinedIcon />,
    obtener: 'obtenerPlanes',
    crear: 'crearPlan',
    actualizar: 'actualizarPlan',
    inicial: { id: null, cliente_id: '', entrenador_id: '', nombre: '', sistema: '', objetivo: '', fecha_inicio: hoy(), fecha_fin: '', estado: 'BORRADOR', observaciones: '' },
  },
  rutinas: {
    titulo: 'Rutinas',
    singular: 'Rutina',
    femenino: true,
    descripcion: 'Organiza ejercicios por plan, semana, día, bloque y carga objetivo.',
    icono: <ViewWeekOutlinedIcon />,
    obtener: 'obtenerRutinas',
    crear: 'crearRutina',
    actualizar: 'actualizarRutina',
    inicial: { id: null, plan_id: '', ejercicio_id: '', semana: 1, dia: 'LUNES', bloque: '', series: 1, repeticiones: '', carga_objetivo: '', tipo_carga: 'LIBRE', descanso_segundos: '', orden: 1, notas: '' },
  },
  rm: {
    titulo: 'Registros RM',
    singular: 'Registro RM',
    descripcion: 'Registra marcas directas o estimadas para orientar cargas futuras.',
    icono: <MonitorWeightOutlinedIcon />,
    obtener: 'obtenerRegistrosRm',
    crear: 'crearRegistroRm',
    actualizar: 'actualizarRegistroRm',
    inicial: { id: null, cliente_id: '', ejercicio_id: '', tipo_registro: 'ESTIMADO', peso: '', repeticiones: '', rm_estimado: '', fecha_registro: hoy(), observaciones: '' },
  },
};

/**
 * Con `cliente` se muestra dentro de la ficha de ese deportista: solo sus registros, sin
 * encabezado propio, y el editor de la rutina lo abre quien lo contiene (`onArmar`).
 */
export function EntrenamientoCatalogo({ tipo, cliente = null, onArmar = null, onGuardado = null, accionesExtra = null }) {
  const config = configs[tipo];
  const [vista, setVista] = useState('lista');
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({});
  const [catalogos, setCatalogos] = useState({});
  const [formData, setFormData] = useState(config.inicial);
  const [videoArchivo, setVideoArchivo] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [duplicar, setDuplicar] = useState(null);
  const [rutinaPlanId, setRutinaPlanId] = useState(null);
  const [filtros, setFiltros] = useState({ busqueda: '', page: 1, per_page: 5 });
  const [filtrosColumna, setFiltrosColumna] = useState({});
  const [cargando, setCargando] = useState(true);
  const [notificacion, setNotificacion] = useState({ mensaje: '', tipo: 'info' });

  const showNotificacion = (mensaje, tipoAviso = 'info') => setNotificacion({ mensaje, tipo: tipoAviso });

  const cargar = async (parametros = filtros) => {
    setCargando(true);
    try {
      const response = await entrenamientoServicio[config.obtener](cliente ? { ...parametros, cliente_id: cliente.id } : parametros);
      setItems(response.datos || []);
      setMeta(response.meta || {});
      setCatalogos(response.meta?.catalogos || {});
    } catch (error) {
      showNotificacion(`Error al cargar ${config.titulo.toLowerCase()}`, 'error');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    setVista('lista');
    setFormData(config.inicial);
    setFiltros({ busqueda: '', page: 1, per_page: 5 });
    setFiltrosColumna({});
  }, [tipo]);

  useEffect(() => {
    cargar();
  }, [tipo]);

  const buscar = (parametros) => {
    const nuevos = { ...parametros, page: 1 };
    setFiltros(nuevos);
    cargar(nuevos);
  };

  const aplicarFiltroColumna = (columna, valor) => {
    const nuevosFiltrosColumna = { ...filtrosColumna, [columna]: valor };
    const nuevosFiltros = { ...filtros, ...nuevosFiltrosColumna, [columna]: valor, page: 1 };
    setFiltrosColumna(nuevosFiltrosColumna);
    setFiltros(nuevosFiltros);
    cargar(nuevosFiltros);
  };

  const handleNuevo = () => {
    setFormData(cliente ? { ...config.inicial, cliente_id: cliente.id } : config.inicial);
    setVideoArchivo(null);
    setVista('formulario');
  };

  const handleEditar = (item) => {
    setVideoArchivo(null);
    setFormData({
      ...config.inicial,
      ...item,
      fecha_inicio: fecha(item.fecha_inicio),
      fecha_fin: fecha(item.fecha_fin),
      fecha_registro: fecha(item.fecha_registro),
      entrenador_id: item.entrenador_id || '',
      activo: item.activo !== false,
      ...(tipo === 'rm' ? { tipo_registro: tipoRmEditable(item.tipo_registro) } : {}),
    });
    setVista('formulario');
  };

  const handleChange = (evento) => {
    const { name, value, checked, type: inputType } = evento.target;
    setFormData((actual) => ({ ...actual, [name]: inputType === 'checkbox' ? checked : value }));
  };

  const handleGuardar = async () => {
    if (guardando) return;
    setGuardando(true);
    try {
      const payload = normalizar(tipo, formData);
      if (!payload) {
        showNotificacion('Complete los campos obligatorios', 'warning');
        return;
      }

      let guardado;
      if (formData.id) {
        guardado = await entrenamientoServicio[config.actualizar](formData.id, payload);
        showNotificacion(`${config.singular} ${config.femenino ? 'actualizada' : 'actualizado'} correctamente`, 'success');
      } else {
        guardado = await entrenamientoServicio[config.crear](payload);
        showNotificacion(`${config.singular} ${config.femenino ? 'creada' : 'creado'} correctamente`, 'success');
      }

      if (tipo === 'ejercicios' && videoArchivo) {
        const idEjercicio = guardado?.datos?.id || formData.id;
        if (idEjercicio) {
          try { await entrenamientoServicio.subirVideoEjercicio(idEjercicio, videoArchivo); }
          catch (error) { showNotificacion('Ejercicio guardado, pero el video no pudo subirse. Edítalo para reintentar.', 'warning'); setVideoArchivo(null); setFormData((anterior) => ({ ...anterior, id: idEjercicio })); cargar(); return; }
        }
      }
      setVideoArchivo(null);
      setVista('lista');
      cargar();
      onGuardado?.();
    } catch (error) {
      showNotificacion(error.response?.data?.mensaje || `Error al guardar ${config.singular.toLowerCase()}`, 'error');
    } finally { setGuardando(false); }
  };

  const alDuplicar = (copia) => {
    setDuplicar(null);
    showNotificacion(copia.es_modelo ? `«${copia.nombre}» creada en Rutinas. Ya puedes elegirla para la pizarra.` : `«${copia.nombre}» quedó en el plan de ${copia.cliente_nombre}.`, 'success');
    cargar();
    onGuardado?.();
  };

  const columnas = useMemo(() => columnasPorTipo(tipo, meta, filtrosColumna, aplicarFiltroColumna).filter((columna) => !cliente || columna.key !== 'cliente'), [tipo, meta, filtrosColumna]);

  if (rutinaPlanId) {
    return <ArmarRutina planId={rutinaPlanId} onVolver={() => { setRutinaPlanId(null); cargar(); }} />;
  }

  if (vista === 'formulario') {
    return (
      <Box className={cliente ? undefined : 'page-wrapper'}>
        {cliente ? null : <PageHeader titulo={`${formData.id ? 'Editar' : (config.femenino ? 'Nueva' : 'Nuevo')} ${config.singular}`} descripcion={config.descripcion} icono={config.icono} acciones={<BotonVolver onClick={() => setVista('lista')} />} />}
        <Paper elevation={0} sx={{ overflow: 'hidden', mt: 2, border: '1px solid #e2e8f0', borderRadius: 2 }}>
          <Box sx={{ bgcolor: '#f6f8fc', px: 2.5, py: 2.5 }}>
            <Box sx={formStyles.seccion}>
              <Typography sx={formStyles.modalSeccionTitulo}>Datos de {config.singular.toLowerCase()}</Typography>
              <Formulario tipo={tipo} formData={formData} catalogos={catalogos} clienteFijo={Boolean(cliente)} onChange={handleChange} videoArchivo={videoArchivo} onVideoArchivo={setVideoArchivo} />
            </Box>
          </Box>
          <AccionesFormulario onGuardar={handleGuardar} onCancelar={() => setVista('lista')} />
        </Paper>
        <NotificacionSnackbar mensaje={notificacion.mensaje} tipo={notificacion.tipo} onClose={() => setNotificacion({ ...notificacion, mensaje: '' })} />
      </Box>
    );
  }

  return (
    <Box className={cliente ? undefined : 'page-wrapper'}>
      {cliente ? null : <PageHeader titulo={config.titulo} descripcion={config.descripcion} icono={config.icono} />}
      <Paper className={cliente ? undefined : 'page-content-container'} elevation={0}>
        <GestionToolbar
          total={meta.total || items.length}
          busqueda={filtros.busqueda}
          onBusqueda={(valor) => buscar({ ...filtros, busqueda: valor })}
          acciones={<>{accionesExtra}<Button startIcon={<AddOutlinedIcon />} onClick={handleNuevo} sx={dbanuStyles.addButtonRevive}>Añadir</Button></>}
        />
        <TablaEntrenamiento
          items={items}
          columnas={columnas}
          meta={meta}
          cargando={cargando}
          onEditar={handleEditar}
          onDuplicar={tipo === 'planes' ? setDuplicar : null}
          onArmar={tipo === 'planes' ? (item) => (onArmar ? onArmar(item.id) : setRutinaPlanId(item.id)) : null}
          onPageChange={(page) => {
            const nuevos = { ...filtros, page };
            setFiltros(nuevos);
            cargar(nuevos);
          }}
          onRowsPerPageChange={(perPage) => {
            const nuevos = { ...filtros, page: 1, per_page: perPage };
            setFiltros(nuevos);
            cargar(nuevos);
          }}
        />
      </Paper>
      {duplicar ? <DuplicarPlanModal origen={duplicar} catalogos={catalogos} clienteFijo={cliente} onCerrar={() => setDuplicar(null)} onDuplicada={alDuplicar} /> : null}
      <NotificacionSnackbar mensaje={notificacion.mensaje} tipo={notificacion.tipo} onClose={() => setNotificacion({ ...notificacion, mensaje: '' })} />
    </Box>
  );
}

function Formulario({ tipo, formData, catalogos, clienteFijo, onChange, videoArchivo, onVideoArchivo }) {
  const grid = { display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 1.5 };

  if (tipo === 'ejercicios') {
    const listas = catalogos.listas_ejercicio || {};
    // Un valor antiguo fuera de la lista se sigue mostrando para poder corregirlo.
    const lista = (valores = [], actual = '') => (actual && !valores.includes(actual) ? [actual, ...valores] : valores);
    const subirVideos = Boolean(catalogos.subir_videos);
    return (
      <Box sx={grid}>
        <TextField label="Nombre" name="nombre" value={formData.nombre || ''} onChange={onChange} required size="small" />
        <TextField select label="Grupo muscular" name="grupo_muscular" value={formData.grupo_muscular || ''} onChange={onChange} required size="small">
          {lista(listas.grupos, formData.grupo_muscular).map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}
        </TextField>
        <TextField select label="Equipamiento" name="equipamiento" value={formData.equipamiento || ''} onChange={onChange} required size="small">
          {lista(listas.equipamientos, formData.equipamiento).map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}
        </TextField>
        <TextField select label="Tipo de entrenamiento" name="tipo_entrenamiento" value={formData.tipo_entrenamiento || ''} onChange={onChange} size="small">
          <MenuItem value="">Sin tipo</MenuItem>
          {lista(listas.tipos, formData.tipo_entrenamiento).map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}
        </TextField>
        <TextField label="Enlace del video (YouTube)" name="url_recurso" value={formData.url_recurso || ''} onChange={onChange} size="small"
          helperText="Sube el video a YouTube como «No listado» y pega aquí el enlace." sx={{ gridColumn: { md: subirVideos ? 'span 2' : 'span 3' } }} />
        {subirVideos ? <Button component="label" variant="outlined" size="small" sx={{ minHeight: 40, alignSelf: 'start', textTransform: 'none' }}>
          {videoArchivo ? videoArchivo.name : 'O subir archivo · MP4, WebM o MOV'}
          <input type="file" hidden accept="video/mp4,video/webm,video/quicktime" onChange={(e) => onVideoArchivo(e.target.files?.[0] || null)} />
        </Button> : null}
        {videoArchivo && <Typography variant="caption" sx={{ gridColumn: { md: 'span 3' } }}>Video seleccionado: {(videoArchivo.size / 1024 / 1024).toFixed(1)} MB · máximo 50 MB. Se subirá al guardar el ejercicio.</Typography>}
        {(videoArchivo || formData.video_url || formData.url_recurso) && <Box sx={{ gridColumn: { md: 'span 3' } }}>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>Ejemplo del ejercicio</Typography>
          <VistaPreviaEjercicioVideo archivo={videoArchivo} videoUrl={formData.video_url} recursoUrl={formData.url_recurso} />
        </Box>}
        <TextField label="Instrucciones" name="instrucciones" value={formData.instrucciones || ''} onChange={onChange} size="small" multiline minRows={3} sx={{ gridColumn: { xs: 'auto', md: 'span 3' } }} />
        <CampoActivo name="mide_rm" label="Se le toma RM" checked={formData.mide_rm} onChange={onChange} />
        <CampoActivo name="activo" checked={formData.activo} onChange={onChange} />
      </Box>
    );
  }

  if (tipo === 'planes') {
    return (
      <Box sx={grid}>
        <TextField select label="Cliente" name="cliente_id" value={formData.cliente_id || ''} onChange={onChange} required disabled={clienteFijo} size="small">
          {(catalogos.clientes || []).map((item) => <MenuItem key={item.id} value={item.id}>{item.nombre} - {item.codigo_deportista}</MenuItem>)}
        </TextField>
        <TextField select label="Entrenador" name="entrenador_id" value={formData.entrenador_id || ''} onChange={onChange} size="small">
          <MenuItem value="">Sin asignar</MenuItem>
          {(catalogos.entrenadores || []).map((item) => <MenuItem key={item.id} value={item.id}>{item.nombre}</MenuItem>)}
        </TextField>
        <TextField label="Nombre del plan" name="nombre" value={formData.nombre || ''} onChange={onChange} required size="small" />
        <TextField select label="Sistema" name="sistema" value={formData.sistema || ''} onChange={onChange} required size="small">
          {(catalogos.sistemas || []).map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}
        </TextField>
        <TextField label="Fecha inicio" name="fecha_inicio" type="date" value={formData.fecha_inicio || ''} onChange={onChange} required size="small" slotProps={{ inputLabel: { shrink: true } }} />
        <TextField label="Fecha fin" name="fecha_fin" type="date" value={formData.fecha_fin || ''} onChange={onChange} size="small" slotProps={{ inputLabel: { shrink: true } }} />
        <TextField select label="Estado" name="estado" value={formData.estado || 'BORRADOR'} onChange={onChange} required size="small">
          {estadosPlan.map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}
        </TextField>
        <TextField label="Objetivo" name="objetivo" value={formData.objetivo || ''} onChange={onChange} size="small" multiline minRows={2} sx={{ gridColumn: { xs: 'auto', md: 'span 3' } }} />
        <TextField label="Observaciones" name="observaciones" value={formData.observaciones || ''} onChange={onChange} size="small" multiline minRows={2} sx={{ gridColumn: { xs: 'auto', md: 'span 3' } }} />
      </Box>
    );
  }

  if (tipo === 'rutinas') {
    return (
      <Box sx={grid}>
        <TextField select label="Plan" name="plan_id" value={formData.plan_id || ''} onChange={onChange} required size="small">
          {(catalogos.planes || []).map((item) => <MenuItem key={item.id} value={item.id}>{item.nombre}</MenuItem>)}
        </TextField>
        <TextField select label="Ejercicio" name="ejercicio_id" value={formData.ejercicio_id || ''} onChange={onChange} required size="small">
          {(catalogos.ejercicios || []).map((item) => <MenuItem key={item.id} value={item.id}>{item.nombre}</MenuItem>)}
        </TextField>
        <TextField select label="Día" name="dia" value={formData.dia || 'LUNES'} onChange={onChange} required size="small">
          {diasSemana.map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}
        </TextField>
        <TextField label="Semana" name="semana" type="number" value={formData.semana || 1} onChange={onChange} required size="small" />
        <TextField label="Bloque" name="bloque" value={formData.bloque || ''} onChange={onChange} size="small" />
        <TextField label="Orden" name="orden" type="number" value={formData.orden || 1} onChange={onChange} required size="small" />
        <TextField label="Series" name="series" type="number" value={formData.series || 1} onChange={onChange} required size="small" />
        <TextField label="Repeticiones" name="repeticiones" value={formData.repeticiones || ''} onChange={onChange} size="small" />
        <TextField select label="Tipo carga" name="tipo_carga" value={formData.tipo_carga || 'LIBRE'} onChange={onChange} required size="small">
          {tiposCarga.map((item) => <MenuItem key={item} value={item}>{etiquetasCarga[item]}</MenuItem>)}
        </TextField>
        <TextField label="Carga objetivo" name="carga_objetivo" type="number" value={formData.carga_objetivo || ''} onChange={onChange} size="small"
          helperText={ayudaCarga[formData.tipo_carga || 'LIBRE']} disabled={(formData.tipo_carga || 'LIBRE') === 'LIBRE'} />
        <TextField label="Descanso segundos" name="descanso_segundos" type="number" value={formData.descanso_segundos || ''} onChange={onChange} size="small" />
        <TextField label="Notas" name="notas" value={formData.notas || ''} onChange={onChange} size="small" multiline minRows={2} sx={{ gridColumn: { xs: 'auto', md: 'span 3' } }} />
      </Box>
    );
  }

  // Solo los ejercicios marcados «Se le toma RM»; el de un registro anterior se conserva para poder corregirlo.
  const ejerciciosRm = (catalogos.ejercicios || []).filter((item) => item.mide_rm || item.id === formData.ejercicio_id);
  return (
    <Box sx={grid}>
      <TextField select label="Cliente" name="cliente_id" value={formData.cliente_id || ''} onChange={onChange} required disabled={clienteFijo} size="small">
        {(catalogos.clientes || []).map((item) => <MenuItem key={item.id} value={item.id}>{item.nombre} - {item.codigo_deportista}</MenuItem>)}
      </TextField>
      <TextField select label="Ejercicio" name="ejercicio_id" value={formData.ejercicio_id || ''} onChange={onChange} required size="small"
        helperText="Se marcan en Ejercicios con «Se le toma RM»">
        {ejerciciosRm.map((item) => <MenuItem key={item.id} value={item.id}>{item.nombre}</MenuItem>)}
      </TextField>
      <TextField select label="Tipo registro" name="tipo_registro" value={formData.tipo_registro || 'ESTIMADO'} onChange={onChange} required size="small">
        {Object.entries(TIPOS_RM).map(([valor, etiqueta]) => <MenuItem key={valor} value={valor}>{etiqueta}</MenuItem>)}
      </TextField>
      <TextField label="Peso" name="peso" type="number" value={formData.peso || ''} onChange={onChange} required size="small" />
      <TextField label="Repeticiones" name="repeticiones" type="number" value={formData.tipo_registro === 'ESTIMADO' ? formData.repeticiones || '' : ''} onChange={onChange} size="small"
        disabled={formData.tipo_registro !== 'ESTIMADO'} required={formData.tipo_registro === 'ESTIMADO'} slotProps={{ htmlInput: { min: 1, max: 10 } }} />
      <TextField label="RM calculado (kg)" value={rmCalculado(formData)} size="small" disabled
        helperText={AYUDA_RM[formData.tipo_registro]} />
      <TextField label="Fecha registro" name="fecha_registro" type="date" value={formData.fecha_registro || hoy()} onChange={onChange} required size="small" slotProps={{ inputLabel: { shrink: true } }} />
      <TextField label="Observaciones" name="observaciones" value={formData.observaciones || ''} onChange={onChange} size="small" multiline minRows={2} sx={{ gridColumn: { xs: 'auto', md: 'span 2' } }} />
    </Box>
  );
}

function VistaPreviaEjercicioVideo({ archivo, videoUrl, recursoUrl }) {
  const archivoUrl = useMemo(() => archivo ? URL.createObjectURL(archivo) : '', [archivo]);
  useEffect(() => () => { if (archivoUrl) URL.revokeObjectURL(archivoUrl); }, [archivoUrl]);
  const src = archivoUrl || videoUrl || recursoUrl || '';
  const idYoutube = youtubeId(src);
  const estilo = { width: '100%', maxWidth: 420, height: 236, borderRadius: 2, bgcolor: 'black', display: 'block' };

  if (idYoutube) {
    return <Box component="iframe" src={`https://www.youtube.com/embed/${idYoutube}?rel=0`} title="Vista previa del ejercicio" referrerPolicy="strict-origin-when-cross-origin" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen sx={{ ...estilo, border: 0 }} />;
  }

  return <Box component="video" controls preload="metadata" src={src} sx={estilo} />;
}

function TablaEntrenamiento({ items, columnas, meta, cargando, onEditar, onDuplicar, onArmar, onPageChange, onRowsPerPageChange }) {
  return (
    <TablaGestion total={meta.total || 0} filtrados={meta.total || 0} page={meta.pagina_actual || 1} rowsPerPage={meta.por_pagina || 5} onPageChange={onPageChange} onRowsPerPageChange={onRowsPerPageChange} cargando={cargando}>
      <TableHead>
        <TableRow>
          {columnas.map((columna) => columna.header)}
          <TableCell align="right">Acciones</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {items.map((item) => (
          <TableRow key={item.id} hover>
            {columnas.map((columna) => <TableCell key={columna.key}>{columna.render(item)}</TableCell>)}
            <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
              {onArmar ? <Tooltip title="Armar rutina">
                <IconButton sx={{ ...dbanuStyles.actionEdit, mr: 0.75 }} onClick={() => onArmar(item)}>
                  <ViewWeekOutlinedIcon sx={{ fontSize: 17 }} />
                </IconButton>
              </Tooltip> : null}
              {onDuplicar ? <Tooltip title="Duplicar">
                <IconButton sx={{ ...dbanuStyles.actionEdit, mr: 0.75 }} onClick={() => onDuplicar(item)}>
                  <ContentCopyOutlinedIcon sx={{ fontSize: 17 }} />
                </IconButton>
              </Tooltip> : null}
              <Tooltip title="Editar">
                <IconButton sx={dbanuStyles.actionEdit} onClick={() => onEditar(item)}>
                  <EditOutlinedIcon sx={{ fontSize: 17 }} />
                </IconButton>
              </Tooltip>
            </TableCell>
          </TableRow>
        ))}
        {items.length === 0 ? <TablaEstadoFila colSpan={columnas.length + 1} cargando={cargando} texto="No hay registros para los filtros aplicados." /> : null}
      </TableBody>
    </TablaGestion>
  );
}

function columnasPorTipo(tipo, meta, filtros, onFiltro) {
  const filtro = (key, label, opts) => <FilterHeaderCell key={key} value={filtros[key]} onChange={(v) => onFiltro(key, v)} options={opts}>{label}</FilterHeaderCell>;

  if (tipo === 'ejercicios') {
    return [
      { key: 'nombre', header: filtro('nombre', 'Ejercicio', opciones(meta.opciones_filtro?.nombre)), render: (item) => <Typography variant="body2" fontWeight="600">{item.nombre}</Typography> },
      { key: 'grupo', header: filtro('grupo', 'Grupo', opciones(meta.opciones_filtro?.grupo)), render: (item) => item.grupo_muscular },
      { key: 'equipamiento', header: filtro('equipamiento', 'Equipamiento', opciones(meta.opciones_filtro?.equipamiento)), render: (item) => item.equipamiento },
      { key: 'tipo', header: filtro('tipo', 'Tipo', opciones(meta.opciones_filtro?.tipo)), render: (item) => item.tipo_entrenamiento || 'Sin tipo' },
      { key: 'rm', header: filtro('rm', 'RM', [{ value: 'true', label: 'Se toma RM' }, { value: 'false', label: 'Sin RM' }]), render: (item) => (item.mide_rm
        ? <Chip size="small" color="primary" variant="outlined" label="Se toma RM" />
        : <Typography variant="body2" color="text.secondary">Sin RM</Typography>) },
      { key: 'video', header: filtro('video', 'Video', opciones(['Con video', 'Sin video'])), render: (item) => (item.video_path || item.url_recurso
        ? <Chip size="small" color="success" variant="outlined" label="Con video" />
        : <Chip size="small" color="warning" variant="outlined" label="Sin video" />) },
      { key: 'estado', header: filtro('estado', 'Estado', [{ value: 'true', label: 'Activo' }, { value: 'false', label: 'Inactivo' }]), render: (item) => <StatusChip estado={estadoBool(item.activo)} /> },
    ];
  }

  if (tipo === 'planes') {
    return [
      { key: 'nombre', header: <TableCell key="nombre">Plan</TableCell>, render: (item) => <Box><Typography variant="body2" fontWeight="600">{item.nombre}</Typography>{item.es_pretemporada || item.modelo_origen_id ? <Typography variant="caption" color="text.secondary">{item.es_pretemporada ? 'Pretemporada' : 'Copia de otra rutina'}</Typography> : null}</Box> },
      { key: 'cliente', header: filtro('cliente', 'Cliente', opciones(meta.opciones_filtro?.cliente)), render: (item) => <Box><Typography variant="body2">{item.cliente_nombre}</Typography><Typography variant="caption" color="text.secondary">{item.codigo_deportista}</Typography></Box> },
      { key: 'entrenador', header: filtro('entrenador', 'Entrenador', opciones(meta.opciones_filtro?.entrenador)), render: (item) => item.entrenador_nombre || 'Sin asignar' },
      { key: 'sistema', header: filtro('sistema', 'Sistema', opciones([...(meta.catalogos?.sistemas || []), 'Sin sistema'])), render: (item) => item.sistema || 'Sin sistema' },
      { key: 'vigencia', header: <TableCell key="vigencia">Vigencia</TableCell>, render: (item) => `${fecha(item.fecha_inicio)} - ${fecha(item.fecha_fin) || 'Abierto'}` },
      { key: 'estado', header: filtro('estado', 'Estado', opciones(estadosPlan)), render: (item) => <StatusChip estado={String(item.estado || '').toLowerCase()} /> },
    ];
  }

  if (tipo === 'rutinas') {
    return [
      { key: 'plan', header: filtro('plan', 'Plan', opciones(meta.opciones_filtro?.plan)), render: (item) => <Typography variant="body2" fontWeight="600">{item.plan_nombre}</Typography> },
      { key: 'ejercicio', header: filtro('ejercicio', 'Ejercicio', opciones(meta.opciones_filtro?.ejercicio)), render: (item) => item.ejercicio_nombre },
      { key: 'semana', header: <TableCell key="semana">Semana / Día</TableCell>, render: (item) => `Semana ${item.semana} - ${item.dia}` },
      { key: 'bloque', header: <TableCell key="bloque">Bloque</TableCell>, render: (item) => item.bloque || 'General' },
      { key: 'series', header: <TableCell key="series">Series / reps</TableCell>, render: (item) => `${item.series} x ${item.repeticiones || '-'}` },
      { key: 'carga', header: <TableCell key="carga">Carga</TableCell>, render: (item) => textoCarga(item) },
    ];
  }

  return [
    { key: 'cliente', header: filtro('cliente', 'Cliente', opciones(meta.opciones_filtro?.cliente)), render: (item) => <Box><Typography variant="body2" fontWeight="600">{item.cliente_nombre}</Typography><Typography variant="caption" color="text.secondary">{item.codigo_deportista}</Typography></Box> },
    { key: 'ejercicio', header: filtro('ejercicio', 'Ejercicio', opciones(meta.opciones_filtro?.ejercicio)), render: (item) => item.ejercicio_nombre },
    { key: 'fecha', header: <TableCell key="fecha">Fecha</TableCell>, render: (item) => fecha(item.fecha_registro) },
    { key: 'tipo', header: filtro('tipo', 'Tipo', Object.entries(TIPOS_RM_CORTOS).map(([value, label]) => ({ value, label }))), render: (item) => TIPOS_RM_CORTOS[item.tipo_registro] || item.tipo_registro },
    { key: 'marca', header: <TableCell key="marca">Marca / RM</TableCell>, render: (item) => `${item.peso} kg / ${item.rm_estimado} kg` },
  ];
}

function normalizar(tipo, data) {
  if (tipo === 'ejercicios') {
    if (!data.nombre || !data.grupo_muscular || !data.equipamiento) return null;
    return { nombre: data.nombre, grupo_muscular: data.grupo_muscular, equipamiento: data.equipamiento, tipo_entrenamiento: data.tipo_entrenamiento || null, instrucciones: data.instrucciones || null, url_recurso: data.url_recurso || null, mide_rm: Boolean(data.mide_rm), activo: Boolean(data.activo) };
  }

  if (tipo === 'planes') {
    if (!data.cliente_id || !data.nombre || !data.sistema || !data.fecha_inicio || !data.estado) return null;
    return { cliente_id: Number(data.cliente_id), entrenador_id: data.entrenador_id ? Number(data.entrenador_id) : null, nombre: data.nombre, sistema: data.sistema, objetivo: data.objetivo || null, fecha_inicio: data.fecha_inicio, fecha_fin: data.fecha_fin || null, estado: data.estado, observaciones: data.observaciones || null };
  }

  if (tipo === 'rutinas') {
    if (!data.plan_id || !data.ejercicio_id || !data.semana || !data.dia || !data.series || !data.orden) return null;
    return { plan_id: Number(data.plan_id), ejercicio_id: Number(data.ejercicio_id), semana: Number(data.semana), dia: data.dia, bloque: data.bloque || null, series: Number(data.series), repeticiones: data.repeticiones || null, carga_objetivo: data.carga_objetivo ? Number(data.carga_objetivo) : null, tipo_carga: data.tipo_carga || 'LIBRE', descanso_segundos: data.descanso_segundos ? Number(data.descanso_segundos) : null, orden: Number(data.orden), notas: data.notas || null };
  }

  if (!data.cliente_id || !data.ejercicio_id || !data.tipo_registro || !data.peso || !data.fecha_registro) return null;
  return { cliente_id: Number(data.cliente_id), ejercicio_id: Number(data.ejercicio_id), tipo_registro: data.tipo_registro, peso: Number(data.peso), repeticiones: data.tipo_registro === 'ESTIMADO' && data.repeticiones ? Number(data.repeticiones) : null, rm_estimado: rmCalculado(data) ? Number(rmCalculado(data)) : null, fecha_registro: data.fecha_registro, observaciones: data.observaciones || null };
}
