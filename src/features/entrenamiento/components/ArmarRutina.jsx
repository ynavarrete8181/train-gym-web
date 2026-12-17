import { useEffect, useMemo, useState } from 'react';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import ArrowDownwardOutlinedIcon from '@mui/icons-material/ArrowDownwardOutlined';
import ArrowUpwardOutlinedIcon from '@mui/icons-material/ArrowUpwardOutlined';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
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

export const DIAS = ['LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO', 'DOMINGO'];
const DIA_CORTO = { LUNES: 'Lun', MARTES: 'Mar', MIERCOLES: 'Mié', JUEVES: 'Jue', VIERNES: 'Vie', SABADO: 'Sáb', DOMINGO: 'Dom' };
const DIA_LARGO = { LUNES: 'Lunes', MARTES: 'Martes', MIERCOLES: 'Miércoles', JUEVES: 'Jueves', VIERNES: 'Viernes', SABADO: 'Sábado', DOMINGO: 'Domingo' };
const CARGAS = { LIBRE: 'Libre', KG: 'Kg', PORCENTAJE_RM: '% RM', RPE: 'RPE' };
const SEMANAS_POR_MES = 4;
export const SEXOS = { FEMENINO: 'Mujer', MASCULINO: 'Hombre' };

const filaVacia = () => ({ id: null, ejercicio_id: '', bloque: '', series: 3, repeticiones: '', tipo_carga: 'LIBRE', carga_objetivo: '', descanso_segundos: 60, notas: '' });
const aFila = (r) => ({
  id: r.id, ejercicio_id: r.ejercicio_id, bloque: r.bloque || '', series: r.series, repeticiones: r.repeticiones || '',
  tipo_carga: r.tipo_carga || 'LIBRE', carga_objetivo: r.carga_objetivo == null ? '' : Number(r.carga_objetivo),
  descanso_segundos: r.descanso_segundos ?? '', notas: r.notas || '',
});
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

  const cambiarFila = (i, campo, valor) => setFilas((a) => a.map((f, j) => (j === i ? { ...f, [campo]: valor, ...(campo === 'tipo_carga' && valor === 'LIBRE' ? { carga_objetivo: '' } : {}) } : f)));
  const mover = (i, paso) => setFilas((a) => {
    const c = [...a]; const d = i + paso;
    if (d < 0 || d >= c.length) return a;
    [c[i], c[d]] = [c[d], c[i]];
    return c;
  });

  const guardar = async () => {
    const validas = filas.filter((f) => f.ejercicio_id);
    if (validas.length !== filas.length) { setAviso({ mensaje: 'Elige el ejercicio de cada fila o quita las filas vacías.', tipo: 'warning' }); return; }
    setGuardando(true);
    try {
      const r = await entrenamientoServicio.guardarDiaRutina(planId, {
        semana, dia,
        ejercicios: validas.map((f) => ({
          id: f.id, ejercicio_id: Number(f.ejercicio_id), bloque: f.bloque || null, series: Number(f.series) || 1,
          repeticiones: f.repeticiones ? String(f.repeticiones) : null, tipo_carga: f.tipo_carga,
          carga_objetivo: f.tipo_carga !== 'LIBRE' && f.carga_objetivo !== '' ? Number(f.carga_objetivo) : null,
          descanso_segundos: f.descanso_segundos !== '' ? Number(f.descanso_segundos) : null, notas: f.notas || null,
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
    ? `Rutina modelo · ${plan.membresia_plan_nombre || ''} · ${SEXOS[plan.genero] || 'Mujeres y hombres'}`
    : `${plan.cliente_nombre || 'Cliente'} · desde ${String(plan.fecha_inicio || '').slice(0, 10)}`) : '';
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
            {/* La TV muestra lo guardado: con cambios pendientes primero hay que guardar. */}
            <Tooltip title={cambiado ? 'Guarda el día para verlo en la pizarra' : 'Abre este día en la vista TV, en otra ventana'}>
              <span><Button variant="contained" color="warning" size="small" startIcon={<TvOutlinedIcon />} disabled={cambiado || !delDia.length}
                onClick={() => abrirPizarraTv({ modo: 'plan', plan_id: planId, semana, dia })}>Abrir pizarra</Button></span>
            </Tooltip>
          </Stack>
        </Stack>

        <Stack spacing={1}>
          {filas.map((fila, i) => (
            <Box key={fila.id || `n${i}`} sx={{ display: 'grid', gap: 1, alignItems: 'center', p: 1, borderRadius: 1.5, bgcolor: '#f8fafc',
              gridTemplateColumns: { xs: '1fr', lg: '24px minmax(200px, 2.2fr) 1fr 70px 100px 100px 90px 90px 1.4fr 96px' } }}>
              <Typography fontWeight={900} color="text.secondary">{i + 1}</Typography>
              <Autocomplete size="small" options={ejercicios} value={ejercicioDe(fila.ejercicio_id)} groupBy={(e) => e.grupo_muscular || 'Otros'}
                getOptionLabel={(e) => e?.nombre || ''} isOptionEqualToValue={(a, b) => Number(a.id) === Number(b.id)}
                onChange={(_, valor) => cambiarFila(i, 'ejercicio_id', valor?.id || '')}
                renderInput={(params) => <TextField {...params} label="Ejercicio" />} />
              <TextField size="small" label="Bloque" placeholder="Fuerza" value={fila.bloque} onChange={(e) => cambiarFila(i, 'bloque', e.target.value)} />
              <TextField size="small" type="number" label="Series" value={fila.series} onChange={(e) => cambiarFila(i, 'series', e.target.value)} slotProps={{ htmlInput: { min: 1, max: 20 } }} />
              <TextField size="small" label="Reps" placeholder="8-12" value={fila.repeticiones} onChange={(e) => cambiarFila(i, 'repeticiones', e.target.value)} />
              <TextField select size="small" label="Carga" value={fila.tipo_carga} onChange={(e) => cambiarFila(i, 'tipo_carga', e.target.value)}>
                {Object.entries(CARGAS).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
              </TextField>
              <TextField size="small" type="number" label={fila.tipo_carga === 'PORCENTAJE_RM' ? '%' : fila.tipo_carga === 'RPE' ? '1-10' : 'Valor'} value={fila.carga_objetivo}
                disabled={fila.tipo_carga === 'LIBRE'} onChange={(e) => cambiarFila(i, 'carga_objetivo', e.target.value)} />
              <TextField size="small" type="number" label="Desc. (s)" value={fila.descanso_segundos} onChange={(e) => cambiarFila(i, 'descanso_segundos', e.target.value)} />
              <TextField size="small" label="Notas" value={fila.notas} onChange={(e) => cambiarFila(i, 'notas', e.target.value)} />
              <Stack direction="row">
                <Tooltip title="Subir"><span><IconButton size="small" onClick={() => mover(i, -1)} disabled={i === 0}><ArrowUpwardOutlinedIcon fontSize="small" /></IconButton></span></Tooltip>
                <Tooltip title="Bajar"><span><IconButton size="small" onClick={() => mover(i, 1)} disabled={i === filas.length - 1}><ArrowDownwardOutlinedIcon fontSize="small" /></IconButton></span></Tooltip>
                <Tooltip title="Quitar"><IconButton size="small" onClick={() => setFilas(filas.filter((_, j) => j !== i))}><DeleteOutlineOutlinedIcon fontSize="small" /></IconButton></Tooltip>
              </Stack>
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
