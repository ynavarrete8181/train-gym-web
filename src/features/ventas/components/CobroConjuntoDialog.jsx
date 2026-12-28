import { useEffect, useMemo, useState } from 'react';
import PointOfSaleOutlinedIcon from '@mui/icons-material/PointOfSaleOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import { Alert, Box, Button, Checkbox, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, InputAdornment, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { BotonCancelar } from '../../../components/common/BotonCancelar.jsx';
import { dbanuStyles } from '../../../styles/dbanuStyles.js';
import { ventaServicio } from '../services/ventaServicio.js';
import { PagosCobroEditor, usePagosCobro } from './PagosCobroEditor.jsx';
import { conceptoCuenta, textoAdelanto } from './CobroTutorDialog.jsx';

const dinero = (valor) => `$${Number(valor || 0).toFixed(2)}`;
const saldoDe = (cuenta) => Math.max(0, Number(cuenta.saldo_pendiente ?? cuenta.total ?? 0));
const normalizar = (texto) => String(texto || '').toLocaleLowerCase('es-EC');

/**
 * Cobro conjunto: cuentas de distintos clientes (pareja, familia, amigos) pagadas con
 * un solo dinero, por ejemplo una transferencia de $120 para dos membresías de $60.
 * El comprobante se registra una sola vez y cada cuenta queda pagada por separado.
 * También se agregan renovaciones por adelantado: su cuenta se crea al confirmar el cobro.
 */
export function CobroConjuntoDialog({ open, cuentas, onClose, onCobrado, avisar }) {
  const [busqueda, setBusqueda] = useState('');
  const [seleccion, setSeleccion] = useState([]);
  const [pagadorId, setPagadorId] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [observacionesAuto, setObservacionesAuto] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [adelantos, setAdelantos] = useState([]);
  const [errorAdelantos, setErrorAdelantos] = useState(false);

  // Solo cuentas de clientes registrados: el pagador debe ser una persona identificada.
  const disponibles = useMemo(() => [...(cuentas || []), ...adelantos].filter((cuenta) => cuenta.cliente_persona_id), [cuentas, adelantos]);
  const elegidas = useMemo(() => seleccion.map((id) => disponibles.find((c) => c.id === id)).filter(Boolean), [seleccion, disponibles]);
  const pagadores = useMemo(() => {
    const vistos = new Map();
    elegidas.forEach((c) => { if (!vistos.has(c.cliente_persona_id)) vistos.set(c.cliente_persona_id, c.cliente_nombre); });
    return [...vistos].map(([id, nombre]) => ({ id, nombre }));
  }, [elegidas]);
  const conAdelanto = elegidas.some((c) => c.por_adelantado);
  const pagador = pagadores.find((p) => Number(p.id) === Number(pagadorId)) || null;

  const texto = normalizar(busqueda.trim());
  const resultados = texto.length < 2 ? [] : disponibles
    .filter((c) => !seleccion.includes(c.id))
    .filter((c) => [c.cliente_nombre, c.cliente_identificacion, c.codigo_deportista, c.numero].some((v) => normalizar(v).includes(texto)))
    .slice(0, 8);

  const saldoCobro = Math.round(elegidas.reduce((total, cuenta) => total + saldoDe(cuenta), 0) * 100) / 100;
  const cobro = usePagosCobro(saldoCobro);
  const { reiniciarPagos } = cobro;

  useEffect(() => {
    if (!open) return;
    setBusqueda('');
    setSeleccion([]);
    setPagadorId('');
    setObservaciones('');
    setObservacionesAuto(true);
    reiniciarPagos();
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return undefined;
    let vigente = true;
    ventaServicio.obtenerRenovacionesPorAdelantar()
      .then((respuesta) => { if (vigente) { setAdelantos(respuesta.datos || []); setErrorAdelantos(false); } })
      .catch(() => { if (vigente) { setAdelantos([]); setErrorAdelantos(true); } });
    return () => { vigente = false; };
  }, [open]);

  // Si quien pagaba ya no está entre las cuentas elegidas, se propone el primero.
  useEffect(() => {
    if (!pagadores.some((p) => Number(p.id) === Number(pagadorId))) setPagadorId(pagadores[0]?.id ?? '');
  }, [pagadores, pagadorId]);

  const observacionSugerida = pagador && elegidas.length > 1
    ? `Cobro conjunto pagado por ${pagador.nombre}: ${elegidas.map((c) => `${c.cliente_nombre} ${c.numero} (${dinero(saldoDe(c))})`).join('; ')}. Total ${dinero(saldoCobro)}${cobro.metodosTexto ? `. Pago: ${cobro.metodosTexto}` : ''}.`
    : '';
  const observacionesVista = observacionesAuto ? observacionSugerida : observaciones;

  const agregar = (cuenta) => { setSeleccion((actual) => [...actual, cuenta.id]); setBusqueda(''); };
  const quitar = (id) => setSeleccion((actual) => actual.filter((x) => x !== id));

  const cobrar = async () => {
    if (elegidas.length < 2) {
      avisar('Agrega al menos dos cuentas para un cobro conjunto.', 'warning');
      return;
    }
    const problema = cobro.errorPagos();
    if (problema) {
      avisar(problema, 'warning');
      return;
    }
    if (conAdelanto && cobro.totalPagos < saldoCobro) {
      avisar(`Un cobro con renovaciones por adelantado se paga completo: el total es ${dinero(saldoCobro)}.`, 'warning');
      return;
    }
    setGuardando(true);
    try {
      const response = await ventaServicio.cobrarGrupoPos({
        conjunto: true,
        responsable_persona_id: Number(pagadorId),
        venta_ids: elegidas.filter((c) => !c.por_adelantado).map((c) => c.id),
        cuota_ids: elegidas.filter((c) => c.por_adelantado).map((c) => c.cuota_id),
        observaciones: observacionesVista || null,
        pagos: cobro.pagosParaEnviar().map(({ metodo_pago, monto, efectivo_recibido, referencia, institucion_financiera_id }) => ({ metodo_pago, monto, efectivo_recibido, referencia, institucion_financiera_id })),
      });
      onCobrado(response.datos || response);
    } catch (error) {
      const datos = error.response?.data || {};
      const errores = datos.errors || datos.errores;
      avisar((errores ? Object.values(errores).flat().find(Boolean) : null) || datos.mensaje || datos.message || 'No se pudo registrar el cobro conjunto.',
        error.response?.status === 422 ? 'warning' : 'error');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Dialog open={open} onClose={() => !guardando && onClose()} fullWidth maxWidth="sm"
      slotProps={{ paper: { sx: { borderRadius: 1.5 } } }}>
      <DialogTitle sx={{ px: 2.2, py: 1.45, borderBottom: '1px solid #e5e7eb' }}>
        <Typography component="div" variant="subtitle1" fontWeight={950}>Cobro conjunto</Typography>
        <Typography variant="caption" color="text.secondary">
          Un solo pago para cuentas de varios clientes (pareja, familia, amigos). Cada membresía queda pagada y activa por separado.
        </Typography>
      </DialogTitle>
      <DialogContent sx={{ px: 2.2, pt: '16px !important' }}>
        <TextField fullWidth size="small" value={busqueda} onChange={(e) => setBusqueda(e.target.value)}
          label="Agregar cuenta" placeholder="Nombre, identificación o número de cuenta"
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchOutlinedIcon sx={{ color: '#B18510' }} /></InputAdornment> } }} />
        {texto.length >= 2 ? (
          <Box sx={{ border: '1px solid #e5e5e5', borderTop: 0, borderRadius: '0 0 6px 6px', maxHeight: 230, overflowY: 'auto' }}>
            {resultados.length ? resultados.map((cuenta, indice) => (
              <Stack key={cuenta.id} direction="row" spacing={1} onClick={() => agregar(cuenta)}
                sx={{ alignItems: 'center', px: 1.2, py: .8, cursor: 'pointer', borderTop: indice ? '1px solid #f0f0f0' : 'none', '&:hover': { bgcolor: '#fffaf0' } }}>
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography variant="body2" sx={{ fontWeight: 850 }} noWrap>{cuenta.cliente_nombre}</Typography>
                  <Typography variant="caption" color="text.secondary" noWrap display="block">{cuenta.numero} · {conceptoCuenta(cuenta)}</Typography>
                  {cuenta.por_adelantado ? <Typography component="div" variant="caption" sx={{ color: '#8a6300', fontWeight: 850 }}>{textoAdelanto(cuenta)}</Typography> : null}
                </Box>
                <Typography variant="body2" sx={{ fontWeight: 900 }}>{dinero(saldoDe(cuenta))}</Typography>
              </Stack>
            )) : (
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', px: 1.2, py: 1 }}>No hay cuentas abiertas ni renovaciones por adelantar con ese dato.</Typography>
            )}
          </Box>
        ) : null}

        <Typography variant="subtitle2" sx={{ fontWeight: 950, mt: 2, mb: .8 }}>Cuentas a cobrar</Typography>
        {elegidas.length ? (
          <Box sx={{ border: '1px solid #e5e5e5', borderRadius: 1.5, overflow: 'hidden' }}>
            {elegidas.map((cuenta, indice) => (
              <Stack key={cuenta.id} direction="row" spacing={1}
                sx={{ alignItems: 'center', px: 1, py: .8, borderTop: indice ? '1px solid #f0f0f0' : 'none' }}>
                <Checkbox size="small" checked onChange={() => quitar(cuenta.id)} sx={{ p: .4, '&.Mui-checked': { color: '#B18510' } }}
                  slotProps={{ input: { 'aria-label': `Quitar la cuenta de ${cuenta.cliente_nombre}` } }} />
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography variant="body2" sx={{ fontWeight: 850 }} noWrap>{cuenta.cliente_nombre}</Typography>
                  <Typography variant="caption" color="text.secondary" noWrap display="block">{cuenta.numero} · {conceptoCuenta(cuenta)}</Typography>
                  {cuenta.por_adelantado ? <Typography component="div" variant="caption" sx={{ color: '#8a6300', fontWeight: 850 }}>{textoAdelanto(cuenta)}</Typography> : null}
                </Box>
                <Typography variant="body2" sx={{ fontWeight: 900 }}>{dinero(saldoDe(cuenta))}</Typography>
              </Stack>
            ))}
          </Box>
        ) : (
          <Alert severity="info">Busca y agrega la cuenta de cada cliente que entra en este pago.</Alert>
        )}
        {conAdelanto ? (
          <Alert severity="info" sx={{ mt: 1 }}>La cuenta por adelantado se crea al confirmar el cobro y se paga completa. El período se activa solo el día que empieza.</Alert>
        ) : null}
        {errorAdelantos ? (
          <Alert severity="warning" sx={{ mt: 1 }}>No se pudieron consultar las renovaciones por adelantar. Las cuentas abiertas sí se pueden cobrar.</Alert>
        ) : null}
        {elegidas.length === 1 ? (
          <Alert severity="warning" sx={{ mt: 1 }}>Agrega al menos otra cuenta. Si paga una sola persona, cóbrala con «Abrir cuenta».</Alert>
        ) : null}

        {pagadores.length ? (
          <TextField select fullWidth size="small" label="¿Quién realiza el pago?" value={pagadorId}
            onChange={(e) => setPagadorId(e.target.value)} sx={{ mt: 1.6 }}
            helperText="El cobro y el comprobante quedan a nombre de esta persona.">
            {pagadores.map((p) => <MenuItem key={p.id} value={p.id}>{p.nombre}</MenuItem>)}
          </TextField>
        ) : null}

        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mt: 1.2, pt: 1, borderTop: '1px solid #dfe4ea' }}>
          <Typography variant="h6" fontWeight={900}>Total</Typography>
          <Typography variant="h5" fontWeight={900}>{dinero(saldoCobro)}</Typography>
        </Stack>

        {elegidas.length > 1 ? (
          <>
            <Typography variant="subtitle2" sx={{ fontWeight: 950, mt: 2, mb: 1.2 }}>Método de pago</Typography>
            <PagosCobroEditor cobro={cobro} saldoCobro={saldoCobro} />
            <TextField fullWidth multiline minRows={2} size="small" label="Observaciones" value={observacionesVista}
              onChange={(e) => { setObservaciones(e.target.value); setObservacionesAuto(false); }}
              sx={{ mt: 1.6 }} helperText="Se arma con el detalle del cobro; puedes editarla." />
          </>
        ) : null}
      </DialogContent>
      <DialogActions sx={{ px: 2.2, py: 1.2, borderTop: '1px solid #e5e7eb', gap: 1 }}>
        <BotonCancelar onClick={onClose} disabled={guardando} />
        <Button variant="outlined" onClick={cobrar}
          disabled={guardando || elegidas.length < 2 || !pagadorId || cobro.totalPagos <= 0 || cobro.excedentePagos > 0}
          startIcon={guardando ? <CircularProgress size={17} color="inherit" /> : <PointOfSaleOutlinedIcon />}
          sx={dbanuStyles.saveButton}>
          {guardando ? 'Cobrando…' : `Cobrar ${dinero(cobro.totalPagos)}`}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
