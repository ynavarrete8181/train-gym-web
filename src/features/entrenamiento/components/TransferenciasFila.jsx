import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined';
import SwapHorizOutlinedIcon from '@mui/icons-material/SwapHorizOutlined';
import { Autocomplete, Button, IconButton, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { MODOS_TRANSFERENCIA, UNIDADES_TRANSFERENCIA, transferenciaVacia } from '../utils/transferencias.js';

const MAX_TRANSFERENCIAS = 5;

/** Transferencias de un ejercicio dentro de «Armar rutina». */
export function TransferenciasFila({ transferencias, ejercicios, onCambiar }) {
  const cambiar = (n, cambios) => onCambiar(transferencias.map((t, j) => (j === n ? { ...t, ...cambios } : t)));

  return (
    <Stack spacing={1} sx={{ gridColumn: '1 / -1', pl: { lg: 4 } }}>
      {transferencias.map((t, n) => (
        <Stack key={n} direction="row" sx={{ flexWrap: 'wrap', gap: 1, alignItems: 'center', p: 1, border: '1px solid #fed7aa', borderRadius: 1.5, bgcolor: '#fff7ed' }}>
          <SwapHorizOutlinedIcon fontSize="small" color="warning" />
          <Typography variant="caption" sx={{ fontWeight: 900, color: 'text.secondary' }}>Transferencia</Typography>
          <Autocomplete size="small" options={ejercicios} value={ejercicios.find((e) => Number(e.id) === Number(t.ejercicio_id)) || null} groupBy={(e) => e.grupo_muscular || 'Otros'}
            getOptionLabel={(e) => e?.nombre || ''} isOptionEqualToValue={(a, b) => Number(a.id) === Number(b.id)}
            onChange={(_, valor) => cambiar(n, { ejercicio_id: valor?.id || '' })} sx={{ flex: '1 1 220px', maxWidth: 340, bgcolor: 'white' }}
            renderInput={(params) => <TextField {...params} label="Ejercicio" placeholder="Saltos al cajón" />} />
          <TextField size="small" label="Cantidad" type={t.unidad === 'repeticiones' ? 'text' : 'number'} value={t.cantidad} onChange={(e) => cambiar(n, { cantidad: e.target.value })} sx={{ width: 96, bgcolor: 'white' }} />
          <TextField select size="small" label="Medida" value={t.unidad} onChange={(e) => cambiar(n, { unidad: e.target.value })} sx={{ width: 140, bgcolor: 'white' }}>
            {Object.entries(UNIDADES_TRANSFERENCIA).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
          </TextField>
          <TextField select size="small" label="Cuándo" value={t.modo_aplicacion} onChange={(e) => cambiar(n, { modo_aplicacion: e.target.value })} sx={{ width: 210, bgcolor: 'white' }}>
            {Object.entries(MODOS_TRANSFERENCIA).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
          </TextField>
          <IconButton size="small" aria-label={`Quitar transferencia ${n + 1}`} onClick={() => onCambiar(transferencias.filter((_, j) => j !== n))}><CloseOutlinedIcon sx={{ fontSize: 16 }} /></IconButton>
        </Stack>
      ))}
      {transferencias.length < MAX_TRANSFERENCIAS ? <Button size="small" startIcon={<AddOutlinedIcon />} sx={{ alignSelf: 'flex-start' }} onClick={() => onCambiar([...transferencias, transferenciaVacia()])}>Otra transferencia</Button> : null}
    </Stack>
  );
}
