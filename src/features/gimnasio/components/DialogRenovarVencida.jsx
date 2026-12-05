import { useEffect, useState } from 'react';
import { Alert, Box, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Divider,
  FormControlLabel, Radio, RadioGroup, TextField, Typography } from '@mui/material';
import { hoyEcuador } from '../../../utils/fechaLocal.js';
import UpdateOutlinedIcon from '@mui/icons-material/UpdateOutlined';
import { BotonCancelar } from '../../../components/common/BotonCancelar.jsx';
import { BotonGuardar } from '../../../components/common/BotonGuardar.jsx';
import { dbanuStyles } from '../../../styles/dbanuStyles.js';
import { formStyles } from '../../../styles/formStyles.js';
import { uiTokens } from '../../../styles/uiTokens.js';
import { gimnasioServicio } from '../services/gimnasioServicio.js';

const fecha = value => value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';
const dinero = value => `$${Number(value || 0).toFixed(2)}`;
const mensajeError = e => Object.values(e?.response?.data?.errors || e?.response?.data?.errores || {})
  .flat().find(Boolean) || e?.response?.data?.mensaje || e?.message || 'No se pudo renovar el contrato.';

function Dato({ label, value, destacado }) {
  return <Box sx={{ border: `1px solid ${destacado ? uiTokens.colores.acentoBorde : uiTokens.colores.borde}`,
    bgcolor: destacado ? uiTokens.colores.acentoSuave : 'background.paper', borderRadius: 1.5, p: 1.5 }}>
    <Typography variant="caption" color="text.secondary">{label}</Typography>
    <Typography fontWeight={850} variant="subtitle1">{value}</Typography>
  </Box>;
}

/**
 * Renueva un contrato VENCIDO hace pocos días sobre el mismo número de membresía: agrega el
 * período siguiente (desde el día después del fin o desde hoy), lo deja por cobrar en Ventas y,
 * si se marca, vuelve a encender la renovación automática.
 */
export function DialogRenovarVencida({ abierto, membresia, onCerrar, onActualizado }) {
  const [desde, setDesde] = useState('SIGUIENTE');
  const [otraFecha, setOtraFecha] = useState('');
  const [automatica, setAutomatica] = useState(true);
  const [motivo, setMotivo] = useState('');
  const [preview, setPreview] = useState(null);
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState('');
  const [procesando, setProcesando] = useState(false);
  const id = membresia?.id;

  useEffect(() => {
    setDesde('SIGUIENTE'); setOtraFecha(''); setAutomatica(true); setMotivo(''); setResultado(null); setError(''); setPreview(null);
  }, [id, abierto]);

  useEffect(() => {
    if (!abierto || !id || resultado) return;
    let vigente = true;
    setProcesando(true); setError('');
    gimnasioServicio.previsualizarRenovacionVencida(id, desde === 'OTRA' ? 'SIGUIENTE' : desde, desde === 'OTRA' ? otraFecha || null : null)
      .then((p) => { if (vigente) setPreview(p); })
      .catch((e) => { if (vigente) { setPreview(null); setError(mensajeError(e)); } })
      .finally(() => { if (vigente) setProcesando(false); });
    return () => { vigente = false; };
  }, [abierto, id, desde, otraFecha, resultado]);

  const guardar = async () => {
    if (!preview || procesando || motivo.trim().length < 8) return;
    setProcesando(true); setError('');
    try {
      setResultado(await gimnasioServicio.renovarVencida(id, {
        desde: desde === 'OTRA' ? 'SIGUIENTE' : desde,
        fecha_inicio: desde === 'OTRA' ? otraFecha || null : null,
        renovacion_automatica: automatica, motivo: motivo.trim(),
      }));
      try { await onActualizado?.(); } catch { /* el listado se refresca al volver a abrir */ }
    } catch (e) {
      setError(mensajeError(e));
    } finally { setProcesando(false); }
  };

  const p = resultado || preview;
  return <Dialog open={Boolean(abierto)} onClose={procesando ? undefined : onCerrar} fullWidth maxWidth="sm"
    slotProps={{ paper: { sx: { borderRadius: 2 } } }}>
    <DialogTitle sx={formStyles.modalHeader}>
      <Box sx={{ ...formStyles.modalIcono, bgcolor: uiTokens.colores.acentoSuave,
        border: `1px solid ${uiTokens.colores.acentoBorde}`, color: uiTokens.colores.textoFuerte }}>
        <UpdateOutlinedIcon/>
      </Box>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography fontWeight={850} variant="h6" fontSize={18}>
          {resultado ? 'Contrato renovado' : 'Renovar contrato vencido'}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {membresia?.codigo_contrato || 'Contrato'} · Se conserva el mismo número de membresía
        </Typography>
      </Box>
      {resultado && <Chip size="small" label="Guardado" color="success" variant="outlined"/>}
    </DialogTitle>
    <Divider/>
    <DialogContent sx={{ p: 2.5 }}>
      {error && <Alert severity="warning" sx={{ mb: 1.5 }}>{error}</Alert>}
      {!resultado && <>
        <Typography variant="body2" sx={{ mb: 1 }}>
          El contrato venció el <b>{fecha(p?.vigencia_actual || membresia?.fecha_fin)}</b>. ¿Desde cuándo empieza el nuevo período?
        </Typography>
        <RadioGroup value={desde} onChange={(e) => setDesde(e.target.value)} sx={{ mb: 1.5 }}>
          <FormControlLabel value="SIGUIENTE" control={<Radio size="small"/>} label={<Box>
            <Typography variant="body2" fontWeight={750}>Desde el día siguiente al vencimiento</Typography>
            <Typography variant="caption" color="text.secondary">Sin huecos: se cobra el mes completo desde que terminó.</Typography>
          </Box>}/>
          <FormControlLabel value="HOY" control={<Radio size="small"/>} label={<Box>
            <Typography variant="body2" fontWeight={750}>Desde hoy</Typography>
            <Typography variant="caption" color="text.secondary">Los días que no vino no se cobran; su día de pago pasa a ser hoy.</Typography>
          </Box>}/>
          <FormControlLabel value="OTRA" control={<Radio size="small"/>} label={<Box>
            <Typography variant="body2" fontWeight={750}>Otra fecha</Typography>
            <Typography variant="caption" color="text.secondary">Entre el día siguiente al vencimiento y hoy.</Typography>
          </Box>}/>
        </RadioGroup>
        {desde === 'OTRA' && <TextField size="small" type="date" fullWidth label="Inicio del nuevo período" sx={{ mb: 1.5 }}
          value={otraFecha || p?.fecha_inicio || ''} onChange={(e) => setOtraFecha(e.target.value)}
          slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: p?.fecha_inicio_minima, max: p?.fecha_inicio_maxima || hoyEcuador() } }} />}
      </>}
      {p && <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 1.25 }}>
        <Dato label="Nuevo período" value={`${fecha(p.fecha_inicio)} – ${fecha(p.fecha_fin)}`} destacado/>
        <Dato label="Importe del período" value={dinero(p.precio)}/>
        <Dato label="Vence el pago" value={fecha(p.fecha_vencimiento)}/>
        <Dato label="Días sin cubrir" value={p.dias_sin_cubrir ? `${p.dias_sin_cubrir} (no se cobran)` : 'Ninguno'}/>
      </Box>}
      {!resultado && p && <>
        {!membresia?.renovacion_automatica && <FormControlLabel sx={{ mt: 1.5 }}
          control={<Checkbox checked={automatica} onChange={(e) => setAutomatica(e.target.checked)}/>}
          label={<Box>
            <Typography variant="body2" fontWeight={750}>Encender la renovación automática</Typography>
            <Typography variant="caption" color="text.secondary">Los meses siguientes se renuevan solos 7 días antes del fin, si está al día.</Typography>
          </Box>}/>}
        <TextField multiline minRows={2} size="small" fullWidth required label="Motivo" sx={{ mt: 1.5 }}
          placeholder="Ej.: El cliente sigue entrenando en diciembre."
          helperText="Escribe al menos 8 caracteres. Queda en el historial del contrato."
          value={motivo} onChange={(e) => setMotivo(e.target.value)}/>
        <Alert severity="info" sx={{ mt: 1.5 }}>
          Se emitirá la venta del período para cobrarla en Ventas → Cuentas abiertas (el descuento vigente se aplica solo).
          Hasta que se cobre, el contrato queda en Pendiente de pago.
        </Alert>
      </>}
      {resultado && <Alert severity="success" sx={{ mt: 2 }}>
        {resultado.venta
          ? `Contrato renovado. La venta ${resultado.venta.numero} por ${dinero(resultado.venta.total)} está en Ventas → Cuentas abiertas para cobrarla.`
          : 'Contrato renovado.'}
      </Alert>}
    </DialogContent>
    <Divider/>
    <DialogActions sx={{ ...dbanuStyles.dialogActions, flexWrap: 'wrap' }}>
      <BotonCancelar texto={resultado ? 'Cerrar' : 'Cancelar'} disabled={procesando} onClick={onCerrar}/>
      {!resultado && <BotonGuardar texto="Renovar contrato" onClick={guardar} guardando={procesando}
        disabled={!preview || motivo.trim().length < 8}/>}
    </DialogActions>
  </Dialog>;
}
