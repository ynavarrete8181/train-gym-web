import { useEffect, useState } from 'react';
import FilterAltOutlinedIcon from '@mui/icons-material/FilterAltOutlined';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import PointOfSaleOutlinedIcon from '@mui/icons-material/PointOfSaleOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import FamilyRestroomOutlinedIcon from '@mui/icons-material/FamilyRestroomOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import { Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Divider, IconButton, InputAdornment, MenuItem, Paper, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { NotificacionSnackbar } from '../../../components/common/NotificacionSnackbar.jsx';
import { BotonCancelar } from '../../../components/common/BotonCancelar.jsx';
import { ModalConfirmacion } from '../../../components/common/ModalConfirmacion.jsx';
import { PageHeader } from '../../../components/common/PageHeader.jsx';
import { dbanuStyles } from '../../../styles/dbanuStyles.js';
import { VentaPosFormulario } from '../components/VentaPosFormulario.jsx';
import { CobroTutorDialog, conceptoCuenta, textoCongelacion } from '../components/CobroTutorDialog.jsx';
import { CobroConjuntoDialog } from '../components/CobroConjuntoDialog.jsx';
import { ventaServicio } from '../services/ventaServicio.js';

const dinero = (valor) => `$${Number(valor || 0).toFixed(2)}`;
const fecha = (valor) => valor ? new Date(valor).toLocaleDateString('es-EC') : 'Sin fecha';
const iniciales = (nombre) => String(nombre || '').split(/\s+/).filter(Boolean).slice(0, 2).map((parte) => parte[0].toUpperCase()).join('');

/**
 * Las cuentas de clientes con un tutor responsable de pago se muestran juntas, a
 * nombre del tutor, para cobrarlas en una sola operación. Las demás van solas.
 */
const agruparPorResponsable = (cuentas) => {
  const items = [];
  const grupos = new Map();
  cuentas.forEach((cuenta) => {
    if (!cuenta.responsable_persona_id) {
      items.push({ tipo: 'cuenta', clave: `c-${cuenta.id}`, venta: cuenta });
      return;
    }
    let grupo = grupos.get(cuenta.responsable_persona_id);
    if (!grupo) {
      grupo = {
        tipo: 'grupo', clave: `g-${cuenta.responsable_persona_id}`, cuentas: [],
        responsable_persona_id: cuenta.responsable_persona_id,
        responsable_nombre: cuenta.responsable_nombre,
        responsable_identificacion: cuenta.responsable_identificacion,
      };
      grupos.set(cuenta.responsable_persona_id, grupo);
      items.push(grupo);
    }
    grupo.cuentas.push(cuenta);
  });
  // La cuenta propia del tutor va primero; luego las de sus representados.
  grupos.forEach((grupo) => grupo.cuentas.sort((a, b) => Number(b.responsable_es_titular) - Number(a.responsable_es_titular)));
  return items;
};

export function VentasPage() {
  const [vista, setVista] = useState('lista');
  const [cuentasAbiertas, setCuentasAbiertas] = useState([]);
  const [turnoActual, setTurnoActual] = useState(null);
  const [cargandoCuentas, setCargandoCuentas] = useState(true);
  const [cuentaInicial, setCuentaInicial] = useState(null);
  const [busquedaCuenta, setBusquedaCuenta] = useState('');
  const [filtroSede, setFiltroSede] = useState('TODAS');
  const [notificacion, setNotificacion] = useState({ mensaje: '', tipo: 'info' });
  const [ventaAnular, setVentaAnular] = useState(null);
  const [motivoAnular, setMotivoAnular] = useState('');
  const [anulando, setAnulando] = useState(false);
  const [detallePdfUrl, setDetallePdfUrl] = useState('');
  const [detallePdfNombre, setDetallePdfNombre] = useState('Comprobante');
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [detallePdfBlob, setDetallePdfBlob] = useState(null);
  const [grupoCobro, setGrupoCobro] = useState(null);
  const [cobroConjunto, setCobroConjunto] = useState(false);
  const sedesDisponibles = Array.from(new Set(cuentasAbiertas.map((cuenta) => String(cuenta.sede_nombre || '').trim()).filter(Boolean)))
    .sort((a, b) => a.localeCompare(b, 'es-EC'));
  const textoBusqueda = busquedaCuenta.trim().toLocaleLowerCase('es-EC');
  const coincide = (valores) => !textoBusqueda || valores.some((valor) => String(valor || '').toLocaleLowerCase('es-EC').includes(textoBusqueda));
  // Al buscar al tutor o a cualquiera de sus representados aparece el grupo completo.
  const itemsFiltrados = agruparPorResponsable(cuentasAbiertas.filter((venta) => filtroSede === 'TODAS' || String(venta.sede_nombre || '') === filtroSede))
    .filter((item) => (item.tipo === 'grupo'
      ? coincide([item.responsable_nombre, item.responsable_identificacion])
        || item.cuentas.some((venta) => coincide([venta.cliente_nombre, venta.cliente_identificacion, venta.codigo_deportista, venta.numero, venta.sede_nombre]))
      : coincide([item.venta.cliente_nombre, item.venta.cliente_identificacion, item.venta.codigo_deportista, item.venta.numero, item.venta.sede_nombre])));
  const cuentasFiltradas = itemsFiltrados.flatMap((item) => (item.tipo === 'grupo' ? item.cuentas : [item.venta]));
  const totalPendiente = cuentasAbiertas.reduce((total, venta) =>
    total + Math.max(0, Number(venta.saldo_pendiente ?? venta.total ?? 0)), 0);
  const pagosParciales = cuentasAbiertas.filter((venta) => String(venta.estado || '').toUpperCase() === 'PARCIAL').length;


  const cargarCuentas = async () => {
    setCargandoCuentas(true);
    try {
      const [response, turnoResponse] = await Promise.all([
        ventaServicio.obtenerCuentasAbiertasPos(),
        ventaServicio.obtenerTurnoCajaActual().catch(() => ({ datos: null })),
      ]);
      setCuentasAbiertas(response.datos || []);
      setTurnoActual(turnoResponse?.datos || null);
    } catch (error) {
      setNotificacion({ mensaje: error.mensajeUsuario || error.response?.data?.mensaje || 'No se pudieron cargar las cuentas abiertas.', tipo: 'error' });
    } finally {
      setCargandoCuentas(false);
    }
  };

  const anularVenta = async () => {
    setAnulando(true);
    try {
      await ventaServicio.anularVentaPos(ventaAnular.id, motivoAnular.trim());
      setNotificacion({ mensaje: `Venta ${ventaAnular.numero} anulada. Su historial se conserva.`, tipo: 'success' });
      setVentaAnular(null);
      setMotivoAnular('');
      await cargarCuentas();
    } catch (error) {
      setNotificacion({ mensaje: error.mensajeUsuario || error.response?.data?.mensaje || 'No se pudo anular la venta.', tipo: 'error' });
    } finally {
      setAnulando(false);
    }
  };

  const abrirCuenta = async (venta) => {
    if (!turnoActual?.id) {
      setNotificacion({
        mensaje: 'Modo consulta: para cobrar debes tener un turno de caja propio abierto.',
        tipo: 'warning',
      });
      return;
    }

    try {
      const response = await ventaServicio.obtenerDetalleVenta(venta.id);
      setCuentaInicial(response.datos || response);
      setVista('pos');
    } catch (error) {
      setNotificacion({ mensaje: error.mensajeUsuario || error.response?.data?.mensaje || 'No se pudo abrir la cuenta.', tipo: 'error' });
    }
  };

  useEffect(() => { cargarCuentas(); }, []);

  const cerrarDetalle = () => {
    if (detallePdfUrl) URL.revokeObjectURL(detallePdfUrl);
    setDetallePdfUrl('');
    setDetallePdfBlob(null);
    setDetallePdfNombre('Comprobante');
  };

  const mostrarPdf = async (cargar, nombre) => {
    setCargandoDetalle(true);
    try {
      if (detallePdfUrl) URL.revokeObjectURL(detallePdfUrl);
      const blob = await cargar();
      const url = URL.createObjectURL(blob);
      setDetallePdfBlob(blob);
      setDetallePdfNombre(nombre || 'Comprobante');
      setDetallePdfUrl(url);
    } catch (error) {
      setNotificacion({ mensaje: error.mensajeUsuario || error.response?.data?.mensaje || 'No se pudo cargar el comprobante PDF.', tipo: 'error' });
    } finally {
      setCargandoDetalle(false);
    }
  };

  const abrirDetalle = (venta) => mostrarPdf(() => ventaServicio.obtenerComprobantePdf(venta.id), venta.numero);

  const abrirCobroTutor = (grupo) => {
    if (!turnoActual?.id) {
      setNotificacion({ mensaje: 'Modo consulta: para cobrar debes tener un turno de caja propio abierto.', tipo: 'warning' });
      return;
    }
    setGrupoCobro(grupo);
  };

  const alCobrarTutor = (resultado) => {
    setGrupoCobro(null);
    setCobroConjunto(false);
    const saldo = Number(resultado.saldo_pendiente || 0);
    setNotificacion({
      mensaje: `Cobro ${resultado.codigo_cobro} de ${resultado.responsable_nombre} por ${dinero(resultado.total_cobrado)} registrado${saldo > 0 ? `. Queda pendiente ${dinero(saldo)}.` : '.'}`,
      tipo: 'success',
    });
    cargarCuentas();
    mostrarPdf(() => ventaServicio.obtenerComprobanteCobroPdf(resultado.codigo_cobro), resultado.codigo_cobro);
  };

  const descargarDetallePdf = () => {
    if (!detallePdfBlob) return;
    const url = URL.createObjectURL(detallePdfBlob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `${detallePdfNombre || 'comprobante'}.pdf`;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    URL.revokeObjectURL(url);
  };

  const imprimirDetallePdf = () => {
    if (!detallePdfUrl) return;
    const iframe = document.querySelector('iframe[data-comprobante-pdf="true"]');
    iframe?.contentWindow?.focus();
    iframe?.contentWindow?.print();
  };

  if (vista === 'pos') {
    return (
      <VentaPosFormulario
        ventaInicial={cuentaInicial}
        onVolver={() => { setCuentaInicial(null); setVista('lista'); }}
        onGuardado={() => {
          setCuentaInicial(null);
          setVista('lista');
          cargarCuentas();
        }}
      />
    );
  }

  return (
    <Box className="page-wrapper">
      <PageHeader titulo="Ventas" descripcion="Gestiona cobros pendientes y ventas desde tu caja." icono={<ShoppingCartOutlinedIcon />} />
      <Paper className="page-content-container" elevation={0}>
        <Box sx={{ px: { xs: 1.5, md: 2.3 }, pt: 2, pb: .65 }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' }, gap: 1.3, mt: 2 }}>
            {[
              { label: 'Cuentas abiertas', value: String(cuentasAbiertas.length), icon: <ReceiptLongOutlinedIcon />, dark: false },
              { label: 'Saldo pendiente', value: dinero(totalPendiente), icon: <AccountBalanceWalletOutlinedIcon />, dark: true },
              { label: 'Con pago parcial', value: String(pagosParciales), icon: <PointOfSaleOutlinedIcon />, dark: false },
            ].map(({ label, value, icon, dark }) => (
              <Box key={label} sx={{
                borderRadius: 1.7, border: '1px solid', borderColor: dark ? '#171717' : '#e5e5e5',
                bgcolor: dark ? '#171717' : '#fff', px: 1.7, py: 1.25,
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1,
              }}>
                <Box>
                  <Typography variant="caption" sx={{ color: dark ? '#f1e2ad' : '#696969', fontWeight: 700 }}>{label}</Typography>
                  <Typography variant="h6" sx={{ fontWeight: 950, color: dark ? '#fff' : '#171717', lineHeight: 1.3 }}>{value}</Typography>
                </Box>
                <Box sx={{ width: 38, height: 38, display: 'grid', placeItems: 'center', borderRadius: 1.3, bgcolor: dark ? '#D4A017' : '#fff5d5', color: '#141414' }}>{icon}</Box>
              </Box>
            ))}
          </Box>
          <Box sx={{ mt: 1.5, px: 1.3, py: .9, borderRadius: 1.4, bgcolor: turnoActual?.id ? '#f5faf4' : '#fff8e8', border: '1px solid', borderColor: turnoActual?.id ? '#cfe4ce' : '#f0dcac' }}>
            <Typography variant="caption" sx={{ color: '#272727', fontWeight: 750 }}>
              {turnoActual?.id
                ? `Caja activa: ${turnoActual.caja_nombre || turnoActual.caja_codigo || 'Caja'} · Puedes abrir cuentas y registrar cobros.`
                : 'Modo consulta · Para cobrar o registrar nuevas ventas, abre primero un turno de caja propio.'}
            </Typography>
          </Box>

          <Box sx={{ mt: 2, pt: 1.5, borderTop: '1px solid #ededed' }}>
          <Stack direction={{ xs: 'column', md: 'row' }} gap={2} sx={{ alignItems: { xs: 'stretch', md: 'center' }, justifyContent: 'space-between', width: '100%' }}>
            <Box sx={{ flexShrink: 0, minWidth: 0 }}>
              <Typography variant="h6" sx={{ fontWeight: 950, color: '#161616' }}>Cuentas abiertas</Typography>
              <Typography variant="caption" sx={{ color: '#5c5c5c' }}>
                {cargandoCuentas ? 'Consultando cuentas...' : `${cuentasFiltradas.length} de ${cuentasAbiertas.length} cuentas`}
              </Typography>
            </Box>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}
              sx={{ alignItems: { xs: 'stretch', sm: 'center' }, justifyContent: 'flex-end', ml: { md: 'auto' }, minWidth: 0, width: { xs: '100%', md: 'auto' }, '& .MuiOutlinedInput-root': { height: 40 } }}>
              <TextField size="small" value={busquedaCuenta} onChange={(e) => setBusquedaCuenta(e.target.value)}
                placeholder="Buscar nombre, identificación o código"
                slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchOutlinedIcon sx={{ color: '#B18510' }} /></InputAdornment> } }}
                sx={{ width: { xs: '100%', sm: 315 }, '& .MuiOutlinedInput-root': { borderRadius: 1.5 } }} />
              <TextField select size="small" value={filtroSede} onChange={(e) => setFiltroSede(e.target.value)}
                aria-label="Filtrar por sede"
                slotProps={{ input: { startAdornment: <InputAdornment position="start"><FilterAltOutlinedIcon sx={{ color: '#B18510', fontSize: 19 }} /></InputAdornment> } }}
                sx={{ width: { xs: '100%', sm: 195 }, flexShrink: 0, '& .MuiOutlinedInput-root': { borderRadius: 1.5 } }}>
                <MenuItem value="TODAS">Todas las sedes</MenuItem>
                {sedesDisponibles.map((sede) => <MenuItem key={sede} value={sede}>{sede}</MenuItem>)}
              </TextField>
              <Button
                variant="outlined"
                startIcon={<GroupsOutlinedIcon />}
                onClick={() => setCobroConjunto(true)}
                disabled={!turnoActual?.id || cuentasAbiertas.length < 2}
                title={!turnoActual?.id ? 'Necesitas un turno de caja propio para cobrar.' : 'Un solo pago para cuentas de varios clientes (pareja, familia, amigos).'}
                sx={{
                  minWidth: 160, height: 40, flexShrink: 0, px: 1.6, py: 0,
                  textTransform: 'none', fontWeight: 900, borderRadius: 1.5,
                  borderColor: '#D4A017', color: '#171717', bgcolor: '#fff',
                  '&:hover': { borderColor: '#B58500', bgcolor: '#fff8e6' },
                }}
              >
                Cobro conjunto
              </Button>
              <Button
                variant="contained"
                startIcon={<AddOutlinedIcon />}
                onClick={() => { setCuentaInicial(null); setVista('pos'); }}
                disabled={!turnoActual?.id}
                title={!turnoActual?.id ? 'Necesitas un turno de caja propio para registrar una venta.' : ''}
                sx={{
                  minWidth: 148, height: 40, flexShrink: 0, px: 1.6, py: 0,
                  textTransform: 'none', fontWeight: 900, borderRadius: 1.5,
                  bgcolor: '#D4A017', color: '#171717', boxShadow: 'none',
                  '&:hover': { bgcolor: '#BE8E0D', boxShadow: 'none' },
                  '&.Mui-disabled': { bgcolor: '#e5e5e5', color: '#787878' },
                }}
              >
                Nueva venta
              </Button>
            </Stack>
          </Stack>
          </Box>
        </Box>

        <Box sx={{ p: { xs: 1.5, md: 2 } }}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                sm: 'repeat(2, minmax(0, 1fr))',
                lg: 'repeat(3, minmax(0, 1fr))',
                xl: 'repeat(4, minmax(0, 1fr))',
              },
              gap: 1.5,
              alignItems: 'stretch',
              gridAutoRows: '1fr',
            }}
          >
            {itemsFiltrados.map((item) => {
                if (item.tipo === 'grupo') {
                  const totalGrupo = item.cuentas.reduce((total, cuenta) => total + Math.max(0, Number(cuenta.saldo_pendiente ?? cuenta.total ?? 0)), 0);
                  return (
                    <Box key={item.clave} sx={{
                      position: 'relative', minWidth: 0, overflow: 'hidden',
                      border: '1px solid #e5e5e5', borderTop: '4px solid #171717', borderRadius: 2,
                      bgcolor: '#fff', p: 1.7, display: 'flex', flexDirection: 'column', minHeight: 298,
                      boxShadow: '0 5px 16px rgba(0,0,0,.055)',
                      transition: 'transform .18s ease, box-shadow .18s ease, border-color .18s ease',
                      '&:hover': { transform: 'translateY(-2px)', borderColor: '#D4A017', boxShadow: '0 9px 22px rgba(0,0,0,.11)' },
                    }}>
                      <Stack direction="row" spacing={1.2} sx={{ alignItems: 'center', minWidth: 0 }}>
                        <Box sx={{
                          width: 45, height: 45, flexShrink: 0, display: 'grid', placeItems: 'center',
                          bgcolor: '#171717', color: '#f1e2ad', borderRadius: '50%', fontWeight: 950, fontSize: 15,
                        }}>
                          {iniciales(item.responsable_nombre)}
                        </Box>
                        <Box sx={{ minWidth: 0, flex: 1 }}>
                          <Typography variant="subtitle2" sx={{ color: '#171717', fontWeight: 900, lineHeight: 1.25 }} title={item.responsable_nombre}>
                            {item.responsable_nombre}
                          </Typography>
                          <Typography variant="caption" sx={{ color: '#666', display: 'block', mt: .2 }}>
                            {item.responsable_identificacion || 'Sin identificación'}
                          </Typography>
                        </Box>
                      </Stack>
                      <Chip size="small" icon={<FamilyRestroomOutlinedIcon sx={{ fontSize: 16 }} />}
                        label={`Tutor · paga ${item.cuentas.length} ${item.cuentas.length === 1 ? 'cuenta' : 'cuentas'}`}
                        sx={{ alignSelf: 'flex-start', mt: 1.1, fontWeight: 850, bgcolor: '#fff8e9', color: '#805b00', border: '1px solid #e6c46c', '& .MuiChip-icon': { color: '#B18510' } }} />
                      <Stack sx={{ mt: 1.2, mb: 1.2 }}>
                        {item.cuentas.map((cuenta, indice) => (
                          <Stack key={cuenta.id} direction="row" spacing={.8} sx={{ alignItems: 'center', py: .7, borderTop: indice ? '1px solid #f0f0f0' : 'none' }}>
                            <Box sx={{ minWidth: 0, flex: 1 }}>
                              <Typography variant="body2" sx={{ color: '#171717', fontWeight: 800 }} noWrap title={cuenta.cliente_nombre}>
                                {cuenta.cliente_nombre}{cuenta.responsable_es_titular ? ' (tutor)' : ''}
                              </Typography>
                              <Typography variant="caption" sx={{ color: '#666', display: 'block' }} noWrap title={`${cuenta.numero} · ${conceptoCuenta(cuenta)}`}>
                                {conceptoCuenta(cuenta)}
                              </Typography>
                              {textoCongelacion(cuenta) && <Typography variant="caption" sx={{ color: 'info.dark', fontWeight: 700, display: 'block' }}>
                                {textoCongelacion(cuenta)}
                              </Typography>}
                            </Box>
                            <Typography variant="body2" sx={{ color: '#171717', fontWeight: 900 }}>{dinero(cuenta.saldo_pendiente ?? cuenta.total)}</Typography>
                            <Tooltip title={`Ver ${cuenta.numero}`}>
                              <IconButton size="small" onClick={() => abrirDetalle(cuenta)} aria-label={`Ver la cuenta de ${cuenta.cliente_nombre}`} sx={{ color: '#B18510' }}>
                                <VisibilityOutlinedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </Stack>
                        ))}
                      </Stack>
                      <Divider sx={{ mt: 'auto', mb: 1.2, borderColor: '#ededed' }} />
                      <Stack direction="row" gap={1} sx={{ alignItems: 'end', justifyContent: 'space-between' }}>
                        <Box>
                          <Typography variant="caption" sx={{ color: '#666', fontWeight: 700 }}>Total a pagar</Typography>
                          <Typography variant="h5" sx={{ color: '#171717', fontWeight: 950, lineHeight: 1.25 }}>{dinero(totalGrupo)}</Typography>
                        </Box>
                        <Chip size="small" label="Un solo pago" sx={{ bgcolor: '#fff0c6', color: '#805b00', border: '1px solid #e6c46c', fontWeight: 850 }} />
                      </Stack>
                      <Button variant="contained" size="small" startIcon={<PointOfSaleOutlinedIcon />}
                        onClick={() => abrirCobroTutor(item)} disabled={!turnoActual?.id}
                        title={!turnoActual?.id ? 'Abre tu turno de caja para cobrar.' : ''}
                        sx={{
                          mt: 1.45, minHeight: 39, textTransform: 'none', fontWeight: 850, borderRadius: 1.3,
                          bgcolor: '#D4A017', color: '#171717', boxShadow: 'none',
                          '&:hover': { bgcolor: '#BE8E0D', boxShadow: 'none' },
                          '&.Mui-disabled': { bgcolor: '#ebebeb', color: '#8a8a8a' },
                        }}>Cobrar al tutor</Button>
                    </Box>
                  );
                }
                const venta = item.venta;
                const saldo = Number(venta.saldo_pendiente ?? venta.total ?? 0);
                const nombre = venta.cliente_nombre || 'Consumidor final';
                const estadoParcial = String(venta.estado || '').toUpperCase() === 'PARCIAL';
                return (
                  <Box key={item.clave} sx={{
                    position: 'relative', minWidth: 0, overflow: 'hidden',
                    border: '1px solid #e5e5e5', borderTop: '4px solid #D4A017', borderRadius: 2,
                    bgcolor: '#fff', p: 1.7, display: 'flex', flexDirection: 'column', minHeight: 298,
                    boxShadow: '0 5px 16px rgba(0,0,0,.055)',
                    transition: 'transform .18s ease, box-shadow .18s ease, border-color .18s ease',
                    '&:hover': { transform: 'translateY(-2px)', borderColor: '#D4A017', boxShadow: '0 9px 22px rgba(0,0,0,.11)' },
                  }}>
                    <Stack direction="row" spacing={1.2} sx={{ alignItems: 'center', minWidth: 0 }}>
                      <Box sx={{
                        width: 45, height: 45, flexShrink: 0, display: 'grid', placeItems: 'center',
                        bgcolor: '#fff1c9', color: '#171717', borderRadius: '50%',
                        border: '1px solid #eed89f', fontWeight: 950, fontSize: 15,
                      }}>
                        {nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((parte) => parte[0].toUpperCase()).join('')}
                      </Box>
                      <Box sx={{ minWidth: 0, flex: 1 }}>
                        <Typography variant="subtitle2" sx={{ color: '#171717', fontWeight: 900, lineHeight: 1.25 }} title={nombre}>
                          {nombre}
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#666', display: 'block', mt: .2 }}>
                          {venta.cliente_identificacion || venta.codigo_deportista || 'Sin identificación'}
                        </Typography>
                      </Box>
                    </Stack>
                    <Stack spacing={.85} sx={{ mt: 1.6, mb: 1.4 }}>
                      <Stack direction="row" spacing={.8} sx={{ alignItems: 'center', minWidth: 0 }}>
                        <ReceiptLongOutlinedIcon sx={{ fontSize: 17, color: '#BD8E0B' }} />
                        <Typography variant="body2" sx={{ color: '#333', fontWeight: 700, fontFamily: 'monospace', letterSpacing: .2 }} noWrap title={venta.numero}>
                          {venta.numero || `Venta #${venta.id}`}
                        </Typography>
                      </Stack>
                      <Stack direction="row" spacing={.8} sx={{ alignItems: 'center' }}>
                        <LocationOnOutlinedIcon sx={{ fontSize: 17, color: '#BD8E0B' }} />
                        <Typography variant="body2" sx={{ color: '#333', fontWeight: 600 }}>{venta.sede_nombre || 'Sede no asignada'}</Typography>
                      </Stack>
                      <Stack direction="row" spacing={.8} sx={{ alignItems: 'center' }}>
                        <CalendarMonthOutlinedIcon sx={{ fontSize: 17, color: '#BD8E0B' }} />
                        <Typography variant="body2" sx={{ color: '#333', fontWeight: 600 }}>{fecha(venta.fecha_venta)}</Typography>
                      </Stack>
                      <Stack direction="row" spacing={.8} sx={{ alignItems: 'center' }}>
                        <PersonOutlineOutlinedIcon sx={{ fontSize: 17, color: '#BD8E0B' }} />
                        <Typography variant="body2" sx={{ color: '#333', fontWeight: 600 }} noWrap>
                          Generada por: {venta.generado_por_tipo === 'SISTEMA' ? 'Sistema' : (venta.generado_por_nombre || 'Sin usuario')}
                          {venta.generado_por_tipo !== 'SISTEMA' && venta.generado_por_rol
                            ? ` · ${venta.generado_por_rol}` : ''}
                        </Typography>
                      </Stack>
                    </Stack>
                    <Divider sx={{ mt: 'auto', mb: 1.2, borderColor: '#ededed' }} />
                    <Box sx={{ mb: 1.1, py: .65, px: .9, bgcolor: '#fff8e9', borderRadius: 1.1 }}>
                      <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                        <Typography variant="caption" sx={{ color: '#575757' }}>Valor total</Typography>
                        <Typography variant="caption" sx={{ color: '#171717', fontWeight: 850 }}>{dinero(venta.subtotal ?? venta.total)}</Typography>
                      </Stack>
                      <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                        <Typography variant="caption" sx={{ color: '#575757' }}>Descuento</Typography>
                        <Typography variant="caption" sx={{ color: Number(venta.descuento || 0) > 0 ? '#171717' : '#8a8a8a', fontWeight: 850 }}>
                          {Number(venta.descuento || 0) > 0 ? `− ${dinero(venta.descuento)}` : 'Sin descuento'}
                        </Typography>
                      </Stack>
                      <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                        <Typography variant="caption" sx={{ color: '#575757' }}>{Number(venta.descuento || 0) > 0 ? 'Valor con descuento' : 'Valor a pagar'}</Typography>
                        <Typography variant="caption" sx={{ color: '#171717', fontWeight: 950 }}>{dinero(venta.total)}</Typography>
                      </Stack>
                    </Box>
                    <Stack direction="row" gap={1} sx={{ alignItems: 'end', justifyContent: 'space-between' }}>
                      <Box>
                        <Typography variant="caption" sx={{ color: '#666', fontWeight: 700 }}>Saldo pendiente</Typography>
                        <Typography variant="h5" sx={{ color: '#171717', fontWeight: 950, lineHeight: 1.25 }}>{dinero(saldo)}</Typography>
                      </Box>
                      <Chip size="small" label={estadoParcial ? 'Pago parcial' : 'Pendiente'} sx={{
                        bgcolor: estadoParcial ? '#fff0e6' : '#fff0c6',
                        color: estadoParcial ? '#9b4212' : '#805b00',
                        border: '1px solid', borderColor: estadoParcial ? '#ebaf85' : '#e6c46c',
                        fontWeight: 850,
                      }} />
                    </Stack>
                    <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: .9, mt: 1.45 }}>
                      <Button variant="contained" size="small" startIcon={<PointOfSaleOutlinedIcon />}
                        onClick={() => abrirCuenta(venta)} disabled={!turnoActual?.id}
                        title={!turnoActual?.id ? 'Abre tu turno de caja para cobrar.' : ''}
                        sx={{
                          minHeight: 39, textTransform: 'none', fontWeight: 850, borderRadius: 1.3,
                          bgcolor: '#D4A017', color: '#171717', boxShadow: 'none',
                          '&:hover': { bgcolor: '#BE8E0D', boxShadow: 'none' },
                          '&.Mui-disabled': { bgcolor: '#ebebeb', color: '#8a8a8a' },
                        }}>Abrir cuenta</Button>
                      <Button variant="outlined" size="small" startIcon={<VisibilityOutlinedIcon />}
                        onClick={() => abrirDetalle(venta)}
                        sx={{
                          minHeight: 39, textTransform: 'none', fontWeight: 850, borderRadius: 1.3,
                          borderColor: '#D4A017', color: '#171717', bgcolor: '#fff',
                          '&:hover': { borderColor: '#B58500', bgcolor: '#fff8e6' },
                        }}>Ver detalle</Button>
                      {!estadoParcial ? (
                        <Button variant="outlined" size="small" startIcon={<BlockOutlinedIcon />}
                          onClick={() => { setVentaAnular(venta); setMotivoAnular(`Anulación de la cuenta ${venta.numero || ''} de ${venta.cliente_nombre || 'consumidor final'} por ${dinero(venta.total)} (cuenta abierta sin cobros registrados); queda anulada en el historial.`); }}
                          sx={{ ...dbanuStyles.cancelButton, gridColumn: '1 / -1', minHeight: 39, height: 39, width: '100%', m: 0, borderRadius: 1.3 }}>Anular venta</Button>
                      ) : <Box sx={{ gridColumn: '1 / -1', minHeight: 39 }} />}
                    </Box>
                  </Box>
                );
              })}


          </Box>

          {!cargandoCuentas && cuentasFiltradas.length === 0 ? (
            <Box sx={{ py: 6, textAlign: 'center' }}>
              <ShoppingCartOutlinedIcon sx={{ fontSize: 38, opacity: .25 }} />
              <Typography variant="body2" fontWeight={850} color="text.secondary" sx={{ mt: .5 }}>{cuentasAbiertas.length === 0 ? 'No hay cuentas abiertas.' : 'No se encontraron cuentas con estos filtros.'}</Typography>
              <Typography variant="caption" color="text.secondary">Las membresías, pases y ventas pendientes aparecerán aquí.</Typography>
            </Box>
          ) : null}
        </Box>
      </Paper>
      <Dialog
        open={Boolean(detallePdfUrl) || cargandoDetalle}
        onClose={() => !cargandoDetalle && cerrarDetalle()}
        fullWidth
        maxWidth="lg"
        slotProps={{ paper: { sx: { height: { xs: '94vh', md: '90vh' }, overflow: 'hidden', borderRadius: 1.5 } } }}
      >
        <DialogTitle
          sx={{
            px: 2.2,
            py: 1.45,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1,
            borderBottom: '1px solid #e5e7eb',
            bgcolor: '#fff',
          }}
        >
          <Box>
            <Typography variant="subtitle1" fontWeight={950}>
              {cargandoDetalle ? 'Generando comprobante...' : 'Comprobante'}
            </Typography>
            {!cargandoDetalle ? (
              <Typography variant="caption" color="text.secondary">{detallePdfNombre}</Typography>
            ) : null}
          </Box>
          <Chip
            size="small"
            label={cargandoDetalle ? 'Procesando' : 'PDF'}
            sx={{ fontWeight: 900, bgcolor: 'rgba(212,160,23,.13)', color: '#8a6500', border: '1px solid rgba(212,160,23,.28)' }}
          />
        </DialogTitle>
        <DialogContent sx={{ p: 0, bgcolor: '#e9edf1', height: '100%', overflow: 'hidden' }}>
          {cargandoDetalle ? (
            <Box sx={{ height: '100%', display: 'grid', placeItems: 'center' }}>
              <Typography variant="body2" color="text.secondary">Cargando PDF...</Typography>
            </Box>
          ) : detallePdfUrl ? (
            <Box
              component="iframe"
              data-comprobante-pdf="true"
              title={`Comprobante ${detallePdfNombre}`}
              src={detallePdfUrl}
              sx={{ width: '100%', height: '100%', minHeight: 640, border: 0, display: 'block', bgcolor: '#fff' }}
            />
          ) : null}
        </DialogContent>
        <DialogActions sx={{ px: 2.2, py: 1.2, borderTop: '1px solid #e5e7eb', bgcolor: '#fff', gap: 1 }}>
          <BotonCancelar texto="Cerrar" onClick={cerrarDetalle} disabled={cargandoDetalle} />
          <Button
            startIcon={<DownloadOutlinedIcon />}
            onClick={descargarDetallePdf}
            disabled={!detallePdfBlob || cargandoDetalle}
            variant="outlined"
            sx={dbanuStyles.backButton}
          >
            Descargar PDF
          </Button>
          <Button
            startIcon={<PrintOutlinedIcon />}
            onClick={imprimirDetallePdf}
            disabled={!detallePdfUrl || cargandoDetalle}
            variant="outlined"
            sx={dbanuStyles.saveButton}
          >
            Imprimir
          </Button>
        </DialogActions>
      </Dialog>
      <CobroConjuntoDialog
        open={cobroConjunto}
        cuentas={cuentasAbiertas}
        onClose={() => setCobroConjunto(false)}
        onCobrado={alCobrarTutor}
        avisar={(mensaje, tipo) => setNotificacion({ mensaje, tipo })}
      />
      <CobroTutorDialog
        grupo={grupoCobro}
        onClose={() => setGrupoCobro(null)}
        onCobrado={alCobrarTutor}
        avisar={(mensaje, tipo) => setNotificacion({ mensaje, tipo })}
      />
      <ModalConfirmacion
        open={Boolean(ventaAnular)}
        titulo="Anular venta"
        descripcion={`${ventaAnular?.numero || ''} · ${ventaAnular?.cliente_nombre || 'Consumidor final'}. La venta queda como anulada en el historial. No se puede deshacer.`}
        textoConfirmar="Sí, anular"

        cargando={anulando}
        confirmarDeshabilitado={motivoAnular.trim().length < 8}
        onClose={() => !anulando && setVentaAnular(null)}
        onConfirmar={anularVenta}
      >
        <TextField autoFocus fullWidth multiline minRows={2} size="small" required label="Motivo"
          helperText="Escribe al menos 8 caracteres." value={motivoAnular}
          onChange={(e) => setMotivoAnular(e.target.value)} sx={{ mt: 1 }} />
      </ModalConfirmacion>
      <NotificacionSnackbar mensaje={notificacion.mensaje} tipo={notificacion.tipo} onClose={() => setNotificacion((actual) => ({ ...actual, mensaje: '' }))} />
    </Box>
  );
}


