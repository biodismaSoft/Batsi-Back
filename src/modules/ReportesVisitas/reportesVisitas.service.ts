import { supabase } from '../../lib/supabase';

// Campos que el cliente puede mandar. Todo lo demás (Id, Creado) lo pone la BD.
function normalizarVisita(v: any, vendedorId: string) {
  return {
    ClientId: v.ClientId,
    Fecha: v.Fecha ?? null,
    Medico: v.Medico ?? null,
    Hospital: v.Hospital ?? null,
    NumConsultorio: v.NumConsultorio ?? null,
    Celular: v.Celular ?? null,
    Correo: v.Correo ?? null,
    HorarioAtencion: v.HorarioAtencion ?? null,
    Observaciones: v.Observaciones ?? null,
    Vendedor_Id: vendedorId,
  };
}

export async function getVisitas(usuarioId: string, rol: string) {
  let query = supabase
    .from('ReportesVisitas')
    .select(`*, Usuarios!Vendedor_Id(NombreCompleto)`)
    .order('Fecha', { ascending: false });

  // Solo el rol exacto "vendedor" queda restringido a lo propio; admin y
  // Director Vendedor (que también puede registrar las suyas) ven todas.
  if (rol === 'vendedor') {
    query = query.eq('Vendedor_Id', usuarioId);
  }

  const { data, error } = await query;
  return { data, error: error?.message ?? null };
}

/**
 * Recibe UNO o VARIOS reportes (sincronización offline).
 * Usa upsert sobre ClientId: si un registro ya se subió antes,
 * se actualiza en lugar de duplicarse. Devuelve los ClientId
 * confirmados para que el dispositivo los marque como sincronizados.
 */
export async function guardarVisitas(body: any, vendedorId: string) {
  const lista = Array.isArray(body) ? body : [body];

  if (lista.length === 0) {
    return { data: { sincronizados: [] }, error: null };
  }

  // Validar que todos traigan ClientId (necesario para el upsert idempotente)
  const sinClientId = lista.find((v) => !v?.ClientId);
  if (sinClientId) {
    return { data: null, error: 'Cada reporte debe incluir un ClientId (uuid)' };
  }

  const filas = lista.map((v) => normalizarVisita(v, vendedorId));

  const { data, error } = await supabase
    .from('ReportesVisitas')
    .upsert(filas, { onConflict: 'ClientId' })
    .select('ClientId');

  if (error) {
    console.error('[guardarVisitas] Error Supabase:', error);
    return { data: null, error: error.message };
  }

  return {
    data: { sincronizados: data.map((d) => d.ClientId) },
    error: null,
  };
}
