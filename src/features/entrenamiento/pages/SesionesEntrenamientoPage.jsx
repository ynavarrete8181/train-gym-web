import { useEffect, useRef, useState } from 'react';
import FullscreenOutlinedIcon from '@mui/icons-material/FullscreenOutlined';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import EditCalendarOutlinedIcon from '@mui/icons-material/EditCalendarOutlined';
import SportsGymnasticsOutlinedIcon from '@mui/icons-material/SportsGymnasticsOutlined';
import SwapHorizOutlinedIcon from '@mui/icons-material/SwapHorizOutlined';
import TvOutlinedIcon from '@mui/icons-material/TvOutlined';
import { Box, Button, Chip, MenuItem, Paper, Stack, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';
import { NotificacionSnackbar } from '../../../components/common/NotificacionSnackbar.jsx';
import { PageHeader } from '../../../components/common/PageHeader.jsx';
import { StatusChip } from '../../../components/common/StatusChip.jsx';
import { FilterHeaderCell } from '../../../components/tables/FilterHeaderCell.jsx';
import { GestionToolbar } from '../../../components/tables/GestionToolbar.jsx';
import { TablaEstadoFila } from '../../../components/tables/TablaEstadoFila.jsx';
import { TablaGestion } from '../../../components/tables/TablaGestion.jsx';
import { entrenamientoServicio } from '../services/entrenamientoServicio.js';
import { hoyEcuador } from '../../../utils/fechaLocal.js';
import { DialogPizarraGeneral } from '../components/DialogPizarraGeneral.jsx';
import { PublicarPizarraModal } from '../components/PublicarPizarraModal.jsx';
import { MODOS_TRANSFERENCIA, textoTransferencia } from '../utils/transferencias.js';
import { abrirPizarraTv } from '../services/pizarraTv.js';

const estados = ['PROGRAMADA', 'EN_CURSO', 'COMPLETADA', 'CANCELADA'];
const opcionesEstado = estados.map((estado) => ({ value: estado, label: estado.replaceAll('_', ' ') }));
const fecha = (valor) => valor ? String(valor).slice(0, 10) : '—';
const dias = ['LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO', 'DOMINGO'];
const numero = (valor) => Number(valor || 0).toLocaleString('es-EC', { maximumFractionDigits: 2 });
// Día de hoy (hora de Ecuador) en el formato de las rutinas: LUNES, MARTES…
const diaHoy = () => ['DOMINGO', 'LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO'][new Date(`${hoyEcuador()}T12:00:00`).getDay()];
const etiquetaSemana = (semana) => `Mes ${Math.ceil(semana / 4)} · Semana ${((semana - 1) % 4) + 1}`;
const SEDES = [{ id: 1, nombre: 'Revive Home' }, { id: 2, nombre: 'Revive Xpadel' }];
const generos = { FEMENINO: 'Mujeres', MASCULINO: 'Hombres' };
const etiquetaModelo = (m) => `${m.membresia_plan_nombre || 'Pizarra'} · ${generos[m.genero] || 'Mujeres y hombres'} · ${m.nombre}${m.estado !== 'ACTIVO' ? ` (${String(m.estado).toLowerCase()})` : ''}`;
// Prescripción de una serie; en una rutina modelo el % del RM no se pasa a kilos (cada persona tiene su RM).
const textoSerie = (serie) => {
  if (serie.porcentaje_rm != null) return `${numero(serie.porcentaje_rm)}% RM`;
  if (serie.tipo_carga === 'RPE') return serie.rpe != null ? `RPE ${numero(serie.rpe)}` : 'RPE';
  if (serie.tipo_carga === 'KG') return serie.carga_fija != null ? `${numero(serie.carga_fija)} kg` : 'Peso fijo';
  return 'Carga libre';
};

export function SesionesEntrenamientoPage() {
  const pizarraRef = useRef(null);
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({});
  const [filtros, setFiltros] = useState({ busqueda: '', estado: [], page: 1, per_page: 5 });
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [planes, setPlanes] = useState([]);
  const [selector, setSelector] = useState({ plan_id: '', semana: 1, dia: 'LUNES' });
  const [pizarra, setPizarra] = useState(null);
  const [cargandoPizarra, setCargandoPizarra] = useState(false);
  const [modoPizarra, setModoPizarra] = useState('GENERAL');
  const [selectorGeneral, setSelectorGeneral] = useState({ sede_id: 1, fecha: hoyEcuador() });
  const [pizarraGeneral, setPizarraGeneral] = useState(null);
  const [publicada, setPublicada] = useState({ rutinas: [], puede_publicar: false });
  const [publicando, setPublicando] = useState(false);
  const [editandoPizarra, setEditandoPizarra] = useState(false);
  const [modelos, setModelos] = useState([]);
  const [selectorModelo, setSelectorModelo] = useState({ plan_id: '', semana: 1, dia: diaHoy() });
  const [pizarraModelo, setPizarraModelo] = useState(null);

  const cargar = async (siguientes = filtros) => {
    setCargando(true);
    try {
      const respuesta = await entrenamientoServicio.obtenerSesiones(siguientes);
      setItems(respuesta.datos || []);
      setMeta(respuesta.meta || {});
    } catch (e) {
      setError(e.response?.data?.mensaje || 'No se pudo cargar la pizarra de sesiones.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
    entrenamientoServicio.obtenerPlanes({ page: 1, per_page: 100, estado: 'ACTIVO' }).then((r) => {
      const datos = r.datos || [];
      setPlanes(datos);
      if (datos[0]) setSelector((actual) => ({ ...actual, plan_id: datos[0].id }));
    }).catch(() => setError('No se pudieron cargar los planes para la pizarra.'));
    entrenamientoServicio.obtenerModelos({ page: 1, per_page: 100 }).then((r) => {
      // Primero las activas: son las que ven los clientes en la app.
      const datos = [...(r.datos || [])].sort((a, b) => Number(b.estado === 'ACTIVO') - Number(a.estado === 'ACTIVO'));
      setModelos(datos);
      if (datos[0]) setSelectorModelo((actual) => ({ ...actual, plan_id: datos[0].id, semana: datos[0].semana_en_curso || 1 }));
    }).catch(() => setError('No se pudieron cargar las rutinas modelo para la pizarra.'));
  }, []);

  const cargarPizarraModelo = async (valor = selectorModelo) => {
    if (!valor.plan_id) return;
    setCargandoPizarra(true);
    try {
      const respuesta = await entrenamientoServicio.obtenerPizarra(valor);
      setPizarraModelo(respuesta.datos || null);
    } catch (e) {
      setError(e.response?.data?.mensaje || 'No se pudo cargar la rutina modelo.');
    } finally {
      setCargandoPizarra(false);
    }
  };
  useEffect(() => { if (selectorModelo.plan_id) cargarPizarraModelo(selectorModelo); }, [selectorModelo.plan_id, selectorModelo.semana, selectorModelo.dia]);
  const modeloActual = modelos.find((m) => Number(m.id) === Number(selectorModelo.plan_id));
  const semanasModelo = Math.max(1, Number(pizarraModelo?.plan?.semanas || modeloActual?.semanas || 1));
  const vistaPlan = modoPizarra === 'MODELO' ? pizarraModelo : pizarra;
  const recargar = () => ({ GENERAL: cargarPizarraGeneral, PERSONAL: cargarPizarra, MODELO: cargarPizarraModelo })[modoPizarra]();
  // Si se muestra el día de hoy, la TV pasa sola al día siguiente cada medianoche.
  const abrirTv = () => {
    if (modoPizarra === 'GENERAL') {
      abrirPizarraTv({ modo: 'general', sede_id: selectorGeneral.sede_id, fecha: selectorGeneral.fecha === hoyEcuador() ? 'HOY' : selectorGeneral.fecha });
      return;
    }
    const s = selectorModelo;
    const vigente = vistaPlan?.plan?.semana_en_curso === s.semana && s.dia === diaHoy();
    // Con lo de hoy en pantalla, la TV avanza sola de día y de semana.
    if (s.plan_id) abrirPizarraTv({ modo: 'plan', plan_id: s.plan_id, semana: vigente ? null : s.semana, dia: s.dia === diaHoy() ? 'HOY' : s.dia });
  };
  const descripciones = {
    GENERAL: 'Lo que se ve en la TV y en la app de quienes entrenan hoy en la sede.',
    MODELO: 'Rutina modelo de una membresía, para mostrarla en la pantalla del gimnasio.',
    PERSONAL: 'Solo para el entrenador: no salen en la TV. En la app los ve únicamente su dueño.',
  };

  const cargarPizarra = async (valor = selector) => {
    if (!valor.plan_id) return;
    setCargandoPizarra(true);
    try {
      const respuesta = await entrenamientoServicio.obtenerPizarra(valor);
      setPizarra(respuesta.datos || null);
    } catch (e) {
      setError(e.response?.data?.mensaje || 'No se pudo cargar la pizarra.');
    } finally {
      setCargandoPizarra(false);
    }
  };

  const cargarPizarraGeneral = async (valor = selectorGeneral) => {
    setCargandoPizarra(true);
    try {
      const [respuesta, rutinas] = await Promise.all([
        entrenamientoServicio.obtenerPizarraGeneral(valor),
        entrenamientoServicio.obtenerPizarraPublicada({ sede_id: valor.sede_id }),
      ]);
      setPizarraGeneral(respuesta.datos || null);
      setPublicada(rutinas.datos || { rutinas: [], puede_publicar: false });
    } catch (e) {
      setError(e.response?.data?.mensaje || 'No se pudo cargar la pizarra general.');
    } finally {
      setCargandoPizarra(false);
    }
  };

  useEffect(() => { if (selector.plan_id) cargarPizarra(selector); }, [selector.plan_id, selector.semana, selector.dia]);
  useEffect(() => { cargarPizarraGeneral(selectorGeneral); }, [selectorGeneral.sede_id, selectorGeneral.fecha]);

  const aplicar = (cambios) => {
    const siguientes = { ...filtros, ...cambios, page: cambios.page || 1 };
    setFiltros(siguientes);
    cargar(siguientes);
  };

  return (
    <Box className="page-wrapper">
      <PageHeader
        titulo="Pizarra de sesiones"
        descripcion="Seguimiento operativo de rutinas programadas y completadas por deportista."
        icono={<SportsGymnasticsOutlinedIcon />}
      />
      {editandoPizarra ? <DialogPizarraGeneral sede={selectorGeneral.sede_id} fecha={selectorGeneral.fecha} actual={pizarraGeneral}
        onCerrar={() => setEditandoPizarra(false)}
        onGuardada={() => { setEditandoPizarra(false); cargarPizarraGeneral(); }} /> : null}
      {publicando ? <PublicarPizarraModal sede={SEDES.find((s) => s.id === selectorGeneral.sede_id)} publicadas={publicada.rutinas}
        onCerrar={() => setPublicando(false)}
        onPublicada={() => { setPublicando(false); cargarPizarraGeneral(); }} /> : null}
      <Paper ref={pizarraRef} elevation={0} sx={{ p: 2.5, mb: 2, borderRadius: 3, bgcolor: '#0f172a', color: 'white' }}>
        <Stack direction={{ xs: 'column', lg: 'row' }} spacing={2} sx={{ alignItems: { lg: 'center' }, justifyContent: 'space-between' }}>
          <Box><Typography variant="h5" fontWeight="900">Pizarra de entrenamiento</Typography><Typography variant="body2" sx={{ color: 'rgba(255,255,255,.7)' }}>{descripciones[modoPizarra]}</Typography><Stack direction="row" spacing={1} useFlexGap sx={{ mt: 1.2, flexWrap: 'wrap' }}><Button size="small" variant={modoPizarra === 'GENERAL' ? 'contained' : 'outlined'} color="warning" onClick={() => setModoPizarra('GENERAL')}>Pizarra general</Button><Button size="small" variant={modoPizarra === 'MODELO' ? 'contained' : 'outlined'} color="warning" onClick={() => setModoPizarra('MODELO')}>Rutinas modelo</Button><Button size="small" variant={modoPizarra === 'PERSONAL' ? 'contained' : 'outlined'} color="warning" onClick={() => setModoPizarra('PERSONAL')}>Planes personalizados</Button></Stack></Box>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} useFlexGap sx={{ flexWrap: 'wrap', minWidth: 0 }}>
            {modoPizarra === 'MODELO' ? <>
              <TextField select size="small" label="Rutina modelo" value={selectorModelo.plan_id} onChange={(e) => setSelectorModelo({ ...selectorModelo, plan_id: e.target.value, semana: modelos.find((m) => m.id === e.target.value)?.semana_en_curso || 1 })} sx={{ width: { xs: '100%', sm: 320 }, bgcolor: 'white', borderRadius: 1 }}>
                {modelos.length ? modelos.map((m) => <MenuItem key={m.id} value={m.id}>{etiquetaModelo(m)}</MenuItem>) : <MenuItem value="" disabled>No hay rutinas modelo</MenuItem>}
              </TextField>
              <TextField select size="small" label="Semana" value={Math.min(selectorModelo.semana, semanasModelo)} onChange={(e) => setSelectorModelo({ ...selectorModelo, semana: Number(e.target.value) })} sx={{ minWidth: 165, bgcolor: 'white', borderRadius: 1 }}>
                {Array.from({ length: semanasModelo }, (_, i) => i + 1).map((semana) => <MenuItem key={semana} value={semana}>{etiquetaSemana(semana)}{semana === modeloActual?.semana_en_curso ? ' · actual' : ''}</MenuItem>)}
              </TextField>
              <TextField select size="small" label="Día" value={selectorModelo.dia} onChange={(e) => setSelectorModelo({ ...selectorModelo, dia: e.target.value })} sx={{ minWidth: 135, bgcolor: 'white', borderRadius: 1 }}>
                {dias.map((dia) => <MenuItem key={dia} value={dia}>{dia}</MenuItem>)}
              </TextField>
            </> : modoPizarra === 'GENERAL' ? <>
              <TextField select size="small" label="Sede" value={selectorGeneral.sede_id} onChange={(e) => setSelectorGeneral({ ...selectorGeneral, sede_id: Number(e.target.value) })} sx={{ minWidth: 190, bgcolor: 'white', borderRadius: 1 }}>{SEDES.map((s) => <MenuItem key={s.id} value={s.id}>{s.nombre}</MenuItem>)}</TextField>
              <TextField size="small" type="date" label="Fecha" value={selectorGeneral.fecha} onChange={(e) => setSelectorGeneral({ ...selectorGeneral, fecha: e.target.value })} slotProps={{ inputLabel: { shrink: true } }} sx={{ minWidth: 155, bgcolor: 'white', borderRadius: 1 }} />
            </> : <>
            <TextField select size="small" label="Plan / deportista" value={selector.plan_id} onChange={(e) => setSelector({ ...selector, plan_id: e.target.value })} sx={{ minWidth: 260, bgcolor: 'white', borderRadius: 1 }}>
              {planes.map((plan) => <MenuItem key={plan.id} value={plan.id}>{plan.cliente_nombre} · {plan.nombre}</MenuItem>)}
            </TextField>
            <TextField select size="small" label="Semana" value={selector.semana} onChange={(e) => setSelector({ ...selector, semana: Number(e.target.value) })} sx={{ minWidth: 110, bgcolor: 'white', borderRadius: 1 }}>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((semana) => <MenuItem key={semana} value={semana}>Semana {semana}</MenuItem>)}
            </TextField>
            <TextField select size="small" label="Día" value={selector.dia} onChange={(e) => setSelector({ ...selector, dia: e.target.value })} sx={{ minWidth: 135, bgcolor: 'white', borderRadius: 1 }}>
              {dias.map((dia) => <MenuItem key={dia} value={dia}>{dia}</MenuItem>)}
            </TextField>
            </>}
            {modoPizarra === 'GENERAL' && publicada.puede_publicar ? <Button variant="contained" color="warning" onClick={() => setPublicando(true)} startIcon={<SportsGymnasticsOutlinedIcon />} sx={{ flexShrink: 0, whiteSpace: 'nowrap', width: 'auto' }}>Elegir rutinas</Button> : null}
            {modoPizarra === 'GENERAL' ? <Button variant="outlined" color="inherit" onClick={() => setEditandoPizarra(true)} startIcon={<EditCalendarOutlinedIcon />} sx={{ flexShrink: 0, whiteSpace: 'nowrap', width: 'auto' }}>{pizarraGeneral?.pizarra ? 'Editar la del día' : 'Escribir la del día'}</Button> : null}
            <Button variant="outlined" color="inherit" onClick={recargar} startIcon={<RefreshOutlinedIcon />} sx={{ flexShrink: 0, whiteSpace: 'nowrap', width: 'auto' }}>Actualizar</Button>
            {modoPizarra !== 'PERSONAL' ? <Button variant="outlined" color="inherit" onClick={() => pizarraRef.current?.requestFullscreen?.()} startIcon={<FullscreenOutlinedIcon />} sx={{ flexShrink: 0, whiteSpace: 'nowrap', width: 'auto' }}>Pantalla</Button> : null}
            {modoPizarra !== 'PERSONAL' ? <Button variant="contained" color="warning" onClick={abrirTv} startIcon={<TvOutlinedIcon />} sx={{ flexShrink: 0, whiteSpace: 'nowrap', width: 'auto' }}>Abrir en TV</Button> : null}
          </Stack>
        </Stack>
        {modoPizarra === 'PERSONAL' && pizarra?.plan ? <Stack direction={{ xs: 'column', md: 'row' }} spacing={1} sx={{ mt: 2 }}><Chip label={pizarra.plan.deportista_nombre} color="warning" /><Chip label={pizarra.plan.nombre} sx={{ bgcolor: 'rgba(255,255,255,.12)', color: 'white' }} /><Chip label={`${selector.dia} · Semana ${selector.semana}`} sx={{ bgcolor: 'rgba(255,255,255,.12)', color: 'white' }} /></Stack> : null}
        {modoPizarra === 'MODELO' && pizarraModelo?.plan ? <Box sx={{ mt: 2 }}><Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}><Chip label={pizarraModelo.plan.membresia_plan_nombre || pizarraModelo.plan.nombre} color="warning" /><Chip label={generos[pizarraModelo.plan.genero] || 'Mujeres y hombres'} sx={{ bgcolor: 'rgba(255,255,255,.12)', color: 'white' }} /><Chip label={`${selectorModelo.dia} · ${etiquetaSemana(selectorModelo.semana)}`} sx={{ bgcolor: 'rgba(255,255,255,.12)', color: 'white' }} /></Stack>{pizarraModelo.plan.objetivo ? <Typography variant="body2" sx={{ mt: 1, color: 'rgba(255,255,255,.75)' }}>{pizarraModelo.plan.objetivo}</Typography> : null}</Box> : null}
        {modoPizarra === 'GENERAL' && publicada.rutinas.length ? <Stack direction="row" spacing={1} useFlexGap sx={{ mt: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <Typography variant="body2" fontWeight={800}>En la pizarra:</Typography>
          {publicada.rutinas.map((r) => <Chip key={r.id} color="warning" label={`${r.nombre} · ${generos[r.genero] || 'Mujeres y hombres'} · semana ${r.semana_en_curso}`}
            onClick={() => { setSelectorModelo({ plan_id: r.id, semana: r.semana_en_curso, dia: diaHoy() }); setModoPizarra('MODELO'); }} />)}
        </Stack> : null}
        {modoPizarra === 'GENERAL' && pizarraGeneral?.pizarra ? <Box sx={{ mt: 2 }}><Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}><Chip label={pizarraGeneral.pizarra.sede_nombre} color="warning" /><Chip label={pizarraGeneral.pizarra.nombre} sx={{ bgcolor: 'rgba(255,255,255,.12)', color: 'white' }} /><Chip label={`${(pizarraGeneral.asistentes || []).length} asistentes habilitados`} color="success" /></Stack><Typography variant="body2" sx={{ mt: 1, color: 'rgba(255,255,255,.75)' }}>{pizarraGeneral.pizarra.objetivo}</Typography>{(pizarraGeneral.asistentes || []).length ? <Stack direction="row" spacing={.7} useFlexGap sx={{ flexWrap: 'wrap', mt: 1.2 }}>{pizarraGeneral.asistentes.map((a) => <Chip key={a.membresia_id} size="small" label={`${a.name} · ${a.membresia}${a.ingreso_at ? ' · ingresó' : ''}`} sx={{ bgcolor: a.ingreso_at ? '#dcfce7' : '#fff7ed', color: '#0f172a' }} />)}</Stack> : null}</Box> : null}
        <Box sx={{ mt: 2, display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', md: 'repeat(2,minmax(0,1fr))', xl: 'repeat(3,minmax(0,1fr))' } }}>
          {modoPizarra === 'GENERAL' ? (pizarraGeneral?.ejercicios || []).map((ejercicio) => <Paper key={ejercicio.id} elevation={0} sx={{ p: 2, borderRadius: 2.5, bgcolor: '#f8fafc' }}><Typography fontWeight="900" color="#0f172a">{ejercicio.orden}. {ejercicio.ejercicio_nombre}</Typography><Typography variant="caption" color="text.secondary">{ejercicio.bloque} · {ejercicio.grupo_muscular} · {ejercicio.equipamiento}</Typography><Stack direction="row" spacing={.8} useFlexGap sx={{ flexWrap: 'wrap', mt: 1.5 }}><Chip size="small" label={`${ejercicio.series} series`} /><Chip size="small" label={ejercicio.repeticiones ? `${ejercicio.repeticiones} reps` : `${ejercicio.tiempo_segundos}s`} color="warning" />{ejercicio.descanso_segundos ? <Chip size="small" label={`Descanso ${ejercicio.descanso_segundos}s`} /> : null}</Stack><Typography variant="body2" sx={{ mt: 1.3, color: '#475569' }}>{ejercicio.indicaciones}</Typography></Paper>) : (vistaPlan?.rutinas || []).map((rutina) => <Paper key={rutina.id} elevation={0} sx={{ p: 2, borderRadius: 2.5, bgcolor: '#f8fafc' }}>
            <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between' }}><Box><Typography fontWeight="900" color="#0f172a">{rutina.orden}. {rutina.ejercicio_nombre}</Typography><Typography variant="caption" color="text.secondary">{rutina.bloque || 'General'} · {rutina.grupo_muscular}</Typography></Box>{rutina.rm_estimado ? <Chip size="small" label={`RM ${numero(rutina.rm_estimado)} kg`} color="success" /> : null}</Stack>
            <Stack spacing={0.7} sx={{ mt: 1.5 }}>{(rutina.series_detalle || []).map((serie) => <Box key={serie.id ?? `serie-${serie.numero_serie}`} sx={{ px: 1.2, py: .8, borderRadius: 1.5, bgcolor: 'white', border: '1px solid #e2e8f0' }}><Typography variant="body2" fontWeight="800">S{serie.numero_serie} · {serie.repeticiones || '—'} reps · {textoSerie(serie)}</Typography><Typography variant="caption" color="text.secondary">{serie.carga_kg != null ? `${numero(serie.carga_kg)} kg · ${numero(serie.carga_lb)} lb` : serie.porcentaje_rm != null ? 'Según el RM de cada persona' : 'Sin carga en kg'}{serie.descanso_segundos ? ` · descanso ${serie.descanso_segundos}s` : ''}</Typography></Box>)}</Stack>
            {(rutina.transferencias || []).map((transferencia) => <Box key={transferencia.id} sx={{ mt: 1.2, p: 1.1, borderRadius: 1.5, bgcolor: '#fff7ed', border: '1px solid #fed7aa' }}><Stack direction="row" spacing={.7} sx={{ alignItems: 'center' }}><SwapHorizOutlinedIcon fontSize="small" color="warning" /><Typography variant="body2" fontWeight="900">{textoTransferencia(transferencia)}</Typography></Stack><Typography variant="caption" color="text.secondary">{MODOS_TRANSFERENCIA[transferencia.modo_aplicacion]}</Typography></Box>)}
          </Paper>)}
        </Box>
        {!cargandoPizarra && modoPizarra === 'MODELO' && !modelos.length ? <Typography sx={{ mt: 2, color: 'rgba(255,255,255,.7)' }}>Todavía no hay rutinas modelo. Créalas en Entrenamiento → Rutinas.</Typography> : null}
        {!cargandoPizarra && modoPizarra === 'MODELO' && pizarraModelo && !(pizarraModelo.rutinas || []).length ? <Typography sx={{ mt: 2, color: 'rgba(255,255,255,.7)' }}>Esta rutina no tiene ejercicios para ese día y semana.</Typography> : null}
        {!cargandoPizarra && modoPizarra === 'PERSONAL' && pizarra && !(pizarra.rutinas || []).length ? <Typography sx={{ mt: 2, color: 'rgba(255,255,255,.7)' }}>No hay ejercicios configurados para esta semana y día.</Typography> : null}
        {!cargandoPizarra && modoPizarra === 'GENERAL' && !pizarraGeneral?.pizarra && !publicada.rutinas.length ? <Typography sx={{ mt: 2, color: 'rgba(255,255,255,.7)' }}>No hay nada en la pizarra de esta sede. Quien planifica elige las rutinas, o se escribe una solo para este día.</Typography> : null}
        {cargandoPizarra ? <Typography sx={{ mt: 2 }}>Actualizando pizarra…</Typography> : null}
      </Paper>
      <Paper className="page-content-container" elevation={0}>
        <GestionToolbar
          total={meta.total || items.length}
          busqueda={filtros.busqueda}
          onBusqueda={(busqueda) => aplicar({ busqueda })}
        />
        <TablaGestion
          total={meta.total || 0}
          filtrados={meta.total || 0}
          page={meta.pagina_actual || 1}
          rowsPerPage={meta.por_pagina || 5}
          onPageChange={(page) => aplicar({ page })}
          onRowsPerPageChange={(per_page) => aplicar({ per_page })}
          cargando={cargando}
        >
          <TableHead>
            <TableRow>
              <TableCell>Deportista</TableCell>
              <TableCell>Plan</TableCell>
              <TableCell>Semana / día</TableCell>
              <TableCell>Fecha</TableCell>
              <TableCell>Ejercicios</TableCell>
              <FilterHeaderCell value={filtros.estado} onChange={(estado) => aplicar({ estado })} options={opcionesEstado}>Estado</FilterHeaderCell>
              <TableCell>Resultado</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id} hover>
                <TableCell><Typography variant="body2" fontWeight="600">{item.deportista_nombre}</Typography><Typography variant="caption" color="text.secondary">{item.codigo_deportista}</Typography></TableCell>
                <TableCell>{item.plan_nombre || item.nombre}</TableCell>
                <TableCell>Semana {item.semana} · {item.dia}</TableCell>
                <TableCell>{fecha(item.fecha_programada)}</TableCell>
                <TableCell>{item.total_ejercicios}</TableCell>
                <TableCell><StatusChip estado={String(item.estado || '').toLowerCase()} /></TableCell>
                <TableCell>{resultadoSesion(item)}</TableCell>
              </TableRow>
            ))}
            {items.length === 0 && <TablaEstadoFila colSpan={7} cargando={cargando} texto="No hay sesiones para los filtros aplicados." />}
          </TableBody>
        </TablaGestion>
      </Paper>
      <NotificacionSnackbar mensaje={error} tipo="error" onClose={() => setError('')} />
    </Box>
  );
}

// Resultado de la sesión con el avance que el cliente registra en la app.
function resultadoSesion(item) {
  const completadas = Number(item.series_completadas || 0);
  const planificadas = Number(item.series_planificadas || 0);
  const series = planificadas ? `${completadas}/${planificadas} series` : null;
  const rpe = item.rpe_sesion ? `RPE ${Number(item.rpe_sesion)}` : null;
  if (item.estado === 'COMPLETADA') {
    return [`${Math.round((item.duracion_segundos || 0) / 60)} min`, series, rpe].filter(Boolean).join(' · ');
  }
  return completadas ? [series, rpe].filter(Boolean).join(' · ') : 'Pendiente de ejecución';
}
