import { useEffect, useState } from 'react';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import PersonAddAltOutlinedIcon from '@mui/icons-material/PersonAddAltOutlined';
import ViewWeekOutlinedIcon from '@mui/icons-material/ViewWeekOutlined';
import { Autocomplete, Box, Button, IconButton, MenuItem, Paper, Stack, TableBody, TableCell, TableHead, TableRow, TextField, Tooltip, Typography } from '@mui/material';
import { AccionesFormulario } from '../../../components/common/AccionesFormulario.jsx';
import { BotonVolver } from '../../../components/common/BotonVolver.jsx';
import { ModalConfirmacion } from '../../../components/common/ModalConfirmacion.jsx';
import { NotificacionSnackbar } from '../../../components/common/NotificacionSnackbar.jsx';
import { PageHeader } from '../../../components/common/PageHeader.jsx';
import { StatusChip } from '../../../components/common/StatusChip.jsx';
import { FilterHeaderCell } from '../../../components/tables/FilterHeaderCell.jsx';
import { GestionToolbar } from '../../../components/tables/GestionToolbar.jsx';
import { TablaEstadoFila } from '../../../components/tables/TablaEstadoFila.jsx';
import { TablaGestion } from '../../../components/tables/TablaGestion.jsx';
import { dbanuStyles } from '../../../styles/dbanuStyles.js';
import { formStyles } from '../../../styles/formStyles.js';
import { hoyEcuador } from '../../../utils/fechaLocal.js';
import { entrenamientoServicio } from '../services/entrenamientoServicio.js';
import { mensajeDeError } from '../utils/mensajeDeError.js';
import { ArmarRutina, SEXOS } from './ArmarRutina.jsx';

const ESTADOS = { BORRADOR: 'Borrador', ACTIVO: 'Activa', PAUSADO: 'Pausada' };
const vacio = { id: null, nombre: '', sistema: '', membresia_plan_id: '', genero: '', estado: 'BORRADOR', fecha_inicio: '', objetivo: '', observaciones: '' };
// La membresía solo sugiere el sistema; el entrenador puede cambiarlo.
const sistemaSugerido = (membresia = '') => (/h[ií]brido/i.test(membresia) ? 'Híbrido' : /deportivo/i.test(membresia) ? 'Deportivo General' : /musculaci/i.test(membresia) ? 'Musculación' : '');
const sexoDe = (genero) => SEXOS[genero] || 'Mujeres y hombres';

/**
 * Rutinas modelo por tipo de membresía (Híbrido, Deportivo, Dirigido…) y sexo, armadas
 * por mes → semana → día. El cliente sin plan propio ve en la app la que le corresponde;
 * desde aquí también se copia a un plan propio del cliente para personalizarla.
 */
export function RutinasModeloCatalogo() {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({});
  const [filtros, setFiltros] = useState({ busqueda: '', page: 1, per_page: 5 });
  const [cargando, setCargando] = useState(true);
  const [form, setForm] = useState(null);
  const [armar, setArmar] = useState(null);
  const [asignar, setAsignar] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState({ mensaje: '', tipo: 'info' });
  const catalogos = meta.catalogos || {};

  const cargar = async (parametros = filtros) => {
    setCargando(true);
    try {
      const r = await entrenamientoServicio.obtenerModelos(parametros);
      setItems(r.datos || []);
      setMeta(r.meta || {});
    } catch (e) {
      setAviso({ mensaje: mensajeDeError(e, 'No se pudieron cargar las rutinas modelo.'), tipo: 'error' });
    } finally { setCargando(false); }
  };
  useEffect(() => { cargar(); }, []);

  const recargar = (cambios) => { const nuevos = { ...filtros, ...cambios }; setFiltros(nuevos); cargar(nuevos); };
  const filtro = (clave, etiqueta, opciones) => (
    <FilterHeaderCell value={filtros[clave] || ''} onChange={(v) => recargar({ [clave]: v, page: 1 })} options={opciones}>{etiqueta}</FilterHeaderCell>
  );

  const guardar = async () => {
    if (!form.nombre.trim() || !form.membresia_plan_id || !form.sistema) { setAviso({ mensaje: 'Indica el nombre, la membresía y el sistema.', tipo: 'warning' }); return; }
    setOcupado(true);
    try {
      const datos = { nombre: form.nombre.trim(), sistema: form.sistema, membresia_plan_id: Number(form.membresia_plan_id), genero: form.genero || null, estado: form.estado, fecha_inicio: form.fecha_inicio || hoyEcuador(), objetivo: form.objetivo || null, observaciones: form.observaciones || null };
      const r = form.id ? await entrenamientoServicio.actualizarModelo(form.id, datos) : await entrenamientoServicio.crearModelo(datos);
      setAviso({ mensaje: form.id ? 'Rutina modelo actualizada.' : 'Rutina modelo creada. Ahora arma sus días.', tipo: 'success' });
      setForm(null);
      if (!form.id && r.datos?.id) setArmar(r.datos.id); else cargar();
    } catch (e) {
      setAviso({ mensaje: mensajeDeError(e, 'No se pudo guardar la rutina modelo.'), tipo: 'error' });
    } finally { setOcupado(false); }
  };

  const copiarACliente = async () => {
    setOcupado(true);
    try {
      await entrenamientoServicio.asignarModelo(asignar.modelo.id, { cliente_id: asignar.cliente.id, fecha_inicio: asignar.fecha_inicio, entrenador_id: asignar.entrenador_id || null });
      setAviso({ mensaje: `Rutina copiada al plan de ${asignar.cliente.nombre}. Puedes ajustarla en Planes.`, tipo: 'success' });
      setAsignar(null);
      cargar();
    } catch (e) {
      setAviso({ mensaje: mensajeDeError(e, 'No se pudo copiar la rutina al cliente.'), tipo: 'error' });
    } finally { setOcupado(false); }
  };

  if (armar) return <ArmarRutina planId={armar} onVolver={() => { setArmar(null); setAviso({ mensaje: '', tipo: 'info' }); cargar(); }} />;

  if (form) {
    const grid = { display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 1.5 };
    const cambiar = (e) => setForm({ ...form, [e.target.name]: e.target.value });
    const cambiarMembresia = (e) => {
      const nombre = (catalogos.membresias || []).find((m) => m.id === e.target.value)?.nombre;
      setForm({ ...form, membresia_plan_id: e.target.value, sistema: form.sistema || sistemaSugerido(nombre) });
    };
    return (
      <Box className="page-wrapper">
        <PageHeader titulo={form.id ? 'Editar rutina modelo' : 'Nueva rutina modelo'} descripcion="Para qué membresía y sexo es; los días se arman después." icono={<ViewWeekOutlinedIcon />} acciones={<BotonVolver onClick={() => setForm(null)} />} />
        <Paper elevation={0} sx={{ overflow: 'hidden', mt: 2, border: '1px solid #e2e8f0', borderRadius: 2 }}>
          <Box sx={{ bgcolor: '#f6f8fc', px: 2.5, py: 2.5 }}>
            <Box sx={formStyles.seccion}>
              <Typography sx={formStyles.modalSeccionTitulo}>Datos de la rutina modelo</Typography>
              <Box sx={grid}>
                <TextField label="Nombre" name="nombre" value={form.nombre} onChange={cambiar} required size="small" placeholder="Híbrido mujer · fuerza" />
                <TextField select label="Membresía" name="membresia_plan_id" value={form.membresia_plan_id} onChange={cambiarMembresia} required size="small">
                  {(catalogos.membresias || []).map((m) => <MenuItem key={m.id} value={m.id}>{m.nombre}</MenuItem>)}
                </TextField>
                <TextField select label="Sistema" name="sistema" value={form.sistema || ''} onChange={cambiar} required size="small">
                  {(catalogos.sistemas || []).map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                </TextField>
                <TextField select label="Sexo" name="genero" value={form.genero} onChange={cambiar} size="small">
                  <MenuItem value="">Mujeres y hombres</MenuItem>
                  {Object.entries(SEXOS).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
                </TextField>
                <TextField select label="Estado" name="estado" value={form.estado} onChange={cambiar} required size="small"
                  helperText={form.estado === 'ACTIVO' ? 'La ven en la app los clientes de esa membresía y sexo sin plan propio.' : 'No la ve ningún cliente todavía.'}>
                  {Object.entries(ESTADOS).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
                </TextField>
                <TextField label="El grupo empieza el" name="fecha_inicio" type="date" value={form.fecha_inicio} onChange={cambiar} size="small" slotProps={{ inputLabel: { shrink: true } }}
                  helperText="Esa es la semana 1 para todos. Cambia cada lunes y quien llega después entra en la semana del grupo." />
                <TextField label="Objetivo" name="objetivo" value={form.objetivo || ''} onChange={cambiar} size="small" multiline minRows={2} />
                <TextField label="Observaciones" name="observaciones" value={form.observaciones || ''} onChange={cambiar} size="small" multiline minRows={2} sx={{ gridColumn: { md: 'span 3' } }} />
              </Box>
            </Box>
          </Box>
          <AccionesFormulario onGuardar={guardar} onCancelar={() => setForm(null)} />
        </Paper>
        <NotificacionSnackbar mensaje={aviso.mensaje} tipo={aviso.tipo} onClose={() => setAviso({ ...aviso, mensaje: '' })} />
      </Box>
    );
  }

  return (
    <Box className="page-wrapper">
      <PageHeader titulo="Rutinas" descripcion="Rutinas modelo por membresía y sexo, armadas por mes, semana y día." icono={<ViewWeekOutlinedIcon />} />
      <Paper className="page-content-container" elevation={0}>
        <GestionToolbar total={meta.total || 0} busqueda={filtros.busqueda} onBusqueda={(v) => recargar({ busqueda: v, page: 1 })}
          acciones={<Button startIcon={<AddOutlinedIcon />} onClick={() => setForm({ ...vacio, fecha_inicio: hoyEcuador() })} sx={dbanuStyles.addButtonRevive}>Añadir</Button>} />
        <TablaGestion total={meta.total || 0} filtrados={meta.total || 0} page={meta.pagina_actual || 1} rowsPerPage={meta.por_pagina || 5}
          onPageChange={(page) => recargar({ page })} onRowsPerPageChange={(per) => recargar({ page: 1, per_page: per })} cargando={cargando}>
          <TableHead>
            <TableRow>
              {filtro('nombre', 'Rutina', items.map((i) => ({ value: i.nombre, label: i.nombre })))}
              {filtro('sistema', 'Sistema', [...(catalogos.sistemas || []), 'Sin sistema'].map((s) => ({ value: s, label: s })))}
              {filtro('membresia', 'Membresía', (catalogos.membresias || []).map((m) => ({ value: m.nombre, label: m.nombre })))}
              {filtro('genero', 'Sexo', [{ value: 'FEMENINO', label: 'Mujer' }, { value: 'MASCULINO', label: 'Hombre' }, { value: 'AMBOS', label: 'Mujeres y hombres' }])}
              <TableCell>Contenido</TableCell>
              <TableCell>Copiada a</TableCell>
              {filtro('estado', 'Estado', Object.entries(ESTADOS).map(([value, label]) => ({ value, label })))}
              <TableCell align="right">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id} hover>
                <TableCell><Typography variant="body2" fontWeight={600}>{item.nombre}</Typography>{item.objetivo ? <Typography variant="caption" color="text.secondary">{item.objetivo}</Typography> : null}</TableCell>
                <TableCell>{item.sistema || 'Sin sistema'}</TableCell>
                <TableCell>{item.membresia_plan_nombre}</TableCell>
                <TableCell>{sexoDe(item.genero)}</TableCell>
                <TableCell>{Number(item.semanas) ? `${Math.ceil(item.semanas / 4)} mes(es) · ${item.semanas} sem. · ${item.ejercicios} ejerc.` : 'Sin armar'}{item.semana_en_curso ? <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>Va en la semana {item.semana_en_curso}</Typography> : null}</TableCell>
                <TableCell>{Number(item.copias) ? `${item.copias} cliente(s)` : '—'}</TableCell>
                <TableCell><StatusChip estado={item.estado === 'ACTIVO' ? 'activo' : item.estado === 'PAUSADO' ? 'congelada' : 'pendiente'} label={ESTADOS[item.estado] || item.estado} /></TableCell>
                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                  <Stack direction="row" spacing={0.75} sx={{ justifyContent: 'flex-end' }}>
                    <Tooltip title="Armar rutina"><IconButton sx={dbanuStyles.actionEdit} onClick={() => setArmar(item.id)}><ViewWeekOutlinedIcon sx={{ fontSize: 17 }} /></IconButton></Tooltip>
                    <Tooltip title={Number(item.semanas) ? 'Copiar a un cliente para personalizar' : 'Primero arma la rutina'}><span>
                      <IconButton sx={dbanuStyles.actionEdit} disabled={!Number(item.semanas)} onClick={() => setAsignar({ modelo: item, cliente: null, fecha_inicio: hoyEcuador(), entrenador_id: '' })}><PersonAddAltOutlinedIcon sx={{ fontSize: 17 }} /></IconButton>
                    </span></Tooltip>
                    <Tooltip title="Editar"><IconButton sx={dbanuStyles.actionEdit} onClick={() => setForm({ ...vacio, ...item, sistema: item.sistema || '', genero: item.genero || '', fecha_inicio: String(item.fecha_inicio || '').slice(0, 10), objetivo: item.objetivo || '', observaciones: item.observaciones || '' })}><EditOutlinedIcon sx={{ fontSize: 17 }} /></IconButton></Tooltip>
                  </Stack>
                </TableCell>
              </TableRow>
            ))}
            {items.length === 0 ? <TablaEstadoFila colSpan={8} cargando={cargando} texto="Todavía no hay rutinas modelo. Crea una por membresía y sexo." /> : null}
          </TableBody>
        </TablaGestion>
      </Paper>

      <ModalConfirmacion open={Boolean(asignar)} icono={<PersonAddAltOutlinedIcon />} cargando={ocupado}
        titulo="Copiar a un cliente" textoConfirmar="Sí, copiar" confirmarDeshabilitado={!asignar?.cliente || !asignar?.fecha_inicio}
        descripcion={asignar ? `«${asignar.modelo.nombre}» pasa a ser un plan propio del cliente, que puedes ajustar en Planes. Desde ahí el cliente ve su plan en vez del modelo.` : ''}
        onClose={() => setAsignar(null)} onConfirmar={copiarACliente}>
        {asignar ? <Stack spacing={1.5} sx={{ mt: 1 }}>
          <Autocomplete size="small" options={catalogos.clientes || []} value={asignar.cliente} getOptionLabel={(c) => `${c.nombre}${c.codigo_deportista ? ` · ${c.codigo_deportista}` : ''}`}
            isOptionEqualToValue={(a, b) => a.id === b.id} onChange={(_, v) => setAsignar({ ...asignar, cliente: v })} renderInput={(p) => <TextField {...p} label="Cliente" />} />
          <TextField size="small" type="date" label="Empieza el" value={asignar.fecha_inicio} onChange={(e) => setAsignar({ ...asignar, fecha_inicio: e.target.value })} slotProps={{ inputLabel: { shrink: true } }} />
          <TextField select size="small" label="Entrenador" value={asignar.entrenador_id} onChange={(e) => setAsignar({ ...asignar, entrenador_id: e.target.value })}>
            <MenuItem value="">Sin asignar</MenuItem>
            {(catalogos.entrenadores || []).map((e) => <MenuItem key={e.id} value={e.id}>{e.nombre}</MenuItem>)}
          </TextField>
        </Stack> : null}
      </ModalConfirmacion>

      <NotificacionSnackbar mensaje={aviso.mensaje} tipo={aviso.tipo} onClose={() => setAviso({ ...aviso, mensaje: '' })} />
    </Box>
  );
}
