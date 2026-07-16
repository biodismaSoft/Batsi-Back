import { Router } from 'express';

export const perfilRouter = Router();

// Devuelve los datos del usuario autenticado (para el sidebar de la app).
perfilRouter.get('/', (req, res) => {
  const u = req.usuario!;
  res.json({
    data: {
      id: u.id,
      nombre: u.nombre,
      puesto: u.puesto,
      rol: u.rol,
      email: u.email,
    },
    error: null,
  });
});
