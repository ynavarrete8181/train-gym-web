import { Paper, Typography } from '@mui/material';
import { formStyles } from '../../styles/formStyles.js';
import { AccionesFormulario } from './AccionesFormulario.jsx';

/** Formulario de página en un solo panel, alineado con PageHeader e igual al de las listas. */
export function PanelFormulario({ titulo, children, onGuardar, onCancelar, guardando = false }) {
  return (
    <Paper className="page-content-container" elevation={0}>
      <Typography sx={formStyles.modalSeccionTitulo}>{titulo}</Typography>
      {children}
      <AccionesFormulario onGuardar={onGuardar} onCancelar={onCancelar} guardando={guardando} sx={{ px: 0, pb: 0 }} />
    </Paper>
  );
}
