import { useEffect, useState } from 'react';
import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Divider, IconButton, MenuItem, Stack, TextField, Tooltip, Typography,
} from '@mui/material';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import ArrowDownwardOutlinedIcon from '@mui/icons-material/ArrowDownwardOutlined';
import ArrowUpwardOutlinedIcon from '@mui/icons-material/ArrowUpwardOutlined';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import SportsGymnasticsOutlinedIcon from '@mui/icons-material/SportsGymnasticsOutlined';
import { BotonCancelar } from '../../../components/common/BotonCancelar.jsx';
import { BotonGuardar } from '../../../components/common/BotonGuardar.jsx';
import { formStyles } from '../../../styles/formStyles.js';
import { uiTokens } from '../../../styles/uiTokens.js';
import { entrenamientoServicio } from '../services/entrenamientoServicio.js';

const filaVacia = () => ({ ejercicio_id: '', bloque: '', series: 3, repeticiones: '', tiempo_segundos: '', descanso_segundos: 60, indicaciones: '' });

/**
 * Pizarra del día (una por sede y fecha): la rutina común que ven en la app
 * los clientes sin plan propio, sobre todo los pases diarios.
 */
export function DialogPizarraGeneral({ sede, fecha, actual, onCerrar, onGuardada }) {
  const [ejercicios, setEjercicios] = useState([]);
  const [datos, setDatos] = useState({
    nombre: actual?.pizarra?.nombre || 'Entrenamiento del día',
    objetivo: actual?.pizarra?.objetivo || '',
  });
  const [filas, setFilas] = useState(() => (actual?.ejercicios?.length
    ? actual.ejercicios.map((e) => ({
      ejercicio_id: e.ejercicio_id, bloque: e.bloque || '', series: e.series, repeticiones: e.repeticiones || '',
      tiempo_segundos: e.tiempo_segundos || '', descanso_segundos: e.descanso_segundos ?? '', indicaciones: e.indicaciones || '',
    }))
    : [filaVacia()]));
  const [copiarDesde, setCopiarDesde] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    entrenamientoServicio.obtenerEjercicios({ page: 1, per_page: 200, activo: true })
      .then((r) => setEjercicios(r.datos || []))
      .catch(() => setError('No se pudieron cargar los ejercicios.'));
  }, []);

  const cambiarFila = (i, campo, valor) => setFilas((actuales) => actuales.map((f, j) => (j === i ? { ...f, [campo]: valor } : f)));
  const mover = (i, paso) => setFilas((actuales) => {
    const copia = [...actuales];
    const destino = i + paso;
    if (destino < 0 || destino >= copia.length) return actuales;
    [copia[i], copia[destino]] = [copia[destino], copia[i]];
    return copia;
  });

  const guardar = async () => {
    setError('');
    const validas = filas.filter((f) => f.ejercicio_id);
    if (!datos.nombre.trim() || !validas.length) {
      setError('Indica un nombre y al menos un ejercicio.');
      return;
    }
    setGuardando(true);
    try {
      await entrenamientoServicio.guardarPizarraGeneral({
        sede_id: sede, fecha, nombre: datos.nombre.trim(), objetivo: datos.objetivo.trim() || null,
        ejercicios: validas.map((f) => ({
          ejercicio_id: Number(f.ejercicio_id), bloque: f.bloque || null, series: Number(f.series) || 1,
          repeticiones: f.repeticiones || null, tiempo_segundos: f.tiempo_segundos ? Number(f.tiempo_segundos) : null,
          descanso_segundos: f.descanso_segundos !== '' ? Number(f.descanso_segundos) : null, indicaciones: f.indicaciones || null,
        })),
      });
      onGuardada();
    } catch (e) {
      const errores = e.response?.data?.errors;
      setError((errores && Object.values(errores)[0]?.[0]) || e.response?.data?.mensaje || 'No se pudo guardar la pizarra.');
    } finally {
      setGuardando(false);
    }
  };

  const copiar = async () => {
    if (!copiarDesde) return;
    setError('');
    setGuardando(true);
    try {
      await entrenamientoServicio.copiarPizarraGeneral({ sede_origen: sede, fecha_origen: copiarDesde, sede_destino: sede, fecha_destino: fecha });
      onGuardada();
    } catch (e) {
      const errores = e.response?.data?.errors;
      setError((errores && Object.values(errores)[0]?.[0]) || e.response?.data?.mensaje || 'No se pudo copiar la pizarra.');
    } finally {
      setGuardando(false);
    }
  };

  return <Dialog open onClose={guardando ? undefined : onCerrar} fullWidth maxWidth="lg" aria-labelledby="dialog-pizarra-titulo"
    slotProps={{ paper: { sx: { borderRadius: 2, overflow: 'hidden', m: { xs: 1.5, sm: 3 } } } }}>
    <DialogTitle id="dialog-pizarra-titulo" sx={{ ...formStyles.modalHeader, py: 1.25 }}>
      <Box sx={{ ...formStyles.modalIcono, bgcolor: uiTokens.colores.acentoSuave, color: uiTokens.colores.textoFuerte, boxShadow: 'none', border: `1px solid ${uiTokens.colores.acentoBorde}` }}>
        <SportsGymnasticsOutlinedIcon />
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="h6" fontWeight={850} sx={{ fontSize: { xs: 16, sm: 18 } }}>{actual?.pizarra ? 'Editar pizarra del día' : 'Publicar pizarra del día'}</Typography>
        <Typography variant="caption" color="text.secondary">{fecha} · la ven en la app los clientes sin plan propio que tienen pase o membresía hoy</Typography>
      </Box>
    </DialogTitle>
    <Divider />
    <DialogContent sx={{ px: { xs: 1.5, sm: 2.5 }, py: 2 }}>
      {error ? <Alert severity="error" sx={{ mb: 1.5 }}>{error}</Alert> : null}
      {!actual?.pizarra ? <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mb: 2, alignItems: { sm: 'center' } }}>
        <TextField size="small" type="date" label="Copiar la pizarra del" value={copiarDesde} onChange={(e) => setCopiarDesde(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
        <Button variant="outlined" startIcon={<ContentCopyOutlinedIcon />} onClick={copiar} disabled={!copiarDesde || guardando}>Copiar a esta fecha</Button>
      </Stack> : null}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 2fr' }, gap: 1.5, mb: 2 }}>
        <TextField size="small" label="Nombre" value={datos.nombre} onChange={(e) => setDatos({ ...datos, nombre: e.target.value })} required />
        <TextField size="small" label="Objetivo / indicaciones generales" value={datos.objetivo} onChange={(e) => setDatos({ ...datos, objetivo: e.target.value })} />
      </Box>
      <Stack spacing={1}>
        {filas.map((fila, i) => <Box key={i} sx={{ display: 'grid', gap: 1, alignItems: 'center', p: 1, borderRadius: 1.5, bgcolor: '#f8fafc',
          gridTemplateColumns: { xs: '1fr', md: '28px 2fr 1fr 70px 1fr 90px 90px 2fr 96px' } }}>
          <Typography fontWeight={900} color="text.secondary">{i + 1}</Typography>
          <TextField select size="small" label="Ejercicio" value={fila.ejercicio_id} onChange={(e) => cambiarFila(i, 'ejercicio_id', e.target.value)}>
            {ejercicios.map((e) => <MenuItem key={e.id} value={e.id}>{e.nombre}</MenuItem>)}
          </TextField>
          <TextField size="small" label="Bloque" placeholder="Calentamiento" value={fila.bloque} onChange={(e) => cambiarFila(i, 'bloque', e.target.value)} />
          <TextField size="small" type="number" label="Series" value={fila.series} onChange={(e) => cambiarFila(i, 'series', e.target.value)} />
          <TextField size="small" label="Repeticiones" placeholder="10 o 8-12" value={fila.repeticiones} onChange={(e) => cambiarFila(i, 'repeticiones', e.target.value)} />
          <TextField size="small" type="number" label="Tiempo (s)" value={fila.tiempo_segundos} onChange={(e) => cambiarFila(i, 'tiempo_segundos', e.target.value)} />
          <TextField size="small" type="number" label="Descanso (s)" value={fila.descanso_segundos} onChange={(e) => cambiarFila(i, 'descanso_segundos', e.target.value)} />
          <TextField size="small" label="Indicaciones" value={fila.indicaciones} onChange={(e) => cambiarFila(i, 'indicaciones', e.target.value)} />
          <Stack direction="row">
            <Tooltip title="Subir"><span><IconButton size="small" onClick={() => mover(i, -1)} disabled={i === 0}><ArrowUpwardOutlinedIcon fontSize="small" /></IconButton></span></Tooltip>
            <Tooltip title="Bajar"><span><IconButton size="small" onClick={() => mover(i, 1)} disabled={i === filas.length - 1}><ArrowDownwardOutlinedIcon fontSize="small" /></IconButton></span></Tooltip>
            <Tooltip title="Quitar"><span><IconButton size="small" onClick={() => setFilas(filas.filter((_, j) => j !== i))} disabled={filas.length === 1}><DeleteOutlineOutlinedIcon fontSize="small" /></IconButton></span></Tooltip>
          </Stack>
        </Box>)}
      </Stack>
      <Button startIcon={<AddOutlinedIcon />} onClick={() => setFilas([...filas, filaVacia()])} sx={{ mt: 1 }}>Agregar ejercicio</Button>
    </DialogContent>
    <Divider />
    <DialogActions sx={{ px: 2.5, py: 1.5 }}>
      <BotonCancelar onClick={onCerrar} disabled={guardando} />
      <BotonGuardar onClick={guardar} guardando={guardando} texto="Publicar" />
    </DialogActions>
  </Dialog>;
}
