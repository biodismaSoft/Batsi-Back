import { supabase } from '../../lib/supabase';

function normalizarVenta(v: any, vendedorId: string) {
  return {
    ClientId: v.ClientId,
    Fecha: v.Fecha ?? null,
    Hospital: v.Hospital ?? null,
    Medico: v.Medico ?? null,
    CX: v.CX ?? null,
    Paciente: v.Paciente ?? null,
    Registro: v.Registro ?? null,
    Remision: v.Remision ?? null,
    Producto: v.Producto ?? null,
    Piezas: v.Piezas ?? null,
    Etiqueta: v.Etiqueta ?? null,
    Vendedor: v.Vendedor ?? null,
    Tecnico: v.Tecnico ?? null,
    Precio: v.Precio ?? null,
    PorcentajePrecio: v.PorcentajePrecio ?? null,
    Vendedor_Id: vendedorId,
  };
}

export async function getVentas(usuarioId: string, rol: string) {
  let query = supabase
    .from('ReportesVentas')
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
 * Recibe uno o varios reportes de venta (sincronización offline).
 * Upsert idempotente sobre ClientId. Devuelve los ClientId confirmados.
 */
export async function guardarVentas(body: any, vendedorId: string) {
  const lista = Array.isArray(body) ? body : [body];

  if (lista.length === 0) {
    return { data: { sincronizados: [] }, error: null };
  }

  const sinClientId = lista.find((v) => !v?.ClientId);
  if (sinClientId) {
    return { data: null, error: 'Cada reporte debe incluir un ClientId (uuid)' };
  }

  const filas = lista.map((v) => normalizarVenta(v, vendedorId));

  const { data, error } = await supabase
    .from('ReportesVentas')
    .upsert(filas, { onConflict: 'ClientId' })
    .select('ClientId');

  if (error) {
    console.error('[guardarVentas] Error Supabase:', error);
    return { data: null, error: error.message };
  }

  return {
    data: { sincronizados: data.map((d) => d.ClientId) },
    error: null,
  };
}
