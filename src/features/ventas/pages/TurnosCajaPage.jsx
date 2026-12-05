import { useEffect, useMemo, useState } from 'react';
import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined';
import LockOpenOutlinedIcon from '@mui/icons-material/LockOpenOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import PointOfSaleOutlinedIcon from '@mui/icons-material/PointOfSaleOutlined';
import { Box, Button, ListItemIcon, MenuItem, Paper, TableBody, TableCell, TableHead, TableRow, TextField, Tooltip, Typography } from '@mui/material';
import { AccionesFormulario } from '../../../components/common/AccionesFormulario.jsx';
import { BotonVolver } from '../../../components/common/BotonVolver.jsx';
import { NotificacionSnackbar } from '../../../components/common/NotificacionSnackbar.jsx';
import { PageHeader } from '../../../components/common/PageHeader.jsx';
import { StatusChip } from '../../../components/common/StatusChip.jsx';
import { FilterHeaderCell } from '../../../components/tables/FilterHeaderCell.jsx';
import { GestionToolbar } from '../../../components/tables/GestionToolbar.jsx';
import { TablaEstadoFila } from '../../../components/tables/TablaEstadoFila.jsx';
import { TablaGestion } from '../../../components/tables/TablaGestion.jsx';
import { dbanuStyles } from '../../../styles/dbanuStyles.js';
import { formStyles } from '../../../styles/formStyles.js';
import { ventaServicio } from '../services/ventaServicio.js';

const dinero = (valor) => `$${Number(valor || 0).toFixed(2)}`;
const fechaHora = (valor) => valor ? new Date(valor).toLocaleString('es-EC') : '—';
const opciones = (valores = []) => valores.map((valor) => ({ value: String(valor), label: String(valor) }));

const ResumenCobrosTurno = ({ turno }) => {
  const items = [
    ['Efectivo', turno?.efectivo_cobrado],
    ['Transferencia', turno?.transferencia_cobrada],
    ['Tarjeta', turno?.tarjeta_cobrada],
    ['Depósito', turno?.deposito_cobrado],
    ['Otros', turno?.otros_cobrado],
    ['Total cobrado', turno?.total_cobrado],
  ];

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(6, 1fr)' }, gap: 1, mb: 2 }}>
      {items.map(([label, value]) => (
        <Box key={label} sx={{ p: 1.15, border: '1px solid #e2e8f0', borderRadius: 1.5, bgcolor: '#fff' }}>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.2 }}>{label}</Typography>
          <Typography variant="subtitle2" fontWeight={700}>{dinero(value)}</Typography>
        </Box>
      ))}
    </Box>
  );
};

// El motivo real del backend: una regla (422) trae sus errores por campo; si no, su mensaje.
const mensajeError = (error, generico) => {
  const datos = error?.response?.data || {};
  const errores = datos.errors || datos.errores;
  return (errores ? Object.values(errores).flat().find(Boolean) : null) || datos.mensaje || datos.message || generico;
};

export function TurnosCajaPage() {
  const [vista, setVista] = useState('lista');
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({});
  const [catalogos, setCatalogos] = useState({});
  const [filtros, setFiltros] = useState({ busqueda: '', page: 1, per_page: 5 });
  const [filtrosColumna, setFiltrosColumna] = useState({});
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [notificacion, setNotificacion] = useState({ mensaje: '', tipo: 'info' });
  const [formApertura, setFormApertura] = useState({ sede_id: '', caja_id: '', saldo_inicial: 0, observaciones: '' });
  const sedesApertura = catalogos.sedes || [];
  const sedeApertura = sedesApertura.length === 1
    ? String(sedesApertura[0].id)
    : String(formApertura.sede_id || '');
  const cajasApertura = (catalogos.cajas || []).filter(
    (caja) => String(caja.sede_id) === sedeApertura
  );
  const [turnoCerrar, setTurnoCerrar] = useState(null);
  const [formCierre, setFormCierre] = useState({ efectivo_contado: '', observaciones: '' });

  const showNotificacion = (mensaje, tipo = 'info') => setNotificacion({ mensaje, tipo });

  const cargar = async (params = filtros) => {
    setCargando(true);
    try {
      const response = await ventaServicio.obtenerTurnosCaja(params);
      setItems(response.datos || []);
      setMeta(response.meta || {});
      setCatalogos(response.meta?.catalogos || {});
    } catch (error) {
      showNotificacion(error.response?.data?.mensaje || 'Error al cargar los turnos de caja', 'error');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargar(); }, []);

  const buscar = (params) => {
    const nuevos = { ...params, page: 1 };
    setFiltros(nuevos);
    cargar(nuevos);
  };

  const aplicarFiltro = (columna, valor) => {
    const columnas = { ...filtrosColumna, [columna]: valor };
    const nuevos = { ...filtros, ...columnas, [columna]: valor, page: 1 };
    setFiltrosColumna(columnas);
    setFiltros(nuevos);
    cargar(nuevos);
  };

  const abrirFormulario = () => {
    const sedeUnica = (catalogos.sedes || []).length === 1
      ? String(catalogos.sedes[0].id) : '';
    const cajasSede = (catalogos.cajas || []).filter((caja) => String(caja.sede_id) === sedeUnica);
    setFormApertura({
      sede_id: sedeUnica,
      caja_id: cajasSede.length === 1 ? String(cajasSede[0].id) : '',
      saldo_inicial: 0,
      observaciones: '',
      observaciones_auto: true,
    });
    setVista('abrir');
  };

  // Observaciones sugeridas según el flujo: se arman con los datos y el usuario puede editarlas.
  const dineroTexto = (v) => `$${Number(v || 0).toFixed(2)}`;
  const textoApertura = () => {
    const caja = (catalogos.cajas || []).find((c) => String(c.id) === String(formApertura.caja_id));
    const sede = (catalogos.sedes || []).find((x) => String(x.id) === String(sedeApertura));
    return `Apertura de ${caja?.nombre || 'caja'}${sede ? ` en ${sede.nombre}` : ''} con fondo inicial de ${dineroTexto(formApertura.saldo_inicial)}.`;
  };
  const textoCierre = (tipo) => {
    const t = turnoCerrar || {};
    const esperado = Number(t.efectivo_esperado_actual ?? t.efectivo_esperado ?? 0);
    const contado = formCierre.efectivo_contado === '' ? null : Number(formCierre.efectivo_contado);
    const cifras = `efectivo esperado ${dineroTexto(esperado)}${contado === null ? '' : `, contado ${dineroTexto(contado)}, diferencia ${dineroTexto(contado - esperado)}`}`;
    const cobros = `${t.cantidad_cobros || 0} cobro(s) por ${dineroTexto(t.total_cobrado)} (efectivo ${dineroTexto(t.efectivo_cobrado)}, transferencias ${dineroTexto(t.transferencia_cobrada)})`;
    return tipo === 'conciliar'
      ? `Conciliación del cierre automático de ${t.caja_nombre || 'caja'} (${t.sede_nombre || ''}): ${cifras}. ${cobros}.`
      : `Cierre de ${t.caja_nombre || 'caja'} (${t.sede_nombre || ''}): ${cifras}. ${cobros}.`;
  };
  const obsApertura = formApertura.observaciones_auto ? textoApertura() : formApertura.observaciones;
  const obsCierre = (tipo) => (formCierre.observaciones_auto ? textoCierre(tipo) : formCierre.observaciones);

  const abrirTurno = async () => {
    if (!sedeApertura) {
      showNotificacion('Selecciona la sede donde vas a abrir caja.', 'warning');
      return;
    }
    if (formApertura.caja_id && !cajasApertura.some((caja) => String(caja.id) === String(formApertura.caja_id))) {
      showNotificacion('Selecciona una caja de la sede autorizada.', 'warning');
      return;
    }
    if (!formApertura.caja_id) {
      showNotificacion('Selecciona una caja.', 'warning');
      return;
    }
    setGuardando(true);
    try {
      await ventaServicio.abrirTurnoCaja({
        caja_id: Number(formApertura.caja_id),
        saldo_inicial: Number(formApertura.saldo_inicial || 0),
        observaciones: obsApertura || null,
      });
      showNotificacion('Turno de caja abierto correctamente.', 'success');
      setVista('lista');
      cargar();
    } catch (error) {
      showNotificacion(mensajeError(error, 'No se pudo abrir el turno de caja.'), error.response?.status === 422 ? 'warning' : 'error');
    } finally {
      setGuardando(false);
    }
  };

  const prepararCierre = (turno) => {
    setTurnoCerrar(turno);
    setFormCierre({ efectivo_contado: '', observaciones: '', observaciones_auto: true });
    setVista('cerrar');
  };

  const prepararConciliacion = (turno) => {
    setTurnoCerrar(turno);
    setFormCierre({ efectivo_contado: '', observaciones: '', observaciones_auto: true });
    setVista('conciliar');
  };

  const cerrarTurno = async () => {
    if (formCierre.efectivo_contado === '') {
      showNotificacion('Ingresa el efectivo contado.', 'warning');
      return;
    }
    setGuardando(true);
    try {
      await ventaServicio.cerrarTurnoCaja(turnoCerrar.id, {
        efectivo_contado: Number(formCierre.efectivo_contado),
        observaciones: obsCierre('cerrar') || null,
      });
      showNotificacion('Turno de caja cerrado correctamente.', 'success');
      setVista('lista');
      setTurnoCerrar(null);
      cargar();
    } catch (error) {
      showNotificacion(mensajeError(error, 'No se pudo cerrar el turno de caja.'), error.response?.status === 422 ? 'warning' : 'error');
    } finally {
      setGuardando(false);
    }
  };

  const conciliarTurno = async () => {
    if (formCierre.efectivo_contado === '') {
      showNotificacion('Ingresa el efectivo contado para conciliar el arqueo.', 'warning');
      return;
    }
    setGuardando(true);
    try {
      await ventaServicio.conciliarTurnoCaja(turnoCerrar.id, {
        efectivo_contado: Number(formCierre.efectivo_contado),
        observaciones: obsCierre('conciliar') || null,
      });
      showNotificacion('Arqueo de caja conciliado correctamente.', 'success');
      setVista('lista');
      setTurnoCerrar(null);
      cargar();
    } catch (error) {
      showNotificacion(mensajeError(error, 'No se pudo conciliar el arqueo de caja.'), error.response?.status === 422 ? 'warning' : 'error');
    } finally {
      setGuardando(false);
    }
  };

  const columnas = useMemo(() => {
    const filtro = (key, label, opts) => (
      <FilterHeaderCell key={key} value={filtrosColumna[key]} onChange={(v) => aplicarFiltro(key, v)} options={opts}>{label}</FilterHeaderCell>
    );
    return [
      { key: 'caja', header: filtro('caja', 'Caja', opciones(meta.opciones_filtro?.caja)), render: (item) => <Box><Typography variant="body2" fontWeight={600}>{item.caja_nombre}</Typography><Typography variant="caption" color="text.secondary">{item.caja_codigo}</Typography></Box> },
      { key: 'sede', header: filtro('sede', 'Sede', opciones(meta.opciones_filtro?.sede)), render: (item) => item.sede_nombre },
      { key: 'cajero', header: filtro('cajero', 'Cajero', opciones(meta.opciones_filtro?.cajero)), render: (item) => item.cajero_nombre },
      { key: 'apertura', header: <TableCell key="apertura">Apertura</TableCell>, render: (item) => fechaHora(item.fecha_apertura) },
      { key: 'cierre', header: <TableCell key="cierre">Cierre</TableCell>, render: (item) => fechaHora(item.fecha_cierre) },
      { key: 'inicial', header: <TableCell key="inicial">Saldo inicial</TableCell>, render: (item) => dinero(item.saldo_inicial) },
      { key: 'cobrado', header: <TableCell key="cobrado">Total cobrado</TableCell>, render: (item) => dinero(item.total_cobrado) },
      { key: 'efectivo', header: <TableCell key="efectivo">Efectivo</TableCell>, render: (item) => dinero(item.efectivo_cobrado) },
      { key: 'diferencia', header: <TableCell key="diferencia">Diferencia</TableCell>, render: (item) => item.diferencia === null ? '—' : dinero(item.diferencia) },
      { key: 'estado', header: filtro('estado', 'Estado', [{ value: 'ABIERTA', label: 'Abierta' }, { value: 'CERRADA', label: 'Cerrada' }]), render: (item) => <StatusChip estado={item.requiere_arqueo ? 'pendiente' : item.estado === 'ABIERTA' ? 'activo' : 'cerrado'} /> },
    ];
  }, [meta, filtrosColumna]);

  if (vista === 'abrir') {
    return (
      <Box className="page-wrapper">
        <PageHeader titulo="Abrir turno de caja" descripcion="Inicia una sesión operativa para registrar cobros y ventas del turno." icono={<LockOpenOutlinedIcon />} acciones={<BotonVolver onClick={() => setVista('lista')} />} />
        <Paper elevation={0} sx={{ overflow: 'hidden', mt: 2, border: '1px solid #e2e8f0', borderRadius: 2 }}>
          <Box sx={{ bgcolor: '#f6f8fc', px: 2.5, py: 2.5 }}>
            <Box sx={formStyles.seccion}>
              <Typography sx={formStyles.modalSeccionTitulo}>Datos de apertura</Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, gap: 1.5 }}>
                {sedesApertura.length > 1 ? (
                  <TextField select label="Sede *" size="small" value={sedeApertura}
                    onChange={(e) => {
                      const sedeId = e.target.value;
                      const cajas = (catalogos.cajas || []).filter((caja) => String(caja.sede_id) === String(sedeId));
                      setFormApertura((prev) => ({
                        ...prev, sede_id: sedeId,
                        caja_id: cajas.length === 1 ? String(cajas[0].id) : '',
                      }));
                    }}>
                    {sedesApertura.map((sede) => <MenuItem key={sede.id} value={String(sede.id)}>{sede.nombre}</MenuItem>)}
                  </TextField>
                ) : (
                  <TextField label="Sede" size="small" value={sedesApertura[0]?.nombre || 'Sin sede autorizada'}
                    slotProps={{ input: { readOnly: true } }} />
                )}
                <TextField
                  select
                  label="Caja *"
                  disabled={!sedeApertura}
                  value={formApertura.caja_id}
                  onChange={(e) => setFormApertura((a) => ({ ...a, caja_id: e.target.value }))}
                  size="small"
                  SelectProps={{
                    displayEmpty: false,
                    renderValue: (valor) => {
                      const caja = cajasApertura.find((item) => String(item.id) === String(valor));
                      return caja ? `${caja.codigo} - ${caja.nombre}` : '';
                    },
                    MenuProps: {
                      PaperProps: { sx: { borderRadius: 1.5, mt: 0.5, boxShadow: '0 10px 28px rgba(15, 23, 42, 0.12)' } },
                    },
                  }}
                >
                  {cajasApertura.map((caja) => (
                    <MenuItem key={caja.id} value={caja.id} sx={{ gap: 1, py: 1, minHeight: 46, borderRadius: 1, mx: 0.5, my: 0.25 }}>
                      <ListItemIcon sx={{ minWidth: '32px !important', color: 'primary.main' }}>
                        <PointOfSaleOutlinedIcon fontSize="small" />
                      </ListItemIcon>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="body2" sx={{ fontWeight: 650 }}>{caja.nombre}</Typography>
                        <Typography variant="caption" color="text.secondary">{caja.codigo}</Typography>
                      </Box>
                    </MenuItem>
                  ))}
                </TextField>
                <TextField label="Saldo inicial *" type="number" value={formApertura.saldo_inicial} onChange={(e) => setFormApertura((a) => ({ ...a, saldo_inicial: e.target.value }))} size="small" slotProps={{ htmlInput: { min: 0, step: '0.01' } }} />
                <TextField label="Observaciones de apertura" value={obsApertura} helperText="Se arma con los datos; puedes editarla." onChange={(e) => setFormApertura((a) => ({ ...a, observaciones: e.target.value, observaciones_auto: false }))} multiline minRows={2} size="small" sx={{ gridColumn: { xs: 'auto', md: 'span 2' } }} />
              </Box>
            </Box>
          </Box>
          <AccionesFormulario onCancelar={() => setVista('lista')} onGuardar={abrirTurno} guardando={guardando} textoGuardar="Abrir caja" />
        </Paper>
        <NotificacionSnackbar mensaje={notificacion.mensaje} tipo={notificacion.tipo} onClose={() => setNotificacion({ ...notificacion, mensaje: '' })} />
      </Box>
    );
  }

  if (vista === 'cerrar' && turnoCerrar) {
    return (
      <Box className="page-wrapper">
        <PageHeader titulo="Cerrar turno de caja" descripcion="Registra el efectivo contado y confirma el cierre del turno." icono={<LockOutlinedIcon />} acciones={<BotonVolver onClick={() => setVista('lista')} />} />
        <Paper elevation={0} sx={{ overflow: 'hidden', mt: 2, border: '1px solid #e2e8f0', borderRadius: 2 }}>
          <Box sx={{ bgcolor: '#f6f8fc', px: 2.5, py: 2.5 }}>
            <Box sx={formStyles.seccion}>
              <Typography sx={formStyles.modalSeccionTitulo}>Resumen del turno</Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(4, 1fr)' }, gap: 1.5, mb: 2 }}>
                <TextField label="Caja" value={turnoCerrar.caja_nombre || ''} size="small" disabled />
                <TextField label="Sede" value={turnoCerrar.sede_nombre || ''} size="small" disabled />
                <TextField label="Saldo inicial" value={dinero(turnoCerrar.saldo_inicial)} size="small" disabled />
                <TextField label="Cobros realizados" value={turnoCerrar.cantidad_cobros || 0} size="small" disabled />
              </Box>
              <ResumenCobrosTurno turno={turnoCerrar} />
              <Box sx={{ mb: 2, px: 1.5, py: 1.25, borderRadius: 1.5, bgcolor: '#eef4fb', border: '1px solid #d8e4f2' }}>
                <Typography variant="body2" fontWeight={700}>Efectivo esperado en caja: {dinero(turnoCerrar.efectivo_esperado_actual ?? (Number(turnoCerrar.saldo_inicial || 0) + Number(turnoCerrar.efectivo_cobrado || 0)))}</Typography>
                <Typography variant="caption" color="text.secondary">Saldo inicial + cobros en efectivo. Transferencias, tarjetas, depósitos y otros medios no aumentan el efectivo físico de caja.</Typography>
              </Box>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, gap: 1.5 }}>
                <TextField label="Efectivo contado *" type="number" value={formCierre.efectivo_contado} onChange={(e) => setFormCierre((a) => ({ ...a, efectivo_contado: e.target.value }))} size="small" slotProps={{ htmlInput: { min: 0, step: '0.01' } }} />
                <TextField label="Observaciones de cierre" value={obsCierre('cerrar')} multiline minRows={2} helperText="Se arma con los datos; puedes editarla." onChange={(e) => setFormCierre((a) => ({ ...a, observaciones: e.target.value, observaciones_auto: false }))} size="small" />
              </Box>
            </Box>
          </Box>
          <AccionesFormulario onCancelar={() => setVista('lista')} onGuardar={cerrarTurno} guardando={guardando} textoGuardar="Cerrar turno" />
        </Paper>
        <NotificacionSnackbar mensaje={notificacion.mensaje} tipo={notificacion.tipo} onClose={() => setNotificacion({ ...notificacion, mensaje: '' })} />
      </Box>
    );
  }

  if (vista === 'conciliar' && turnoCerrar) {
    return (
      <Box className="page-wrapper">
        <PageHeader titulo="Conciliar arqueo de caja" descripcion="Revisa el cierre automático, registra el efectivo contado y deja el turno conciliado." icono={<FactCheckOutlinedIcon />} acciones={<BotonVolver onClick={() => setVista('lista')} />} />
        <Paper elevation={0} sx={{ overflow: 'hidden', mt: 2, border: '1px solid #e2e8f0', borderRadius: 2 }}>
          <Box sx={{ bgcolor: '#f6f8fc', px: 2.5, py: 2.5 }}>
            <Box sx={formStyles.seccion}>
              <Typography sx={formStyles.modalSeccionTitulo}>Arqueo pendiente</Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(4, 1fr)' }, gap: 1.5, mb: 2 }}>
                <TextField label="Caja" value={turnoCerrar.caja_nombre || ''} size="small" disabled />
                <TextField label="Cajero" value={turnoCerrar.cajero_nombre || ''} size="small" disabled />
                <TextField label="Efectivo esperado" value={dinero(turnoCerrar.efectivo_esperado)} size="small" disabled />
                <TextField label="Fecha del turno" value={fechaHora(turnoCerrar.fecha_apertura)} size="small" disabled />
              </Box>
              <ResumenCobrosTurno turno={turnoCerrar} />
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, gap: 1.5 }}>
                <TextField label="Efectivo contado *" type="number" value={formCierre.efectivo_contado} onChange={(e) => setFormCierre((a) => ({ ...a, efectivo_contado: e.target.value }))} size="small" slotProps={{ htmlInput: { min: 0, step: '0.01' } }} />
                <TextField label="Observaciones de conciliación" value={obsCierre('conciliar')} multiline minRows={2} helperText="Se arma con los datos; puedes editarla." onChange={(e) => setFormCierre((a) => ({ ...a, observaciones: e.target.value, observaciones_auto: false }))} size="small" />
              </Box>
            </Box>
          </Box>
          <AccionesFormulario onCancelar={() => setVista('lista')} onGuardar={conciliarTurno} guardando={guardando} textoGuardar="Conciliar arqueo" />
        </Paper>
        <NotificacionSnackbar mensaje={notificacion.mensaje} tipo={notificacion.tipo} onClose={() => setNotificacion({ ...notificacion, mensaje: '' })} />
      </Box>
    );
  }

  const turnoActual = catalogos.turno_abierto;

  return (
    <Box className="page-wrapper">
      <PageHeader titulo="Apertura y cierre de caja" descripcion="Abre tu caja al iniciar la jornada y ciérrala con el arqueo. A las 22:00 se cierra sola y queda pendiente de arqueo." icono={<AccessTimeOutlinedIcon />} />
      <Paper className="page-content-container" elevation={0}>
        {turnoActual?.id ? (
          <Box sx={{ px: 2, pt: 2, pb: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
            <Box>
              <Typography variant="subtitle2" fontWeight={700}>Turno abierto</Typography>
              <Typography variant="body2" color="text.secondary">{turnoActual.caja_nombre} · {turnoActual.sede_nombre} · desde {fechaHora(turnoActual.fecha_apertura)}</Typography>
              <Typography variant="caption" color="text.secondary">{turnoActual.cantidad_cobros || 0} cobros · Total {dinero(turnoActual.total_cobrado)} · Efectivo {dinero(turnoActual.efectivo_cobrado)}</Typography>
            </Box>
            <Button variant="outlined" color="error" startIcon={<LockOutlinedIcon />} onClick={() => prepararCierre(turnoActual)}>Cerrar turno</Button>
          </Box>
        ) : null}
        <GestionToolbar total={meta.total || items.length} busqueda={filtros.busqueda} onBusqueda={(valor) => buscar({ ...filtros, busqueda: valor })} acciones={!turnoActual?.id ? <Button startIcon={<LockOpenOutlinedIcon />} onClick={abrirFormulario} sx={dbanuStyles.addButtonRevive}>Abrir turno</Button> : null} />
        <TablaGestion total={meta.total || 0} filtrados={meta.total || 0} page={meta.pagina_actual || 1} rowsPerPage={meta.por_pagina || 5} onPageChange={(page) => { const nuevos = { ...filtros, page }; setFiltros(nuevos); cargar(nuevos); }} onRowsPerPageChange={(perPage) => { const nuevos = { ...filtros, page: 1, per_page: perPage }; setFiltros(nuevos); cargar(nuevos); }} cargando={cargando}>
          <TableHead><TableRow>{columnas.map((columna) => columna.header)}<TableCell align="right">Acciones</TableCell></TableRow></TableHead>
          <TableBody>
            {items.map((item) => <TableRow key={item.id} hover>{columnas.map((columna) => <TableCell key={columna.key}>{columna.render(item)}</TableCell>)}<TableCell align="right">{item.requiere_arqueo ? <Tooltip title="Conciliar arqueo"><Button size="small" variant="outlined" startIcon={<FactCheckOutlinedIcon />} onClick={() => prepararConciliacion(item)}>Conciliar</Button></Tooltip> : item.estado === 'ABIERTA' ? <Tooltip title="Cerrar turno"><Button size="small" variant="outlined" color="error" onClick={() => prepararCierre(item)}>Cerrar</Button></Tooltip> : '—'}</TableCell></TableRow>)}
            {items.length === 0 ? <TablaEstadoFila colSpan={columnas.length + 1} cargando={cargando} texto="No hay turnos de caja registrados." /> : null}
          </TableBody>
        </TablaGestion>
      </Paper>
      <NotificacionSnackbar mensaje={notificacion.mensaje} tipo={notificacion.tipo} onClose={() => setNotificacion({ ...notificacion, mensaje: '' })} />
    </Box>
  );
}
