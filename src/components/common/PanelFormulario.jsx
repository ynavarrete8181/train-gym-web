import { Paper, Typography } from '@mui/material';
import { formStyles } from '../../styles/formStyles.js';
import { AccionesFormulario } from './AccionesFormulario.jsx';

/**
 * Formulario de página en un solo panel, alineado con PageHeader e igual al de las listas.
 * La clase `panel-formulario` quita el recuadro propio de las secciones (formStyles.seccion).
 */
export function PanelFormulario({ titulo, children, ...acciones }) {
  return (
    <Paper className="page-content-container panel-formulario" elevation={0}>
      {titulo ? <Typography sx={formStyles.modalSeccionTitulo}>{titulo}</Typography> : null}
      {children}
      <AccionesFormulario {...acciones} />
    </Paper>
  );
}
