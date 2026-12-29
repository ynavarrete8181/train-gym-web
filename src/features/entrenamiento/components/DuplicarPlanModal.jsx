import { useState } from 'react';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import { Alert, Autocomplete, MenuItem, TextField } from '@mui/material';
import { ModalConfirmacion } from '../../../components/common/ModalConfirmacion.jsx';
import { entrenamientoServicio } from '../services/entrenamientoServicio.js';
import { mensajeDeError } from '../utils/mensajeDeError.js';
import { proximoLunes } from '../utils/semanas.js';

const AYUDA = {
  PIZARRA: 'Para todos. Nadie la ve hasta que la elijas en Sesiones → Elegir rutinas.',
  MEMBRESIA: 'Queda en borrador. Al activarla la ven quienes tienen esa membresía.',
  PERSONAL: 'Solo la ve esa persona en su app. Manda sobre el plan que tenga desde la fecha de inicio.',
  PRETEMPORADA: 'Solo la ve esa persona. Al terminar vuelve sola a su plan anterior.',
};

/**
 * Duplica una rutina modelo, un plan personalizado o una pretemporada. La copia es
 * independiente de la original. `clienteFijo`: deportista propuesto (el de la ficha abierta).
 */
export function DuplicarPlanModal({ origen, catalogos, clienteFijo = null, onCerrar, onDuplicada }) {
  const clientes = catalogos.clientes || [];
  const [form, setForm] = useState(() => ({
    destino: origen.es_modelo ? 'PIZARRA' : 'PERSONAL', nombre: `${origen.nombre.replace(/( \(copia\))+$/, '')} (copia)`.slice(0, 150),
    fecha_inicio: proximoLunes(), cliente: clientes.find((c) => c.id === clienteFijo?.id) || null, entrenador_id: '',
  }));
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const paraUno = form.destino === 'PERSONAL' || form.destino === 'PRETEMPORADA';
  const otraPersona = !origen.es_modelo && (!paraUno || (form.cliente && form.cliente.id !== origen.cliente_id));

  const duplicar = async () => {
    setOcupado(true);
    setError('');
    try {
      const r = await entrenamientoServicio.duplicarPlan(origen.id, {
        destino: form.destino, nombre: form.nombre.trim(), fecha_inicio: form.fecha_inicio,
        ...(paraUno ? { cliente_id: form.cliente.id } : {}), ...(form.destino === 'PERSONAL' && form.entrenador_id ? { entrenador_id: form.entrenador_id } : {}),
      });
      await onDuplicada(r.datos);
    } catch (e) { setError(mensajeDeError(e, 'No se pudo duplicar la rutina.')); setOcupado(false); }
  };

  return (
    <ModalConfirmacion open icono={<ContentCopyOutlinedIcon />} cargando={ocupado} titulo="Duplicar rutina" textoConfirmar="Sí, duplicar"
      descripcion={`Copia «${origen.nombre}» completa: semanas, días, series y transferencias. Cambiar la copia no toca la original.`}
      confirmarDeshabilitado={!form.nombre.trim() || !form.fecha_inicio || (paraUno && !form.cliente)} onClose={onCerrar} onConfirmar={duplicar}>
      {error ? <Alert severity="error">{error}</Alert> : null}
      <TextField select size="small" label="La copia es" value={form.destino} onChange={(e) => setForm({ ...form, destino: e.target.value })} helperText={AYUDA[form.destino]}>
        <MenuItem value="PIZARRA">Para la pizarra</MenuItem>
        {origen.membresia_plan_id ? <MenuItem value="MEMBRESIA">Para la membresía {origen.membresia_plan_nombre}</MenuItem> : null}
        <MenuItem value="PERSONAL">Personalizada para un deportista</MenuItem>
        <MenuItem value="PRETEMPORADA">Pretemporada de un deportista</MenuItem>
      </TextField>
      {paraUno ? <Autocomplete size="small" options={clientes} value={form.cliente} getOptionLabel={(c) => `${c.nombre}${c.codigo_deportista ? ` · ${c.codigo_deportista}` : ''}`}
        isOptionEqualToValue={(a, b) => a.id === b.id} onChange={(_, cliente) => setForm({ ...form, cliente })} renderInput={(p) => <TextField {...p} label="Deportista" />} /> : null}
      <TextField size="small" label="Nombre" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} slotProps={{ htmlInput: { maxLength: 150 } }} />
      <TextField size="small" type="date" label="Empieza el" value={form.fecha_inicio} onChange={(e) => setForm({ ...form, fecha_inicio: e.target.value })} slotProps={{ inputLabel: { shrink: true } }} />
      {form.destino === 'PERSONAL' ? <TextField select size="small" label="Entrenador" value={form.entrenador_id} onChange={(e) => setForm({ ...form, entrenador_id: e.target.value })}>
        <MenuItem value="">Sin asignar</MenuItem>
        {(catalogos.entrenadores || []).map((e) => <MenuItem key={e.id} value={e.id}>{e.nombre}</MenuItem>)}
      </TextField> : null}
      {otraPersona ? <Alert severity="info">Viene de un plan personal: el objetivo y las observaciones no se copian. Revisa las notas de los ejercicios y el nombre.</Alert> : null}
    </ModalConfirmacion>
  );
}
