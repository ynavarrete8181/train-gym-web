import { useState } from 'react';
import MonitorWeightOutlinedIcon from '@mui/icons-material/MonitorWeightOutlined';
import { Alert, Box, TextField, Typography } from '@mui/material';
import { ModalConfirmacion } from '../../../components/common/ModalConfirmacion.jsx';
import { hoyEcuador } from '../../../utils/fechaLocal.js';
import { entrenamientoServicio } from '../services/entrenamientoServicio.js';
import { mensajeDeError } from '../utils/mensajeDeError.js';
import { calcularRm, kilos } from '../utils/rm.js';

/** RM inicial a ojo o prueba de fin de mes, con todos los ejercicios marcados a la vez. */
export function TomarRm({ deportista, tipo, ejercicios, onCerrar, onGuardado }) {
  const inicial = tipo === 'INICIAL';
  const [fecha, setFecha] = useState(hoyEcuador());
  const [filas, setFilas] = useState({});
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const cambiar = (id, campo, valor) => setFilas((f) => ({ ...f, [id]: { ...f[id], [campo]: valor } }));
  const marcas = ejercicios.filter((e) => Number(filas[e.ejercicio_id]?.peso) > 0)
    .map((e) => ({ ejercicio_id: e.ejercicio_id, peso: Number(filas[e.ejercicio_id].peso), ...(inicial ? {} : { repeticiones: Number(filas[e.ejercicio_id].repeticiones) || 1 }) }));

  const guardar = async () => {
    setOcupado(true);
    setError('');
    try {
      const r = await entrenamientoServicio.guardarMarcasRm(deportista.id, { tipo, fecha_registro: fecha, marcas });
      onGuardado(r);
    } catch (e) { setError(mensajeDeError(e, 'No se pudo guardar el RM.')); setOcupado(false); }
  };

  const ayuda = (e) => {
    const fila = filas[e.ejercicio_id] || {};
    const reps = Number(fila.repeticiones) || 1;
    const rm = calcularRm({ tipo_registro: inicial || reps === 1 ? 'DIRECTO' : 'ESTIMADO', peso: fila.peso, repeticiones: reps });
    if (rm == null) return e.actual != null ? `Actual: ${kilos(e.actual)}` : 'Sin RM todavía';
    const cambio = e.actual != null ? rm - e.actual : null;
    return `RM ${kilos(rm)}${cambio == null ? '' : ` · ${cambio > 0 ? '+' : ''}${kilos(cambio)}`}`;
  };

  return (
    <ModalConfirmacion open icono={<MonitorWeightOutlinedIcon />} cargando={ocupado} titulo={inicial ? 'RM inicial a ojo' : 'Prueba de RM'}
      descripcion={inicial ? 'Pon el máximo que calculas para cada ejercicio. Las cargas en % se calculan desde aquí hasta la prueba.' : 'Escribe el peso levantado y las repeticiones. Deja vacío lo que no se probó.'}
      textoConfirmar="Sí, guardar" confirmarDeshabilitado={!marcas.length || !fecha} onClose={onCerrar} onConfirmar={guardar}>
      {error ? <Alert severity="error">{error}</Alert> : null}
      <TextField size="small" type="date" label="Fecha" value={fecha} onChange={(e) => setFecha(e.target.value)} slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: hoyEcuador() } }} />
      {ejercicios.map((e) => <Box key={e.ejercicio_id} sx={{ display: 'grid', gridTemplateColumns: inicial ? '1fr 110px' : '1fr 95px 85px', gap: 1, alignItems: 'center' }}>
        <Box><Typography variant="body2" fontWeight={700}>{e.nombre}</Typography><Typography variant="caption" color="text.secondary">{ayuda(e)}</Typography></Box>
        <TextField size="small" type="number" label="Kg" value={filas[e.ejercicio_id]?.peso || ''} onChange={(ev) => cambiar(e.ejercicio_id, 'peso', ev.target.value)} slotProps={{ htmlInput: { min: 0, max: 1000, step: 0.5, 'aria-label': `Kilos de ${e.nombre}` } }} />
        {inicial ? null : <TextField size="small" type="number" label="Reps" placeholder="1" value={filas[e.ejercicio_id]?.repeticiones || ''} onChange={(ev) => cambiar(e.ejercicio_id, 'repeticiones', ev.target.value)}
          slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: 1, max: 10, 'aria-label': `Repeticiones de ${e.nombre}` } }} />}
      </Box>)}
    </ModalConfirmacion>
  );
}
