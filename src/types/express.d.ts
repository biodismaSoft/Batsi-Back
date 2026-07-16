// Augmentación global de Express: el authMiddleware adjunta `req.usuario`
// con el perfil autenticado. Esto lo hace visible para TypeScript.
import 'express';

declare global {
  namespace Express {
    interface UsuarioAutenticado {
      id: string;
      uid: string;
      email: string | null;
      nombre: string;
      puesto: string | null;
      rol: string;
      activo: boolean;
    }

    interface Request {
      usuario?: UsuarioAutenticado;
    }
  }
}

export {};
