import AcUnitOutlinedIcon from '@mui/icons-material/AcUnitOutlined';
import { Alert, Typography } from '@mui/material';

const fecha = (valor) => {
  const iso = String(valor || '').slice(0, 10);
  const partes = iso.split('-');
  return partes.length === 3 && partes.every(Boolean)
    ? `${partes[2]}/${partes[1]}/${partes[0]}` : '—';
};
const dinero = (valor) => `$${Number(valor || 0).toFixed(2)}`;

/** Cómo queda el mes, el cobro y el día de pago, con las fechas que calcula el servidor. */
export function ResultadoCalendarioCongelacion({ calendario, titulo = 'Así quedará al guardar', severity = 'info', sx }) {
  if (!calendario?.periodo) return null;
  const { periodo, cuota_por_cobrar: cuota, dia_pago_anterior: antes, dia_pago_nuevo: ahora } = calendario;
  const lineas = [
    calendario.mes_completo
      ? <>Su mes irá del <strong>{fecha(periodo.inicio_nuevo)}</strong> al <strong>{fecha(periodo.fin_nuevo)}</strong> (antes {fecha(periodo.inicio)} – {fecha(periodo.fin)}).</>
      : <>Su mes actual se alarga hasta el <strong>{fecha(periodo.fin_nuevo)}</strong> (antes {fecha(periodo.fin)}); el siguiente empieza el <strong>{fecha(calendario.siguiente_mes)}</strong>.</>,
    cuota && <>La cuota de <strong>{dinero(cuota.saldo)}</strong> vencerá el <strong>{fecha(cuota.vencimiento_nuevo)}</strong> (antes {fecha(cuota.vencimiento_anterior)}). El monto no cambia.</>,
    calendario.cobro_programado
      ? <>El próximo cobro ya está programado para el <strong>{fecha(calendario.cobro_programado)}</strong> y no cambia de fecha.</>
      : ahora && (ahora !== antes
        ? <>Pagará los días <strong>{ahora}</strong> (antes {antes}).</>
        : <>Seguirá pagando los días <strong>{ahora}</strong>.</>),
  ].filter(Boolean);
  return <Alert severity={severity} icon={<AcUnitOutlinedIcon fontSize="small" />} sx={{ mb: 1.5, ...sx }}>
    <Typography variant="body2" fontWeight={800}>{titulo}</Typography>
    {lineas.map((linea, i) => <Typography key={i} variant="body2">{linea}</Typography>)}
  </Alert>;
}
