import CheckOutlinedIcon from '@mui/icons-material/CheckOutlined'
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined'
import LockResetOutlinedIcon from '@mui/icons-material/LockResetOutlined'
import { Alert, Box, FormControlLabel, Radio, RadioGroup, Typography } from '@mui/material'
import { useState } from 'react'
import { ModalConfirmacion } from '../../../components/common/ModalConfirmacion.jsx'
import { generarClaveTemporalUsuario, restablecerClaveUsuario } from '../services/usuarioService.js'

const mensajeDe = (error) => {
  const datos = error.response?.data
  return Object.values(datos?.errors || datos?.errores || {}).flat()[0] || datos?.mensaje || 'No se pudo restablecer la contraseña.'
}
const fechaHora = (iso) => new Date(iso).toLocaleString('es-EC', { timeZone: 'America/Guayaquil', dateStyle: 'medium', timeStyle: 'short' })

const OPCIONES = [
  { value: 'correo', titulo: 'Enviar un enlace a su correo', ayuda: (u) => `Llega a ${u.email} y la persona crea su contraseña desde ahí.` },
  { value: 'temporal', titulo: 'Generar una clave temporal', ayuda: () => 'La ves aquí una sola vez y se la entregas tú. Al entrar, la app o la web le pide crear la suya.' },
]

/** Dos caminos para que alguien recupere el acceso: enlace por correo o clave temporal en pantalla. */
export function RestablecerClaveDialog({ usuario, onCerrar, onEnviado }) {
  const [medio, setMedio] = useState('correo')
  const [temporal, setTemporal] = useState(null)
  const [copiada, setCopiada] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')

  const confirmar = async () => {
    setOcupado(true)
    setError('')
    try {
      if (medio === 'temporal') {
        const { datos } = await generarClaveTemporalUsuario(usuario.id)
        setTemporal(datos)
      } else {
        await restablecerClaveUsuario(usuario.id)
        onEnviado('Correo de restablecimiento programado. Revisa el envío en Notificaciones → Historial.')
      }
    } catch (e) { setError(mensajeDe(e)) } finally { setOcupado(false) }
  }

  const copiar = async () => {
    try { await navigator.clipboard.writeText(temporal.clave); setCopiada(true) } catch { setError('No se pudo copiar. Selecciona la clave y cópiala a mano.') }
  }

  if (temporal) return <ModalConfirmacion open icono={<LockResetOutlinedIcon />} titulo="Clave temporal lista" descripcion={usuario.name}
    textoCancelar="Cerrar" textoConfirmar={copiada ? 'Copiada' : 'Copiar clave'} iconoConfirmar={copiada ? <CheckOutlinedIcon /> : <ContentCopyOutlinedIcon />}
    onClose={onCerrar} onConfirmar={copiar}>
    {error ? <Alert severity="error">{error}</Alert> : null}
    <Typography data-testid="clave-temporal" sx={{ fontFamily: 'monospace', fontSize: 26, fontWeight: 800, textAlign: 'center', letterSpacing: 1, py: 1.5, border: '1px dashed #94a3b8', borderRadius: 2, bgcolor: 'white', userSelect: 'all' }}>
      {temporal.clave}
    </Typography>
    <Typography variant="body2">Entra a la app con su cédula y esta clave{usuario.cedula ? '' : ' (no tiene cédula registrada: con su correo)'}; en la web, con su correo. Vence: {fechaHora(temporal.expira)}</Typography>
    <Alert severity="warning">No se volverá a mostrar. Entrégasela solo a esa persona.</Alert>
  </ModalConfirmacion>

  return <ModalConfirmacion open icono={<LockResetOutlinedIcon />} titulo="Restablecer contraseña" descripcion={usuario.name} cargando={ocupado}
    textoConfirmar={medio === 'correo' ? 'Sí, enviar' : 'Sí, generar'} onClose={onCerrar} onConfirmar={confirmar}>
    {error ? <Alert severity="error">{error}</Alert> : null}
    <RadioGroup value={medio} onChange={(e) => setMedio(e.target.value)} sx={{ gap: 1 }}>
      {OPCIONES.map((o) => <FormControlLabel key={o.value} value={o.value} control={<Radio />} disabled={ocupado}
        sx={{ m: 0, p: 1, alignItems: 'flex-start', bgcolor: 'white', border: '1px solid', borderColor: medio === o.value ? 'primary.main' : '#e2e8f0', borderRadius: 2 }}
        label={<Box sx={{ pt: 1 }}><Typography sx={{ fontWeight: 800, fontSize: 14 }}>{o.titulo}</Typography><Typography variant="caption" color="text.secondary">{o.ayuda(usuario)}</Typography></Box>} />)}
    </RadioGroup>
    <Typography variant="caption" color="text.secondary">En los dos casos se cierran las sesiones que tenga abiertas.</Typography>
  </ModalConfirmacion>
}
