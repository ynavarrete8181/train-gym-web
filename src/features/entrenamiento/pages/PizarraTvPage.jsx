import { useEffect, useState } from 'react';
import FullscreenOutlinedIcon from '@mui/icons-material/FullscreenOutlined';
import SwapHorizOutlinedIcon from '@mui/icons-material/SwapHorizOutlined';
import { Box, Button, Typography } from '@mui/material';
import reviveLogo from '../../../assets/brand/revive-logo.jpeg';
import { colores } from '../../../styles/colors.js';
import { hoyEcuador } from '../../../utils/fechaLocal.js';
import { textoTransferencia } from '../utils/transferencias.js';
import { entrenamientoServicio } from '../services/entrenamientoServicio.js';

/**
 * Vista TV de la pizarra: se abre en otra ventana (o en la TV del gimnasio) desde
 * Armar rutina o desde la Pizarra. Muestra solo el trabajo del día, con letra grande,
 * y se actualiza sola cada minuto; el entrenador puede seguir editando en su pantalla.
 *
 * URL: /pizarra-tv?modo=plan&plan_id=7&semana=1&dia=HOY  ·  /pizarra-tv?modo=general&sede_id=1&fecha=HOY
 * Sin «semana» sigue la semana en que va el grupo (o el plan).
 * En modo general pasa sola, cada 30 segundos, entre las rutinas publicadas en la sede.
 * Con dia=HOY o fecha=HOY toma el día de hoy (hora de Ecuador) en cada actualización.
 */
const DIAS = ['DOMINGO', 'LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO'];
const DIA_LARGO = { LUNES: 'Lunes', MARTES: 'Martes', MIERCOLES: 'Miércoles', JUEVES: 'Jueves', VIERNES: 'Viernes', SABADO: 'Sábado', DOMINGO: 'Domingo' };
const GENEROS = { FEMENINO: 'Mujeres', MASCULINO: 'Hombres' };
const ACTUALIZAR_CADA_MS = 60_000;
const CAMBIAR_CADA_MS = 30_000;
const numero = (valor) => Number(valor || 0).toLocaleString('es-EC', { maximumFractionDigits: 2 });
const diaDeHoy = () => DIAS[new Date(`${hoyEcuador()}T12:00:00`).getDay()];

const cargaSerie = (s) => {
  if (s.carga_kg != null) return `${numero(s.carga_kg)} kg`;
  if (s.porcentaje_rm != null) return `${numero(s.porcentaje_rm)}% RM`;
  if (s.tipo_carga === 'RPE' && s.rpe != null) return `RPE ${numero(s.rpe)}`;
  if (s.carga_fija != null) return `${numero(s.carga_fija)} kg`;
  return null;
};

// Las series iguales se agrupan: «4 × 8-10 · 70% RM» en vez de cuatro filas repetidas.
const resumenSeries = (series = []) => series.reduce((grupos, s) => {
  const clave = `${s.repeticiones || '—'}|${cargaSerie(s) || ''}|${s.descanso_segundos || ''}`;
  const ultimo = grupos[grupos.length - 1];
  if (ultimo?.clave === clave) ultimo.veces += 1;
  else grupos.push({ clave, veces: 1, reps: s.repeticiones || '—', carga: cargaSerie(s), descanso: s.descanso_segundos });
  return grupos;
}, []);

function leerParametros() {
  const p = new URLSearchParams(window.location.search);
  return {
    modo: p.get('modo') === 'general' ? 'general' : 'plan',
    planId: Number(p.get('plan_id')) || null,
    semana: Number(p.get('semana')) || null,
    dia: (p.get('dia') || 'HOY').toUpperCase(),
    sedeId: Number(p.get('sede_id')) || 1,
    fecha: p.get('fecha') || 'HOY',
  };
}

const vistaDelDia = ({ pizarra, ejercicios }, fecha) => ({
  titulo: pizarra.nombre, subtitulo: [pizarra.sede_nombre, fecha].filter(Boolean).join(' · '), objetivo: pizarra.objetivo,
  tarjetas: (ejercicios || []).map((e) => ({
    id: e.id, orden: e.orden, nombre: e.ejercicio_nombre, detalle: [e.bloque, e.grupo_muscular].filter(Boolean).join(' · '),
    lineas: [`${e.series} × ${e.repeticiones ? `${e.repeticiones} reps` : `${e.tiempo_segundos} s`}`], descanso: e.descanso_segundos, nota: e.indicaciones, transferencias: [],
  })),
});

const vistaDelPlan = ({ plan, semana, dia, rutinas }) => ({
  titulo: `${plan.membresia_plan_nombre || plan.nombre} · ${GENEROS[plan.genero] || 'Mujeres y hombres'}`,
  subtitulo: `${DIA_LARGO[dia]} · Mes ${Math.ceil(semana / 4)} · Semana ${((semana - 1) % 4) + 1}`, objetivo: plan.objetivo,
  tarjetas: (rutinas || []).map((r) => ({
    id: r.id, orden: r.orden, nombre: r.ejercicio_nombre, detalle: [r.bloque, r.grupo_muscular].filter(Boolean).join(' · '),
    lineas: resumenSeries(r.series_detalle).map((g) => `${g.veces} × ${g.reps}${g.carga ? ` · ${g.carga}` : ''}`),
    descanso: (r.series_detalle || [])[0]?.descanso_segundos, nota: r.notas, transferencias: r.transferencias || [],
  })),
});

/** Lo que hay en la pizarra de una sede: la escrita para ese día y, si es hoy, las rutinas publicadas. */
async function vistasDeLaSede(sedeId, fecha) {
  const [escrita, publicada] = await Promise.all([
    entrenamientoServicio.obtenerPizarraGeneral({ sede_id: sedeId, fecha }),
    fecha === hoyEcuador() ? entrenamientoServicio.obtenerPizarraPublicada({ sede_id: sedeId }) : null,
  ]);
  const planes = await Promise.all((publicada?.datos?.rutinas || []).map((p) => entrenamientoServicio.obtenerPizarra({ plan_id: p.id, dia: diaDeHoy() })));
  return [...(escrita.datos?.pizarra ? [vistaDelDia(escrita.datos, fecha)] : []),
    ...planes.map((r) => ({ ...vistaDelPlan(r.datos), titulo: [r.datos.plan.nombre, GENEROS[r.datos.plan.genero]].filter(Boolean).join(' · ') }))];
}

export function PizarraTvPage() {
  const [parametros] = useState(leerParametros);
  const [datos, setDatos] = useState(null);
  const [turno, setTurno] = useState(0);
  const [error, setError] = useState('');
  const [hora, setHora] = useState(() => new Date());
  const [pantallaCompleta, setPantallaCompleta] = useState(Boolean(document.fullscreenElement));

  useEffect(() => {
    let vigente = true;
    const cargar = async () => {
      try {
        if (parametros.modo === 'general') {
          const fecha = parametros.fecha === 'HOY' ? hoyEcuador() : parametros.fecha;
          const lista = await vistasDeLaSede(parametros.sedeId, fecha);
          if (vigente) setDatos(lista);
        } else {
          if (!parametros.planId) throw new Error('Falta indicar la rutina.');
          const dia = parametros.dia === 'HOY' ? diaDeHoy() : parametros.dia;
          const r = await entrenamientoServicio.obtenerPizarra({ plan_id: parametros.planId, semana: parametros.semana, dia });
          if (!r.datos.plan.es_modelo) throw new Error('Es un plan personal: solo lo ve su dueño en la app.');
          if (vigente) setDatos([vistaDelPlan(r.datos)]);
        }
        if (vigente) setError('');
      } catch (e) {
        if (vigente) setError(e.response?.data?.mensaje || e.message || 'No se pudo cargar la pizarra.');
      }
    };
    cargar();
    const intervalo = window.setInterval(cargar, ACTUALIZAR_CADA_MS);
    return () => { vigente = false; window.clearInterval(intervalo); };
  }, [parametros]);

  useEffect(() => {
    const reloj = window.setInterval(() => setHora(new Date()), 15_000);
    const cambio = () => setPantallaCompleta(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', cambio);
    return () => { window.clearInterval(reloj); document.removeEventListener('fullscreenchange', cambio); };
  }, []);

  const vistas = datos || [];
  useEffect(() => {
    if (vistas.length < 2) return undefined;
    const cambio = window.setInterval(() => setTurno((n) => n + 1), CAMBIAR_CADA_MS);
    return () => window.clearInterval(cambio);
  }, [vistas.length]);
  const posicion = vistas.length ? turno % vistas.length : 0;
  const { titulo, subtitulo, objetivo, tarjetas = [] } = vistas[posicion] || { titulo: 'Pizarra', subtitulo: '' };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: colores.fondoOscuro, color: 'white', p: { xs: 2, md: 4 }, boxSizing: 'border-box' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5, mb: 3, flexWrap: 'wrap' }}>
        <Box component="img" src={reviveLogo} alt="Revive" sx={{ height: { xs: 48, md: 72 }, borderRadius: 2 }} />
        <Box sx={{ flex: 1, minWidth: 220 }}>
          <Typography sx={{ fontWeight: 900, fontSize: { xs: 26, md: 44 }, lineHeight: 1.1 }}>{titulo}</Typography>
          <Typography sx={{ color: colores.acento, fontWeight: 800, fontSize: { xs: 18, md: 28 } }}>{subtitulo}</Typography>
          {objetivo ? <Typography sx={{ color: 'rgba(255,255,255,.7)', fontSize: { xs: 15, md: 20 }, mt: .5 }}>{objetivo}</Typography> : null}
        </Box>
        {vistas.length > 1 ? <Typography sx={{ fontWeight: 800, fontSize: { xs: 16, md: 24 }, color: 'rgba(255,255,255,.7)' }}>{posicion + 1} de {vistas.length}</Typography> : null}
        <Typography sx={{ fontWeight: 900, fontSize: { xs: 30, md: 56 }, fontVariantNumeric: 'tabular-nums' }}>
          {hora.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Guayaquil' })}
        </Typography>
        {!pantallaCompleta ? <Button variant="outlined" color="inherit" startIcon={<FullscreenOutlinedIcon />}
          onClick={() => document.documentElement.requestFullscreen?.()}>Pantalla completa</Button> : null}
      </Box>

      {error ? <Typography sx={{ fontSize: 24, color: '#fca5a5' }}>{error}</Typography> : null}
      {!error && datos && !tarjetas.length ? <Typography sx={{ fontSize: { xs: 22, md: 34 }, color: 'rgba(255,255,255,.7)', mt: 6, textAlign: 'center' }}>
        Hoy no hay ejercicios en la pizarra.
      </Typography> : null}

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0,1fr))', xl: 'repeat(3, minmax(0,1fr))' } }}>
        {tarjetas.map((t) => (
          <Box key={t.id} sx={{ p: { xs: 2, md: 2.5 }, borderRadius: 3, bgcolor: colores.superficieOscura, borderLeft: `6px solid ${colores.acento}` }}>
            <Typography sx={{ fontWeight: 900, fontSize: { xs: 22, md: 30 }, lineHeight: 1.15 }}>{t.orden}. {t.nombre}</Typography>
            {t.detalle ? <Typography sx={{ color: 'rgba(255,255,255,.6)', fontSize: { xs: 14, md: 18 } }}>{t.detalle}</Typography> : null}
            {t.lineas.map((linea) => <Typography key={linea} sx={{ fontWeight: 800, fontSize: { xs: 22, md: 32 }, color: colores.acento, mt: .8 }}>{linea}</Typography>)}
            {t.descanso ? <Typography sx={{ fontSize: { xs: 15, md: 20 }, color: 'rgba(255,255,255,.75)' }}>Descanso {t.descanso} s</Typography> : null}
            {t.nota ? <Typography sx={{ fontSize: { xs: 15, md: 19 }, color: 'rgba(255,255,255,.75)', mt: .5 }}>{t.nota}</Typography> : null}
            {t.transferencias.map((tr) => <Typography key={tr.id} sx={{ display: 'flex', alignItems: 'center', gap: .8, mt: 1, fontSize: { xs: 15, md: 20 }, fontWeight: 700 }}>
              <SwapHorizOutlinedIcon sx={{ color: colores.acento }} /> {tr.modo_aplicacion === 'AL_TERMINAR' ? 'Al terminar' : 'Tras cada serie'}: {textoTransferencia(tr)}
            </Typography>)}
          </Box>
        ))}
      </Box>
    </Box>
  );
}
