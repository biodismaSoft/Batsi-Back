import { Router } from 'express';
import { soloRoles } from '../../middlewares/rbac.middleware';
import { getVentas, guardarVentas } from './reportesVentas.service';

export const reportesVentasRouter = Router();

// Vendedor ve las suyas; admin y Director Vendedor ven todas.
reportesVentasRouter.get(
  '/',
  soloRoles('administrador', 'vendedor', 'director_vendedor'),
  async (req, res) => {
    const { id, rol } = req.usuario!;
    const resultado = await getVentas(id, rol);
    res.json(resultado);
  }
);

// Recibe uno o varios reportes (sincronización desde el dispositivo).
reportesVentasRouter.post(
  '/',
  soloRoles('administrador', 'vendedor', 'director_vendedor'),
  async (req, res) => {
    const resultado = await guardarVentas(req.body, req.usuario!.id);
    res.status(resultado.error ? 400 : 201).json(resultado);
  }
);
