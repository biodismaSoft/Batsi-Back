import { Router } from 'express';
import { soloRoles } from '../../middlewares/rbac.middleware';
import { getUsuariosAlmacen } from './usuarios.service';

export const usuariosRouter = Router();

// Lista de usuarios de almacén (solo admin, para asignar responsables).
usuariosRouter.get('/almacen', soloRoles('administrador'), async (_req, res) => {
  const resultado = await getUsuariosAlmacen();
  res.json(resultado);
});
