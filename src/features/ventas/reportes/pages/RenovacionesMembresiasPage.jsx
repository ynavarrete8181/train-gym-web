import { useEffect, useState } from 'react';
import AutorenewOutlinedIcon from '@mui/icons-material/AutorenewOutlined';
import { Box, Chip, Paper, Stack, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { PageHeader } from '../../../../components/common/PageHeader.jsx';
import { FilterHeaderCell } from '../../../../components/tables/FilterHeaderCell.jsx';
import { GestionToolbar } from '../../../../components/tables/GestionToolbar.jsx';
import { TablaEstadoFila } from '../../../../components/tables/TablaEstadoFila.jsx';
import { TablaGestion } from '../../../../components/tables/TablaGestion.jsx';
import { uiTokens } from '../../../../styles/uiTokens.js';
import { FiltroColumna } from '../../../reportes/components/FiltroColumna.jsx';
import { ReporteExportaciones } from '../../../reportes/components/ReporteExportaciones.jsx';
import { TarjetaReporte as Tarjeta } from '../../../reportes/components/TarjetaReporte.jsx';
import { renovacionesMembresiasServicio } from '../services/renovacionesMembresiasServicio.js';

const dinero = (valor) => `$${Number(valor || 0).toFixed(2)}`;
const fecha = (valor) => (valor ? String(valor).slice(0, 10).split('-').reverse().join('/') : '—');

/** [título de la tarjeta, color del chip, detalle de la tarjeta] */
const SITUACIONES = {
  RENOVADA: ['Ya renovadas', 'success', 'Tienen el mes siguiente'],
  PROGRAMADA: ['Se renuevan solas', 'info', 'Automáticas y al día'],
  DEUDA: ['Bloqueadas por deuda', 'error', 'No se renuevan hasta que paguen'],
  MANUAL: ['Renovar a mano', 'warning', 'Renovación automática apagada'],
  CONGELADA: ['Congeladas', 'default', 'Se renuevan al reactivar'],
  VENCIDA: ['Vencidas', 'error', 'Requieren nueva membresía'],
};

const textoRenovacion = (item) => {
  switch (item.situacion) {
    case 'RENOVADA': {
      const cobro = item.proxima_venta_estado === 'PAGADA' ? 'cobrada'
        : item.proxima_venta ? `por cobrar ${dinero(item.proximo_saldo ?? item.proximo_monto)}`
          : `se cobra desde el ${fecha(item.proximo_inicio)} (${dinero(item.proximo_monto)})`;
      return `Renovada del ${fecha(item.proximo_inicio)} al ${fecha(item.proximo_fin)} · ${cobro}`;
    }
    case 'PROGRAMADA': return `Se renueva sola la noche del ${fecha(item.fecha_clave)}`;
    case 'DEUDA': return `No se renueva sola: ${Number(item.deuda) > 0 ? `debe ${dinero(item.deuda)}` : 'tiene un período sin cobrar'}`;
    case 'MANUAL': return `Renovar a mano antes del ${fecha(item.fecha_fin)}`;
    case 'CONGELADA': return 'Congelada: se renueva al reactivar';
    case 'VENCIDA': return `Vencida el ${fecha(item.fecha_fin)}: requiere nueva membresía`;
    default: return '—';
  }
};

const pagoActual = (item) => {
  if (item.venta_actual_estado === 'PAGADA') return ['Pagado', 'success.dark'];
  if (item.venta_actual) return [`Debe ${dinero(item.saldo_actual)}`, 'error.main'];
  return ['Sin venta emitida', 'warning.dark'];
};

/** Renovaciones de membresías: quién ya renovó, quién se renueva solo y cuándo, y a quién hay que renovar a mano. */
export function RenovacionesMembresiasPage() {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({});
  const [cargando, setCargando] = useState(true);
  const [filtros, setFiltros] = useState({ busqueda: '', sede_id: [], situacion: [], columnas: {}, page: 1, per_page: 5 });

  const cargar = async (params = filtros) => {
    setCargando(true);
    try {
      const response = await renovacionesMembresiasServicio.consultar(params);
      setItems(response.datos || []);
      setMeta(response.meta || {});
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargar(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const aplicar = (cambios) => {
    const nuevos = { ...filtros, ...cambios, page: 1 };
    setFiltros(nuevos);
    cargar(nuevos);
  };

  const resumen = meta.resumen || {};
  const situaciones = resumen.situaciones || {};
  const catalogos = meta.catalogos || {};
  const colores = {
    RENOVADA: uiTokens.colores.exito,
    PROGRAMADA: uiTokens.colores.info,
    DEUDA: uiTokens.colores.peligro,
    MANUAL: uiTokens.colores.acentoOscuro,
    CONGELADA: uiTokens.colores.info,
    VENCIDA: uiTokens.colores.peligro,
  };
  const elegida = (clave) => filtros.situacion.length === 1 && filtros.situacion[0] === clave;
  const detalleTarjeta = (clave) => {
    if (elegida(clave)) return 'Filtrado · toca para quitar';
    if (clave === 'RENOVADA') return resumen.renovadas_por_cobrar ? `${resumen.renovadas_por_cobrar} por cobrar · ${dinero(resumen.renovadas_por_cobrar_monto)}` : SITUACIONES[clave][2];
    if (clave === 'PROGRAMADA') return `${resumen.proximos_7 || 0} en los próximos 7 días`;
    if (clave === 'DEUDA') return `Deben ${dinero(resumen.deuda_total)}`;
    return SITUACIONES[clave][2];
  };
  const columna = (nombre, titulo, props = {}) => (
    <FiltroColumna columna={nombre} filtros={filtros} opciones={meta.opciones_filtro} aplicar={aplicar} {...props}>{titulo}</FiltroColumna>
  );
  const descripcion = `Qué contratos ya se renovaron, cuáles se renuevan solos (${resumen.dias_anticipacion || 7} días antes de terminar, si están al día) y cuáles hay que renovar a mano.`;

  return (
    <Box className="page-wrapper">
      <PageHeader titulo="Renovaciones de membresías" descripcion={descripcion} icono={<AutorenewOutlinedIcon />} />

      <Paper className="page-content-container" elevation={0}>
        <GestionToolbar
          total={meta.total || 0}
          busqueda={filtros.busqueda}
          onBusqueda={(valor) => aplicar({ busqueda: valor })}
          mostrarTotal={false}
          acciones={(
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
              <ReporteExportaciones
                titulo="Renovaciones de membresías"
                descripcion={descripcion}
                filtros={filtros}
                columnas={[
                  { label: 'Cliente', value: 'cliente', align: 'left' },
                  { label: 'Teléfono', value: (f) => f.telefono || '' },
                  { label: 'Contrato', value: (f) => `${f.codigo_contrato} · ${f.plan}`, align: 'left' },
                  { label: 'Período actual', value: (f) => `${fecha(f.fecha_inicio)} al ${fecha(f.fecha_fin)}` },
                  { label: 'Pago del período', value: (f) => pagoActual(f)[0] },
                  { label: 'Renovación', value: 'tipo_renovacion' },
                  { label: 'Estado de la renovación', value: textoRenovacion, align: 'left' },
                  { label: 'Sede', value: 'sede' },
                ]}
                obtenerFilas={() => renovacionesMembresiasServicio.consultarTodo(filtros)}
                exportarExcel={() => renovacionesMembresiasServicio.exportarExcel(filtros)}
              />
            </Stack>
          )}
        />

        {/* Las tarjetas filtran la tabla al tocarlas; al tocar de nuevo se quita el filtro. */}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(3, minmax(0, 1fr))', lg: 'repeat(6, minmax(0, 1fr))' }, gap: 1.25, mb: 1.5 }}>
          {Object.entries(SITUACIONES).map(([clave, [titulo]]) => (
            <Tarjeta key={clave} titulo={titulo} valor={`${situaciones[clave] || 0}`} color={colores[clave]}
              detalle={detalleTarjeta(clave)} activo={elegida(clave)}
              onClick={() => aplicar({ situacion: elegida(clave) ? [] : [clave] })} />
          ))}
        </Box>

        <TablaGestion total={meta.total || 0} filtrados={meta.total || 0} page={meta.pagina_actual || 1}
          rowsPerPage={meta.por_pagina || 5} cargando={cargando}
          onPageChange={(page) => { const n = { ...filtros, page }; setFiltros(n); cargar(n); }}
          onRowsPerPageChange={(perPage) => { const n = { ...filtros, page: 1, per_page: perPage }; setFiltros(n); cargar(n); }}>
          <TableHead>
            <TableRow>
              {columna('cliente', 'Cliente')}
              {columna('codigo_contrato', 'Contrato')}
              {columna('fecha_fin', 'Período actual', { align: 'center', formato: fecha })}
              {columna('tipo_renovacion', 'Renovación', { align: 'center' })}
              <FilterHeaderCell align="center" value={filtros.situacion} multiple
                onChange={(valor) => aplicar({ situacion: Array.isArray(valor) ? valor : (valor ? [valor] : []) })}
                options={Object.entries(SITUACIONES).map(([v, [l]]) => ({ value: v, label: l }))}>Estado de la renovación</FilterHeaderCell>
              {columna('fecha_clave', 'Fecha', { align: 'center', formato: fecha })}
              <FilterHeaderCell value={filtros.sede_id} multiple onChange={(valor) => aplicar({ sede_id: valor })}
                options={(catalogos.sedes || []).map((s) => ({ value: String(s.id), label: s.nombre }))}>Sede</FilterHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((item) => {
              const [pago, colorPago] = pagoActual(item);
              return (
                <TableRow key={item.id} hover>
                  <TableCell sx={{ minWidth: 160 }}>
                    <Box sx={{ fontSize: 'inherit' }}>{item.cliente}</Box>
                    <Typography variant="caption" color="text.secondary">
                      {[item.tutor ? `Paga: ${item.tutor}` : null, item.telefono].filter(Boolean).join(' · ') || 'Sin teléfono'}
                    </Typography>
                  </TableCell>
                  <TableCell sx={{ minWidth: 150 }}>
                    <Box sx={{ fontSize: 'inherit' }}>{item.codigo_contrato}</Box>
                    <Typography variant="caption" color="text.secondary">{item.plan}</Typography>
                  </TableCell>
                  <TableCell align="center" sx={{ whiteSpace: 'nowrap' }}>
                    <Box sx={{ fontSize: 'inherit' }}>{fecha(item.fecha_inicio)} – {fecha(item.fecha_fin)}</Box>
                    <Typography variant="caption" sx={{ color: colorPago, fontWeight: 700 }}>{pago}</Typography>
                  </TableCell>
                  <TableCell align="center">
                    <Chip size="small" variant="outlined" color={item.automatica ? 'success' : 'warning'} label={item.tipo_renovacion} />
                  </TableCell>
                  <TableCell align="center" sx={{ minWidth: 220 }}>
                    <Chip size="small" variant="outlined" color={SITUACIONES[item.situacion]?.[1] || 'default'}
                      label={textoRenovacion(item)} sx={{ height: 'auto', '& .MuiChip-label': { whiteSpace: 'normal', py: 0.5 } }} />
                  </TableCell>
                  <TableCell align="center" sx={{ whiteSpace: 'nowrap' }}>{fecha(item.fecha_clave)}</TableCell>
                  <TableCell>{item.sede}</TableCell>
                </TableRow>
              );
            })}
            {!cargando && items.length === 0 ? <TablaEstadoFila colSpan={7} texto="No hay contratos para los filtros seleccionados." /> : null}
          </TableBody>
        </TablaGestion>
      </Paper>
    </Box>
  );
}
