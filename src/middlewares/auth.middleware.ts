import { Request, Response, NextFunction } from 'express';
import { supabase } from '../lib/supabase';

export async function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ data: null, error: 'Token requerido' });
    return;
  }

  const token = authHeader.split('Bearer ')[1];

  try {
    // 1. Verificar token con Supabase
    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) {
      res.status(401).json({ data: null, error: 'Token inválido o expirado' });
      return;
    }

    const { data: perfil, error: perfilError } = await supabase
      .from('Usuarios')
      .select('Id, Uid, NombreCompleto, Email, Puesto, Rol(Nombre), Activo')
      .eq('Uid', user.id)
      .single();

    if (perfilError || !perfil) {
      res.status(403).json({
        data: null,
        error: 'Usuario no registrado en el sistema',
        code: 'USUARIO_NO_REGISTRADO',
      });
      return;
    }

    if (perfil.Activo === false) {
      res.status(403).json({
        data: null,
        error: 'Usuario inactivo. Contacta al administrador.',
        code: 'USUARIO_INACTIVO',
      });
      return;
    }

    req.usuario = {
      id: perfil.Id,
      uid: perfil.Uid,
      email: perfil.Email,
      nombre: perfil.NombreCompleto,
      puesto: perfil.Puesto,
      rol: (perfil.Rol as any).Nombre,
      activo: perfil.Activo,
    };

    next();
  } catch (err) {
    res.status(401).json({ data: null, error: 'Error al verificar token' });
  }
}