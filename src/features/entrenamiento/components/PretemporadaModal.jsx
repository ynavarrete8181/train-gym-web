import { useState } from 'react';
import EventRepeatOutlinedIcon from '@mui/icons-material/EventRepeatOutlined';
import { Alert, MenuItem, TextField } from '@mui/material';
import { ModalConfirmacion } from '../../../components/common/ModalConfirmacion.jsx';
import { hoyEcuador } from '../../../utils/fechaLocal.js';
import { entrenamientoServicio } from '../services/entrenamientoServicio.js';
import { mensajeDeError } from '../utils/mensajeDeError.js';

const VACIA = 'VACIA';
const sumarDias = (fecha, dias) => {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
};
/** Lunes de esta semana si es hoy; si no, el siguiente: las semanas de la rutina van de lunes a domingo. */
const proximoLunes = () => {
  const hoy = hoyEcuador();
  return sumarDias(hoy, (8 - new Date(`${hoy}T12:00:00Z`).getUTCDay()) % 7);
};

/** Aparta al deportista del plan general por unas fechas (4 semanas si no se cambian). */
export function PretemporadaModal({ deportista, modelos, sistemas, onCerrar, onCreada }) {
  const [form, setForm] = useState(() => {
    const inicio = proximoLunes();
    return { modelo_id: '', sistema: deportista.sistema || '', fecha_inicio: inicio, fecha_fin: sumarDias(inicio, 27) };
  });
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const vacia = form.modelo_id === VACIA;
  const listo = form.fecha_inicio && form.fecha_fin >= form.fecha_inicio && form.modelo_id && (!vacia || form.sistema);

  const cambiarInicio = (fecha) => setForm({ ...form, fecha_inicio: fecha, fecha_fin: fecha ? sumarDias(fecha, 27) : form.fecha_fin });

  const crear = async () => {
    setOcupado(true);
    setError('');
    try {
      const r = await entrenamientoServicio.crearPretemporada(deportista.id, {
        fecha_inicio: form.fecha_inicio, fecha_fin: form.fecha_fin, ...(vacia ? { sistema: form.sistema } : { modelo_id: form.modelo_id }),
      });
      await onCreada(r);
    } catch (e) { setError(mensajeDeError(e, 'No se pudo crear la pretemporada.')); setOcupado(false); }
  };

  return (
    <ModalConfirmacion open icono={<EventRepeatOutlinedIcon />} cargando={ocupado} titulo="Pretemporada"
      descripcion="Mientras dura, manda sobre su plan actual, que no se borra. Al terminar vuelve solo a él o a la rutina de su membresía."
      textoConfirmar="Sí, crear" confirmarDeshabilitado={!listo} onClose={onCerrar} onConfirmar={crear}>
      {error ? <Alert severity="error">{error}</Alert> : null}
      <TextField select size="small" label="Rutina" value={form.modelo_id} onChange={(e) => setForm({ ...form, modelo_id: e.target.value })}>
        <MenuItem value={VACIA}>Armarla desde cero</MenuItem>
        {modelos.map((m) => <MenuItem key={m.id} value={m.id}>{m.nombre}{m.sistema ? ` · ${m.sistema}` : ''}</MenuItem>)}
      </TextField>
      {vacia ? <TextField select size="small" label="Sistema" value={form.sistema} onChange={(e) => setForm({ ...form, sistema: e.target.value })}>
        {sistemas.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
      </TextField> : null}
      <TextField size="small" type="date" label="Empieza el" value={form.fecha_inicio} onChange={(e) => cambiarInicio(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} helperText="Mejor un lunes: cada semana de la rutina se cuenta desde este día." />
      <TextField size="small" type="date" label="Termina el" value={form.fecha_fin} onChange={(e) => setForm({ ...form, fecha_fin: e.target.value })} slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: form.fecha_inicio } }} />
    </ModalConfirmacion>
  );
}
