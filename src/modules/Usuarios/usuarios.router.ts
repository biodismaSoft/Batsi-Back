import { Router } from 'express';
import { soloRoles } from '../../middlewares/rbac.middleware';
import { getUsuariosAlmacen, getUsuariosVendedores } from './usuarios.service';

export const usuariosRouter = Router();

// Lista de usuarios de almacén (solo admin, para asignar responsables).
usuariosRouter.get('/almacen', soloRoles('administrador'), async (_req, res) => {
  const resultado = await getUsuariosAlmacen();
  res.json(resultado);
});

// Lista de vendedores (admin y Director Vendedor, para elegir de quién ver los reportes).
usuariosRouter.get(
  '/vendedores',
  soloRoles('administrador', 'director_vendedor'),
  async (_req, res) => {
    const resultado = await getUsuariosVendedores();
    res.json(resultado);
  }
);
