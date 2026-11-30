import { useEffect, useMemo, useState } from 'react';
import EventAvailableOutlinedIcon from '@mui/icons-material/EventAvailableOutlined';
import { Alert, Autocomplete, Box, MenuItem, Paper, TextField, Typography } from '@mui/material';
import { AccionesFormulario } from '../../../components/common/AccionesFormulario.jsx';
import { BotonVolver } from '../../../components/common/BotonVolver.jsx';
import { PageHeader } from '../../../components/common/PageHeader.jsx';
import { formStyles } from '../../../styles/formStyles.js';
import { hoyEcuador } from '../../../utils/fechaLocal.js';
import { gimnasioServicio } from '../services/gimnasioServicio.js';

const h = (v) => String(v || '').slice(0, 5);
const ddmm = (v) => (v ? `${String(v).slice(8, 10)}/${String(v).slice(5, 7)}` : '');

const mensajeError = (error, porDefecto) => {
  const data = error?.response?.data || {};
  const primero = data.errors ? Object.values(data.errors).flat()[0] : null;
  return primero || data.mensaje || data.message || porDefecto;
};

/**
 * Recepción registra una reserva: cliente, fecha y turno (horario de clase).
 * El servidor aplica las mismas reglas que la app: días por semana, cupo y
 * cruce. Si algo se excede, solo un administrador puede guardarla con motivo.
 */
export function FormularioReservaRecepcion({ onVolver, onGuardado }) {
  const [cliente, setCliente] = useState(null);
  const [texto, setTexto] = useState('');
  const [clientes, setClientes] = useState([]);
  const [buscando, setBuscando] = useState(false);
  const [fecha, setFecha] = useState(hoyEcuador());
  const [sedes, setSedes] = useState([]);
  const [sedeId, setSedeId] = useState('');
  const [turnos, setTurnos] = useState([]);
  const [turnoId, setTurnoId] = useState('');
  const [semana, setSemana] = useState(null);
  const [motivo, setMotivo] = useState('');
  const [motivoRequerido, setMotivoRequerido] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    gimnasioServicio.obtenerEstructuraOperativa()
      .then((r) => {
        const lista = (r.datos || r || {}).sedes || [];
        setSedes(lista);
        if (lista.length === 1) setSedeId(String(lista[0].id_sede || lista[0].id));
      })
      .catch(() => setSedes([]));
  }, []);

  // Búsqueda de clientes por nombre, cédula o código.
  useEffect(() => {
    const consulta = texto.trim();
    if (consulta.length < 2) { setClientes([]); return undefined; }
    let activo = true;
    setBuscando(true);
    const t = setTimeout(() => {
      gimnasioServicio.obtenerDeportistas({ busqueda: consulta, per_page: 10, page: 1 })
        .then((r) => { if (activo) setClientes(r.datos || []); })
        .catch(() => { if (activo) setClientes([]); })
        .finally(() => { if (activo) setBuscando(false); });
    }, 300);
    return () => { activo = false; clearTimeout(t); };
  }, [texto]);

  // La sede del cliente se propone por defecto.
  useEffect(() => {
    if (cliente?.sede_principal_id) setSedeId(String(cliente.sede_principal_id));
  }, [cliente]);

  useEffect(() => {
    setTurnoId('');
    if (!fecha || !sedeId) { setTurnos([]); return undefined; }
    let activo = true;
    gimnasioServicio.obtenerTurnosReservaRecepcion({ fecha, sede_id: sedeId })
      .then((r) => { if (activo) setTurnos(r.datos || []); })
      .catch(() => { if (activo) setTurnos([]); });
    return () => { activo = false; };
  }, [fecha, sedeId]);

  useEffect(() => {
    setMotivoRequerido('');
    if (!cliente?.id || !fecha) { setSemana(null); return undefined; }
    let activo = true;
    gimnasioServicio.obtenerResumenSemanaReserva({ cliente_id: cliente.id, fecha, sede_id: sedeId || undefined })
      .then((r) => { if (activo) setSemana(r.datos || null); })
      .catch(() => { if (activo) setSemana(null); });
    return () => { activo = false; };
  }, [cliente, fecha, sedeId]);

  const turno = useMemo(() => turnos.find((t) => String(t.id) === String(turnoId)) || null, [turnos, turnoId]);

  const textoSemana = () => {
    if (!semana) return null;
    if (!semana.membresia) return { tipo: 'warning', texto: 'El cliente no tiene una membresía activa para esa fecha.' };
    const { membresia, resumen, excede } = semana;
    const plan = [membresia.nombre, membresia.modalidad].filter(Boolean).join(' · ');
    const rango = `semana del ${ddmm(resumen.semana_inicio)} al ${ddmm(resumen.semana_fin)}`;
    if (resumen.ilimitado) return { tipo: 'info', texto: `${plan}: sin límite de días (${rango}).` };
    return {
      tipo: excede ? 'warning' : 'info',
      texto: `${plan}: ${resumen.dias_usados} de ${resumen.limite} días usados en la ${rango}. Le quedan ${resumen.restantes}.`
        + (excede ? ' Esta reserva supera su límite: solo un administrador puede registrarla, con motivo.' : ''),
    };
  };
  const aviso = textoSemana();

  const guardar = async () => {
    setError('');
    if (!cliente || !fecha || !turno) {
      setError('Elija el cliente, la fecha y el turno.');
      return;
    }
    setGuardando(true);
    try {
      await gimnasioServicio.crearReservaDia({
        cliente_id: Number(cliente.id),
        servicio_id: Number(turno.servicio_id),
        horario_id: Number(turno.id),
        sede_id: Number(turno.sede_id),
        fecha,
        hora_inicio: h(turno.hora_inicio),
        hora_fin: h(turno.hora_fin),
        estado: 'RESERVADA',
        observaciones: 'Reserva registrada en recepción.',
        motivo_excepcion: motivo.trim() || null,
      });
      onGuardado(`Reserva registrada: ${cliente.name || cliente.usuario_nombre} · ${ddmm(fecha)} ${h(turno.hora_inicio)} ${turno.servicio_nombre}`, fecha);
    } catch (e) {
      const errorMotivo = e?.response?.data?.errors?.motivo_excepcion?.[0];
      if (errorMotivo) {
        setMotivoRequerido(errorMotivo);
        setError('Escriba el motivo de la excepción y vuelva a guardar.');
      } else {
        setError(mensajeError(e, 'No se pudo registrar la reserva.'));
      }
    } finally {
      setGuardando(false);
    }
  };

  const grid = { display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 1.5 };

  return (
    <Box className="page-wrapper">
      <PageHeader
        titulo="Nueva reserva"
        descripcion="Registre la reserva de un cliente en un turno. Se aplican las mismas reglas que en la app."
        icono={<EventAvailableOutlinedIcon />}
        acciones={<BotonVolver onClick={onVolver} />}
      />
      <Paper className="page-content-container" elevation={0} sx={{ mt: 2 }}>
        <Box sx={formStyles.seccion}>
          <Typography sx={formStyles.modalSeccionTitulo}>Datos de la reserva</Typography>
          <Box sx={grid}>
            <Autocomplete
              sx={{ gridColumn: { xs: 'auto', md: 'span 2' } }}
              options={clientes}
              value={cliente}
              onChange={(_e, v) => setCliente(v)}
              inputValue={texto}
              onInputChange={(_e, v) => setTexto(v)}
              filterOptions={(x) => x}
              isOptionEqualToValue={(a, b) => a.id === b.id}
              getOptionLabel={(o) => `${o.name || o.usuario_nombre || 'Cliente'} · ${o.cedula || o.codigo_deportista || ''}`}
              noOptionsText={texto.trim().length < 2 ? 'Escriba al menos 2 letras del nombre o la cédula' : 'Sin resultados'}
              loading={buscando}
              loadingText="Buscando…"
              renderInput={(params) => (
                <TextField {...params} label="Cliente" required size="small" helperText="Busque por nombre, cédula o código" />
              )}
            />
            <TextField label="Fecha" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} required size="small" slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: hoyEcuador() } }} />
            <TextField select label="Sede" value={sedeId} onChange={(e) => setSedeId(e.target.value)} required size="small">
              {sedes.map((s) => <MenuItem key={s.id_sede || s.id} value={String(s.id_sede || s.id)}>{s.sede || s.nombre}</MenuItem>)}
            </TextField>
            <TextField
              select
              label="Turno"
              value={turnoId}
              onChange={(e) => setTurnoId(e.target.value)}
              required
              size="small"
              sx={{ gridColumn: { xs: 'auto', md: 'span 2' } }}
              helperText={sedeId && fecha && !turnos.length ? 'No hay horarios de clases ese día en esta sede (Servicios y Agenda → Horarios de clases).' : ' '}
            >
              {turnos.map((t) => (
                <MenuItem key={t.id} value={String(t.id)} disabled={t.disponibles <= 0 && !motivoRequerido}>
                  {`${h(t.hora_inicio)}–${h(t.hora_fin)} · ${t.servicio_nombre}${t.entrenador_nombre ? ` · ${t.entrenador_nombre}` : ''} · ${t.disponibles > 0 ? `${t.disponibles} cupos` : 'lleno'}`}
                </MenuItem>
              ))}
            </TextField>
            {aviso ? <Alert severity={aviso.tipo} sx={{ gridColumn: { xs: 'auto', md: 'span 3' } }}>{aviso.texto}</Alert> : null}
            {motivoRequerido ? (
              <TextField
                label="Motivo de la excepción"
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                required
                size="small"
                multiline
                minRows={2}
                error={!motivo.trim()}
                helperText={motivoRequerido}
                sx={{ gridColumn: { xs: 'auto', md: 'span 3' } }}
              />
            ) : null}
            {error ? <Alert severity="error" sx={{ gridColumn: { xs: 'auto', md: 'span 3' } }}>{error}</Alert> : null}
          </Box>
        </Box>
        <AccionesFormulario onGuardar={guardar} onCancelar={onVolver} guardando={guardando} />
      </Paper>
    </Box>
  );
}
