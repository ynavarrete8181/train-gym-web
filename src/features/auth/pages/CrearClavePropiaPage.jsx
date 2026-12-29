import { Alert, Button, Stack } from '@mui/material'
import { useState } from 'react'
import { CampoClave } from '../../../components/common/CampoClave.jsx'
import { RequisitosClave } from '../../../components/common/RequisitosClave.jsx'
import { MarcoAcceso } from '../components/MarcoAcceso.jsx'
import { claveEsSegura } from '../../../utils/claveSegura.js'
import { cambiarClaveTemporal } from '../services/authService.js'

/** Se muestra en lugar del sistema mientras la cuenta tenga una clave temporal. */
export function CrearClavePropiaPage({ onListo, onSalir }) {
  const [form, setForm] = useState({ password_actual: '', password: '', password_confirmation: '' })
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const coinciden = form.password === form.password_confirmation
  const cambiar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value })

  const guardar = async (evento) => {
    evento.preventDefault()
    setGuardando(true)
    setError('')
    try {
      await cambiarClaveTemporal(form)
      await onListo()
    } catch (e) {
      const datos = e.response?.data
      setError(Object.values(datos?.errors || datos?.errores || {}).flat()[0] || datos?.mensaje || 'No se pudo cambiar la contraseña.')
    } finally { setGuardando(false) }
  }

  return (
    <MarcoAcceso titulo="Crea tu contraseña" descripcion="Entraste con una clave temporal. Cámbiala por una que solo tú conozcas.">
      <Stack component="form" onSubmit={guardar} spacing={2}>
        {error ? <Alert severity="error">{error}</Alert> : null}
        <CampoClave label="Clave temporal" autoComplete="off" required value={form.password_actual} onChange={cambiar('password_actual')} />
        <CampoClave label="Nueva contraseña" autoComplete="new-password" required value={form.password} onChange={cambiar('password')} />
        <CampoClave label="Repite la nueva contraseña" autoComplete="new-password" required value={form.password_confirmation} onChange={cambiar('password_confirmation')}
          error={Boolean(form.password_confirmation) && !coinciden} helperText={form.password_confirmation && !coinciden ? 'Todavía no coincide.' : ''} />
        <RequisitosClave valor={form.password} />
        <Button type="submit" size="large" variant="contained" disabled={guardando || !form.password_actual || !claveEsSegura(form.password) || !coinciden}
          sx={{ minHeight: 48, bgcolor: '#f5c400', color: '#111', fontWeight: 900, boxShadow: 'none', '&:hover': { bgcolor: '#ddb100' } }}>
          {guardando ? 'Guardando...' : 'Guardar y continuar'}
        </Button>
        <Button color="inherit" disabled={guardando} onClick={onSalir}>Cerrar sesión</Button>
      </Stack>
    </MarcoAcceso>
  )
}
