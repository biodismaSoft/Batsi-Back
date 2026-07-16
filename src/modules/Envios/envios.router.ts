import { Router } from 'express';
import { soloRoles } from '../../middlewares/rbac.middleware';
import {
  getEnvios,
  cambiarEstatus,
  asignarResponsable,
  liberarResponsable,
} from './envios.service';

export const enviosRouter = Router();

// Admin y almacén pueden ver envíos
enviosRouter.get('/', soloRoles('administrador', 'almacen', 'vendedor'), async (req, res) => {
  const { rol } = req.usuario!;
  const resultado = await getEnvios(rol);
  res.json(resultado);
});

// Solo almacén y admin pueden cambiar el estatus (el service valida propiedad).
enviosRouter.patch('/:id/estatus', soloRoles('almacen', 'administrador'), async (req, res) => {
  const { id } = req.params;
  const { estatus } = req.body;

  if (!estatus) {
    res.status(400).json({ data: null, error: 'El campo estatus es requerido' });
    return;
  }

  const resultado = await cambiarEstatus(String(id), estatus, req.usuario!);
  res.status(resultado.error ? 400 : 200).json(resultado);
});

// Asignar responsable: admin asigna a cualquiera; almacén se toma el suyo.
enviosRouter.patch('/:id/responsable', soloRoles('almacen', 'administrador'), async (req, res) => {
  const { id } = req.params;
  const { responsableId } = req.body;

  if (responsableId == null) {
    res.status(400).json({ data: null, error: 'El campo responsableId es requerido' });
    return;
  }

  const resultado = await asignarResponsable(String(id), responsableId, req.usuario!);
  res.status(resultado.error ? 400 : 200).json(resultado);
});

// Soltar/quitar responsable (solo en estatus Solicitado; el service valida quién).
enviosRouter.delete('/:id/responsable', soloRoles('almacen', 'administrador'), async (req, res) => {
  const { id } = req.params;
  const resultado = await liberarResponsable(String(id), req.usuario!);
  res.status(resultado.error ? 400 : 200).json(resultado);
});