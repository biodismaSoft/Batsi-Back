import { supabase } from '../../lib/supabase';
import { enviarNotificacionATodos } from '../../lib/expoPush';

export async function getCirugias(usuarioId: string, rol: string, todas = false) {
  let query = supabase
    .from('Cirugias')
    .select(`
      *,
      Hospitales(Nombre, Direccion),
      Usuarios!Usuarios_Id(NombreCompleto, Rol(Nombre)),
      Envios(Id, Estatus, ProductosEnviados(NombreProducto, Cantidad))
    `)
    .order('Fecha', { ascending: true });

  // El vendedor solo ve sus propias cirugías en el registro (lista).
  // El calendario (todas = true) muestra TODAS las cirugías a todos.
  if (rol === 'vendedor' && !todas) {
    query = query.eq('Usuarios_Id', usuarioId);
  }

  const { data, error } = await query;
  return { data, error: error?.message ?? null };
}

// Editar datos de una cirugía (solo admin, forzado en el router).
export async function editarCirugia(id: string, body: any) {
  const { Fecha, Medico, Paciente, TipoCirugia, isCancelado, Hospital_Id } = body;

  // Solo se actualizan los campos que llegan.
  const cambios: Record<string, unknown> = {};
  if (Fecha !== undefined) cambios.Fecha = Fecha;
  if (Medico !== undefined) cambios.Medico = Medico;
  if (Paciente !== undefined) cambios.Paciente = Paciente;
  if (TipoCirugia !== undefined) cambios.TipoCirugia = TipoCirugia;
  if (isCancelado !== undefined) cambios.isCancelado = isCancelado;
  if (Hospital_Id !== undefined) cambios.Hospital_Id = Hospital_Id;

  if (Object.keys(cambios).length === 0) {
    return { data: null, error: 'No hay cambios que guardar' };
  }

  const { data, error } = await supabase
    .from('Cirugias')
    .update(cambios)
    .eq('Id', id)
    .select()
    .single();

  return { data, error: error?.message ?? null };
}

export async function crearCirugia(body: any, usuarioId: string) {
  const { Hospital_Id, Fecha, Medico, Paciente, TipoCirugia, isCancelado, productos } = body;

  // INSERTAR CIRUGÍA
  const { data: cirugia, error: errorCirugia } = await supabase
    .from('Cirugias')
    .insert({
      Hospital_Id,
      Fecha,
      Medico,
      Paciente,
      TipoCirugia,
      isCancelado,
      Usuarios_Id: usuarioId,
    })
    .select()
    .single();

  if (errorCirugia || !cirugia) {
    return { data: null, error: errorCirugia?.message ?? 'Error al crear cirugía' };
  }

  // INSERTAR ENVÍO
  // El envío nace SIN responsable (null) y en estatus SOLICITADO (default),
  // para que sea almacén quien lo tome y controle el cambio de estatus.
  // NO se asigna al creador de la cirugía.
  const { data: envio, error: errorEnvio } = await supabase
    .from('Envios')
    .insert({
      Cirugia_Id: cirugia.Id,
    })
    .select()
    .single();

  if (errorEnvio || !envio) {
    return { data: null, error: errorEnvio?.message ?? 'Error al crear envío' };
  }

  // INSERTAR PRODUCTOS_ENVIADOS (opcional: puede venir vacío o sin productos)
  const listaProductos = Array.isArray(productos) ? productos : [];
  if (listaProductos.length > 0) {
    const productosConEnvioId = listaProductos.map((p: any) => ({
      Envio_Id: envio.Id,
      NombreProducto: p.nombre,
      Cantidad: p.cantidad,
    }));

    const { error: errorProductos } = await supabase
      .from('ProductosEnviados')
      .insert(productosConEnvioId);

    if (errorProductos) {
      return { data: null, error: errorProductos.message };
    }
  }

  // Avisar a todos los dispositivos registrados que hay una cirugía nueva.
  // Sin await a propósito: enviarNotificacionATodos ya atrapa sus propios
  // errores (no lanza), pero si además la esperáramos aquí, una respuesta
  // lenta del servicio de Expo Push dejaría "colgada" la creación de la
  // cirugía para el usuario sin ninguna necesidad.
  enviarNotificacionATodos(
    'Nueva cirugía programada',
    `${TipoCirugia || 'Cirugía'} · ${Medico || 'sin médico'}${Paciente ? ' · ' + Paciente : ''}`,
    { tipo: 'cirugia_creada', cirugiaId: cirugia.Id }
  );

  return { data: { cirugia, envio }, error: null };
}