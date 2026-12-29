import { useCallback, useEffect, useState } from 'react';
import { ArmarRutina } from '../components/ArmarRutina.jsx';
import { DeportistaPlanificacion } from '../components/DeportistaPlanificacion.jsx';
import { PlanificacionTabla } from '../components/PlanificacionTabla.jsx';
import { entrenamientoServicio } from '../services/entrenamientoServicio.js';
import { mensajeDeError } from '../utils/mensajeDeError.js';

/** Punto de partida de quien planifica: todos los deportistas y, de cada uno, su plan, su RM y su ficha. */
export function PlanificacionPage() {
  const [deportistas, setDeportistas] = useState([]);
  const [entrenadores, setEntrenadores] = useState([]);
  const [sistemas, setSistemas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [elegidoId, setElegidoId] = useState(null);
  const [planId, setPlanId] = useState(null);

  const cargar = useCallback(async () => {
    try {
      const respuesta = await entrenamientoServicio.obtenerDeportistasPlanificacion();
      setDeportistas(respuesta.datos || []);
      setEntrenadores(respuesta.meta?.entrenadores || []);
      setSistemas(respuesta.meta?.sistemas || []);
      setError('');
    } catch (e) {
      setError(mensajeDeError(e, 'No se pudieron cargar los deportistas.'));
    } finally { setCargando(false); }
  }, []);
  useEffect(() => { cargar(); }, [cargar]);

  const elegido = deportistas.find((d) => d.id === elegidoId);

  if (elegido && planId) return <ArmarRutina planId={planId} onVolver={() => setPlanId(null)} />;
  if (elegido) return <DeportistaPlanificacion deportista={elegido} sistemas={sistemas} onArmar={setPlanId} onCambio={cargar} onVolver={() => { setElegidoId(null); cargar(); }} />;

  return <PlanificacionTabla deportistas={deportistas} entrenadores={entrenadores} cargando={cargando} error={error} onElegir={(d) => setElegidoId(d.id)} onCambio={cargar} />;
}
