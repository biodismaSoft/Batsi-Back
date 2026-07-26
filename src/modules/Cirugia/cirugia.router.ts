import { Router } from 'express';
import { soloRoles } from '../../middlewares/rbac.middleware';
import { getCirugias, crearCirugia, editarCirugia } from './cirugia.service';

export const cirugiaRouter = Router();

// Admin, Vendedor, Director Vendedor, Almacen y Tecnico pueden ver cirugías
cirugiaRouter.get(
  '/',
  soloRoles('administrador', 'vendedor', 'director_vendedor', 'almacen', 'tecnico'),
  async (req, res) => {
    const { id, rol } = req.usuario!;
    // ?todas=true -> el calendario muestra todas las cirugías a todos los roles.
    const todas = req.query.todas === 'true' || req.query.todas === '1';
    const resultado = await getCirugias(id, rol, todas);
    res.json(resultado);
  }
);

// Solo Admin, Director Vendedor y Vendedor pueden crear cirugías
cirugiaRouter.post('/', soloRoles('administrador', 'vendedor', 'director_vendedor'), async (req, res) => {
  const resultado = await crearCirugia(req.body, req.usuario!.id);
  res.status(resultado.error ? 400 : 201).json(resultado);
});

// Solo el Admin puede EDITAR los datos de una cirugía
cirugiaRouter.patch('/:id', soloRoles('administrador'), async (req, res) => {
  const { id } = req.params;
  const resultado = await editarCirugia(String(id), req.body);
  res.status(resultado.error ? 400 : 200).json(resultado);
});