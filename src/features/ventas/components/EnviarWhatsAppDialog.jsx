import { useEffect, useState } from 'react';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import { Box, Stack, TextField, Typography } from '@mui/material';
import { ModalConfirmacion } from '../../../components/common/ModalConfirmacion.jsx';
import { StatusChip } from '../../../components/common/StatusChip.jsx';
import { ventaServicio } from '../services/ventaServicio.js';

const ESTADOS = { PROCESANDO: 'Enviando', ENVIADO: 'Enviado', ENTREGADO: 'Entregado', LEIDO: 'Leído', ERROR: 'No enviado' };
const colorEstado = (estado) => (estado === 'ERROR' ? 'bloqueado' : estado === 'LEIDO' || estado === 'ENTREGADO' ? 'activo' : 'pendiente');
const fechaHora = (valor) => (valor ? new Date(String(valor).replace(' ', 'T')).toLocaleString('es-EC', { dateStyle: 'short', timeStyle: 'short' }) : '');
const mensajeDe = (error, generico) => {
  const datos = error?.response?.data || {};
  const errores = datos.errors || datos.errores;
  return (errores ? Object.values(errores).flat().find(Boolean) : null) || datos.mensaje || datos.message || generico;
};

/**
 * Confirma el envío del comprobante por WhatsApp: muestra el celular del cliente (editable,
 * por ejemplo si paga otra persona) y los envíos anteriores con su estado de entrega.
 */
export function EnviarWhatsAppDialog({ comprobante, onClose, onEnviado, avisar }) {
  const [telefono, setTelefono] = useState('');
  const [historial, setHistorial] = useState([]);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!comprobante) return;
    setTelefono(comprobante.cliente_telefono || '');
    setHistorial([]);
    ventaServicio.historialWhatsAppComprobante(comprobante.id)
      .then((r) => setHistorial(r.datos || []))
      .catch(() => setHistorial([]));
  }, [comprobante]);

  const enviar = async () => {
    setEnviando(true);
    try {
      const r = await ventaServicio.enviarComprobanteWhatsApp(comprobante.id, telefono.trim() || null);
      onEnviado(`Comprobante ${comprobante.numero} enviado por WhatsApp a ${r.datos?.telefono_destino || telefono}.`);
    } catch (error) {
      avisar(mensajeDe(error, 'No se pudo enviar el comprobante por WhatsApp.'), error?.response?.status === 422 ? 'warning' : 'error');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <ModalConfirmacion
      open={Boolean(comprobante)}
      titulo="Enviar por WhatsApp"
      descripcion={comprobante ? `${comprobante.numero} · ${comprobante.cliente_nombre || 'Cliente'}. El cliente recibe el PDF del comprobante en su WhatsApp.` : ''}
      icono={<WhatsAppIcon />}
      textoConfirmar="Sí, enviar"
      iconoConfirmar={<WhatsAppIcon />}
      cargando={enviando}
      confirmarDeshabilitado={!telefono.trim()}
      onClose={onClose}
      onConfirmar={enviar}
    >
      <TextField fullWidth size="small" label="Celular del cliente" value={telefono} onChange={(e) => setTelefono(e.target.value)}
        placeholder="0991234567" helperText={comprobante?.cliente_telefono ? 'Tomado de la ficha del cliente; puedes cambiarlo.' : 'El cliente no tiene celular registrado: ingrésalo.'}
        sx={{ mt: 1 }} />
      {historial.length ? (
        <Box sx={{ mt: 1.5 }}>
          <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary' }}>Envíos anteriores</Typography>
          <Stack spacing={0.6} sx={{ mt: 0.5 }}>
            {historial.slice(0, 4).map((envio) => (
              <Stack key={envio.id} direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="caption" sx={{ display: 'block', fontWeight: 700 }}>+{envio.telefono_destino} · {fechaHora(envio.created_at)}</Typography>
                  {envio.mensaje_error ? <Typography variant="caption" color="error" sx={{ display: 'block' }}>{envio.mensaje_error}</Typography> : null}
                </Box>
                <StatusChip estado={colorEstado(envio.estado)} label={ESTADOS[envio.estado] || envio.estado} />
              </Stack>
            ))}
          </Stack>
        </Box>
      ) : null}
    </ModalConfirmacion>
  );
}
