import { useState } from 'react';
import { Box, Typography } from '@mui/material';
import { uiTokens } from '../../../styles/uiTokens.js';
import { fechaCorta, kilos, TIPOS_RM_CORTOS } from '../utils/rm.js';

const ANCHO = 360;
const ALTO = 150;
const MARGEN = { izq: 34, der: 58, arriba: 14, abajo: 22 };
const dia = (fecha) => new Date(`${String(fecha).slice(0, 10)}T12:00:00`).getTime();

/** Tres marcas redondas que cubren todos los valores. */
function marcasEje(valores) {
  const minimo = Math.min(...valores);
  const maximo = Math.max(...valores);
  const paso = [2.5, 5, 10, 20, 25, 50, 100, 200, 500].find((p) => Math.ceil(maximo / p) - Math.floor(minimo / p) <= 3) || 500;
  const desde = Math.floor(minimo / paso) * paso;
  const hasta = Math.max(Math.ceil(maximo / paso) * paso, desde + paso);
  return Array.from({ length: Math.round((hasta - desde) / paso) + 1 }, (_, i) => desde + i * paso);
}

/** Evolución del RM de un ejercicio. El punto hueco es una marca puesta a ojo; el lleno, una prueba. */
export function LineaRm({ nombre, puntos }) {
  const [activo, setActivo] = useState(null);
  const ejes = marcasEje(puntos.map((p) => p.rm));
  const inicio = dia(puntos[0].fecha);
  const tramo = dia(puntos.at(-1).fecha) - inicio;
  const y = (rm) => ALTO - MARGEN.abajo - ((rm - ejes[0]) / (ejes.at(-1) - ejes[0])) * (ALTO - MARGEN.arriba - MARGEN.abajo);
  // Si todo se tomó el mismo día, se reparten en orden.
  const x = (p, i) => MARGEN.izq + (tramo ? (dia(p.fecha) - inicio) / tramo : i / (puntos.length - 1)) * (ANCHO - MARGEN.izq - MARGEN.der);
  const coords = puntos.map((p, i) => ({ ...p, x: x(p, i), y: y(p.rm) }));
  const ultimo = coords.at(-1);
  const elegido = activo == null ? null : coords[activo];

  const alMover = (e) => {
    const caja = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - caja.left) / caja.width) * ANCHO;
    setActivo(coords.reduce((mejor, c, i) => (Math.abs(c.x - px) < Math.abs(coords[mejor].x - px) ? i : mejor), 0));
  };
  const alTeclear = (e) => {
    const paso = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!paso) return;
    e.preventDefault();
    setActivo((a) => Math.min(coords.length - 1, Math.max(0, (a ?? coords.length - 1) + paso)));
  };
  const texto = { fontSize: 10.5, fill: uiTokens.colores.textoMedio };

  return (
    <Box sx={{ position: 'relative' }}>
      <Box component="svg" viewBox={`0 0 ${ANCHO} ${ALTO}`} role="img" tabIndex={0} sx={{ width: '100%', display: 'block', touchAction: 'pan-y' }}
        aria-label={`RM de ${nombre}: ${puntos.map((p) => `${fechaCorta(p.fecha)}, ${kilos(p.rm)}, ${TIPOS_RM_CORTOS[p.tipo] || p.tipo}`).join('; ')}`}
        onPointerMove={alMover} onPointerLeave={() => setActivo(null)} onFocus={() => setActivo(coords.length - 1)} onBlur={() => setActivo(null)} onKeyDown={alTeclear}>
        {ejes.map((valor) => <g key={valor}>
          <line x1={MARGEN.izq} x2={ANCHO - MARGEN.der + 8} y1={y(valor)} y2={y(valor)} stroke={uiTokens.colores.bordeSuave} strokeWidth="1" />
          <text x={MARGEN.izq - 6} y={y(valor) + 3.5} textAnchor="end" {...texto}>{valor.toLocaleString('es-EC')}</text>
        </g>)}
        {elegido ? <line x1={elegido.x} x2={elegido.x} y1={MARGEN.arriba} y2={ALTO - MARGEN.abajo} stroke={uiTokens.colores.borde} strokeWidth="1" /> : null}
        <polyline points={coords.map((c) => `${c.x},${c.y}`).join(' ')} fill="none" stroke={uiTokens.colores.primario} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {coords.map((c, i) => <g key={i}>
          <circle cx={c.x} cy={c.y} r="6.5" fill="#fff" />
          <circle cx={c.x} cy={c.y} r={c.tipo === 'INICIAL' ? 3.75 : 4.5} fill={c.tipo === 'INICIAL' ? '#fff' : uiTokens.colores.primario} stroke={uiTokens.colores.primario} strokeWidth={c.tipo === 'INICIAL' ? 1.75 : 0} />
        </g>)}
        <text x={ultimo.x + 10} y={ultimo.y + 4} fontSize="12" fontWeight="700" fill={uiTokens.colores.textoFuerte}>{kilos(ultimo.rm)}</text>
        <text x={MARGEN.izq} y={ALTO - 5} {...texto}>{fechaCorta(puntos[0].fecha)}</text>
        {tramo ? <text x={ANCHO - MARGEN.der + 8} y={ALTO - 5} textAnchor="end" {...texto}>{fechaCorta(ultimo.fecha)}</text> : null}
      </Box>
      {elegido ? <Box sx={{ position: 'absolute', top: 0, left: `${(elegido.x / ANCHO) * 100}%`, transform: `translateX(${elegido.x > ANCHO / 2 ? 'calc(-100% - 10px)' : '10px'})`, pointerEvents: 'none',
        bgcolor: 'white', border: `1px solid ${uiTokens.colores.borde}`, borderRadius: 1, px: 1, py: 0.5, boxShadow: 1, whiteSpace: 'nowrap' }}>
        <Typography sx={{ fontSize: 13, fontWeight: 800 }}>{kilos(elegido.rm)}</Typography>
        <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>{fechaCorta(elegido.fecha)} · {TIPOS_RM_CORTOS[elegido.tipo] || elegido.tipo}{elegido.tipo === 'ESTIMADO' ? ` (${kilos(elegido.peso)} × ${elegido.repeticiones})` : ''}</Typography>
      </Box> : null}
    </Box>
  );
}
