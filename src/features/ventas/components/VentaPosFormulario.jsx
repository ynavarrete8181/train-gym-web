import { useEffect, useMemo, useState } from 'react';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import AddShoppingCartOutlinedIcon from '@mui/icons-material/AddShoppingCartOutlined';
import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import FitnessCenterOutlinedIcon from '@mui/icons-material/FitnessCenterOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import LocalActivityOutlinedIcon from '@mui/icons-material/LocalActivityOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import AppsOutlinedIcon from '@mui/icons-material/AppsOutlined';
import PointOfSaleOutlinedIcon from '@mui/icons-material/PointOfSaleOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import RemoveOutlinedIcon from '@mui/icons-material/RemoveOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import {
  Alert,
  CircularProgress,
  Autocomplete,
  Avatar,
  Box,
  Button,
  Chip,
  Divider,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material';
import { BotonVolver } from '../../../components/common/BotonVolver.jsx';
import { NotificacionSnackbar } from '../../../components/common/NotificacionSnackbar.jsx';
import { PageHeader } from '../../../components/common/PageHeader.jsx';
import { dbanuStyles } from '../../../styles/dbanuStyles.js';
import { uiTokens } from '../../../styles/uiTokens.js';
import { ventaServicio } from '../services/ventaServicio.js';
import { hoyEcuador } from '../../../utils/fechaLocal.js';

const DIAS_ATRAS_PASE = 30;
const sumarDias = (iso, dias) => {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10);
};
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import SwapHorizOutlinedIcon from '@mui/icons-material/SwapHorizOutlined';
import { BotonCancelar } from '../../../components/common/BotonCancelar.jsx';
import { PagosCobroEditor, usePagosCobro } from './PagosCobroEditor.jsx';

const tipos = [
  { value: 'MEMBRESIA', label: 'Membresías', icono: <BadgeOutlinedIcon fontSize="small" /> },
  { value: 'PRODUCTO', label: 'Productos', icono: <Inventory2OutlinedIcon fontSize="small" /> },
];

const dinero = (valor) => `$${Number(valor || 0).toFixed(2)}`;
const fechaHora = (valor) => (valor ? new Date(valor).toLocaleString('es-EC') : '—');
const DORADO_REVIVE = uiTokens.colores.acento;
const DORADO_REVIVE_OSCURO = uiTokens.colores.acentoOscuro;
const NEGRO_REVIVE = uiTokens.colores.textoFuerte;
const DORADO_SUAVE = uiTokens.colores.acentoSuave;

const inicialesCliente = (nombre = '') => String(nombre)
  .trim()
  .split(/\s+/)
  .filter(Boolean)
  .slice(0, 2)
  .map((parte) => parte.charAt(0).toLocaleUpperCase('es'))
  .join('') || 'CL';

const fotoCliente = (cliente) => {
  const valor = cliente?.foto_url || cliente?.foto_perfil_url || cliente?.avatar_url || null;
  return typeof valor === 'string' && /^https?:\/\//i.test(valor) ? valor : undefined;
};

// Opción fija del buscador: venta sin cliente registrado (identificación del SRI para consumidor final).
const CONSUMIDOR_FINAL = { id: null, consumidorFinal: true, nombre: 'Consumidor final', identificacion: '9999999999' };

const detalleCliente = (cliente) => [
  cliente?.identificacion || 'Sin identificación',
  cliente?.codigo || null,
  cliente?.telefono || null,
].filter(Boolean).join(' · ');

export function VentaPosFormulario({ onVolver, onGuardado, ventaInicial = null }) {
  const esCuentaAbierta = Boolean(ventaInicial?.id);
  const [contexto, setContexto] = useState({ turno: null, clientes: [], servicios: [], planes: [], membresias: [], productos: [] });
  const [cargando, setCargando] = useState(true);
  const [errorContexto, setErrorContexto] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [tipo, setTipo] = useState('MEMBRESIA');
  const [categoriaProducto, setCategoriaProducto] = useState('TODAS');
  const [cliente, setCliente] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [carrito, setCarrito] = useState([]);
  const [descuento, setDescuento] = useState(0);
  const [beneficioPos, setBeneficioPos] = useState(null);
  const [cotizacionesCliente, setCotizacionesCliente] = useState({});
  const [cotizandoBeneficio, setCotizandoBeneficio] = useState(false);
  const [errorBeneficio, setErrorBeneficio] = useState('');
  // Pases diarios con fecha de uso: cada línea se cotiza con el descuento vigente en su día.
  const [cotizacionesPases, setCotizacionesPases] = useState({});
  const [cotizandoPases, setCotizandoPases] = useState(false);
  const [errorPases, setErrorPases] = useState('');
  const [impuesto, setImpuesto] = useState(0);
  const [observaciones, setObservaciones] = useState('');
  const [observacionesAuto, setObservacionesAuto] = useState(true);
  const [notificacion, setNotificacion] = useState({ mensaje: '', tipo: 'info' });

  const tiposVisibles = esCuentaAbierta ? [] : tipos;
  const esConsumidorFinal = Boolean(cliente?.consumidorFinal);
  const opcionesCliente = useMemo(() => [CONSUMIDOR_FINAL, ...(contexto.clientes || [])], [contexto.clientes]);

  const categoriasProducto = useMemo(() => {
    const nombres = (contexto.productos || [])
      .map((item) => item.categoria)
      .filter(Boolean);
    return ['TODAS', ...Array.from(new Set(nombres)).sort((a, b) => a.localeCompare(b, 'es'))];
  }, [contexto.productos]);

  const avisar = (mensaje, tipoAviso = 'info') => setNotificacion({ mensaje, tipo: tipoAviso });

  useEffect(() => {
    const cargar = async () => {
      setCargando(true);
      setErrorContexto('');
      try {
        const response = await ventaServicio.obtenerContextoPos();
        const datosContexto = response.datos || response || {};
        setContexto(datosContexto);

        if (ventaInicial?.id) {
          const clienteCuenta = (datosContexto.clientes || []).find((item) => Number(item.id) === Number(ventaInicial.cliente_id));
          setCliente(clienteCuenta || (ventaInicial.cliente_id ? {
            id: ventaInicial.cliente_id,
            nombre: ventaInicial.cliente_nombre || 'Cliente',
            codigo: ventaInicial.codigo_deportista || '',
          } : null));
          setDescuento(Number(ventaInicial.descuento || 0));
          setImpuesto(Number(ventaInicial.impuesto || 0));
          setObservaciones(ventaInicial.observaciones || '');
          setObservacionesAuto(!ventaInicial.observaciones);
          setCarrito((ventaInicial.detalles || []).map((fila, indice) => {
            const contractual = Boolean(ventaInicial.membresia_id) && (
              String(fila.tipo_item || '').toUpperCase() === 'MEMBRESIA'
              || (!fila.tipo_item && indice === 0)
            );
            const tipoItem = String(fila.tipo_item || (contractual ? 'MEMBRESIA' : 'OTRO')).toUpperCase();
            return {
              clave: `CUENTA-${fila.id || indice}`,
              tipo: tipoItem,
              referencia_id: fila.referencia_id || (contractual ? ventaInicial.membresia_plan_id : null),
              membresia_id: contractual ? ventaInicial.membresia_id : null,
              producto_id: fila.producto_id || null,
              descripcion: fila.descripcion,
              cantidad: Number(fila.cantidad || 1),
              precio_unitario: Number(fila.precio_unitario || 0),
              total_linea: Number(fila.total_linea || 0),
              bloqueado: contractual,
            };
          }));
        }
      } catch (error) {
        const mensaje = error.response?.data?.mensaje || 'No se pudo cargar el contexto de venta.';
        setErrorContexto(mensaje);
        avisar(mensaje, 'error');
      } finally {
        setCargando(false);
      }
    };
    cargar();
  }, [ventaInicial?.id]);

  // Al seleccionar al cliente, mostrar en el catálogo sus pases asignados
  // con el precio y descuento de la sede del turno ANTES de añadir al carrito.
  useEffect(() => {
    // En una cuenta abierta solo se cotiza su pase, para mostrar su descuento como en una venta nueva.
    const paseDeLaCuenta = esCuentaAbierta && ventaInicial?.membresia_id
      ? (contexto.membresias || []).find((m) => Number(m.id) === Number(ventaInicial.membresia_id) && m.tipo_producto === 'PASE_DIARIO')
      : null;
    if (!cliente?.id || !contexto.turno?.id || (esCuentaAbierta && !paseDeLaCuenta)) {
      setCotizacionesCliente({});
      return undefined;
    }
    let activo = true;
    setCotizacionesCliente({});
    const asignadas = paseDeLaCuenta ? [paseDeLaCuenta] : (contexto.membresias || []).filter((m) =>
      Number(m.cliente_id) === Number(cliente.id) && m.cobro_disponible !== false);
    Promise.all(asignadas.map(async (m) => {
      try {
        const res = await ventaServicio.cotizarBeneficioPos({
          cliente_id: cliente.id, plan_id: m.plan_id, membresia_id: m.id,
        });
        return [m.id, { datos: res.datos || res }];
      } catch (error) {
        const errores = error.response?.data?.errors;
        return [m.id, { error: (errores ? Object.values(errores).flat()[0] : null)
          || error.response?.data?.mensaje || 'No se pudo cotizar esta membresía.' }];
      }
    })).then((resultados) => {
      if (activo) setCotizacionesCliente(Object.fromEntries(resultados));
    });
    return () => { activo = false; };
  }, [cliente?.id, contexto.membresias, contexto.turno?.id, esCuentaAbierta]);

  const itemConBeneficio = useMemo(() => carrito.find((item) => item.tipo === 'MEMBRESIA' && item.membresia_id), [carrito]);
  const lineasPase = useMemo(() => carrito.filter((item) => item.tipo === 'PASE_DIARIO'), [carrito]);
  // Cuenta abierta de un pase diario: su pase, para agregarle más días.
  const paseCuenta = useMemo(() => (esCuentaAbierta && ventaInicial?.membresia_id
    ? (contexto.membresias || []).find((m) => Number(m.id) === Number(ventaInicial.membresia_id) && m.tipo_producto === 'PASE_DIARIO' && !m.requiere_entrenador) || null
    : null), [esCuentaAbierta, ventaInicial?.membresia_id, contexto.membresias]);
  const clavePases = cliente?.id && lineasPase.length
    ? `${cliente.id}|${lineasPase.map((l) => `${l.referencia_id}:${l.fecha_uso}`).join(',')}` : '';

  useEffect(() => {
    const descuentoBase = esCuentaAbierta ? Number(ventaInicial?.descuento || 0) : 0;
    if (!clavePases) {
      setCotizacionesPases({}); setErrorPases(''); setCotizandoPases(false);
      if (esCuentaAbierta && contexto.turno?.id) setDescuento(descuentoBase);
      return undefined;
    }
    let activo = true;
    setCotizandoPases(true); setErrorPases('');
    Promise.all(lineasPase.map(async (linea) => {
      const res = await ventaServicio.cotizarBeneficioPos({ cliente_id: cliente.id, plan_id: linea.referencia_id, fecha_uso: linea.fecha_uso });
      return [linea.clave, res.datos || res];
    })).then((resultados) => {
      if (!activo) return;
      const mapa = Object.fromEntries(resultados);
      setCotizacionesPases(mapa);
      setDescuento(Math.round((descuentoBase + resultados.reduce((acc, [, c]) => acc + Number(c.importe_descuento || 0), 0)) * 100) / 100);
      setCarrito((actual) => actual.map((fila) => (mapa[fila.clave] && Number(fila.precio_unitario) !== Number(mapa[fila.clave].precio_base)
        ? { ...fila, precio_unitario: Number(mapa[fila.clave].precio_base), total_linea: Number(mapa[fila.clave].precio_base) } : fila)));
    }).catch((error) => {
      if (!activo) return;
      const errores = error.response?.data?.errors;
      setErrorPases((errores ? Object.values(errores).flat()[0] : null) || error.response?.data?.mensaje || 'No se pudo cotizar el pase.');
    }).finally(() => { if (activo) setCotizandoPases(false); });
    return () => { activo = false; };
  }, [clavePases, esCuentaAbierta]); // eslint-disable-line react-hooks/exhaustive-deps

  const claveBeneficio = !esCuentaAbierta && itemConBeneficio && cliente
    ? `${cliente.id}:${itemConBeneficio.referencia_id}:${itemConBeneficio.membresia_id || ''}`
    : '';

  useEffect(() => {
    if (!claveBeneficio || (esCuentaAbierta && !itemConBeneficio?.membresia_id)) {
      setBeneficioPos(null);
      setErrorBeneficio('');
      setCotizandoBeneficio(false);
      if (!esCuentaAbierta && !lineasPase.length) setDescuento(0);
      return undefined;
    }
    let activo = true;
    setCotizandoBeneficio(true);
    setBeneficioPos(null);
    setErrorBeneficio('');
    setDescuento(0);
    ventaServicio.cotizarBeneficioPos({
      cliente_id: cliente.id,
      plan_id: itemConBeneficio.referencia_id,
      ...(itemConBeneficio.membresia_id ? { membresia_id: itemConBeneficio.membresia_id } : {}),
    }).then((res) => {
      if (!activo) return;
      const cotizacion = res.datos || {};
      setBeneficioPos({ ...cotizacion, clave: claveBeneficio });
      setDescuento(Number(cotizacion.importe_descuento || 0));
      if (itemConBeneficio.tipo === 'PASE_DIARIO' || itemConBeneficio.tipo === 'MEMBRESIA') {
        setCarrito((actual) => actual.map((fila) =>
          fila.clave === itemConBeneficio.clave && Number(fila.precio_unitario) !== Number(cotizacion.precio_base)
            ? { ...fila, precio_unitario: Number(cotizacion.precio_base), total_linea: Number(cotizacion.precio_base) }
            : fila
        ));
      }
    }).catch((error) => {
      if (!activo) return;
      const errores = error.response?.data?.errors;
      setErrorBeneficio((errores ? Object.values(errores).flat()[0] : null)
        || error.response?.data?.mensaje || 'No se pudo validar la tarifa y el descuento.');
    }).finally(() => { if (activo) setCotizandoBeneficio(false); });
    return () => { activo = false; };
  }, [claveBeneficio, esCuentaAbierta]);

  const subtotal = useMemo(
    () => carrito.reduce((acumulado, item) => acumulado + Number(item.total_linea || 0), 0),
    [carrito],
  );
  const total = Math.max(0, subtotal - Number(descuento || 0) + Number(impuesto || 0));
  const pagadoPrevio = esCuentaAbierta
    ? Math.max(0, Number(ventaInicial?.total || 0) - Number(ventaInicial?.saldo_pendiente ?? ventaInicial?.total ?? 0))
    : 0;
  const saldoCobro = Math.max(0, total - pagadoPrevio);
  const cobro = usePagosCobro(saldoCobro);
  const { totalPagos, excedentePagos, metodosTexto } = cobro;
  const totalItems = carrito.reduce((acc, item) => acc + Number(item.cantidad || 0), 0);
  // Observación sugerida con el detalle de la venta; el usuario puede editarla o borrarla.
  const observacionSugerida = carrito.length ? `${esCuentaAbierta ? `Cobro de la cuenta ${ventaInicial?.numero || ''}` : 'Venta'} a ${cliente?.nombre || 'consumidor final'}: ${carrito
    .map((item) => `${Number(item.cantidad || 1)} × ${item.descripcion} (${dinero(item.total_linea)})`).join('; ')}. Total ${dinero(total)}${Number(descuento || 0) > 0 ? `, descuento ${dinero(descuento)}` : ''}${metodosTexto ? `. Pago: ${metodosTexto}` : ''}.` : '';
  const observacionesVista = observacionesAuto ? observacionSugerida : observaciones;


  const paseEnCatalogo = esCuentaAbierta && Boolean(paseCuenta) && tipo === 'MEMBRESIA';
  const tipoCatalogo = esCuentaAbierta ? (paseEnCatalogo ? 'MEMBRESIA' : 'PRODUCTO') : tipo;
  const tiposCatalogo = esCuentaAbierta
    ? (paseCuenta ? tipos.filter((t) => ['MEMBRESIA', 'PRODUCTO'].includes(t.value)) : [])
    : tiposVisibles;

  const disponibles = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    let items = [];

    if (paseEnCatalogo) {
      // El pase de la cuenta, para agregarle otro día con el mismo botón «Agregar».
      const cotizacion = cotizacionesCliente[paseCuenta.id]?.datos;
      items = [{
        ...paseCuenta, venta_id: null, venta_estado: null, cobro_disponible: true,
        precio: cotizacion?.precio_base ?? paseCuenta.precio,
        precio_final: cotizacion?.total,
        descuento_aplicado: cotizacion?.importe_descuento,
        descuento_programado: cotizacion?.beneficio_programado,
        beneficio_estado: cotizacion?.beneficio_estado,
        error_cotizacion: cotizacionesCliente[paseCuenta.id]?.error,
      }];
    } else if (esCuentaAbierta) {
      items = contexto.productos || [];
      if (categoriaProducto !== 'TODAS') {
        items = items.filter((item) => item.categoria === categoriaProducto);
      }
    } else {
      if (tipo === 'SERVICIO') items = contexto.servicios || [];
      if (tipo === 'PRODUCTO') items = contexto.productos || [];
      if (tipo === 'MEMBRESIA' && esConsumidorFinal) {
        // Consumidor final: solo los planes marcados en Planes como «Se cobra a consumidor final».
        items = (contexto.planes || []).filter((item) => item.permite_consumidor_final && item.tipo_producto === 'PASE_DIARIO');
      } else if (tipo === 'MEMBRESIA') {
        items = cliente
          ? (contexto.membresias || [])
            .filter((item) => Number(item.cliente_id) === Number(cliente.id))
            .map((item) => ({
              ...item,
              cobro_bloqueado: item.cobro_disponible === false,
              precio: cotizacionesCliente[item.id]?.datos?.precio_base ?? item.precio,
              precio_final: cotizacionesCliente[item.id]?.datos?.total,
              descuento_aplicado: cotizacionesCliente[item.id]?.datos?.importe_descuento,
              descuento_programado: cotizacionesCliente[item.id]?.datos?.beneficio_programado,
              beneficio_estado: cotizacionesCliente[item.id]?.datos?.beneficio_estado,
              error_cotizacion: cotizacionesCliente[item.id]?.error,
            }))
          : [];
      }
      if (tipo === 'PASE_DIARIO') items = (contexto.planes || []).filter((item) => item.tipo_producto === 'PASE_DIARIO');
    }

    if (!texto) return items;
    return items.filter((item) =>
      `${item.nombre || ''} ${item.codigo || ''} ${item.categoria || ''} ${item.descripcion || ''}`
        .toLowerCase()
        .includes(texto),
    );
  }, [tipo, contexto, busqueda, esCuentaAbierta, categoriaProducto, cliente, esConsumidorFinal, cotizacionesCliente, paseEnCatalogo, paseCuenta]);

  const agregar = (itemCatalogo) => {
    let item = itemCatalogo;
    let tipoActual = tipoCatalogo;
    // El pase asignado al cliente (pestaña Membresías o cuenta abierta) se agrega como pase con día de uso.
    let paseMembresiaId = null;
    if (esConsumidorFinal && tipoActual === 'MEMBRESIA') {
      // Consumidor final: el ítem es el plan del pase. Cada «Agregar» es un pase más (otra persona u otro día).
      if (carrito.some((fila) => fila.tipo === 'PASE_DIARIO' && Number(fila.referencia_id) !== Number(item.id))) {
        avisar('En una venta, los pases diarios deben ser del mismo tipo.', 'warning');
        return;
      }
      if (item.precio === null || item.precio === undefined || Number(item.precio) <= 0) {
        avisar('Este pase aún no tiene un precio configurado para la sede.', 'warning');
        return;
      }
      setCarrito((actual) => [...actual, {
        clave: `PASE_DIARIO-${item.id}-${Date.now()}`,
        tipo: 'PASE_DIARIO', referencia_id: item.id, membresia_id: null, producto_id: null,
        descripcion: `${item.nombre} · consumidor final`, cantidad: 1,
        precio_unitario: Number(item.precio), total_linea: Number(item.precio),
        bloqueado: true, fecha_uso: hoyEcuador(),
      }]);
      return;
    }
    if ((tipoActual === 'MEMBRESIA' || esCuentaAbierta) && item.tipo_producto === 'PASE_DIARIO' && !item.requiere_entrenador) {
      paseMembresiaId = item.id;
      item = { ...item, id: item.plan_id };
      tipoActual = 'PASE_DIARIO';
    }

    if (tipoActual === 'PASE_DIARIO') {
      if (!cliente) {
        avisar('Selecciona el deportista antes de agregar el Pase Diario.', 'warning');
        return;
      }
      if (item.requiere_entrenador) {
        avisar('El Pase Diario Dirigido necesita entrenador y horario. Asígnalo desde Membresías antes de cobrar.', 'warning');
        return;
      }
      if (carrito.some((fila) => fila.tipo === 'MEMBRESIA' && Number(fila.membresia_id) !== Number(paseMembresiaId))) {
        avisar('Cobra los pases diarios en una venta distinta a la de una membresía.', 'warning');
        return;
      }
      if (carrito.some((fila) => fila.tipo === 'PASE_DIARIO' && Number(fila.referencia_id) !== Number(item.id))) {
        avisar('En una venta, los pases diarios deben ser del mismo tipo.', 'warning');
        return;
      }
      if (item.precio === null || item.precio === undefined || Number(item.precio) <= 0) {
        avisar('Este pase aún no tiene un precio configurado para la sede.', 'warning');
        return;
      }
      // Cada pase es un día: el primero es hoy y los siguientes, los días anteriores libres.
      // Días ya ocupados: los nuevos del carrito y los ya cargados en la cuenta («· uso dd/mm/aaaa»).
      const usadas = new Set(carrito.flatMap((fila) => {
        if (fila.tipo === 'PASE_DIARIO') return [fila.fecha_uso];
        const m = String(fila.descripcion || '').match(/uso (\d{2})\/(\d{2})\/(\d{4})/);
        return m ? [`${m[3]}-${m[2]}-${m[1]}`] : [];
      }));
      // También los días que el cliente ya tiene registrados en otras ventas.
      (itemCatalogo.dias_registrados || []).forEach((dia) => usadas.add(String(dia).slice(0, 10)));
      let fecha = hoyEcuador();
      for (let i = 0; i < DIAS_ATRAS_PASE && usadas.has(fecha); i += 1) fecha = sumarDias(fecha, -1);
      if (usadas.has(fecha)) {
        avisar(`Ya agregaste pases para los últimos ${DIAS_ATRAS_PASE + 1} días.`, 'warning');
        return;
      }
      setCarrito((actual) => [...actual, {
        clave: `PASE_DIARIO-${item.id}-${Date.now()}`,
        tipo: 'PASE_DIARIO', referencia_id: item.id, membresia_id: null, producto_id: null,
        descripcion: item.codigo ? `${item.nombre} · ${item.codigo}` : item.nombre, cantidad: 1,
        precio_unitario: Number(item.precio), total_linea: Number(item.precio),
        bloqueado: true, fecha_uso: fecha,
      }]);
      return;
    }
    if (tipoActual === 'MEMBRESIA' && carrito.some((fila) => fila.tipo === 'PASE_DIARIO')) {
      avisar('Cobra los pases diarios en una venta distinta a la de una membresía.', 'warning');
      return;
    }

    if (tipoActual === 'MEMBRESIA' && item.cobro_disponible === false) {
      avisar(item.motivo_bloqueo
        || 'Esta membresía ya tiene una venta asociada. Consulta la cuenta abierta para continuar el cobro.', 'warning');
      return;
    }
    if (tipoActual === 'MEMBRESIA' && !cliente) {
      avisar('Selecciona primero al cliente para consultar sus membresías.', 'warning');
      return;
    }

    if (item.precio === null || item.precio === undefined || Number(item.precio) <= 0) {
      avisar('Este ítem aún no tiene un precio comercial configurado para la sede.', 'warning');
      return;
    }
    const clave = `${tipoActual}-${item.id}`;
    setCarrito((actual) => {
      const existe = actual.find((fila) => fila.clave === clave);
      if (existe) {
        if (tipoActual === 'MEMBRESIA' || tipoActual === 'PASE_DIARIO') {
          avisar('Esta membresía ya está agregada al carrito.', 'info');
          return actual;
        }
        return actual.map((fila) => {
          if (fila.clave !== clave) return fila;
          const cantidad = Number(fila.cantidad || 0) + 1;
          return { ...fila, cantidad, total_linea: cantidad * Number(fila.precio_unitario || 0) };
        });
      }
      return [...actual, {
        clave,
        tipo: tipoActual,
        referencia_id: tipoActual === 'MEMBRESIA' ? item.plan_id : item.id,
        membresia_id: tipoActual === 'MEMBRESIA' ? item.id : null,
        producto_id: tipoActual === 'PRODUCTO' ? item.id : null,
        descripcion: tipoActual === 'MEMBRESIA'
          ? `${item.nombre} · ${item.codigo || 'Membresía'}`
          : item.nombre,
        cantidad: 1,
        precio_unitario: Number(item.precio),
        total_linea: Number(item.precio),
        bloqueado: tipoActual === 'MEMBRESIA' || tipoActual === 'PASE_DIARIO',
      }];
    });
  };

  const cambiarCantidad = (clave, cantidad) => {
    const valor = Math.max(1, Number(cantidad || 1));
    setCarrito((actual) => actual.map((item) =>
      item.clave === clave
        ? (item.bloqueado
            ? item
            : { ...item, cantidad: valor, total_linea: valor * Number(item.precio_unitario || 0) })
        : item,
    ));
  };

  const ajustarCantidad = (clave, delta) => {
    setCarrito((actual) => actual.map((item) => {
      if (item.clave !== clave || item.bloqueado) return item;
      const cantidad = Math.max(1, Number(item.cantidad || 1) + delta);
      return { ...item, cantidad, total_linea: cantidad * Number(item.precio_unitario || 0) };
    }));
  };

  const guardar = async (cobrar = false) => {
    if (!contexto.turno?.id) {
      avisar('Debes abrir un turno de caja antes de registrar una venta.', 'warning');
      return;
    }
    if (carrito.length === 0) {
      avisar('Agrega al menos un ítem a la venta.', 'warning');
      return;
    }
    if (claveBeneficio && (cotizandoBeneficio || beneficioPos?.clave !== claveBeneficio || errorBeneficio)) {
      avisar(errorBeneficio || 'Se está verificando la tarifa y el beneficio. Intenta nuevamente.', 'warning');
      return;
    }
    if (lineasPase.length && (cotizandoPases || errorPases)) {
      avisar(errorPases || 'Se está verificando la tarifa y el descuento de los pases. Intenta nuevamente.', 'warning');
      return;
    }
    if (cobrar) {
      const problema = cobro.errorPagos();
      if (problema) {
        avisar(problema, 'warning');
        return;
      }
    }
    setGuardando(true);
    try {
      const membresiaCarrito = carrito.find((item) => item.tipo === 'MEMBRESIA' && item.membresia_id);
      const payloadVenta = {
        cliente_id: cliente?.id || null,
        membresia_id: membresiaCarrito?.membresia_id || null,
        descuento: Number(descuento || 0),
        impuesto: Number(impuesto || 0),
        observaciones: observacionesVista || null,
        detalles: carrito.map(({ clave, bloqueado, ...item }) => item),
      };

      const payloadCobro = {
        ...payloadVenta,
        pagos: cobro.pagosParaEnviar(),
      };

      const response = esCuentaAbierta
        ? (cobrar
            ? await ventaServicio.cobrarCuentaPos(ventaInicial.id, payloadCobro)
            : await ventaServicio.actualizarCuentaPos(ventaInicial.id, payloadVenta))
        : (cobrar
            ? await ventaServicio.cobrarVentaPos(payloadCobro)
            : await ventaServicio.crearVentaPos(payloadVenta));

      const venta = response.datos || response;
      if (cobrar) {
        const comprobante = `${venta.comprobante?.numero ? ` · Recibo ${venta.comprobante.numero}` : ''}${(venta.pases_consumidor_final || []).length
          ? ` · Pase${venta.pases_consumidor_final.length > 1 ? 's' : ''}: ${venta.pases_consumidor_final.map((p) => p.codigo).join(', ')}` : ''}`;
        const saldoResultado = Number(venta.saldo_pendiente || 0);
        avisar(
          saldoResultado > 0
            ? `Pago registrado en ${venta.numero || 'la venta'}. Saldo pendiente ${dinero(saldoResultado)}.`
            : `${esCuentaAbierta ? 'Cuenta' : 'Venta'} ${venta.numero || ''} pagada correctamente${comprobante}.`,
          'success',
        );
      } else {
        avisar(`${esCuentaAbierta ? 'Cuenta' : 'Venta'} ${venta.numero || ''} guardada como pendiente de pago.`, 'success');
      }
      setTimeout(() => onGuardado?.(), 500);
    } catch (error) {
      const errores = error.response?.data?.errors;
      const primero = errores ? Object.values(errores).flat()[0] : null;
      // Una regla de la venta (422) es una advertencia a corregir, no una falla del sistema.
      avisar(primero || error.response?.data?.mensaje || 'No se pudo registrar la venta.', error.response?.status === 422 ? 'warning' : 'error');
    } finally {
      setGuardando(false);
    }
  };

  const turno = contexto.turno;
  const otrasSedesCliente = (contexto.membresias_otras_sedes || []).filter((m) => Number(m.cliente_id) === Number(cliente?.id));

  return (
    <Box className="page-wrapper">
      <PageHeader
        titulo={esCuentaAbierta ? `Cuenta abierta · ${ventaInicial.numero || ''}` : 'Nueva venta'}
        descripcion={esCuentaAbierta ? 'Agrega consumos a la cuenta del cliente y cobra todo en una sola operación.' : 'Registra servicios, productos y cobros asociados al turno de caja activo.'}
        icono={<PointOfSaleOutlinedIcon />}
        acciones={<BotonVolver onClick={onVolver} />}
      />

      <Paper className="page-content-container" elevation={0} sx={{ mt: 2, p: { xs: 1.5, md: 2.2 } }}>
        {errorContexto ? <Alert severity="error" sx={{ mb: 2 }}>{errorContexto}</Alert> : null}
        {ventaInicial?.membresia_estado === 'CANCELADA' && ventaInicial?.membresia_tipo_producto === 'PASE_DIARIO' ? (
          <Alert severity="warning" sx={{ mb: 2 }}>Pase cancelado: este cobro salda la deuda, pero no habilita el acceso ni admite más consumos.</Alert>
        ) : null}
        {!cargando && !errorContexto && !turno?.id ? (
          <Alert severity="warning" sx={{ mb: 2 }}>
            No tienes un turno de caja abierto. Abre un turno antes de registrar ventas.
          </Alert>
        ) : null}

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1.75fr) minmax(380px, .82fr)' }, gap: 2.2, alignItems: 'start' }}>
          <Stack spacing={2}>
            <SeccionPos titulo="Cliente" icono={<PersonOutlineOutlinedIcon />} descripcion="Selecciona un cliente o registra la venta como consumidor final.">
              {!cliente ? <Autocomplete
                options={opcionesCliente}
                value={cliente}
                onChange={(_, value) => {
                  setCliente(value);
                  setCarrito((actual) => actual.filter((item) => item.tipo !== 'MEMBRESIA' && item.tipo !== 'PASE_DIARIO'));
                  setTipo('MEMBRESIA');
                  setBusqueda('');

                  if (value) {
                    const tieneMembresiaPendiente = (contexto.membresias || [])
                      .some((item) => Number(item.cliente_id) === Number(value.id));

                    if (tieneMembresiaPendiente) {
                      setTipo('MEMBRESIA');
                      setBusqueda('');
                    }
                  }
                }}
                disabled={esCuentaAbierta}
                getOptionLabel={(item) => [
                  item.identificacion,
                  item.nombre,
                  item.codigo,
                  item.telefono,
                ].filter(Boolean).join(' · ')}
                isOptionEqualToValue={(a, b) => a.id === b.id}
                noOptionsText="No se encontraron clientes"
                slotProps={{ listbox: { sx: { py: 0.75, maxHeight: 360 } }, paper: { sx: { mt: 0.7, border: '1px solid #e6dfcf', borderRadius: 2, boxShadow: '0 14px 32px rgba(16, 24, 40, .12)' } } }}
                renderOption={(props, item) => (
                  <Box
                    component="li"
                    {...props}
                    key={item.id ?? 'consumidor-final'}
                    sx={{
                      display: 'flex !important',
                      alignItems: 'center',
                      gap: 1.3,
                      mx: 0.75,
                      my: 0.3,
                      px: '10px !important',
                      py: '9px !important',
                      borderRadius: '10px',
                      transition: 'background-color .15s ease',
                      '&[aria-selected="true"]': { bgcolor: `${DORADO_SUAVE} !important` },
                      '&:hover': { bgcolor: '#f8f4eb !important' },
                    }}
                  >
                    <Avatar
                      src={fotoCliente(item)}
                      alt={item.nombre || 'Cliente'}
                      sx={{
                        width: 43, height: 43, flexShrink: 0,
                        bgcolor: '#f1e6c9', color: '#795a15',
                        border: '1px solid #e9d8aa', fontSize: 13, fontWeight: 850,
                      }}
                    >
                      {inicialesCliente(item.nombre)}
                    </Avatar>
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Typography variant="body2" sx={{ fontWeight: 850, color: NEGRO_REVIVE, lineHeight: 1.35 }} noWrap>
                        {item.nombre || 'Cliente'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.3, fontSize: 11.5 }} noWrap>
                        {detalleCliente(item)}
                      </Typography>
                    </Box>
                  </Box>
                )}
                renderInput={(params) => <TextField {...params} size="small" placeholder="Buscar por cédula, nombre, código o teléfono" />}
              /> : null}
              {cliente ? (
                <Box sx={{
                  display: 'flex', alignItems: 'center', gap: 1.4, flexWrap: 'wrap',
                  px: 1.5, py: 1.1, bgcolor: '#fffdf8',
                  border: '1px solid #eadfca', borderRadius: 1,
                }}>
                  <Avatar
                    src={fotoCliente(cliente)}
                    alt={cliente.nombre || 'Cliente'}
                    sx={{
                      width: 50, height: 50, flexShrink: 0, bgcolor: '#f1e6c9',
                      color: '#795a15', fontWeight: 850, fontSize: 15,
                      border: '1px solid #e9d8aa',
                    }}
                  >
                    {inicialesCliente(cliente.nombre)}
                  </Avatar>
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 900, color: NEGRO_REVIVE }} noWrap>
                      {cliente.nombre || 'Cliente'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }} noWrap>
                      {detalleCliente(cliente)}
                    </Typography>
                    {cliente.email ? (
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }} noWrap>
                        {cliente.email}
                      </Typography>
                    ) : null}
                  </Box>
                  {!esCuentaAbierta && <Button size="small" variant="outlined" startIcon={<SwapHorizOutlinedIcon />}
                    onClick={() => { setCliente(null); setCarrito((actual) => actual.filter((item) => item.tipo !== 'MEMBRESIA' && item.tipo !== 'PASE_DIARIO')); setBusqueda(''); }}
                    sx={{ ...dbanuStyles.backButton, minHeight: 32, height: 32, flexShrink: 0 }}>Cambiar</Button>}
                </Box>
              ) : (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                  Sin cliente: la venta se registra como consumidor final.
                </Typography>
              )}
            </SeccionPos>

            <SeccionPos
              titulo={esCuentaAbierta && !paseCuenta ? `Productos · ${turno?.sede_nombre || 'sede actual'}` : `Catálogo · ${turno?.sede_nombre || 'sede actual'}`}
              icono={<AppsOutlinedIcon />}
              descripcion={esCuentaAbierta && !paseCuenta ? 'Productos disponibles del inventario de esta sede.' : 'Servicios, productos y opciones disponibles para esta sede.'}
            >
              {esCuentaAbierta && paseCuenta ? (
                <ToggleButtonGroup
                  value={tipo}
                  exclusive
                  onChange={(_, value) => { if (value) { setTipo(value); setBusqueda(''); } }}
                  size="small"
                  sx={{ mb: 1.4, display: 'flex', flexWrap: 'wrap', gap: .75, '& .MuiToggleButtonGroup-grouped': { minHeight: 38, border: '1px solid #e1e5ea !important', borderRadius: '9px !important', px: 1.5, py: .7, textTransform: 'none', fontWeight: 900, color: '#4b5563', bgcolor: '#f8fafc', transition: 'all .18s ease', '&:hover': { borderColor: `${DORADO_REVIVE} !important`, bgcolor: DORADO_SUAVE, color: DORADO_REVIVE_OSCURO }, '&.Mui-selected': { background: `linear-gradient(135deg, ${DORADO_REVIVE} 0%, ${DORADO_REVIVE_OSCURO} 100%)`, borderColor: `${DORADO_REVIVE} !important`, color: '#fff', boxShadow: '0 6px 14px rgba(184, 138, 0, .22)', '&:hover': { bgcolor: DORADO_REVIVE_OSCURO, color: '#fff' } } } }}
                >
                  {tiposCatalogo.map((item) => (
                    <ToggleButton key={item.value} value={item.value}>{item.icono}<Typography variant="caption" sx={{ ml: .55, fontWeight: 900 }}>{item.label}</Typography></ToggleButton>
                  ))}
                </ToggleButtonGroup>
              ) : null}
              {esCuentaAbierta && !paseEnCatalogo ? (
                <ToggleButtonGroup
                  value={categoriaProducto}
                  exclusive
                  onChange={(_, value) => { if (value) { setCategoriaProducto(value); setBusqueda(''); } }}
                  size="small"
                  sx={{ mb: 1.4, display: 'flex', flexWrap: 'wrap', gap: .75, '& .MuiToggleButtonGroup-grouped': { minHeight: 38, border: '1px solid #e1e5ea !important', borderRadius: '9px !important', px: 1.5, py: .7, textTransform: 'none', fontWeight: 900, color: '#4b5563', bgcolor: '#f8fafc', '&:hover': { borderColor: `${DORADO_REVIVE} !important`, bgcolor: DORADO_SUAVE, color: DORADO_REVIVE_OSCURO }, '&.Mui-selected': { background: `linear-gradient(135deg, ${DORADO_REVIVE} 0%, ${DORADO_REVIVE_OSCURO} 100%)`, borderColor: `${DORADO_REVIVE} !important`, color: '#fff', '&:hover': { bgcolor: DORADO_REVIVE_OSCURO, color: '#fff' } } } }}
                >
                  {categoriasProducto.map((categoria) => (
                    <ToggleButton key={categoria} value={categoria}>
                      <Typography variant="caption" sx={{ fontWeight: 900 }}>
                        {categoria === 'TODAS' ? 'Todos' : categoria}
                      </Typography>
                    </ToggleButton>
                  ))}
                </ToggleButtonGroup>
              ) : esCuentaAbierta ? null : (
                <ToggleButtonGroup
                  value={tipo}
                  exclusive
                  onChange={(_, value) => { if (value) { setTipo(value); setBusqueda(''); } }}
                  size="small"
                  sx={{ mb: 1.4, display: 'flex', flexWrap: 'wrap', gap: .75, '& .MuiToggleButtonGroup-grouped': { minHeight: 38, border: '1px solid #e1e5ea !important', borderRadius: '9px !important', px: 1.5, py: .7, textTransform: 'none', fontWeight: 900, color: '#4b5563', bgcolor: '#f8fafc', transition: 'all .18s ease', '&:hover': { borderColor: `${DORADO_REVIVE} !important`, bgcolor: DORADO_SUAVE, color: DORADO_REVIVE_OSCURO }, '&.Mui-selected': { background: `linear-gradient(135deg, ${DORADO_REVIVE} 0%, ${DORADO_REVIVE_OSCURO} 100%)`, borderColor: `${DORADO_REVIVE} !important`, color: '#fff', boxShadow: '0 6px 14px rgba(184, 138, 0, .22)', '&:hover': { bgcolor: DORADO_REVIVE_OSCURO, color: '#fff' } } } }}
                >
                  {tiposVisibles.map((item) => (
                    <ToggleButton key={item.value} value={item.value}>{item.icono}<Typography variant="caption" sx={{ ml: .55, fontWeight: 900 }}>{item.label}</Typography></ToggleButton>
                  ))}
                </ToggleButtonGroup>
              )}

              <>
                <TextField
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  size="small"
                  fullWidth
                  placeholder={esCuentaAbierta && !paseEnCatalogo ? 'Buscar producto...' : `Buscar ${tiposCatalogo.find((item) => item.value === tipoCatalogo)?.label?.toLowerCase() || 'ítem'}...`}
                  slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchOutlinedIcon fontSize="small" sx={{ color: DORADO_REVIVE }} /></InputAdornment> } }}
                />
                {!esCuentaAbierta && tipo === 'MEMBRESIA' ? (
                  <Alert severity="info" sx={{ mt: 1.15, py: .15 }}>
                    {esConsumidorFinal
                      ? 'Consumidor final: solo los pases habilitados para consumidor final en Planes. Agrega un pase por persona y elige el día de uso; se cobra completo en el momento.'
                      : cliente
                        ? `Membresías y pases del cliente habilitados en ${turno?.sede_nombre || 'esta sede'}.`
                        : 'Selecciona un cliente o «Consumidor final» para ver las membresías y pases.'}
                  </Alert>
                ) : null}
                {!esCuentaAbierta && tipo === 'MEMBRESIA' && cliente && otrasSedesCliente.length ? (
                  <Alert severity="warning" sx={{ mt: 1 }}>
                    {otrasSedesCliente.map((m) => {
                      const fin = m.vigencia_fin ? String(m.vigencia_fin).slice(0, 10).split('-').reverse().join('/') : null;
                      const terminada = m.vigencia_fin && String(m.vigencia_fin).slice(0, 10) < hoyEcuador();
                      return (
                        <Typography key={m.id} variant="body2" sx={{ '& + &': { mt: .5 } }}>
                          <strong>{m.nombre}</strong> ({m.codigo}) está habilitado solo en {m.sedes || 'otra sede'}.
                          {` Para venderlo en ${turno?.sede_nombre || 'esta sede'}, agrega la sede en la membresía del cliente.`}
                          {terminada ? ` Además, su vigencia terminó el ${fin}: edítala en Acciones del contrato.` : ''}
                        </Typography>
                      );
                    })}
                  </Alert>
                ) : null}
                
                <Box sx={{ mt: 1.65, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 1.15, justifyContent: 'start', maxHeight: { lg: 'calc(100vh - 355px)', xs: 520 }, overflowY: 'auto', pr: .5 }}>
                  {disponibles.map((item) => <CatalogoCard key={`${tipoCatalogo}-${item.id}`} item={item} tipo={tipoCatalogo} onAgregar={() => agregar(item)} />)}
                </Box>
                {disponibles.length === 0 ? <Box sx={{ textAlign: 'center', py: 5 }}><Typography variant="body2" color="text.secondary">No hay ítems disponibles para este filtro.</Typography></Box> : null}
              </>
            </SeccionPos>
          </Stack>

          <Box sx={{ position: { lg: 'sticky' }, top: { lg: 16 } }}>
            <Box sx={{ border: '1px solid #e3e6ea', borderRadius: 2, overflow: 'hidden', bgcolor: '#fff', boxShadow: '0 14px 30px rgba(23, 23, 23, .08)' }}>
              <Box sx={{ px: 1.7, py: 1.3, borderBottom: '1px solid #edf1f5', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: .8 }}>
                  <ReceiptLongOutlinedIcon sx={{ fontSize: 21, color: DORADO_REVIVE_OSCURO }} />
                  <Typography variant="subtitle1" fontWeight={900} sx={{ color: NEGRO_REVIVE }}>Cobro</Typography>
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: .5, minWidth: 0 }}
                  title={`${turno?.sede_nombre || 'Sede pendiente'} · ${turno?.caja_nombre || 'Caja pendiente'} · Turno #${turno?.id || '—'} · ${turno?.cajero_nombre || 'Usuario actual'}`}>
                  <StorefrontOutlinedIcon sx={{ fontSize: 16 }} />
                  <Box component="span" sx={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {turno?.sede_nombre || 'Sede pendiente'} · {turno?.caja_nombre || 'Caja pendiente'} · Turno #{turno?.id || '—'}
                  </Box>
                </Typography>
              </Box>

              <Box sx={{ p: 1.7 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.15 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: .7 }}><ShoppingCartOutlinedIcon sx={{ fontSize: 20, color: DORADO_REVIVE }} /><Typography variant="subtitle2" fontWeight={900} sx={{ color: NEGRO_REVIVE }}>Detalle</Typography></Box>
                  <Chip size="small" label={`${totalItems} ítems`} />
                </Box>

                {carrito.length === 0 ? (
                  <Box sx={{ py: 5.2, textAlign: 'center', border: '1px dashed #d8dee7', borderRadius: 2, bgcolor: '#fbfcfe' }}>
                    <ShoppingCartOutlinedIcon sx={{ fontSize: 38, color: DORADO_REVIVE, opacity: .35, mb: .5 }} />
                    <Typography variant="body2" fontWeight={700} color="text.secondary">Carrito vacío</Typography>
                    <Typography variant="caption" color="text.secondary">Selecciona un ítem del catálogo.</Typography>
                  </Box>
                ) : (
                  <Stack spacing={1} sx={{ maxHeight: 285, overflowY: 'auto', pr: .3 }}>
                    {carrito.map((item) => (
                      <Box key={item.clave} sx={{ p: 1, border: '1px solid #e4eaf1', borderRadius: 1.5 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, alignItems: 'flex-start' }}>
                          <Box sx={{ minWidth: 0 }}>
                            <Typography variant="body2" fontWeight={900}>{item.descripcion}</Typography>
                            <Stack direction="row" spacing={0.6} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                              <Typography variant="caption" color="text.secondary">{dinero(item.precio_unitario)} unitario</Typography>
                              {item.bloqueado && item.tipo !== 'PASE_DIARIO' ? <Chip size="small" label="Cargo original" variant="outlined" sx={{ height: 20, fontSize: 10 }} /> : null}
                              {item.tipo === 'PASE_DIARIO' && Number(cotizacionesPases[item.clave]?.importe_descuento || 0) > 0
                                ? <Chip size="small" color="success" variant="outlined" label={`Desc. ${dinero(cotizacionesPases[item.clave].importe_descuento)}`} sx={{ height: 20, fontSize: 10 }} /> : null}
                            </Stack>
                            {item.tipo === 'PASE_DIARIO' && (
                              <TextField size="small" type="date" label="Día de uso" value={item.fecha_uso || ''} sx={{ mt: .8, maxWidth: 190 }}
                                onChange={(e) => {
                                  const fecha = e.target.value;
                                  if (!fecha) return;
                                  if (!esConsumidorFinal && carrito.some((fila) => fila.tipo === 'PASE_DIARIO' && fila.clave !== item.clave && fila.fecha_uso === fecha)) {
                                    avisar('Ya hay un pase para ese día en la venta.', 'warning');
                                    return;
                                  }
                                  setCarrito((actual) => actual.map((fila) => (fila.clave === item.clave ? { ...fila, fecha_uso: fecha } : fila)));
                                }}
                                slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: sumarDias(hoyEcuador(), -DIAS_ATRAS_PASE), max: hoyEcuador() } }}
                                helperText={item.fecha_uso === hoyEcuador() ? 'Da acceso hoy' : 'Día anterior: no da acceso'} />
                            )}
                          </Box>
                          {!item.bloqueado || item.tipo === 'PASE_DIARIO' ? (
                            <Tooltip title="Quitar"><IconButton size="small" color="error" onClick={() => setCarrito((actual) => actual.filter((fila) => fila.clave !== item.clave))}><DeleteOutlineOutlinedIcon fontSize="small" /></IconButton></Tooltip>
                          ) : null}
                        </Box>
                        <Box sx={{ mt: .8, display: 'grid', gridTemplateColumns: 'auto 1fr', gap: 1, alignItems: 'center' }}>
                          {item.bloqueado
                            ? <Typography variant="caption" color="text.secondary">1 unidad</Typography>
                            : <CantidadControl cantidad={item.cantidad} onMenos={() => ajustarCantidad(item.clave, -1)} onMas={() => ajustarCantidad(item.clave, 1)} onChange={(valor) => cambiarCantidad(item.clave, valor)} />}
                          <Box sx={{ textAlign: 'right' }}><Typography variant="caption" color="text.secondary" display="block">{item.cantidad} × {dinero(item.precio_unitario)}</Typography><Typography variant="body1" fontWeight={900}>{dinero(item.total_linea)}</Typography></Box>
                        </Box>
                      </Box>
                    ))}
                  </Stack>
                )}

                <Divider sx={{ my: 1.4 }} />
                <Stack spacing={.75}>
                  <ResumenFila label="Subtotal" valor={dinero(subtotal)} />
                  <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 105px', gap: 1, alignItems: 'center' }}><Typography variant="body2" color="text.secondary">{claveBeneficio && Number(descuento) > 0 ? 'Descuento · beneficio vigente' : 'Descuento'}</Typography><TextField size="small" type="number" value={descuento} onChange={(e) => setDescuento(e.target.value)} disabled={Boolean(claveBeneficio) || lineasPase.length > 0} helperText={claveBeneficio || lineasPase.length ? 'Automático' : ''} slotProps={{ htmlInput: { min: 0 } }} /></Box>
                  {cotizandoBeneficio && <Alert severity="info" sx={{ py: 0 }}>Validando precio y descuento del deportista...</Alert>}
                  {cotizandoPases && <Alert severity="info" sx={{ py: 0 }}>Validando tarifa y descuento de cada pase...</Alert>}
                  {errorPases && <Alert severity="warning" sx={{ py: 0 }}>{errorPases}</Alert>}
                  {errorBeneficio && <Alert severity="warning" sx={{ py: 0 }}>{errorBeneficio}</Alert>}
                  {beneficioPos?.clave === claveBeneficio && beneficioPos?.beneficio_programado && (
                    <Alert severity="warning" sx={{ py: .4 }}>
                      El descuento de la membresía empieza el {String(beneficioPos.beneficio_programado.fecha_inicio).slice(0, 10).split('-').reverse().join('/')}.
                      No se aplica al cobro actual.
                    </Alert>
                  )}
                  {beneficioPos?.clave === claveBeneficio && claveBeneficio && (
                    <Typography variant="caption" color="success.main">
                      Tarifa original {dinero(beneficioPos.precio_base)} · Descuento autorizado {dinero(beneficioPos.importe_descuento)} · Total del pase {dinero(beneficioPos.total)}
                    </Typography>
                  )}
                  <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 105px', gap: 1, alignItems: 'center' }}><Typography variant="body2" color="text.secondary">Impuesto</Typography><TextField size="small" type="number" value={impuesto} onChange={(e) => setImpuesto(e.target.value)} slotProps={{ htmlInput: { min: 0 } }} /></Box>
                </Stack>

                {pagadoPrevio > 0 ? (
                  // Cuenta con abono: el total de la venta queda como referencia y lo grande es lo que falta.
                  <Box sx={{ mt: 1.3, pt: 1.25, borderTop: '1px solid #dfe4ea' }}>
                    <Stack spacing={.5}>
                      <ResumenFila label="Total" valor={dinero(total)} />
                      <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                        <Typography variant="body2" color="text.secondary">Abonado</Typography>
                        <Typography variant="body2" fontWeight={850} color="success.dark">− {dinero(pagadoPrevio)}</Typography>
                      </Stack>
                    </Stack>
                    <Box sx={{ mt: 1, pt: 1, borderTop: '1px dashed #dfe4ea', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="h6" fontWeight={900} sx={{ color: NEGRO_REVIVE }}>Por cobrar</Typography>
                      <Typography variant="h4" fontWeight={900} sx={{ color: NEGRO_REVIVE }}>{dinero(saldoCobro)}</Typography>
                    </Box>
                  </Box>
                ) : (
                  <Box sx={{ mt: 1.3, pt: 1.25, borderTop: '1px solid #dfe4ea', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><Typography variant="h6" fontWeight={900} sx={{ color: NEGRO_REVIVE }}>Total</Typography><Typography variant="h4" fontWeight={900} sx={{ color: NEGRO_REVIVE }}>{dinero(total)}</Typography></Box>
                )}

                <Box sx={{ mt: 2, pt: 1.5, borderTop: '1px solid #e6e6e6' }}>
                  <Typography variant="subtitle2" sx={{ color: '#171717', fontWeight: 950, mb: 1.2 }}>
                    Método de pago
                  </Typography>
                  <PagosCobroEditor cobro={cobro} saldoCobro={saldoCobro} />
                </Box>

                <TextField fullWidth multiline minRows={2} size="small" label="Observaciones" value={observacionesVista} onChange={(e) => { setObservaciones(e.target.value); setObservacionesAuto(false); }} sx={{ mt: 1.4 }} helperText="Se arma con el detalle de la venta; puedes editarla." />
                <Stack direction="row" spacing={1} useFlexGap sx={{ mt: 1.6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  <BotonCancelar onClick={onVolver} disabled={guardando} />
                  <Button
                    variant="outlined"
                    startIcon={<ScheduleOutlinedIcon />}
                    disabled={guardando || cotizandoBeneficio || Boolean(errorBeneficio) || cotizandoPases || Boolean(errorPases) || (claveBeneficio && beneficioPos?.clave !== claveBeneficio) || carrito.length === 0 || !turno?.id || (esConsumidorFinal && lineasPase.length > 0)}
                    onClick={() => guardar(false)}
                    sx={dbanuStyles.backButton}
                  >
                    {esCuentaAbierta ? 'Guardar cuenta' : 'Guardar pendiente'}
                  </Button>
                  <Button
                    variant="outlined"
                    startIcon={guardando ? <CircularProgress size={17} color="inherit" /> : <PointOfSaleOutlinedIcon />}
                    disabled={guardando || cotizandoBeneficio || Boolean(errorBeneficio) || cotizandoPases || Boolean(errorPases) || (claveBeneficio && beneficioPos?.clave !== claveBeneficio) || carrito.length === 0 || !turno?.id || totalPagos <= 0 || excedentePagos > 0}
                    onClick={() => guardar(true)}
                    sx={dbanuStyles.saveButton}
                  >
                    {guardando ? 'Cobrando…' : `Cobrar ${dinero(totalPagos)}`}
                  </Button>
                </Stack>
              </Box>
            </Box>
          </Box>
        </Box>
      </Paper>

      <NotificacionSnackbar mensaje={notificacion.mensaje} tipo={notificacion.tipo} onClose={() => setNotificacion((actual) => ({ ...actual, mensaje: '' }))} />
    </Box>
  );
}

function SeccionPos({ titulo, icono, descripcion, children }) {
  return (
    <Box
      sx={{
        border: '1px solid #e1e5ea',
        borderRadius: 2,
        bgcolor: '#fff',
        px: { xs: 1.35, md: 1.7 },
        py: 1.45,
        boxShadow: '0 8px 22px rgba(15,23,42,.045)',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5, mb: 1.25, flexWrap: 'wrap' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: .9 }}>
          <Box sx={{ width: 34, height: 34, borderRadius: 1.2, display: 'grid', placeItems: 'center', bgcolor: DORADO_SUAVE, color: DORADO_REVIVE_OSCURO }}>
            {icono}
          </Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 950, color: NEGRO_REVIVE, lineHeight: 1 }}>
            {titulo}
          </Typography>
        </Box>
        {descripcion ? (
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
            {descripcion}
          </Typography>
        ) : null}
      </Box>
      {children}
    </Box>
  );
}

function SeccionFlotante({ titulo, children }) {
  return (
    <Box sx={{ position: 'relative', border: '1px solid #e1e5ea', borderRadius: 2, px: 1.5, pt: 2.1, pb: 1.5, bgcolor: '#fff', boxShadow: '0 6px 18px rgba(23,23,23,.035)' }}>
      <Box sx={{ position: 'absolute', top: -11, left: 14, px: .8, bgcolor: '#fff', display: 'flex', alignItems: 'center', gap: .7 }}>
        <Box sx={{ width: 4, height: 14, borderRadius: 3, bgcolor: DORADO_REVIVE }} />
        <Typography variant="caption" sx={{ color: NEGRO_REVIVE, fontWeight: 950, letterSpacing: .2 }}>{titulo}</Typography>
      </Box>
      {children}
    </Box>
  );
}

function SeccionInterna({ titulo, children, sx = {} }) {
  return (
    <Box sx={{ position: 'relative', border: '1px solid #e4e6e9', borderRadius: 1.5, px: 1.1, pt: 1.8, pb: 1.05, ...sx }}>
      <Typography variant="caption" sx={{ position: 'absolute', top: -9, left: 11, px: .55, bgcolor: '#fff', fontWeight: 950, color: NEGRO_REVIVE }}>{titulo}</Typography>
      {children}
    </Box>
  );
}

function CatalogoCard({ item, tipo, onAgregar }) {
  const esMembresia = tipo === 'MEMBRESIA';
  const imagenProducto = !esMembresia && typeof item.imagen_url === 'string' ? item.imagen_url.trim() : '';
  const [imagenFallida, setImagenFallida] = useState(false);
  useEffect(() => { setImagenFallida(false); }, [imagenProducto]);
  const esPase = esMembresia && item.tipo_producto === 'PASE_DIARIO';
  const cuentaExistente = esMembresia && item.cobro_bloqueado;
  const precio = Number(item.precio || 0);
  const sinPrecio = !Number.isFinite(precio) || precio <= 0;
  const descuento = Number(item.descuento_aplicado || 0);
  const total = item.precio_final === undefined || item.precio_final === null
    ? null : Number(item.precio_final);
  const bloqueado = sinPrecio || cuentaExistente || Boolean(item.error_cotizacion);
  const Icono = esMembresia ? BadgeOutlinedIcon : Inventory2OutlinedIcon;

  return (
    <Box sx={{
      bgcolor: '#fff', border: '1px solid #e1e2e5', borderTop: '3px solid #D4A017',
      borderRadius: 1.8, overflow: 'hidden', minWidth: 0, minHeight: esMembresia ? 248 : 0,
      display: 'flex', flexDirection: 'column',
      boxShadow: '0 3px 10px rgba(0,0,0,.04)',
      '&:hover': { borderColor: '#D4A017', boxShadow: '0 6px 15px rgba(0,0,0,.08)' },
    }}>
      {!esMembresia && (
        <Box sx={{
          height: 102, width: '100%', bgcolor: '#fafafa',
          borderBottom: '1px solid #eeeeee', display: 'grid', placeItems: 'center',
          overflow: 'hidden', position: 'relative',
        }}>
          {imagenProducto && !imagenFallida ? (
            <Box component="img" src={imagenProducto} alt={item.nombre || 'Producto'}
              loading="lazy" onError={() => setImagenFallida(true)}
              // Absoluta dentro del recuadro: con height 100% en una celda de grid la foto
              // tomaba su alto natural (ancho de la tarjeta) y se recortaba arriba y abajo.
              sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', boxSizing: 'border-box', objectFit: 'contain', objectPosition: 'center', p: .75 }} />
          ) : (
            <Box sx={{ width: 42, height: 42, display: 'grid', placeItems: 'center', bgcolor: '#fff4d7', borderRadius: 1.3 }}>
              <Inventory2OutlinedIcon sx={{ fontSize: 24, color: '#946a00' }} />
            </Box>
          )}
        </Box>
      )}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 1.3, pt: esMembresia ? 1.4 : .95, pb: .35 }}>
        {esMembresia && (
          <Box sx={{
            width: 35, height: 35, flexShrink: 0, display: 'grid', placeItems: 'center',
            borderRadius: 1.2, bgcolor: '#fff4d7', color: '#946a00',
          }}>
            <Icono sx={{ fontSize: 19 }} />
          </Box>
        )}
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography variant="body2" title={item.nombre} sx={{
            fontSize: 13, fontWeight: 900, color: '#171717', lineHeight: 1.25,
            display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
            overflow: 'hidden', minHeight: esMembresia ? 32 : 31,
          }}>{item.nombre}</Typography>
        </Box>
      </Box>
      <Box sx={{ px: 1.3, flex: 1, display: 'flex', flexDirection: 'column' }}>
        <Typography variant="caption" sx={{
          fontSize: 10.5, color: '#696969', lineHeight: 1.35,
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>{item.codigo || item.descripcion || (esMembresia ? 'Membresía' : 'Producto')}</Typography>
        {esPase && item.fecha_uso_pase && (
          <Typography variant="caption" sx={{ mt: .5, fontSize: 10.5, color: '#555', fontWeight: 700 }}>
            Uso: {String(item.fecha_uso_pase).slice(0, 10).split('-').reverse().join('/')}
          </Typography>
        )}
        {cuentaExistente ? (
          item.motivo_bloqueo ? (
            <Alert severity="warning" icon={false} sx={{ mt: 1, py: 0, px: .85, '& .MuiAlert-message': { fontSize: 10.5, lineHeight: 1.35, py: .6 } }}>
              {item.motivo_bloqueo}
            </Alert>
          ) : (
            <FacturaMembresia item={item} />
          )
        ) : item.error_cotizacion ? (
          <Typography variant="caption" sx={{ mt: 1, fontSize: 10.5, color: '#a13516', lineHeight: 1.3 }}>
            {item.error_cotizacion}
          </Typography>
        ) : esMembresia && total !== null && descuento > 0 ? (
          <Box sx={{ mt: 1, py: .65, px: .85, bgcolor: '#fff8e9', borderRadius: 1.1 }}>
            <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
              <Typography variant="caption" sx={{ fontSize: 10.5, color: '#575757' }}>Valor total</Typography>
              <Typography variant="caption" sx={{ fontSize: 10.5, color: '#171717', fontWeight: 850 }}>{dinero(precio)}</Typography>
            </Stack>
            <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
              <Typography variant="caption" sx={{ fontSize: 10.5, color: '#575757' }}>Descuento</Typography>
              <Typography variant="caption" sx={{ fontSize: 10.5, color: '#171717', fontWeight: 850 }}>− {dinero(descuento)}</Typography>
            </Stack>
            <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
              <Typography variant="caption" sx={{ fontSize: 10.5, color: '#575757' }}>Valor con descuento</Typography>
              <Typography variant="caption" sx={{ fontSize: 11.5, color: '#171717', fontWeight: 950 }}>{dinero(total)}</Typography>
            </Stack>
          </Box>
        ) : null}
        {esMembresia && !cuentaExistente && item.descuento_programado && (
          <Typography variant="caption" sx={{ mt: .4, color: '#845e00', fontSize: 10 }}>
            Descuento programado para otra fecha.
          </Typography>
        )}
        <Box sx={{ mt: esMembresia ? 'auto' : .7, pt: esMembresia ? 1.2 : .35, pb: esMembresia ? .8 : .55, textAlign: esMembresia ? 'left' : 'right' }}>
          {sinPrecio ? (
            <Typography variant="caption" sx={{ color: '#996515', fontWeight: 800 }}>Precio pendiente</Typography>
          ) : (
            <Typography variant="h6" sx={{ color: '#171717', fontWeight: 950, fontSize: 19, lineHeight: 1.2 }}>
              {dinero(esMembresia && total !== null && descuento > 0 ? total : precio)}
            </Typography>
          )}
        </Box>
      </Box>
      <Box sx={{ px: 1.3, pb: esMembresia ? 1.3 : .9 }}>
        <Tooltip title={cuentaExistente ? (item.motivo_bloqueo || (item.venta_estado === 'PAGADA'
          ? `El período actual ya está pagado${item.proxima_cuota ? `; la próxima cuota se emite el ${fechaCorta(item.proxima_cuota.fecha_programada_emision)}` : ''}.`
          : `La cuota ${item.venta_numero || ''} está pendiente: cóbrala desde Cuentas abiertas.`)) : sinPrecio ? 'Configura el precio para la sede.' : item.error_cotizacion || 'Agregar al carrito'}>
          <span style={{ display: 'block' }}>
            <Button fullWidth size="small" variant="contained"
              startIcon={<AddShoppingCartOutlinedIcon sx={{ fontSize: 17 }} />}
              onClick={onAgregar} disabled={bloqueado}
              sx={{
                minHeight: 34, borderRadius: 1.15, textTransform: 'none', fontWeight: 850,
                fontSize: 12, bgcolor: '#D4A017', color: '#171717', boxShadow: 'none',
                '&:hover': { bgcolor: '#BD8E0F', boxShadow: 'none' },
                '&.Mui-disabled': { bgcolor: '#eeeeee', color: '#858585' },
              }}>
              {cuentaExistente ? (esPase ? 'No disponible' : (item.venta_estado === 'PAGADA' ? 'Período pagado' : 'Cobrar en Cuentas abiertas')) : 'Agregar'}
            </Button>
          </span>
        </Tooltip>
      </Box>
    </Box>
  );
}

function CantidadControl({ cantidad, onMenos, onMas, onChange }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', border: '1px solid #dce4ed', borderRadius: 1.1, overflow: 'hidden' }}>
      <IconButton size="small" onClick={onMenos} disabled={Number(cantidad) <= 1} sx={{ borderRadius: 0 }}><RemoveOutlinedIcon sx={{ fontSize: 17 }} /></IconButton>
      <TextField variant="standard" type="number" value={cantidad} onChange={(e) => onChange(e.target.value)} slotProps={{ input: { disableUnderline: true }, htmlInput: { min: 1, style: { textAlign: 'center', width: 32, fontWeight: 900, padding: 0 } } }} />
      <IconButton size="small" onClick={onMas} sx={{ borderRadius: 0 }}><AddOutlinedIcon sx={{ fontSize: 17 }} /></IconButton>
    </Box>
  );
}

function DatoFactura({ icono, label, valor }) {
  return (
    <Box sx={{ minWidth: 0, display: 'grid', gridTemplateColumns: '28px minmax(0, 1fr)', gap: .8, alignItems: 'start' }}>
      <Box
        sx={{
          width: 28,
          height: 28,
          borderRadius: 1,
          display: 'grid',
          placeItems: 'center',
          color: DORADO_REVIVE_OSCURO,
          bgcolor: DORADO_SUAVE,
          '& .MuiSvgIcon-root': { fontSize: 17 },
        }}
      >
        {icono}
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="caption" sx={{ color: DORADO_REVIVE_OSCURO, fontWeight: 900 }} display="block">
          {label}
        </Typography>
        <Typography variant="body2" fontWeight={900} noWrap title={valor}>
          {valor}
        </Typography>
      </Box>
    </Box>
  );
}

function ResumenFila({ label, valor }) {
  return <Box sx={{ display: 'flex', justifyContent: 'space-between', py: .25 }}><Typography variant="body2" color="text.secondary">{label}</Typography><Typography variant="body2" fontWeight={900}>{valor}</Typography></Box>;
}

const fechaCorta = (valor) => (valor ? String(valor).slice(0, 10).split('-').reverse().join('/') : '—');

/** Explica en la tarjeta qué período se facturó, en qué venta, cuándo y qué cuota sigue. */
function FacturaMembresia({ item }) {
  const pagada = item.venta_estado === 'PAGADA';
  return (
    <Box sx={{ mt: 1, py: .7, px: .85, bgcolor: pagada ? '#edf7f0' : '#fff8e9', borderRadius: 1.1, display: 'grid', gap: .25 }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: .5 }}>
        <Typography variant="caption" sx={{ fontSize: 10.5, fontWeight: 900, color: '#262626' }}>
          {item.periodo_numero ? `Período ${item.periodo_numero}` : 'Período actual'}
        </Typography>
        <Typography variant="caption" sx={{ fontSize: 10, fontWeight: 900, color: pagada ? '#1b6b3a' : '#8a5a00' }}>
          {pagada ? 'Pagado' : 'Pendiente de cobro'}
        </Typography>
      </Stack>
      <Typography variant="caption" sx={{ fontSize: 10.5, color: '#555' }}>
        {fechaCorta(item.periodo_inicio)} al {fechaCorta(item.periodo_fin)}
      </Typography>
      {item.venta_numero && (
        <>
          <Typography variant="caption" title={item.venta_numero} sx={{ fontSize: 10, color: '#696969', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {item.venta_numero}
          </Typography>
          <Typography variant="caption" sx={{ fontSize: 10, color: '#696969' }}>
            Facturada el {fechaCorta(item.venta_fecha)}
          </Typography>
        </>
      )}
      <Typography variant="caption" sx={{ fontSize: 10, color: '#555', fontWeight: 700 }}>
        {item.proxima_cuota
          ? `Próxima cuota: ${fechaCorta(item.proxima_cuota.fecha_programada_emision)}`
          : `Contrato hasta el ${fechaCorta(item.fecha_fin)}`}
      </Typography>
    </Box>
  );
}
