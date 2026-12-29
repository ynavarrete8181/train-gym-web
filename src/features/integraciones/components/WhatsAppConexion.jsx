import { useEffect, useState } from 'react'
import { Alert, Box, Button, Chip, FormControlLabel, Paper, Stack, Switch, TextField, Typography } from '@mui/material'
import { configurarWhatsApp, obtenerEstadoWhatsApp, probarWhatsApp } from '../services/integracionService.js'

const vacio = { phone_number_id: '', waba_id: '', token: '', app_secret: '', verify_token: '', plantilla: '', idioma: '', version: '' }
const SECRETOS = { token: 'Token del usuario del sistema', app_secret: 'Secreto de la app', verify_token: 'Token de verificación del webhook' }

const mensajeDe = (error, generico) => {
  const datos = error?.response?.data || {}
  const errores = datos.errors || datos.errores
  return (errores ? Object.values(errores).flat().find(Boolean) : null) || datos.mensaje || datos.message || generico
}

/**
 * WhatsApp de Meta: credenciales cifradas, plantilla aprobada y prueba de conexión.
 * Los secretos nunca vuelven del servidor; un campo vacío conserva el valor guardado.
 */
export function WhatsAppConexion() {
  const [estado, setEstado] = useState(null)
  const [form, setForm] = useState(vacio)
  const [ocupado, setOcupado] = useState(false)
  const [mensaje, setMensaje] = useState(null)

  const aplicar = (datos) => {
    setEstado(datos)
    setForm({ ...vacio, phone_number_id: datos?.phone_number_id || '', waba_id: datos?.waba_id || '', plantilla: datos?.plantilla || '', idioma: datos?.idioma || '', version: datos?.version || '' })
  }
  useEffect(() => { obtenerEstadoWhatsApp().then(aplicar).catch(() => setMensaje({ tipo: 'error', texto: 'No se pudo consultar WhatsApp.' })) }, [])

  const campo = (nombre) => (e) => setForm((prev) => ({ ...prev, [nombre]: e.target.value }))
  const ejecutar = async (accion, generico) => {
    setOcupado(true)
    setMensaje(null)
    try {
      await accion()
    } catch (error) {
      setMensaje({ tipo: error?.response?.status === 422 ? 'warning' : 'error', texto: mensajeDe(error, generico) })
    } finally {
      setOcupado(false)
    }
  }

  const guardar = (activo) => ejecutar(async () => {
    aplicar(await configurarWhatsApp({ ...form, activo }))
    setMensaje({ tipo: 'success', texto: activo === undefined ? 'Configuración guardada.' : activo ? 'Envío por WhatsApp activado.' : 'Envío por WhatsApp desactivado.' })
  }, 'No se pudo guardar la configuración.')

  const probar = () => ejecutar(async () => {
    const resultado = await probarWhatsApp()
    setMensaje({ tipo: 'success', texto: resultado.mensaje })
    aplicar(await obtenerEstadoWhatsApp())
  }, 'No se pudo conectar con WhatsApp.')

  const guardados = estado?.secretos_guardados || []
  const etiquetaChip = estado?.activo ? 'Activo' : estado?.configurado ? 'Configurado · inactivo' : 'Sin configurar'

  return <Paper variant="outlined" sx={{ p: 2, mb: 2, borderRadius: 2 }}>
    <Stack spacing={1.5}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
        <Box>
          <Typography fontWeight={800}>Comprobantes por WhatsApp · Meta</Typography>
          <Typography variant="body2" color="text.secondary">Envía el comprobante en PDF al WhatsApp del cliente con una plantilla aprobada por Meta.</Typography>
        </Box>
        <Chip size="small" variant="outlined" color={estado?.activo ? 'success' : estado?.configurado ? 'warning' : 'default'} label={etiquetaChip} />
      </Stack>
      {mensaje && <Alert severity={mensaje.tipo}>{mensaje.texto}</Alert>}
      {estado?.ultima_prueba_mensaje && !mensaje ? (
        <Typography variant="caption" color={estado.ultima_prueba_estado === 'EXITOSA' ? 'success.main' : 'error.main'}>
          Última prueba: {estado.ultima_prueba_mensaje}
        </Typography>
      ) : null}

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' }, gap: 1.5 }}>
        <TextField size="small" label="Identificador del número (Phone number ID)" value={form.phone_number_id} onChange={campo('phone_number_id')} />
        <TextField size="small" label="Identificador de la cuenta (WABA ID)" value={form.waba_id} onChange={campo('waba_id')} />
        {Object.entries(SECRETOS).map(([clave, etiqueta]) => (
          <TextField key={clave} size="small" type="password" autoComplete="new-password" label={etiqueta} value={form[clave]} onChange={campo(clave)}
            helperText={guardados.includes(clave) ? 'Guardado. Déjalo vacío para conservarlo.' : 'No se volverá a mostrar.'} />
        ))}
        <TextField size="small" label="Nombre de la plantilla" value={form.plantilla} onChange={campo('plantilla')} helperText="Igual que en Meta, por ejemplo comprobante_pago." />
        <TextField size="small" label="Idioma de la plantilla" value={form.idioma} onChange={campo('idioma')} helperText="Código de Meta: es, es_EC o es_LA." />
        <TextField size="small" label="Versión de la API" value={form.version} onChange={campo('version')} helperText="Por ejemplo v23.0." />
      </Box>

      <Stack direction="row" gap={1} sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
        <Button variant="outlined" disabled={ocupado} onClick={() => guardar(undefined)}>Guardar</Button>
        <Button variant="outlined" disabled={ocupado || !estado?.configurado} onClick={probar}>Probar conexión</Button>
        <FormControlLabel sx={{ ml: { md: 'auto' } }} disabled={ocupado || !estado?.configurado}
          control={<Switch checked={Boolean(estado?.activo)} onChange={(e) => guardar(e.target.checked)} />}
          label="Envío activo" />
      </Stack>

      <Typography variant="caption" color="text.secondary">
        Webhook para Meta (estados de entrega): {estado?.webhook_url || '—'}. Usa el mismo token de verificación configurado aquí.
        La plantilla debe tener un encabezado de tipo documento y en el cuerpo {'{{1}}'} nombre, {'{{2}}'} total pagado y {'{{3}}'} número de comprobante.
      </Typography>
    </Stack>
  </Paper>
}
