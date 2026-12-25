import { useEffect, useMemo, useState } from 'react';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import ArrowDownwardOutlinedIcon from '@mui/icons-material/ArrowDownwardOutlined';
import ArrowUpwardOutlinedIcon from '@mui/icons-material/ArrowUpwardOutlined';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import FormatListNumberedOutlinedIcon from '@mui/icons-material/FormatListNumberedOutlined';
import SwapHorizOutlinedIcon from '@mui/icons-material/SwapHorizOutlined';
import TvOutlinedIcon from '@mui/icons-material/TvOutlined';
import ViewWeekOutlinedIcon from '@mui/icons-material/ViewWeekOutlined';
import {
  Alert, Autocomplete, Box, Button, Chip, IconButton, MenuItem, Paper, Stack, TextField, Tooltip, Typography,
} from '@mui/material';
import { BotonGuardar } from '../../../components/common/BotonGuardar.jsx';
import { BotonVolver } from '../../../components/common/BotonVolver.jsx';
import { ModalConfirmacion } from '../../../components/common/ModalConfirmacion.jsx';
import { NotificacionSnackbar } from '../../../components/common/NotificacionSnackbar.jsx';
import { PageHeader } from '../../../components/common/PageHeader.jsx';
import { entrenamientoServicio } from '../services/entrenamientoServicio.js';
import { abrirPizarraTv } from '../services/pizarraTv.js';
import { aTransferencias, transferenciasParaGuardar, transferenciaVacia } from '../utils/transferencias.js';
import { TransferenciasFila } from './TransferenciasFila.jsx';

export const DIAS = ['LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO', 'DOMINGO'];
export const DIA_CORTO = { LUNES: 'Lun', MARTES: 'Mar', MIERCOLES: 'Mié', JUEVES: 'Jue', VIERNES: 'Vie', SABADO: 'Sáb', DOMINGO: 'Dom' };
const DIA_LARGO = { LUNES: 'Lunes', MARTES: 'Martes', MIERCOLES: 'Miércoles', JUEVES: 'Jueves', VIERNES: 'Viernes', SABADO: 'Sábado', DOMINGO: 'Domingo' };
const CARGAS = { LIBRE: 'Libre', KG: 'Kg', PORCENTAJE_RM: '% RM', RPE: 'RPE' };
const SEMANAS_POR_MES = 4;
export const SEXOS = { FEMENINO: 'Mujer', MASCULINO: 'Hombre' };

const filaVacia = () => ({ id: null, ejercicio_id: '', bloque: '', series: 3, repeticiones: '', tipo_carga: 'LIBRE', carga_objetivo: '', descanso_segundos: 60, notas: '', detalle: null, transferencias: [] });
const aFila = (r) => ({
  id: r.id, ejercicio_id: r.ejercicio_id, bloque: r.bloque || '', series: r.series, repeticiones: r.repeticiones || '',
  tipo_carga: r.tipo_carga || 'LIBRE', carga_objetivo: r.carga_objetivo == null ? '' : Number(r.carga_objetivo),
  descanso_segundos: r.descanso_segundos ?? '', notas: r.notas || '',
  // Solo viene cuando alguna serie es distinta (60 % × 7, 70 % × 5, 80 % × 3).
  detalle: r.series_detalle ? r.series_detalle.map((s) => ({ repeticiones: s.repeticiones || '', carga: s.carga ?? '' })) : null,
  transferencias: aTransferencias(r.transferencias),
});
const etiquetaCarga = (tipo) => (tipo === 'PORCENTAJE_RM' ? '%' : tipo === 'RPE' ? '1-10' : tipo === 'KG' ? 'Kg' : 'Valor');
const MAX_SERIES = 20;
/** Pasa la fila a series sueltas; «12, 10, 8» con 3 series se reparte una repetición por serie. */
const aDetalle = (f) => {
  const n = Math.min(MAX_SERIES, Math.max(1, Number(f.series) || 1));
  const partes = String(f.repeticiones || '').split(',').map((x) => x.trim());
  return Array.from({ length: n }, (_, i) => ({ repeticiones: partes.length === n ? partes[i] : f.repeticiones, carga: f.carga_objetivo }));
};
const mesDe = (semana) => Math.ceil(semana / SEMANAS_POR_MES);
const mensajeDe = (error, generico) => {
  const datos = error?.response?.data || {};
  const errores = datos.errors || datos.errores;
  return (errores ? Object.values(errores).flat().find(Boolean) : null) || datos.mensaje || datos.message || generico;
};

/**
 * Arma la rutina de un plan (de un cliente o una rutina modelo) por mes → semana → día:
 * se edita un día completo en una sola pantalla y se copia a otros días o semanas.
 */
export function ArmarRutina({ planId, onVolver }) {
  const [plan, setPlan] = useState(null);
  const [rutinas, setRutinas] = useState([]);
  const [ejercicios, setEjercicios] = useState([]);
  const [semana, setSemana] = useState(1);
  const [dia, setDia] = useState('LUNES');
  const [meses, setMeses] = useState(1);
  const [filas, setFilas] = useState([]);
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState({ mensaje: '', tipo: 'info' });
  const [pendiente, setPendiente] = useState(null); // cambio de día con filas sin guardar
  const [copia, setCopia] = useState(null); // { modo: 'dia' | 'semana', ... }

  const aplicar = (datos) => {
    setPlan(datos.plan);
    setRutinas(datos.rutinas || []);
    setMeses((m) => Math.max(m, mesDe(datos.semanas || 1)));
  };

  useEffect(() => {
    entrenamientoServicio.obtenerRutinaPlan(planId).then((r) => aplicar(r.datos)).catch((e) => setAviso({ mensaje: mensajeDe(e, 'No se pudo cargar la rutina.'), tipo: 'error' }));
    entrenamientoServicio.obtenerEjercicios({ page: 1, per_page: 500, activo: true }).then((r) => setEjercicios(r.datos || [])).catch(() => setEjercicios([]));
  }, [planId]);

  const delDia = useMemo(() => rutinas.filter((r) => r.semana === semana && r.dia === dia).map(aFila), [rutinas, semana, dia]);
  useEffect(() => { setFilas(delDia.length ? delDia : []); }, [delDia]);
  const cambiado = JSON.stringify(filas) !== JSON.stringify(delDia);

  const conteo = useMemo(() => rutinas.reduce((acc, r) => {
    acc[`${r.semana}-${r.dia}`] = (acc[`${r.semana}-${r.dia}`] || 0) + 1;
    acc[`s${r.semana}`] = (acc[`s${r.semana}`] || 0) + 1;
    acc[`m${mesDe(r.semana)}`] = (acc[`m${mesDe(r.semana)}`] || 0) + 1;
    return acc;
  }, {}), [rutinas]);

  const ir = (nuevaSemana, nuevoDia) => {
    if (cambiado) { setPendiente({ semana: nuevaSemana, dia: nuevoDia }); return; }
    setSemana(nuevaSemana); setDia(nuevoDia);
  };
  const mesActual = mesDe(semana);
  const semanasDelMes = Array.from({ length: SEMANAS_POR_MES }, (_, i) => (mesActual - 1) * SEMANAS_POR_MES + i + 1);

  const cambiarFila = (i, campo, valor) => setFilas((a) => a.map((f, j) => (j === i ? { ...f, [campo]: valor, ...(campo === 'tipo_carga' && valor === 'LIBRE' ? { carga_objetivo: '', detalle: f.detalle?.map((s) => ({ ...s, carga: '' })) || null } : {}) } : f)));
  const cambiarSerie = (i, n, campo, valor) => cambiarFila(i, 'detalle', filas[i].detalle.map((s, j) => (j === n ? { ...s, [campo]: valor } : s)));
  // Al volver a «todas iguales» manda la primera serie.
  const alternarDetalle = (i) => setFilas((a) => a.map((f, j) => {
    if (j !== i) return f;
    if (!f.detalle) return { ...f, detalle: aDetalle(f) };
    return { ...f, detalle: null, series: f.detalle.length, repeticiones: f.detalle[0].repeticiones, carga_objetivo: f.detalle[0].carga };
  }));
  const mover = (i, paso) => setFilas((a) => {
    const c = [...a]; const d = i + paso;
    if (d < 0 || d >= c.length) return a;
    [c[i], c[d]] = [c[d], c[i]];
    return c;
  });

  const guardar = async () => {
    const validas = filas.filter((f) => f.ejercicio_id);
    if (validas.length !== filas.length) { setAviso({ mensaje: 'Elige el ejercicio de cada fila o quita las filas vacías.', tipo: 'warning' }); return; }
    if (validas.some((f) => f.transferencias.some((t) => !t.ejercicio_id || !String(t.cantidad).trim()))) { setAviso({ mensaje: 'Completa el ejercicio y la cantidad de cada transferencia, o quítala.', tipo: 'warning' }); return; }
    setGuardando(true);
    try {
      const r = await entrenamientoServicio.guardarDiaRutina(planId, {
        semana, dia,
        ejercicios: validas.map((f) => ({
          id: f.id, ejercicio_id: Number(f.ejercicio_id), bloque: f.bloque || null, series: f.detalle ? f.detalle.length : Number(f.series) || 1,
          repeticiones: f.repeticiones ? String(f.repeticiones) : null, tipo_carga: f.tipo_carga,
          carga_objetivo: f.tipo_carga !== 'LIBRE' && f.carga_objetivo !== '' ? Number(f.carga_objetivo) : null,
          descanso_segundos: f.descanso_segundos !== '' ? Number(f.descanso_segundos) : null, notas: f.notas || null,
          series_detalle: f.detalle ? f.detalle.map((s) => ({ repeticiones: s.repeticiones ? String(s.repeticiones) : null, carga: f.tipo_carga !== 'LIBRE' && s.carga !== '' ? Number(s.carga) : null })) : null,
          transferencias: transferenciasParaGuardar(f.transferencias),
        })),
      });
      aplicar(r.datos);
      setAviso({ mensaje: `${DIA_LARGO[dia]} de la semana ${semana} guardado.`, tipo: 'success' });
    } catch (e) {
      setAviso({ mensaje: mensajeDe(e, 'No se pudo guardar el día.'), tipo: 'error' });
    } finally { setGuardando(false); }
  };

  const destinosCopia = () => {
    if (!copia) return [];
    const desde = Number(copia.desde); const hasta = Number(copia.hasta);
    if (!desde || !hasta || hasta < desde || hasta > 52) return [];
    const semanas = Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i);
    if (copia.modo === 'semana') return semanas.filter((s) => s !== semana).map((s) => ({ semana: s }));
    return semanas.flatMap((s) => copia.dias.map((d) => ({ semana: s, dia: d }))).filter((d) => !(d.semana === semana && d.dia === dia));
  };
  const copiar = async () => {
    setGuardando(true);
    try {
      const r = await entrenamientoServicio.copiarRutina(planId, {
        semana_origen: semana, dia_origen: copia.modo === 'dia' ? dia : null, destinos: destinosCopia(),
        incremento: copia.modo === 'semana' && copia.incremento !== '' ? Number(copia.incremento) : 0,
      });
      aplicar(r.datos);
      setAviso({ mensaje: 'Rutina copiada.', tipo: 'success' });
      setCopia(null);
    } catch (e) {
      setAviso({ mensaje: mensajeDe(e, 'No se pudo copiar.'), tipo: 'error' });
    } finally { setGuardando(false); }
  };

  const descripcion = plan ? (plan.es_modelo
    ? `Rutina modelo · ${[plan.sistema, plan.membresia_plan_nombre].filter(Boolean).join(' · ')} · ${SEXOS[plan.genero] || 'Mujeres y hombres'}`
    : `${[plan.cliente_nombre || 'Cliente', plan.sistema].filter(Boolean).join(' · ')} · desde ${String(plan.fecha_inicio || '').slice(0, 10)}`) : '';
  const ejercicioDe = (id) => ejercicios.find((e) => Number(e.id) === Number(id)) || null;
  const chip = (activo) => ({ fontWeight: 800, ...(activo ? {} : { bgcolor: 'white' }) });

  return (
    <Box className="page-wrapper">
      <PageHeader titulo={`Armar rutina · ${plan?.nombre || ''}`} descripcion={descripcion} icono={<ViewWeekOutlinedIcon />} acciones={<BotonVolver onClick={() => (cambiado ? setPendiente({ volver: true }) : onVolver())} />} />
      <Paper elevation={0} sx={{ mt: 2, p: { xs: 1.5, sm: 2.5 }, border: '1px solid #e2e8f0', borderRadius: 2 }}>
        <Stack spacing={1.25}>
          <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
            <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', width: 64 }}>MES</Typography>
            {Array.from({ length: meses }, (_, i) => i + 1).map((m) => (
              <Chip key={m} label={`Mes ${m}${conteo[`m${m}`] ? '' : ' · vacío'}`} color={m === mesActual ? 'primary' : 'default'} variant={m === mesActual ? 'filled' : 'outlined'}
                sx={chip(m === mesActual)} onClick={() => ir((m - 1) * SEMANAS_POR_MES + 1, dia)} />
            ))}
            {meses < 13 ? <Button size="small" startIcon={<AddOutlinedIcon />} onClick={() => { setMeses(meses + 1); ir(meses * SEMANAS_POR_MES + 1, dia); }}>Agregar mes</Button> : null}
          </Stack>
          <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
            <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', width: 64 }}>SEMANA</Typography>
            {semanasDelMes.map((s) => (
              <Chip key={s} label={`Semana ${s}${conteo[`s${s}`] ? ` · ${conteo[`s${s}`]}` : ''}`} color={s === semana ? 'primary' : 'default'} variant={s === semana ? 'filled' : 'outlined'}
                sx={chip(s === semana)} onClick={() => ir(s, dia)} />
            ))}
          </Stack>
          <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
            <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', width: 64 }}>DÍA</Typography>
            {DIAS.map((d) => {
              const n = conteo[`${semana}-${d}`];
              return <Chip key={d} label={`${DIA_CORTO[d]}${n ? ` · ${n}` : ''}`} color={d === dia ? 'primary' : n ? 'success' : 'default'} variant={d === dia ? 'filled' : 'outlined'}
                sx={chip(d === dia)} onClick={() => ir(semana, d)} />;
            })}
          </Stack>
        </Stack>
      </Paper>

      <Paper elevation={0} sx={{ mt: 2, p: { xs: 1.5, sm: 2.5 }, border: '1px solid #e2e8f0', borderRadius: 2 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { md: 'center' }, gap: 1, mb: 1.5 }}>
          <Box>
            <Typography fontWeight={850}>Mes {mesActual} · Semana {semana} · {DIA_LARGO[dia]}</Typography>
            <Typography variant="caption" color="text.secondary">{filas.length ? `${filas.length} ejercicio${filas.length === 1 ? '' : 's'}` : 'Día de descanso: agrega ejercicios para entrenar este día.'}{cambiado ? ' · cambios sin guardar' : ''}</Typography>
          </Box>
          <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
            <Button variant="outlined" size="small" startIcon={<ContentCopyOutlinedIcon />} disabled={!delDia.length || cambiado}
              onClick={() => setCopia({ modo: 'dia', desde: semana, hasta: semana, dias: [] })}>Copiar día a…</Button>
            <Button variant="outlined" size="small" startIcon={<ContentCopyOutlinedIcon />} disabled={!conteo[`s${semana}`] || cambiado}
              onClick={() => setCopia({ modo: 'semana', desde: semana + 1, hasta: Math.min(52, semana + 3), incremento: '' })}>Copiar semana a…</Button>
            {/* Solo las rutinas modelo: un plan personal no se muestra en la TV. La TV muestra lo guardado: con cambios pendientes primero hay que guardar. */}
            {plan?.es_modelo ? <Tooltip title={cambiado ? 'Guarda el día para verlo en la pizarra' : 'Abre este día en la vista TV, en otra ventana'}>
              <span><Button variant="contained" color="warning" size="small" startIcon={<TvOutlinedIcon />} disabled={cambiado || !delDia.length}
                onClick={() => abrirPizarraTv({ modo: 'plan', plan_id: planId, semana, dia })}>Abrir pizarra</Button></span>
            </Tooltip> : null}
          </Stack>
        </Stack>

        <Stack spacing={1}>
          {filas.map((fila, i) => (
            <Box key={fila.id || `n${i}`} sx={{ display: 'grid', gap: 1, alignItems: 'center', p: 1, borderRadius: 1.5, bgcolor: '#f8fafc',
              gridTemplateColumns: { xs: '1fr', lg: '24px minmax(180px, 2.2fr) minmax(88px, 1fr) 66px 90px 96px 78px 78px minmax(88px, 1.4fr) 160px' } }}>
              <Typography fontWeight={900} color="text.secondary">{i + 1}</Typography>
              <Autocomplete size="small" options={ejercicios} value={ejercicioDe(fila.ejercicio_id)} groupBy={(e) => e.grupo_muscular || 'Otros'}
                getOptionLabel={(e) => e?.nombre || ''} isOptionEqualToValue={(a, b) => Number(a.id) === Number(b.id)}
                onChange={(_, valor) => cambiarFila(i, 'ejercicio_id', valor?.id || '')}
                renderInput={(params) => <TextField {...params} label="Ejercicio" />} />
              <TextField size="small" label="Bloque" placeholder="Fuerza" value={fila.bloque} onChange={(e) => cambiarFila(i, 'bloque', e.target.value)} />
              <TextField size="small" type="number" label="Series" value={fila.detalle ? fila.detalle.length : fila.series} disabled={Boolean(fila.detalle)} onChange={(e) => cambiarFila(i, 'series', e.target.value)} slotProps={{ htmlInput: { min: 1, max: 20 } }} />
              <TextField size="small" label="Reps" placeholder="8-12" value={fila.detalle ? 'Por serie' : fila.repeticiones} disabled={Boolean(fila.detalle)} onChange={(e) => cambiarFila(i, 'repeticiones', e.target.value)} />
              <TextField select size="small" label="Carga" value={fila.tipo_carga} onChange={(e) => cambiarFila(i, 'tipo_carga', e.target.value)}>
                {Object.entries(CARGAS).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
              </TextField>
              <TextField size="small" type="number" label={etiquetaCarga(fila.tipo_carga)} value={fila.detalle ? '' : fila.carga_objetivo}
                disabled={fila.tipo_carga === 'LIBRE' || Boolean(fila.detalle)} onChange={(e) => cambiarFila(i, 'carga_objetivo', e.target.value)} />
              <TextField size="small" type="number" label="Desc. (s)" value={fila.descanso_segundos} onChange={(e) => cambiarFila(i, 'descanso_segundos', e.target.value)} />
              <TextField size="small" label="Notas" value={fila.notas} onChange={(e) => cambiarFila(i, 'notas', e.target.value)} />
              <Stack direction="row">
                <Tooltip title={fila.detalle ? 'Volver a todas las series iguales' : 'Repeticiones y carga por serie'}>
                  <IconButton size="small" color={fila.detalle ? 'warning' : 'default'} aria-label="Repeticiones y carga por serie" onClick={() => alternarDetalle(i)}><FormatListNumberedOutlinedIcon fontSize="small" /></IconButton>
                </Tooltip>
                <Tooltip title={fila.transferencias.length ? 'Quitar las transferencias' : 'Agregar transferencia (ej.: 6 saltos al cajón)'}>
                  <IconButton size="small" color={fila.transferencias.length ? 'warning' : 'default'} aria-label="Transferencia" onClick={() => cambiarFila(i, 'transferencias', fila.transferencias.length ? [] : [transferenciaVacia()])}><SwapHorizOutlinedIcon fontSize="small" /></IconButton>
                </Tooltip>
                <Tooltip title="Subir"><span><IconButton size="small" onClick={() => mover(i, -1)} disabled={i === 0}><ArrowUpwardOutlinedIcon fontSize="small" /></IconButton></span></Tooltip>
                <Tooltip title="Bajar"><span><IconButton size="small" onClick={() => mover(i, 1)} disabled={i === filas.length - 1}><ArrowDownwardOutlinedIcon fontSize="small" /></IconButton></span></Tooltip>
                <Tooltip title="Quitar"><IconButton size="small" onClick={() => setFilas(filas.filter((_, j) => j !== i))}><DeleteOutlineOutlinedIcon fontSize="small" /></IconButton></Tooltip>
              </Stack>
              {fila.detalle ? <Stack direction="row" sx={{ gridColumn: '1 / -1', flexWrap: 'wrap', gap: 1, alignItems: 'center', pl: { lg: 4 } }}>
                {fila.detalle.map((serie, n) => (
                  <Stack key={n} direction="row" sx={{ gap: 0.5, alignItems: 'center', p: 0.75, border: '1px solid #e2e8f0', borderRadius: 1.5, bgcolor: 'white' }}>
                    <Typography variant="caption" sx={{ fontWeight: 900, color: 'text.secondary', px: 0.5 }}>S{n + 1}</Typography>
                    <TextField size="small" label="Reps" value={serie.repeticiones} onChange={(e) => cambiarSerie(i, n, 'repeticiones', e.target.value)} sx={{ width: 84 }} />
                    {fila.tipo_carga !== 'LIBRE' ? <TextField size="small" type="number" label={etiquetaCarga(fila.tipo_carga)} value={serie.carga} onChange={(e) => cambiarSerie(i, n, 'carga', e.target.value)} sx={{ width: 84 }} /> : null}
                    <IconButton size="small" aria-label={`Quitar serie ${n + 1}`} disabled={fila.detalle.length === 1} onClick={() => cambiarFila(i, 'detalle', fila.detalle.filter((_, j) => j !== n))}><CloseOutlinedIcon sx={{ fontSize: 16 }} /></IconButton>
                  </Stack>
                ))}
                <Button size="small" startIcon={<AddOutlinedIcon />} disabled={fila.detalle.length >= MAX_SERIES} onClick={() => cambiarFila(i, 'detalle', [...fila.detalle, { ...fila.detalle[fila.detalle.length - 1] }])}>Serie</Button>
              </Stack> : null}
              {fila.transferencias.length ? <TransferenciasFila transferencias={fila.transferencias} ejercicios={ejercicios} onCambiar={(lista) => cambiarFila(i, 'transferencias', lista)} /> : null}
              {fila.tipo_carga === 'PORCENTAJE_RM' && ejercicioDe(fila.ejercicio_id)?.mide_rm === false ? <Typography variant="caption" color="warning.main" sx={{ gridColumn: '1 / -1', pl: { lg: 4 } }}>
                A este ejercicio no se le toma RM: el deportista verá el porcentaje, pero no los kilos.
              </Typography> : null}
            </Box>
          ))}
        </Stack>
        <Stack direction="row" sx={{ mt: 1.5, justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
          <Button startIcon={<AddOutlinedIcon />} onClick={() => setFilas([...filas, filaVacia()])}>Agregar ejercicio</Button>
          <BotonGuardar onClick={guardar} guardando={guardando} disabled={!cambiado} texto="Guardar día" />
        </Stack>
      </Paper>

      <ModalConfirmacion open={Boolean(pendiente)} titulo="Cambios sin guardar"
        descripcion={`Tienes cambios sin guardar en ${DIA_LARGO[dia]} de la semana ${semana}. Si sales, se pierden.`}
        textoConfirmar="Sí, descartar" onClose={() => setPendiente(null)}
        onConfirmar={() => {
          const p = pendiente; setPendiente(null); setFilas(delDia);
          if (p.volver) onVolver(); else { setSemana(p.semana); setDia(p.dia); }
        }} />

      <ModalConfirmacion open={Boolean(copia)} icono={<ContentCopyOutlinedIcon />} cargando={guardando}
        titulo={copia?.modo === 'semana' ? `Copiar la semana ${semana}` : `Copiar ${DIA_LARGO[dia]} de la semana ${semana}`}
        descripcion="Lo que ya haya en el destino se reemplaza."
        textoConfirmar="Sí, copiar" iconoConfirmar={<ContentCopyOutlinedIcon />} confirmarDeshabilitado={!destinosCopia().length}
        onClose={() => setCopia(null)} onConfirmar={copiar}>
        {copia ? <Stack spacing={1.5} sx={{ mt: 1 }}>
          <Stack direction="row" spacing={1}>
            <TextField size="small" type="number" label="Desde la semana" value={copia.desde} onChange={(e) => setCopia({ ...copia, desde: e.target.value })} slotProps={{ htmlInput: { min: 1, max: 52 } }} />
            <TextField size="small" type="number" label="Hasta la semana" value={copia.hasta} onChange={(e) => setCopia({ ...copia, hasta: e.target.value })} slotProps={{ htmlInput: { min: 1, max: 52 } }} />
          </Stack>
          {copia.modo === 'dia' ? <Box>
            <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary' }}>Días de destino</Typography>
            <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75, mt: 0.5 }}>
              {DIAS.map((d) => {
                const marcado = copia.dias.includes(d);
                return <Chip key={d} size="small" label={DIA_CORTO[d]} color={marcado ? 'primary' : 'default'} variant={marcado ? 'filled' : 'outlined'}
                  onClick={() => setCopia({ ...copia, dias: marcado ? copia.dias.filter((x) => x !== d) : [...copia.dias, d] })} />;
              })}
            </Stack>
          </Box> : <TextField size="small" type="number" label="Subir la carga por semana (%)" value={copia.incremento} placeholder="0"
            onChange={(e) => setCopia({ ...copia, incremento: e.target.value })}
            helperText="Solo kg y % del RM. Ej.: 5 → una semana después +5 %, dos semanas después +10 %." />}
          {destinosCopia().length ? <Alert severity="info" sx={{ py: 0 }}>Se copiará a {destinosCopia().length} {copia.modo === 'semana' ? 'semana(s)' : 'día(s)'}.</Alert> : null}
        </Stack> : null}
      </ModalConfirmacion>

      <NotificacionSnackbar mensaje={aviso.mensaje} tipo={aviso.tipo} onClose={() => setAviso({ ...aviso, mensaje: '' })} />
    </Box>
  );
}
