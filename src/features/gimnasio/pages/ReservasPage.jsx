import { useEffect, useState } from 'react';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import EventNoteOutlinedIcon from '@mui/icons-material/EventNoteOutlined';
import HowToRegOutlinedIcon from '@mui/icons-material/HowToRegOutlined';
import { Box, Button, IconButton, Paper, Stack, TableBody, TableCell, TableHead, TableRow, TextField, Tooltip, Typography } from '@mui/material';
import { PageHeader } from '../../../components/common/PageHeader.jsx';
import { NotificacionSnackbar } from '../../../components/common/NotificacionSnackbar.jsx';
import { StatusChip } from '../../../components/common/StatusChip.jsx';
import { FilterHeaderCell } from '../../../components/tables/FilterHeaderCell.jsx';
import { GestionToolbar } from '../../../components/tables/GestionToolbar.jsx';
import { TablaEstadoFila } from '../../../components/tables/TablaEstadoFila.jsx';
import { TablaGestion } from '../../../components/tables/TablaGestion.jsx';
import { dbanuStyles } from '../../../styles/dbanuStyles.js';
import { hoyEcuador } from '../../../utils/fechaLocal.js';
import { gimnasioServicio } from '../services/gimnasioServicio.js';
import { FormularioReservaRecepcion } from '../components/FormularioReservaRecepcion.jsx';

const f = (v) => String(v || '').slice(0, 10);
const h = (v) => String(v || '').slice(0, 5);
const ddmm = (v) => (v ? `${String(v).slice(8, 10)}/${String(v).slice(5, 7)}` : '');
const opciones = (valores = []) => valores.map((v) => ({ value: String(v), label: String(v) }));

const ESTADOS = [
  { value: 'RESERVADA', label: 'Reservada' },
  { value: 'ASISTIO', label: 'Asistió' },
  { value: 'NO_ASISTIO', label: 'No asistió' },
  { value: 'CANCELADA', label: 'Cancelada' },
];
const nombreEstado = { RESERVADA: 'Reservada', CONFIRMADA: 'Reservada', ASISTIO: 'Asistió', NO_ASISTIO: 'No asistió', CANCELADA: 'Cancelada' };
const PUEDE_LLEGAR = ['RESERVADA', 'CONFIRMADA', 'NO_ASISTIO'];

const mensajeError = (error, porDefecto) => {
  const data = error?.response?.data || {};
  const primero = data.errors ? Object.values(data.errors).flat()[0] : null;
  return primero || data.mensaje || data.message || porDefecto;
};

function TextoSemana({ semana }) {
  if (!semana) return null;
  if (semana.ilimitado) {
    return <Typography variant="caption" color="text.secondary">Sin límite de días</Typography>;
  }
  const lleno = semana.restantes === 0;
  return (
    <Tooltip title={`Semana del ${ddmm(semana.semana_inicio)} al ${ddmm(semana.semana_fin)}${semana.fechas_usadas?.length ? ` · días: ${semana.fechas_usadas.map(ddmm).join(', ')}` : ''}`}>
      <Typography variant="caption" sx={{ color: lleno ? 'warning.main' : 'text.secondary', fontWeight: lleno ? 700 : 400 }}>
        {semana.dias_usados} de {semana.limite} días · {lleno ? 'semana completa' : `le quedan ${semana.restantes}`}
      </Typography>
    </Tooltip>
  );
}

export function ReservasPage() {
  const hoy = hoyEcuador();
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({});
  const [cargando, setCargando] = useState(true);
  const [filtros, setFiltros] = useState({ busqueda: '', fecha: hoy, page: 1, per_page: 5 });
  const [marcando, setMarcando] = useState(null);
  const [notificacion, setNotificacion] = useState({ mensaje: '', tipo: 'info' });
  const [vista, setVista] = useState('lista');

  const cargar = async (p = filtros) => {
    setCargando(true);
    try {
      const r = await gimnasioServicio.obtenerReservasAgenda(p);
      setItems(r.datos || []);
      setMeta(r.meta || {});
    } catch (error) {
      setNotificacion({ mensaje: mensajeError(error, 'No se pudieron cargar las reservas'), tipo: 'error' });
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargar(); }, []);

  const aplicar = (cambios) => {
    const n = { ...filtros, ...cambios, page: 1 };
    setFiltros(n);
    cargar(n);
  };

  const marcarLlegada = async (reserva) => {
    setMarcando(reserva.id);
    try {
      await gimnasioServicio.marcarLlegadaReserva(reserva.id);
      setNotificacion({ mensaje: `Llegada registrada: ${reserva.cliente_nombre} quedó como Asistió`, tipo: 'success' });
      cargar();
    } catch (error) {
      setNotificacion({ mensaje: mensajeError(error, 'No se pudo registrar la llegada'), tipo: 'error' });
    } finally {
      setMarcando(null);
    }
  };

  const filtroColumna = (clave, etiqueta, opts) => (
    <FilterHeaderCell value={filtros[clave] || []} onChange={(v) => aplicar({ [clave]: v })} options={opts} multiple>
      {etiqueta}
    </FilterHeaderCell>
  );
  const op = meta.opciones_filtro || {};

  if (vista === 'formulario') {
    return (
      <>
        <FormularioReservaRecepcion
          onVolver={() => setVista('lista')}
          onGuardado={(mensaje, fechaReserva) => {
            // La lista se abre en el día de la reserva para verla enseguida.
            const n = { ...filtros, fecha: fechaReserva || filtros.fecha, page: 1 };
            setFiltros(n);
            setVista('lista');
            setNotificacion({ mensaje, tipo: 'success' });
            cargar(n);
          }}
        />
        <NotificacionSnackbar mensaje={notificacion.mensaje} tipo={notificacion.tipo} onClose={() => setNotificacion({ ...notificacion, mensaje: '' })} />
      </>
    );
  }

  return (
    <Box className="page-wrapper">
      <PageHeader
        titulo="Reservas"
        descripcion="Reservas de la agenda. Marque “Llegó” cuando el cliente entra; si no llega, a los 30 minutos del inicio queda como No asistió."
        icono={<EventNoteOutlinedIcon />}
      />
      <Paper className="page-content-container" elevation={0}>
        <GestionToolbar
          total={meta.total || 0}
          busqueda={filtros.busqueda}
          onBusqueda={(busqueda) => aplicar({ busqueda })}
          acciones={(
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <TextField
                label="Día"
                type="date"
                size="small"
                value={filtros.fecha || ''}
                onChange={(e) => aplicar({ fecha: e.target.value })}
                slotProps={{ inputLabel: { shrink: true } }}
                sx={{ width: 170 }}
              />
              <Button variant={filtros.fecha === hoy ? 'contained' : 'outlined'} size="small" onClick={() => aplicar({ fecha: hoy })}>Hoy</Button>
              <Button variant={!filtros.fecha ? 'contained' : 'outlined'} size="small" onClick={() => aplicar({ fecha: '' })}>Todas</Button>
              <Button startIcon={<AddOutlinedIcon />} onClick={() => setVista('formulario')}>Añadir</Button>
            </Stack>
          )}
        />
        <TablaGestion
          total={meta.total || 0}
          filtrados={meta.total || 0}
          page={meta.pagina_actual || 1}
          rowsPerPage={meta.por_pagina || 5}
          cargando={cargando}
          onPageChange={(page) => { const n = { ...filtros, page }; setFiltros(n); cargar(n); }}
          onRowsPerPageChange={(per_page) => { const n = { ...filtros, per_page, page: 1 }; setFiltros(n); cargar(n); }}
        >
          <TableHead>
            <TableRow>
              {filtroColumna('cliente', 'Cliente', opciones(op.cliente))}
              {filtroColumna('servicio', 'Servicio', opciones(op.servicio))}
              {filtroColumna('entrenador', 'Entrenador', opciones(op.entrenador))}
              {filtroColumna('sede', 'Sede', opciones(op.sede))}
              <TableCell>Fecha / horario</TableCell>
              {filtroColumna('estado', 'Estado', ESTADOS)}
              <TableCell align="right">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((x) => {
              const puedeLlegar = PUEDE_LLEGAR.includes(x.estado) && f(x.fecha) === hoy;
              return (
                <TableRow key={x.id} hover>
                  <TableCell>
                    <Typography variant="body2" fontWeight={700}>{x.cliente_nombre}</Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{x.codigo_deportista}</Typography>
                    <TextoSemana semana={x.semana} />
                  </TableCell>
                  <TableCell>{x.servicio_nombre}</TableCell>
                  <TableCell>{x.entrenador_nombre || 'Sin entrenador'}</TableCell>
                  <TableCell>{x.sede_nombre || '—'}</TableCell>
                  <TableCell>
                    <Typography variant="body2">{f(x.fecha)}</Typography>
                    <Typography variant="caption" color="text.secondary">{h(x.hora_inicio)} - {h(x.hora_fin)}</Typography>
                  </TableCell>
                  <TableCell>
                    <StatusChip estado={String(x.estado || '').toLowerCase()} label={nombreEstado[x.estado] || x.estado} />
                    {x.estado === 'ASISTIO' && x.asistio_at ? (
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>Llegó {String(x.asistio_at).slice(11, 16)}</Typography>
                    ) : null}
                    {x.estado === 'CANCELADA' && x.cancelacion_tardia ? (
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>Tarde: cuenta como día usado</Typography>
                    ) : null}
                    {x.motivo_excepcion ? (
                      <Tooltip title={x.motivo_excepcion}>
                        <Typography variant="caption" color="warning.main" sx={{ display: 'block' }}>Excepción</Typography>
                      </Tooltip>
                    ) : null}
                  </TableCell>
                  <TableCell align="right">
                    {puedeLlegar ? (
                      <Tooltip title="Llegó: marcar asistencia">
                        <span>
                          <IconButton sx={dbanuStyles.actionView} disabled={marcando === x.id} onClick={() => marcarLlegada(x)}>
                            <HowToRegOutlinedIcon sx={{ fontSize: 17 }} />
                          </IconButton>
                        </span>
                      </Tooltip>
                    ) : null}
                  </TableCell>
                </TableRow>
              );
            })}
            {!items.length ? <TablaEstadoFila colSpan={7} cargando={cargando} texto={filtros.fecha ? 'No hay reservas para ese día.' : 'No existen reservas registradas.'} /> : null}
          </TableBody>
        </TablaGestion>
      </Paper>
      <NotificacionSnackbar mensaje={notificacion.mensaje} tipo={notificacion.tipo} onClose={() => setNotificacion({ ...notificacion, mensaje: '' })} />
    </Box>
  );
}
