import { Router } from 'express';
import { guardarPushToken } from './pushTokens.service';

export const pushTokensRouter = Router();

// Cualquier usuario autenticado registra el token de su dispositivo.
pushTokensRouter.post('/', async (req, res) => {
  const { token, plataforma } = req.body;

  if (!token) {
    res.status(400).json({ data: null, error: 'El campo token es requerido' });
    return;
  }

  const resultado = await guardarPushToken(req.usuario!.id, token, plataforma ?? 'desconocida');
  res.status(resultado.error ? 400 : 200).json({
    data: resultado.error ? null : true,
    error: resultado.error,
  });
});
