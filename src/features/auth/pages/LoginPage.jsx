import { LoginForm } from '../components/LoginForm.jsx'
import { MarcoAcceso } from '../components/MarcoAcceso.jsx'

export function LoginPage({ cargando, error, onLogin }) {
  return (
    <MarcoAcceso titulo="Iniciar sesión" descripcion="Ingresa con tu usuario asignado para acceder a Revive Sports.">
      <LoginForm cargando={cargando} error={error} onSubmit={onLogin} />
    </MarcoAcceso>
  )
}
