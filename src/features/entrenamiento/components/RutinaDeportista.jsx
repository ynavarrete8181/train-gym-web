import { useEffect, useState } from 'react';
import ViewWeekOutlinedIcon from '@mui/icons-material/ViewWeekOutlined';
import { Alert, Box, Chip, CircularProgress, Link, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { BotonVolver } from '../../../components/common/BotonVolver.jsx';
import { PageHeader } from '../../../components/common/PageHeader.jsx';
import { entrenamientoServicio } from '../services/entrenamientoServicio.js';
import { mensajeDeError } from '../utils/mensajeDeError.js';
import { DIAS, DIA_CORTO } from './ArmarRutina.jsx';

const numero = (valor) => Number(valor).toLocaleString('es-EC', { maximumFractionDigits: 2 });
const discos = (lista = []) => lista.map((d) => `${d.cantidad} × ${numero(d.peso)}`).join(' + ');

/** Qué levantar en una serie; con % del RM y sin RM registrado, solo se conoce el porcentaje. */
function carga(serie) {
  const kg = serie.target_load != null ? `${numero(serie.target_load)} kg` : null;
  if (serie.porcentaje_rm != null) return kg ? `${kg} (${numero(serie.porcentaje_rm)} % del RM)` : `${numero(serie.porcentaje_rm)} % del RM`;
  if (serie.tipo_carga === 'RPE') return serie.rpe != null ? `RPE ${numero(serie.rpe)}` : 'RPE';
  return kg || 'Libre';
}

/** Rutina que debe dirigir quien ejecuta: solo lectura, igual a la que ve el deportista en la app. */
export function RutinaDeportista({ deportista, onVolver }) {
  const [filtro, setFiltro] = useState({});
  const [rutina, setRutina] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let vigente = true;
    setCargando(true);
    entrenamientoServicio.obtenerRutinaDeportista(deportista.id, filtro)
      .then((r) => { if (vigente) { setRutina(r.datos); setError(''); } })
      .catch((e) => { if (vigente) setError(mensajeDeError(e, 'No se pudo cargar la rutina.')); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [deportista.id, filtro]);

  const plan = rutina?.plan;
  const ir = (cambios) => setFiltro({ semana: rutina.semana, dia: rutina.dia, ...cambios });
  const fila = (etiqueta, contenido) => <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
    <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', width: 64 }}>{etiqueta}</Typography>{contenido}
  </Stack>;

  return (
    <Box className="page-wrapper">
      <PageHeader titulo={`Rutina de ${deportista.nombre}`} icono={<ViewWeekOutlinedIcon />} acciones={<BotonVolver onClick={onVolver} />}
        descripcion={plan ? `${plan.nombre}${plan.es_modelo ? ' · rutina modelo de su membresía' : ''}` : 'Lo que le toca entrenar.'} />
      <Paper className="page-content-container" elevation={0}>
        {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}
        {cargando && !rutina ? <Box sx={{ py: 6, display: 'flex', justifyContent: 'center' }}><CircularProgress size={28} /></Box> : null}
        {rutina && !plan ? <Alert severity="info">Todavía no tiene una rutina activa. La arma quien planifica.</Alert> : null}
        {plan ? <Stack spacing={1.5} sx={{ opacity: cargando ? 0.6 : 1 }}>
          {fila('SEMANA', Array.from({ length: rutina.total_semanas }, (_, i) => i + 1).map((s) => <Chip key={s} label={`Semana ${s}${s === rutina.semana_en_curso ? ' · actual' : ''}`}
            color={s === rutina.semana ? 'primary' : 'default'} variant={s === rutina.semana ? 'filled' : 'outlined'} onClick={() => ir({ semana: s })} />))}
          {fila('DÍA', DIAS.map((d) => <Chip key={d} label={DIA_CORTO[d]} color={d === rutina.dia ? 'primary' : rutina.dias_con_rutina.includes(d) ? 'success' : 'default'}
            variant={d === rutina.dia ? 'filled' : 'outlined'} onClick={() => ir({ dia: d })} />))}
          {rutina.ejercicios.length === 0 ? <Alert severity="info">Este día no tiene ejercicios.</Alert> : null}
          {rutina.ejercicios.map((e) => <Paper key={e.id} variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
            <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, alignItems: 'center', mb: 1 }}>
              <Typography fontWeight={700}>{e.nombre}</Typography>
              {e.bloque ? <Chip size="small" variant="outlined" label={e.bloque} /> : null}
              {e.descanso_segundos ? <Chip size="small" variant="outlined" label={`Descanso ${e.descanso_segundos} s`} /> : null}
              {e.rm_estimado ? <Chip size="small" variant="outlined" label={`RM ${numero(e.rm_estimado)} kg`} /> : null}
              {e.tipo_carga === 'PORCENTAJE_RM' && !e.rm_estimado ? <Chip size="small" color="warning" variant="outlined" label="Falta registrar su RM" /> : null}
              {e.video_url ? <Link href={e.video_url} target="_blank" rel="noopener noreferrer" variant="body2">Ver video</Link> : null}
            </Stack>
            <Box sx={{ overflowX: 'auto' }}><Table size="small">
              <TableHead><TableRow><TableCell>Serie</TableCell><TableCell>Repeticiones</TableCell><TableCell>Carga</TableCell><TableCell>Discos por lado (kg)</TableCell></TableRow></TableHead>
              <TableBody>{e.series_planificadas.map((s) => <TableRow key={s.numero_serie}>
                <TableCell>{s.numero_serie}</TableCell><TableCell>{s.reps || '—'}</TableCell><TableCell>{carga(s)}</TableCell>
                <TableCell>{discos(s.prescripcion_carga.discos_por_lado) || '—'}</TableCell>
              </TableRow>)}</TableBody>
            </Table></Box>
            {e.transferencias.map((t) => <Typography key={t.id} variant="body2" sx={{ mt: 1 }}>Transferencia: {t.nombre}{t.series.length ? ` · ${t.series.length} × ${t.series[0].repeticiones || (t.series[0].tiempo_segundos ? `${t.series[0].tiempo_segundos} s` : `${numero(t.series[0].distancia_metros || 0)} m`)}` : ''}</Typography>)}
            {e.notas ? <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{e.notas}</Typography> : null}
          </Paper>)}
        </Stack> : null}
      </Paper>
    </Box>
  );
}
