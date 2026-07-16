import { supabase } from '../../lib/supabase';

// Usuarios de almacén (para que el admin asigne responsables de envíos).
// Filtramos en JS para evitar rarezas del filtro embebido, y tratamos
// Activo=null como activo (solo excluimos los explícitamente inactivos).
export async function getUsuariosAlmacen() {
  const { data, error } = await supabase
    .from('Usuarios')
    .select('Id, NombreCompleto, Activo, Rol(Nombre)')
    .order('NombreCompleto', { ascending: true });

  if (error) {
    return { data: null, error: error.message };
  }

  const lista = (data ?? [])
    .filter((u: any) => (u.Rol?.Nombre ?? '').toLowerCase() === 'almacen' && u.Activo !== false)
    .map((u: any) => ({ Id: u.Id, NombreCompleto: u.NombreCompleto }));

  return { data: lista, error: null };
}
