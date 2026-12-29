import { useEffect, useState } from 'react';
import SportsGymnasticsOutlinedIcon from '@mui/icons-material/SportsGymnasticsOutlined';
import { Alert, Checkbox, FormControlLabel, Typography } from '@mui/material';
import { ModalConfirmacion } from '../../../components/common/ModalConfirmacion.jsx';
import { entrenamientoServicio } from '../services/entrenamientoServicio.js';
import { mensajeDeError } from '../utils/mensajeDeError.js';

const GENEROS = { FEMENINO: 'Mujeres', MASCULINO: 'Hombres' };

/** Quien planifica marca qué rutinas modelo se ven en la pizarra de una sede (TV y app). */
export function PublicarPizarraModal({ sede, publicadas, onCerrar, onPublicada }) {
  const [modelos, setModelos] = useState(null);
  const [elegidas, setElegidas] = useState(() => publicadas.map((p) => Number(p.id)));
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    entrenamientoServicio.obtenerModelos({ page: 1, per_page: 100 })
      .then((r) => setModelos(r.datos || []))
      .catch((e) => { setModelos([]); setError(mensajeDeError(e, 'No se pudieron cargar las rutinas modelo.')); });
  }, []);

  const alternar = (id) => setElegidas((actuales) => (actuales.includes(id) ? actuales.filter((x) => x !== id) : [...actuales, id]));
  const publicar = async () => {
    setGuardando(true);
    setError('');
    try {
      await entrenamientoServicio.publicarPizarra({ sede_id: sede.id, plan_ids: elegidas });
      onPublicada();
    } catch (e) {
      setError(mensajeDeError(e, 'No se pudo publicar la pizarra.'));
      setGuardando(false);
    }
  };

  return (
    <ModalConfirmacion open titulo={`Pizarra de ${sede.nombre}`} icono={<SportsGymnasticsOutlinedIcon />}
      descripcion="Lo que marques se ve en la TV y en la app de quienes entrenan hoy en esta sede, hasta que lo cambies."
      textoConfirmar={elegidas.length ? 'Sí, publicar' : 'Sí, dejar vacía'} cargando={guardando}
      confirmarDeshabilitado={!modelos || (!elegidas.length && !publicadas.length)}
      onClose={onCerrar} onConfirmar={publicar}>
      {error ? <Alert severity="error">{error}</Alert> : null}
      {!modelos ? <Typography variant="body2" color="text.secondary">Cargando rutinas…</Typography> : null}
      {modelos && !modelos.length && !error ? <Alert severity="info">Todavía no hay rutinas modelo. Créalas en Entrenamiento → Rutinas.</Alert> : null}
      {(modelos || []).map((m) => {
        const lista = m.estado === 'ACTIVO' && Number(m.semanas) > 0;
        const motivo = m.estado !== 'ACTIVO' ? 'Actívala en Rutinas para publicarla' : 'Todavía no tiene ejercicios';
        return <FormControlLabel key={m.id} disabled={!lista || guardando} sx={{ alignItems: 'flex-start', m: 0 }}
          control={<Checkbox size="small" sx={{ pt: 0.25 }} checked={elegidas.includes(Number(m.id))} onChange={() => alternar(Number(m.id))} />}
          label={<>
            <Typography variant="body2" fontWeight={800}>{m.nombre}</Typography>
            <Typography variant="caption" color="text.secondary">{[m.sistema, GENEROS[m.genero] || 'Mujeres y hombres', lista ? `va en la semana ${m.semana_en_curso}` : motivo].filter(Boolean).join(' · ')}</Typography>
          </>} />;
      })}
    </ModalConfirmacion>
  );
}
