import { useCallback, useEffect, useState } from 'react';
import { Alert, Box, Button, CircularProgress, Paper, Stack, Typography } from '@mui/material';
import { hoyEcuador } from '../../../utils/fechaLocal.js';
import { entrenamientoServicio } from '../services/entrenamientoServicio.js';
import { mensajeDeError } from '../utils/mensajeDeError.js';
import { fechaCorta, kilos, TIPOS_RM_CORTOS } from '../utils/rm.js';
import { EntrenamientoCatalogo } from './EntrenamientoCatalogo.jsx';
import { LineaRm } from './LineaRm.jsx';
import { TomarRm } from './TomarRm.jsx';

function avisoPrueba(prueba) {
  if (!prueba) return null;
  const fechas = `del ${fechaCorta(prueba.desde)} al ${fechaCorta(prueba.hasta)}`;
  const cual = prueba.mes ? `del mes ${prueba.mes}` : 'de la pretemporada';
  if (prueba.estado === 'TOCA' && !prueba.mes && prueba.hasta < hoyEcuador()) return { severity: 'warning', texto: `Terminó la pretemporada (${fechaCorta(prueba.hasta)}) y falta su prueba de RM.` };
  if (prueba.estado === 'TOCA') return { severity: 'warning', texto: `Esta semana toca la prueba de RM ${cual} (${fechas}).` };
  if (prueba.estado === 'HECHA') return { severity: 'success', texto: `Prueba de RM ${cual} registrada.` };
  return { severity: 'info', texto: `La prueba de RM ${cual} es ${fechas}.` };
}

/** «100 kg → 105 kg», con cuánto cambió desde el punto de partida. */
function Cambio({ ejercicio }) {
  const { inicial, actual, puntos } = ejercicio;
  if (puntos.length < 2) return <Typography variant="body2">{kilos(actual)} <Typography component="span" variant="caption" color="text.secondary">{TIPOS_RM_CORTOS[puntos[0].tipo] || puntos[0].tipo} · {fechaCorta(puntos[0].fecha)}</Typography></Typography>;
  const cambio = actual - inicial;
  return <Typography variant="body2">{kilos(inicial)} → <strong>{kilos(actual)}</strong> <Typography component="span" variant="caption" color="text.secondary">
    {cambio === 0 ? 'Sin cambio' : `${cambio > 0 ? '+' : ''}${kilos(cambio)} (${cambio > 0 ? '+' : ''}${((cambio / inicial) * 100).toLocaleString('es-EC', { maximumFractionDigits: 1 })} %)`}
  </Typography></Typography>;
}

export function ProgresoRm({ deportista, onNotificacion }) {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');
  const [tomar, setTomar] = useState(null);
  const [version, setVersion] = useState(0);

  const cargar = useCallback(() => entrenamientoServicio.obtenerEvolucionRm(deportista.id)
    .then((r) => { setDatos(r.datos); setError(''); })
    .catch((e) => setError(mensajeDeError(e, 'No se pudo cargar el progreso.'))), [deportista.id]);
  useEffect(() => { cargar(); }, [cargar]);

  if (error) return <Alert severity="error">{error}</Alert>;
  if (!datos) return <Box sx={{ py: 6, display: 'flex', justifyContent: 'center' }}><CircularProgress size={28} /></Box>;

  const medibles = datos.ejercicios.filter((e) => e.se_mide);
  const conRm = datos.ejercicios.filter((e) => e.puntos.length);
  const sinRm = medibles.filter((e) => !e.puntos.length);
  const aviso = avisoPrueba(datos.prueba);
  const hayAOjo = conRm.some((e) => e.puntos.length > 1 && e.puntos.some((p) => p.tipo === 'INICIAL'));

  return (
    <Stack spacing={2}>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1} sx={{ alignItems: { md: 'center' } }}>
        <Box sx={{ flex: 1 }}>{aviso ? <Alert severity={aviso.severity}>{aviso.texto}</Alert> : null}</Box>
        <Button variant="outlined" disabled={!medibles.length} onClick={() => setTomar('INICIAL')}>RM inicial a ojo</Button>
        <Button variant="contained" disabled={!medibles.length} onClick={() => setTomar('PRUEBA')}>Tomar prueba de RM</Button>
      </Stack>
      {sinRm.length ? <Typography variant="body2" color="text.secondary">Sin RM todavía: {sinRm.map((e) => e.nombre).join(', ')}.</Typography> : null}
      {hayAOjo ? <Typography variant="caption" color="text.secondary">Punto hueco: puesto a ojo. Punto lleno: medido en una prueba.</Typography> : null}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' }, gap: 2 }}>
        {conRm.map((e) => <Paper key={e.ejercicio_id} variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
          <Typography fontWeight={700}>{e.nombre}</Typography>
          <Cambio ejercicio={e} />
          {e.puntos.length > 1 ? <Box sx={{ mt: 1 }}><LineaRm nombre={e.nombre} puntos={e.puntos} /></Box>
            : <Typography variant="caption" color="text.secondary">La línea aparece con la próxima prueba.</Typography>}
        </Paper>)}
      </Box>
      <EntrenamientoCatalogo key={version} tipo="rm" cliente={deportista} onGuardado={cargar} />
      {tomar ? <TomarRm deportista={deportista} tipo={tomar} ejercicios={medibles} onCerrar={() => setTomar(null)}
        onGuardado={(r) => { setTomar(null); setDatos(r.datos); setVersion((v) => v + 1); onNotificacion(r.mensaje, 'success'); }} /> : null}
    </Stack>
  );
}
