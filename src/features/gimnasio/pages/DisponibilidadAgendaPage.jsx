import { useEffect, useMemo, useState } from 'react';
import EventAvailableOutlinedIcon from '@mui/icons-material/EventAvailableOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import FitnessCenterOutlinedIcon from '@mui/icons-material/FitnessCenterOutlined';
import { Autocomplete, Box, Button, Paper, Stack, TextField, Typography } from '@mui/material';
import { PageHeader } from '../../../components/common/PageHeader.jsx';
import { BotonVolver } from '../../../components/common/BotonVolver.jsx';
import { NotificacionSnackbar } from '../../../components/common/NotificacionSnackbar.jsx';
import { dbanuStyles } from '../../../styles/dbanuStyles.js';
import { gimnasioServicio } from '../services/gimnasioServicio.js';
import { hoyEcuador } from '../../../utils/fechaLocal.js';

const hoy = hoyEcuador();

const agruparBloqueos = (slots = []) => {
  const resultado = [];

  for (const slot of slots) {
    const anterior = resultado[resultado.length - 1];
    const esBloqueo = ['RECESO', 'EXCEPCION', 'CLASE'].includes(slot.estado);
    const puedeAgrupar = esBloqueo
      && anterior
      && anterior.estado === slot.estado
      && anterior.motivo === slot.motivo
      && anterior.hora_fin === slot.hora_inicio;

    if (puedeAgrupar) {
      anterior.hora_fin = slot.hora_fin;
      continue;
    }

    resultado.push({ ...slot });
  }

  return resultado;
};

export function DisponibilidadAgendaPage({ entrenadorInicial = null, onVolver = null }) {
  const [catalogos,setCatalogos]=useState({sedes:[]});
  const [serviciosDisponibles,setServiciosDisponibles]=useState([]);
  const [cargandoServicios,setCargandoServicios]=useState(false);
  const [errorServicios,setErrorServicios]=useState('');
  const [form,setForm]=useState({
    sede_id:'',
    entrenador_id: entrenadorInicial?.id || '',
    servicio_id:'',
    fecha:hoy
  });
  const [slots,setSlots]=useState([]);
  const [resumen,setResumen]=useState(null);
  const [opcionesEntrenador,setOpcionesEntrenador]=useState(entrenadorInicial ? [entrenadorInicial] : []);
  const [busquedaEntrenador,setBusquedaEntrenador]=useState('');
  const [buscando,setBuscando]=useState(false);
  const [cargando,setCargando]=useState(false);
  const [notificacion,setNotificacion]=useState({mensaje:'',tipo:'info'});

  const slotsVisuales = useMemo(() => agruparBloqueos(slots), [slots]);
  const nombreEntrenador = entrenadorInicial
    ? ([entrenadorInicial.nombres, entrenadorInicial.apellidos].filter(Boolean).join(' ') || entrenadorInicial.name || 'Entrenador')
    : '';

  useEffect(()=>{ gimnasioServicio.obtenerCatalogosAgenda().then(r=>setCatalogos(r.datos||{})).catch(()=>{}); },[]);

  useEffect(()=>{
    if (entrenadorInicial) return undefined;
    if (!form.sede_id) {
      setOpcionesEntrenador([]);
      return undefined;
    }

    let activo = true;
    const t = window.setTimeout(async()=>{
      setBuscando(true);
      try {
        const r = await gimnasioServicio.buscarEntrenadoresDisponibilidad({
          sede_id: form.sede_id,
          fecha: form.fecha,
          q: busquedaEntrenador.trim(),
        });
        if (activo) setOpcionesEntrenador(r.datos || []);
      } catch (e) {
        if (activo) {
          setOpcionesEntrenador([]);
          setNotificacion({mensaje:e.response?.data?.mensaje || 'No se pudieron consultar los entrenadores de esta sede.',tipo:'error'});
        }
      } finally {
        if (activo) setBuscando(false);
      }
    },busquedaEntrenador.trim() ? 300 : 0);
    return ()=>{ activo=false; window.clearTimeout(t); };
  },[form.sede_id,form.fecha,busquedaEntrenador,entrenadorInicial]);

  useEffect(()=>{
    setForm((a)=>({...a,servicio_id:''}));
    setServiciosDisponibles([]);
    setErrorServicios('');

    if(!form.sede_id || !form.entrenador_id) return undefined;

    let activo=true;
    setCargandoServicios(true);
    gimnasioServicio.obtenerServiciosDisponiblesAgenda({
      sede_id: form.sede_id,
      entrenador_id: form.entrenador_id,
    }).then((r)=>{
      if(activo) setServiciosDisponibles(r.datos||[]);
    }).catch(()=>{
      if(activo) {
        setServiciosDisponibles([]);
        setErrorServicios('No se pudieron consultar los servicios. Comprueba la conexión e inténtalo nuevamente.');
      }
    }).finally(()=>{
      if(activo) setCargandoServicios(false);
    });

    return ()=>{activo=false;};
  },[form.sede_id,form.entrenador_id]);

  const consultar=async()=>{
    if(!form.sede_id||!form.entrenador_id||!form.servicio_id||!form.fecha){
      setNotificacion({mensaje:'Selecciona sede, entrenador, servicio y fecha.',tipo:'warning'}); return;
    }
    setCargando(true);
    try{
      const r=await gimnasioServicio.obtenerDisponibilidadAgenda(form);
      setResumen(r.datos||null);
      setSlots(r.datos?.slots||[]);
    }catch(e){
      setSlots([]); setResumen(null);
      setNotificacion({mensaje:e.response?.data?.mensaje||'No se pudo calcular la disponibilidad.',tipo:'error'});
    }finally{setCargando(false);}
  };

  const estadoSx=(estado)=>({
    DISPONIBLE:{bg:'#ecfdf3',fg:'#067647',bd:'#abefc6'},
    RESERVADO:{bg:'#fef3f2',fg:'#b42318',bd:'#fecdca'},
    RECESO:{bg:'#fff7e8',fg:'#9a6700',bd:'#fedf89'},
    EXCEPCION:{bg:'#f2f4f7',fg:'#344054',bd:'#d0d5dd'},
    CLASE:{bg:'#eff8ff',fg:'#175cd3',bd:'#b2ddff'},
  }[estado]||{bg:'#f8fafc',fg:'#475467',bd:'#e4e7ec'});

  return <Box className="page-wrapper">
    <PageHeader
      titulo={entrenadorInicial ? `Disponibilidad de ${nombreEntrenador}` : 'Disponibilidad de Agenda'}
      descripcion={entrenadorInicial
        ? 'Consulta los turnos disponibles del entrenador según sede, servicio, horario vigente, recesos, reservas y excepciones.'
        : 'Simula los horarios disponibles sin generar turnos previamente.'}
      icono={<EventAvailableOutlinedIcon/>}
      acciones={onVolver ? <BotonVolver onClick={onVolver} /> : null}
      compact
    />
    <Paper className="page-content-container" elevation={0}>
      <Box
        sx={{
          p: 1.5,
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1.05fr 1.05fr 1.05fr .95fr auto' },
          gap: 1,
          alignItems: 'start',
        }}
      >
        <Autocomplete
          size="small"
          options={catalogos.sedes || []}
          value={(catalogos.sedes || []).find(x => String(x.id) === String(form.sede_id)) || null}
          onChange={(_, valor) => {
            setBusquedaEntrenador('');
            setOpcionesEntrenador([]);
            setForm(actual => ({ ...actual, sede_id: valor?.id || '', entrenador_id: entrenadorInicial?.id || '', servicio_id: '' }));
          }}
          getOptionLabel={opcion => opcion.nombre || ''}
          isOptionEqualToValue={(a,b) => String(a.id) === String(b.id)}
          noOptionsText="No hay sedes disponibles"
          renderOption={(props, opcion) => (
            <Box component="li" {...props} key={opcion.id} sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 1 }}>
              <PlaceOutlinedIcon sx={{ fontSize: 19, color: 'text.secondary' }} />
              <Typography variant="body2">{opcion.nombre}</Typography>
            </Box>
          )}
          renderInput={params => <TextField {...params} label="Sede" />}
        />
        {entrenadorInicial ? (
          <TextField
            size="small"
            label="Entrenador"
            value={nombreEntrenador}
            disabled
          />
        ) : (
                  <Autocomplete
                    options={opcionesEntrenador}
                    loading={buscando}
                    disabled={!form.sede_id}
                    filterOptions={opciones => opciones}
                    value={opcionesEntrenador.find(x=>String(x.id)===String(form.entrenador_id))||null}
                    onInputChange={(_,v,motivo)=>{if(motivo==='input') setBusquedaEntrenador(v);}}
                    onChange={(_,v)=>{setBusquedaEntrenador('');setForm(a=>({...a,entrenador_id:v?.id||'',servicio_id:''}));}}
                    getOptionLabel={x=>[x.nombres,x.apellidos].filter(Boolean).join(' ')||x.name||''}
                    isOptionEqualToValue={(a,b)=>String(a.id)===String(b.id)}
                    noOptionsText={!form.sede_id ? 'Selecciona una sede' : buscando ? 'Consultando entrenadores...' : 'No hay entrenadores activos con horario en esta sede'}
                    renderOption={(props, opcion) => (
                      <Box component="li" {...props} key={opcion.id} sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 1 }}>
                        <PersonOutlineOutlinedIcon sx={{ fontSize: 19, color: 'text.secondary' }} />
                        <Typography variant="body2">{[opcion.nombres, opcion.apellidos].filter(Boolean).join(' ') || opcion.name || ''}</Typography>
                      </Box>
                    )}
                    renderInput={params=><TextField {...params} size="small" label="Entrenador" />}
                  />
          
        )}
        <Autocomplete
          size="small"
          options={serviciosDisponibles}
          value={serviciosDisponibles.find(x => String(x.id) === String(form.servicio_id)) || null}
          onChange={(_, valor) => setForm(actual => ({ ...actual, servicio_id: valor?.id || '' }))}
          disabled={!form.sede_id || !form.entrenador_id || cargandoServicios}
          loading={cargandoServicios}
          getOptionLabel={opcion => `${opcion.nombre || ''} · ${opcion.duracion_minutos || 0} min`}
          isOptionEqualToValue={(a,b) => String(a.id) === String(b.id)}
          noOptionsText={cargandoServicios ? 'Cargando servicios...' : 'Sin servicios disponibles'}
          renderOption={(props, opcion) => (
            <Box component="li" {...props} key={opcion.id} sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 1 }}>
              <FitnessCenterOutlinedIcon sx={{ fontSize: 19, color: 'text.secondary' }} />
              <Typography variant="body2">{opcion.nombre} · {opcion.duracion_minutos || 0} min</Typography>
            </Box>
          )}
          renderInput={params => <TextField {...params} label="Servicio" helperText={
            !form.sede_id || !form.entrenador_id
              ? 'Selecciona sede y entrenador'
              : errorServicios || (serviciosDisponibles.length === 0 && !cargandoServicios ? 'No hay servicios habilitados para reserva' : '')
          } />}
        />
        <TextField size="small" type="date" label="Fecha" value={form.fecha} onChange={e=>setForm(a=>({...a,fecha:e.target.value}))} slotProps={{inputLabel:{shrink:true}}}/>
        <Button
          startIcon={<SearchOutlinedIcon />}
          onClick={consultar}
          disabled={cargando}
          sx={{
            ...dbanuStyles.addButtonRevive,
            height: 40,
            alignSelf: 'start',
          }}
        >
          Consultar
        </Button>
      </Box>

      <Box sx={{ px: 1.5, pb: 1.5 }}>
        {resumen ? <Typography variant="body2" color="text.secondary" sx={{mb:1.2}}>
          {resumen.dia} · {resumen.servicio?.nombre} · {resumen.servicio?.duracion_minutos} min
        </Typography>:null}

        {slotsVisuales.length > 0 ? (
          <Box
            sx={{
              border: '1px solid #e2e8f0',
              borderRadius: 2,
              overflow: 'hidden',
              bgcolor: '#fff',
            }}
          >
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 1,
                px: 1.25,
                py: .85,
                borderBottom: '1px solid #e2e8f0',
                bgcolor: '#f8fafc',
              }}
            >
              <Box>
                <Typography variant="body2" fontWeight={900}>
                  Jornada del día
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Los bloques se muestran según la duración real del servicio y de cada pausa.
                </Typography>
              </Box>
              <Stack direction="row" spacing={1.2} sx={{ display: { xs: 'none', md: 'flex' } }}>
                <Leyenda color="#16a34a" texto="Disponible" />
                <Leyenda color="#d97706" texto="Receso" />
                <Leyenda color="#dc2626" texto="Reservado" />
                <Leyenda color="#64748b" texto="Excepción" />
              </Stack>
            </Box>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: '1fr',
                  sm: 'repeat(2, minmax(0, 1fr))',
                  md: 'repeat(4, minmax(0, 1fr))',
                  lg: 'repeat(5, minmax(0, 1fr))',
                },
                gap: .75,
                p: 1,
                alignItems: 'stretch',
              }}
            >
              {slotsVisuales.map((slot, i) => {
                const estilo = estadoSx(slot.estado);
                const etiqueta = slot.estado === 'DISPONIBLE'
                  ? 'Disponible'
                  : slot.estado === 'RECESO'
                    ? 'Receso'
                    : slot.estado === 'RESERVADO'
                      ? 'Reservado'
                      : slot.estado === 'CLASE'
                        ? 'En clase'
                        : 'Excepción';

                return (
                  <Box
                    key={`${slot.hora_inicio}-${slot.hora_fin}-${i}`}
                    sx={{
                      minHeight: 76,
                      border: '1px solid',
                      borderColor: estilo.bd,
                      bgcolor: estilo.bg,
                      borderRadius: 1.25,
                      px: 1,
                      py: .8,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                    }}
                  >
                    <Box>
                      <Typography sx={{ fontSize: 12.5, fontWeight: 950, color: '#0f172a', lineHeight: 1.15 }}>
                        {slot.hora_inicio} - {slot.hora_fin}
                      </Typography>
                      <Typography sx={{ fontSize: 10.5, fontWeight: 850, color: estilo.fg, mt: .35 }}>
                        {etiqueta}
                      </Typography>
                    </Box>

                    <Box sx={{ mt: .55 }}>
                      {slot.estado === 'DISPONIBLE' ? (
                        <Typography variant="caption" color="text.secondary">
                          {slot.cupos_disponibles} {Number(slot.cupos_disponibles) === 1 ? 'cupo' : 'cupos'}
                        </Typography>
                      ) : (
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ display: 'block', lineHeight: 1.2 }}
                        >
                          {slot.motivo || 'Bloque no disponible'}
                        </Typography>
                      )}
                    </Box>
                  </Box>
                );
              })}
            </Box>
          </Box>
        ) : null}

        {!cargando && resumen && slots.length===0 ? <Typography variant="body2" color="text.secondary" sx={{py:4,textAlign:'center'}}>No existe jornada activa para los filtros seleccionados.</Typography>:null}
      </Box>
    </Paper>
    <NotificacionSnackbar mensaje={notificacion.mensaje} tipo={notificacion.tipo} onClose={()=>setNotificacion(a=>({...a,mensaje:''}))}/>
  </Box>;
}

function Leyenda({ color, texto }) {
  return (
    <Stack direction="row" spacing={.55} sx={{ alignItems: 'center' }}>
      <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: color }} />
      <Typography variant="caption" color="text.secondary" fontWeight={700}>
        {texto}
      </Typography>
    </Stack>
  );
}
