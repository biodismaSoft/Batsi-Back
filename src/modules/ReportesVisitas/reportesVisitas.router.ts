import { Router } from 'express';
import { soloRoles } from '../../middlewares/rbac.middleware';
import { getVisitas, guardarVisitas } from './reportesVisitas.service';

export const reportesVisitasRouter = Router();

// Vendedor ve las suyas; admin y Director Vendedor ven todas.
reportesVisitasRouter.get(
  '/',
  soloRoles('administrador', 'vendedor', 'director_vendedor'),
  async (req, res) => {
    const { id, rol } = req.usuario!;
    const resultado = await getVisitas(id, rol);
    res.json(resultado);
  }
);

// Recibe uno o varios reportes (sincronización desde el dispositivo).
reportesVisitasRouter.post(
  '/',
  soloRoles('administrador', 'vendedor', 'director_vendedor'),
  async (req, res) => {
    const resultado = await guardarVisitas(req.body, req.usuario!.id);
    res.status(resultado.error ? 400 : 201).json(resultado);
  }
);
