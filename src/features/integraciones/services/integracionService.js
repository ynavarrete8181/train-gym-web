import { apiClient } from '../../../services/apiClient.js'

export async function obtenerIntegraciones() {
  const { data } = await apiClient.get('/base/integraciones')
  return data.datos
}

export async function guardarProveedor(payload, id) {
  const { data } = id
    ? await apiClient.put(`/base/integraciones/proveedores/${id}`, payload)
    : await apiClient.post('/base/integraciones/proveedores', payload)
  return data.datos
}

export async function guardarServicio(payload, id) {
  const { data } = id
    ? await apiClient.put(`/base/integraciones/servicios/${id}`, payload)
    : await apiClient.post('/base/integraciones/servicios', payload)
  return data.datos
}

export async function guardarCredencial(payload, id) {
  const { data } = id
    ? await apiClient.put(`/base/integraciones/credenciales/${id}`, payload)
    : await apiClient.post('/base/integraciones/credenciales', payload)
  return data.datos
}

export async function obtenerCredencial(id) {
  const { data } = await apiClient.get(`/base/integraciones/credenciales/${id}`)
  return data.datos
}

export async function probarCredencial(id) {
  const { data } = await apiClient.post(`/base/integraciones/credenciales/${id}/probar`)
  return data.datos
}

export async function obtenerEstadoGmail() {
  const { data } = await apiClient.get('/base/integraciones/gmail/estado')
  return data.datos
}

export async function configurarGmail(payload) {
  const { data } = await apiClient.post('/base/integraciones/gmail/configurar', payload)
  return data.datos
}

export async function conectarGmail() {
  const { data } = await apiClient.post('/base/integraciones/gmail/conectar')
  return data.datos
}

export async function desconectarGmail() {
  const { data } = await apiClient.post('/base/integraciones/gmail/desconectar')
  return data.datos
}

export async function obtenerEstadoWhatsApp() {
  const { data } = await apiClient.get('/base/integraciones/whatsapp/estado')
  return data.datos
}

export async function configurarWhatsApp(payload) {
  const { data } = await apiClient.post('/base/integraciones/whatsapp/configurar', payload)
  return data.datos
}

export async function probarWhatsApp() {
  const { data } = await apiClient.post('/base/integraciones/whatsapp/probar')
  return data.datos
}
