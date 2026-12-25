import { useMemo, useState } from 'react';
import EditCalendarOutlinedIcon from '@mui/icons-material/EditCalendarOutlined';
import PersonAddAltOutlinedIcon from '@mui/icons-material/PersonAddAltOutlined';
import { Alert, Box, IconButton, MenuItem, Paper, TableBody, TableCell, TableHead, TableRow, TextField, Tooltip, Typography } from '@mui/material';
import { ModalConfirmacion } from '../../../components/common/ModalConfirmacion.jsx';
import { NotificacionSnackbar } from '../../../components/common/NotificacionSnackbar.jsx';
import { PageHeader } from '../../../components/common/PageHeader.jsx';
import { FilterHeaderCell } from '../../../components/tables/FilterHeaderCell.jsx';
import { GestionToolbar } from '../../../components/tables/GestionToolbar.jsx';
import { TablaEstadoFila } from '../../../components/tables/TablaEstadoFila.jsx';
import { TablaGestion } from '../../../components/tables/TablaGestion.jsx';
import { useTablaLocal } from '../../../components/tables/useTablaLocal.js';
import { dbanuStyles } from '../../../styles/dbanuStyles.js';
import { entrenamientoServicio } from '../services/entrenamientoServicio.js';
import { mensajeDeError } from '../utils/mensajeDeError.js';

const columnas = {
  deportista: (d) => d.nombre,
  membresia: (d) => d.membresia || 'Sin membresía vigente',
  sistema: (d) => (d.en_pretemporada ? 'Pretemporada' : d.plan_id ? d.sistema || 'Sin sistema' : 'Sin plan propio'),
  entrenador: (d) => d.entrenador || 'Sin asignar',
};
const normalizar = (texto) => String(texto || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function PlanificacionTabla({ deportistas, entrenadores, cargando, error, onElegir, onCambio }) {
  const [busqueda, setBusqueda] = useState('');
  const [asignar, setAsignar] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState({ mensaje: '', tipo: 'info' });
  const encontrados = useMemo(() => {
    const texto = normalizar(busqueda.trim());
    return texto ? deportistas.filter((d) => normalizar(`${d.nombre} ${d.codigo_deportista}`).includes(texto)) : deportistas;
  }, [deportistas, busqueda]);
  const tabla = useTablaLocal(encontrados, columnas);

  const guardar = async () => {
    setOcupado(true);
    try {
      const r = await entrenamientoServicio.asignarEntrenadorEjecutor(asignar.deportista.id, asignar.entrenador_id || null);
      setAviso({ mensaje: r.mensaje, tipo: 'success' });
      setAsignar(null);
      await onCambio();
    } catch (e) {
      setAviso({ mensaje: mensajeDeError(e, 'No se pudo asignar el entrenador.'), tipo: 'error' });
    } finally { setOcupado(false); }
  };

  return (
    <Box className="page-wrapper">
      <PageHeader titulo="Planificación" descripcion="Todos los deportistas: su plan, su RM y quién lo ejecuta." icono={<EditCalendarOutlinedIcon />} />
      <Paper className="page-content-container" elevation={0}>
        {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}
        <GestionToolbar total={tabla.propsTabla.filtrados} busqueda={busqueda} onBusqueda={setBusqueda} />
        <TablaGestion {...tabla.propsTabla} cargando={cargando}>
          <TableHead>
            <TableRow>
              <FilterHeaderCell {...tabla.filtro('deportista')}>Deportista</FilterHeaderCell>
              <FilterHeaderCell {...tabla.filtro('membresia')}>Membresía</FilterHeaderCell>
              <FilterHeaderCell {...tabla.filtro('sistema')}>Plan actual</FilterHeaderCell>
              <FilterHeaderCell {...tabla.filtro('entrenador')}>Lo ejecuta</FilterHeaderCell>
              <TableCell align="right">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {tabla.visibles.map((d) => (
              <TableRow key={d.id} hover>
                <TableCell><Typography variant="body2" fontWeight={600}>{d.nombre}</Typography><Typography variant="caption" color="text.secondary">{d.codigo_deportista}</Typography></TableCell>
                <TableCell>{columnas.membresia(d)}{d.membresia ? <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>Hasta {d.membresia_fin}</Typography> : null}</TableCell>
                <TableCell>{columnas.sistema(d)}{d.plan_id ? <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{d.en_pretemporada ? `Hasta ${d.pretemporada_fin}` : d.plan_nombre}</Typography> : null}{d.pretemporada_inicio && !d.en_pretemporada ? <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>Pretemporada desde {d.pretemporada_inicio}</Typography> : null}</TableCell>
                <TableCell>{columnas.entrenador(d)}</TableCell>
                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                  <Tooltip title={d.requiere_entrenador || d.entrenador_id ? 'Asignar quién lo ejecuta' : 'Necesita una membresía vigente que incluya entrenador'}><span>
                    <IconButton aria-label={`Asignar entrenador a ${d.nombre}`} sx={{ ...dbanuStyles.actionEdit, mr: 0.75 }} disabled={!d.requiere_entrenador && !d.entrenador_id}
                      onClick={() => setAsignar({ deportista: d, entrenador_id: d.entrenador_id || '' })}><PersonAddAltOutlinedIcon sx={{ fontSize: 17 }} /></IconButton>
                  </span></Tooltip>
                  <Tooltip title="Planificar">
                    <IconButton aria-label={`Planificar a ${d.nombre}`} sx={dbanuStyles.actionEdit} onClick={() => onElegir(d)}><EditCalendarOutlinedIcon sx={{ fontSize: 17 }} /></IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
            {tabla.sinResultados ? <TablaEstadoFila colSpan={5} cargando={cargando} texto="No hay deportistas para los filtros aplicados." /> : null}
          </TableBody>
        </TablaGestion>
      </Paper>

      <ModalConfirmacion open={Boolean(asignar)} icono={<PersonAddAltOutlinedIcon />} cargando={ocupado} titulo="Quién ejecuta el plan"
        descripcion={asignar ? `${asignar.deportista.nombre} aparecerá en «Mis deportistas» del entrenador que elijas.` : ''}
        textoConfirmar="Sí, asignar" confirmarDeshabilitado={(asignar?.entrenador_id || '') === (asignar?.deportista.entrenador_id || '')}
        onClose={() => setAsignar(null)} onConfirmar={guardar}>
        {asignar ? <TextField select size="small" label="Entrenador" value={asignar.entrenador_id} onChange={(e) => setAsignar({ ...asignar, entrenador_id: e.target.value })}>
          <MenuItem value="">Sin asignar</MenuItem>
          {entrenadores.map((e) => <MenuItem key={e.id} value={e.id}>{e.nombre}</MenuItem>)}
        </TextField> : null}
      </ModalConfirmacion>
      <NotificacionSnackbar mensaje={aviso.mensaje} tipo={aviso.tipo} onClose={() => setAviso({ ...aviso, mensaje: '' })} />
    </Box>
  );
}
