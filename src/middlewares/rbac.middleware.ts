import { Request, Response, NextFunction } from 'express';

export function soloRoles(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const usuario = req.usuario;

    if (!usuario) {
      res.status(401).json({ data: null, error: 'No autenticado' });
      return;
    }

    if (!roles.includes(usuario.rol)) {
      res.status(403).json({
        data: null,
        error: `No tienes permiso para esto.`,
      });
      return;
    }

    next();
  };
}