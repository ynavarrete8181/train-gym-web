import { useState } from 'react';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import EditCalendarOutlinedIcon from '@mui/icons-material/EditCalendarOutlined';
import { Box, Button, MenuItem, Paper, TextField } from '@mui/material';
import { BotonVolver } from '../../../components/common/BotonVolver.jsx';
import { ModalConfirmacion } from '../../../components/common/ModalConfirmacion.jsx';
import { NotificacionSnackbar } from '../../../components/common/NotificacionSnackbar.jsx';
import { PageHeader } from '../../../components/common/PageHeader.jsx';
import { PestanasEstandar } from '../../../components/common/PestanasEstandar.jsx';
import { dbanuStyles } from '../../../styles/dbanuStyles.js';
import { hoyEcuador } from '../../../utils/fechaLocal.js';
import { FichaInicialDeportista } from '../../gimnasio/components/FichaInicialDeportista.jsx';
import { entrenamientoServicio } from '../services/entrenamientoServicio.js';
import { mensajeDeError } from '../utils/mensajeDeError.js';
import { EntrenamientoCatalogo } from './EntrenamientoCatalogo.jsx';
import { ProgresoRm } from './ProgresoRm.jsx';

const PESTANAS = [
  { value: 'planes', label: 'Plan y rutina' },
  { value: 'rm', label: 'RM y progreso' },
  { value: 'ficha', label: 'Ficha inicial' },
];

export function DeportistaPlanificacion({ deportista, onArmar, onCambio, onVolver }) {
  const [pestana, setPestana] = useState('planes');
  const [modelos, setModelos] = useState([]);
  const [copia, setCopia] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState({ mensaje: '', tipo: 'info' });
  const avisarError = (e, texto) => setAviso({ mensaje: mensajeDeError(e, texto), tipo: 'error' });

  const abrirModelos = async () => {
    try {
      const r = await entrenamientoServicio.obtenerModelos({ page: 1, per_page: 100 });
      const armados = (r.datos || []).filter((m) => Number(m.semanas));
      if (!armados.length) { setAviso({ mensaje: 'Todavía no hay rutinas modelo armadas. Créalas en Rutinas.', tipo: 'warning' }); return; }
      setModelos(armados);
      setCopia({ modelo_id: '', fecha_inicio: hoyEcuador() });
    } catch (e) { avisarError(e, 'No se pudieron cargar las rutinas modelo.'); }
  };

  const copiar = async () => {
    setOcupado(true);
    try {
      const r = await entrenamientoServicio.asignarModelo(copia.modelo_id, { cliente_id: deportista.id, fecha_inicio: copia.fecha_inicio });
      setCopia(null);
      await onCambio();
      onArmar(r.datos.id);
    } catch (e) { avisarError(e, 'No se pudo copiar la rutina modelo.'); } finally { setOcupado(false); }
  };

  const descripcion = [
    deportista.membresia || 'Sin membresía vigente',
    deportista.plan_id ? `Plan actual: ${deportista.plan_nombre}` : 'Sin plan propio',
    deportista.entrenador ? `Lo ejecuta ${deportista.entrenador}` : 'Sin entrenador asignado',
  ].join(' · ');

  return (
    <Box className="page-wrapper">
      <PageHeader titulo={deportista.nombre} descripcion={descripcion} icono={<EditCalendarOutlinedIcon />} acciones={<BotonVolver onClick={onVolver} />} />
      <Paper className="page-content-container" elevation={0}>
        <PestanasEstandar value={pestana} onChange={(_, valor) => setPestana(valor)} opciones={PESTANAS} sx={{ mb: 2 }} />
        {pestana === 'planes' ? <EntrenamientoCatalogo key="planes" tipo="planes" cliente={deportista} onArmar={onArmar} onGuardado={onCambio}
          accionesExtra={<Button startIcon={<ContentCopyOutlinedIcon />} onClick={abrirModelos} sx={dbanuStyles.addButtonRevive}>Usar rutina modelo</Button>} /> : null}
        {pestana === 'rm' ? <ProgresoRm deportista={deportista} onNotificacion={(mensaje, tipo) => setAviso({ mensaje, tipo })} /> : null}
        {pestana === 'ficha' ? <FichaInicialDeportista deportistaId={deportista.id} onNotificacion={(mensaje, tipo) => setAviso({ mensaje, tipo })} /> : null}
      </Paper>

      <ModalConfirmacion open={Boolean(copia)} icono={<ContentCopyOutlinedIcon />} cargando={ocupado} titulo="Usar rutina modelo"
        descripcion="Se copia como plan propio del deportista. Luego puedes ajustarla sin cambiar la rutina modelo."
        textoConfirmar="Sí, copiar" confirmarDeshabilitado={!copia?.modelo_id || !copia?.fecha_inicio} onClose={() => setCopia(null)} onConfirmar={copiar}>
        {copia ? <>
          <TextField select size="small" label="Rutina modelo" value={copia.modelo_id} onChange={(e) => setCopia({ ...copia, modelo_id: e.target.value })}>
            {modelos.map((m) => <MenuItem key={m.id} value={m.id}>{m.nombre}{m.sistema ? ` · ${m.sistema}` : ''}</MenuItem>)}
          </TextField>
          <TextField size="small" type="date" label="Empieza el" value={copia.fecha_inicio} onChange={(e) => setCopia({ ...copia, fecha_inicio: e.target.value })} slotProps={{ inputLabel: { shrink: true } }} />
        </> : null}
      </ModalConfirmacion>
      <NotificacionSnackbar mensaje={aviso.mensaje} tipo={aviso.tipo} onClose={() => setAviso({ ...aviso, mensaje: '' })} />
    </Box>
  );
}
