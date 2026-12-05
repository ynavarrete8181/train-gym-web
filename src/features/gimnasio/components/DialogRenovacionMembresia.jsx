import { useEffect, useState } from 'react';
import { Alert, Box, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  Divider, FormControlLabel, Stack, TextField, Typography } from '@mui/material';
import AutorenewOutlinedIcon from '@mui/icons-material/AutorenewOutlined';
import { BotonVistaPrevia } from '../../../components/common/BotonVistaPrevia.jsx';
import { BotonGuardar } from '../../../components/common/BotonGuardar.jsx';
import { BotonCancelar } from '../../../components/common/BotonCancelar.jsx';
import { dbanuStyles } from '../../../styles/dbanuStyles.js';
import { formStyles } from '../../../styles/formStyles.js';
import { uiTokens } from '../../../styles/uiTokens.js';
import { gimnasioServicio } from '../services/gimnasioServicio.js';

const fecha = value => value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';
const mensajeError = e => Object.values(e?.response?.data?.errors || e?.response?.data?.errores || {})
  .flat().find(Boolean) || e?.response?.data?.mensaje || e?.message || 'No se pudo procesar la renovación.';

function Dato({ label, value, destacado }) {
  return <Box sx={{ border: `1px solid ${destacado ? uiTokens.colores.acentoBorde : uiTokens.colores.borde}`,
    bgcolor: destacado ? uiTokens.colores.acentoSuave : 'background.paper',
    borderRadius: 1.5, p: 1.5 }}>
    <Typography variant="caption" color="text.secondary">{label}</Typography>
    <Typography fontWeight={850} variant="subtitle1">{value}</Typography>
  </Box>;
}

/** Renueva el MISMO contrato: una cuota programada; con «Cobrar ahora» emite ya su venta. */
export function DialogRenovacionMembresia({ abierto, membresia, onCerrar, onActualizado, integrado = false }) {
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const [procesando, setProcesando] = useState(false);
  const [guardado, setGuardado] = useState(false);
  const [cobrarAhora, setCobrarAhora] = useState(false);
  const [fechaInicio, setFechaInicio] = useState('');
  const id = membresia?.id;

  useEffect(() => {
    setPreview(null); setError(''); setGuardado(false); setCobrarAhora(false); setFechaInicio('');
  }, [id, abierto]);

  const previsualizar = async (fecha = fechaInicio) => {
    if (!id) return;
    setProcesando(true); setError('');
    try {
      const p = await gimnasioServicio.previsualizarRenovacionProgramada(id, fecha || null);
      setPreview(p); setFechaInicio(p.fecha_inicio);
    } catch (e) { setError(mensajeError(e)); }
    finally { setProcesando(false); }
  };
  const guardar = async () => {
    if (!preview?.confirmable || procesando || !id) return;
    setProcesando(true); setError('');
    try {
      const resultado = await gimnasioServicio.registrarRenovacionProgramada(id, { cobrar_ahora: cobrarAhora, fecha_inicio: fechaInicio || null });
      setPreview(resultado); setGuardado(true);
      try { await onActualizado?.(); }
      catch { setError('Renovación guardada. Actualiza el listado para ver los nuevos períodos.'); }
    } catch (e) {
      setError(mensajeError(e));
    } finally { setProcesando(false); }
  };

  const Contenido = integrado ? Box : DialogContent;
  const Acciones = integrado ? Box : DialogActions;

  const contenido = <>

    {!integrado && <DialogTitle sx={formStyles.modalHeader}>
      <Box sx={{ ...formStyles.modalIcono, bgcolor: uiTokens.colores.acentoSuave,
        border: `1px solid ${uiTokens.colores.acentoBorde}`, color: uiTokens.colores.textoFuerte }}>
        <AutorenewOutlinedIcon/>
      </Box>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography fontWeight={850} variant="h6" fontSize={18}>
          {guardado ? 'Renovación registrada' : 'Renovar membresía'}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {membresia?.codigo_contrato || 'Contrato'} · Se conserva el mismo número de membresía
        </Typography>
      </Box>
      {guardado && <Chip size="small" label="Guardada" color="success" variant="outlined"/>}
    </DialogTitle>}
    {!integrado && <Divider/>}
    <Contenido sx={integrado ? { px: 0, py: 1 } : { p: 2.5 }}>
      {integrado && <Typography variant="subtitle2" fontWeight={800} sx={{ mb: 1.5 }}>
        Nueva renovación
      </Typography>}
      {!integrado && <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        Se añadirá un período al contrato actual. Las cuotas pagadas y las ventas emitidas permanecen intactas.
      </Typography>}
      {error && <Alert severity={guardado ? 'info' : 'warning'} sx={{ mb: 1.5 }}>{error}</Alert>}
      {preview ? <>
        {!guardado && <TextField size="small" type="date" fullWidth label="Inicio del nuevo período" sx={{ mb: 1.5 }}
          value={fechaInicio} disabled={procesando}
          onChange={(e) => { if (e.target.value) previsualizar(e.target.value); }}
          slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: preview.fecha_inicio_minima, max: preview.fecha_inicio_maxima } }}
          helperText={`Desde el ${fecha(preview.fecha_inicio_minima)} (día siguiente al fin) hasta el ${fecha(preview.fecha_inicio_maxima)}. Si lo mueves, los días intermedios no se cobran ni dan acceso.`} />}
        {preview.dias_sin_cubrir > 0 && <Alert severity="warning" sx={{ mb: 1.5 }}>
          Quedan {preview.dias_sin_cubrir} días sin cubrir ({fecha(preview.fecha_inicio_minima)} al día anterior al {fecha(preview.fecha_inicio)}): no se cobran y no dan acceso. Desde ahora su día de pago será el {preview.dia_pago}.
        </Alert>}
        <Box sx={{ display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2,minmax(0,1fr))' }, gap: 1.25 }}>
          <Dato label="Período nuevo" value={`N.º ${preview.numero_periodo_nuevo}`} destacado/>
          <Dato label="Importe pactado" value={`$${Number(preview.precio || 0).toFixed(2)}`}/>
          <Dato label="Inicio nuevo período" value={fecha(preview.fecha_inicio)}/>
          <Dato label="Fin nuevo período" value={fecha(preview.fecha_fin)} destacado/>
          <Dato label="Emisión programada" value={fecha(preview.fecha_emision)}/>
          <Dato label="Vencimiento de cuota" value={fecha(preview.fecha_vencimiento)}/>
        </Box>
        {!guardado && <FormControlLabel sx={{ mt: 1.5 }}
          control={<Checkbox checked={cobrarAhora} onChange={(e) => setCobrarAhora(e.target.checked)} />}
          label={<Box>
            <Typography variant="body2" fontWeight={750}>Cobrar ahora</Typography>
            <Typography variant="caption" color="text.secondary">
              El cliente paga hoy: se emite ya la venta para cobrarla en Ventas. Vence el {fecha(preview.fecha_vencimiento)} y el período se activa el {fecha(preview.fecha_inicio)}.
            </Typography>
          </Box>} />}
        <Alert severity={guardado ? 'success' : 'info'} sx={{ mt: 2 }}>
          {guardado
            ? (preview?.venta_anticipada
              ? `Renovación registrada. Venta ${preview.venta_anticipada.numero} por $${Number(preview.venta_anticipada.total || 0).toFixed(2)} lista para cobrar en Ventas → Cuentas abiertas.`
              : 'Se agregó un nuevo período y su cuota al contrato original.')
            : 'Vista previa calculada por Laravel. No se ha creado ninguna cuota ni venta todavía.'}
        </Alert>
      </> : !integrado ? <Alert severity="info">
        Pulsa Vista previa para consultar si el contrato puede renovarse, las fechas y la próxima cuota.
      </Alert> : null}
    </Contenido>
    {!integrado && <Divider/>}
    <Acciones sx={integrado ? {
      display: 'flex', justifyContent: 'flex-end', gap: 1.25,
      flexWrap: 'wrap', pt: 2, px: 0,
    } : { ...dbanuStyles.dialogActions, flexWrap: 'wrap' }}>
      <BotonCancelar texto={integrado ? 'Cancelar' : 'Cerrar'} disabled={procesando} onClick={onCerrar}/>
      {!guardado && <BotonVistaPrevia onClick={() => previsualizar()} cargando={procesando} disabled={procesando}/>}
      {!guardado && <BotonGuardar texto="Guardar" onClick={guardar}
        disabled={!preview?.confirmable} guardando={procesando}/>}
    </Acciones>
  </>;

  if (integrado) {
    return abierto ? <Box sx={{ width: '100%', minWidth: 0 }}>{contenido}</Box> : null;
  }
  return <Dialog open={Boolean(abierto)} onClose={procesando ? undefined : onCerrar}
    fullWidth maxWidth="sm" slotProps={{ paper: { sx: { borderRadius: 2 } } }}>
    {contenido}
  </Dialog>;
}
