import { supabase } from '../../lib/supabase';
import { enviarNotificacion } from '../../lib/expoPush';

export async function getEnvios(rol: string) {
  let query = supabase
    .from('Envios')
    .select(`
      *,
      Cirugias!Cirugia_Id(Fecha, Medico, Paciente, TipoCirugia, isCancelado),
      Usuarios!ResponsableUsuario_Id(NombreCompleto),
      ProductosEnviados(NombreProducto, Cantidad)
    `)
    .order('Creado', { ascending: false });

  // Almacén solo ve lo que le falta por procesar (oculta los entregados).
  // Nota: la COLUMNA es "Estatus"; el VALOR sí va en mayúsculas.
  if (rol === 'almacen') {
    query = query.neq('Estatus', 'ENTREGADO');
  }

  const { data, error } = await query;
  return { data, error: error?.message ?? null };
}

interface UsuarioReq {
  id: string;
  rol: string;
}

const SELECT_CON_RESPONSABLE = `*, Usuarios!ResponsableUsuario_Id(NombreCompleto)`;

// ¿Existe el envío? (para dar un mensaje preciso cuando un update atómico
// no afecta filas: puede ser "no existe" o "la condición no se cumplió").
async function existeEnvio(id: string): Promise<boolean> {
  const { data } = await supabase.from('Envios').select('Id').eq('Id', id).maybeSingle();
  return data != null;
}

/**
 * Cambia el estatus. Solo el admin o el responsable asignado pueden hacerlo.
 * Update atómico: la condición de propiedad va en el WHERE, así no hay
 * ventana de carrera entre leer y escribir.
 */
export async function cambiarEstatus(id: string, estatus: string, usuario: UsuarioReq) {
  const estatusPermitidos = ['SOLICITADO', 'ENVIADO', 'ENTREGADO'];
  if (!estatusPermitidos.includes(estatus)) {
    return { data: null, error: `Estatus inválido. Opciones: ${estatusPermitidos.join(', ')}` };
  }

  // Admin: update directo.
  if (usuario.rol === 'administrador') {
    const { data, error } = await supabase
      .from('Envios')
      .update({ Estatus: estatus })
      .eq('Id', id)
      .select(SELECT_CON_RESPONSABLE)
      .maybeSingle();
    if (error) return { data: null, error: error.message };
    if (!data) return { data: null, error: 'Envío no encontrado' };
    return { data, error: null };
  }

  // Almacén: solo si es el responsable (condición en el WHERE).
  const { data, error } = await supabase
    .from('Envios')
    .update({ Estatus: estatus })
    .eq('Id', id)
    .eq('ResponsableUsuario_Id', usuario.id)
    .select(SELECT_CON_RESPONSABLE)
    .maybeSingle();

  if (error) return { data: null, error: error.message };
  if (data) return { data, error: null };

  // 0 filas: averiguar por qué para el mensaje.
  const { data: actual } = await supabase
    .from('Envios')
    .select('ResponsableUsuario_Id')
    .eq('Id', id)
    .maybeSingle();
  if (!actual) return { data: null, error: 'Envío no encontrado' };
  if (actual.ResponsableUsuario_Id == null) {
    return { data: null, error: 'Primero debes tomar el envío para cambiar su estatus' };
  }
  return { data: null, error: 'Este envío está asignado a otra persona' };
}

// Avisa al vendedor dueño de la cirugía que su envío ya tiene responsable.
// No bloquea la respuesta si falla (enviarNotificacion ya captura errores).
async function notificarAsignacion(envioId: string, nombreResponsable: string | undefined) {
  const { data: envio } = await supabase
    .from('Envios')
    .select('Cirugias!Cirugia_Id(Usuarios_Id, TipoCirugia)')
    .eq('Id', envioId)
    .maybeSingle();

  const cirugia = (envio as any)?.Cirugias;
  const vendedorId = cirugia?.Usuarios_Id;
  if (!vendedorId) return;

  await enviarNotificacion(
    vendedorId,
    'Tu cirugía tiene responsable',
    `${nombreResponsable ?? 'Alguien de almacén'} tomó el envío de ${cirugia?.TipoCirugia || 'tu cirugía'}.`,
    { tipo: 'envio_asignado', envioId }
  );
}

/**
 * Asigna el responsable de un envío.
 *  - Admin: asigna libremente (update directo).
 *  - Almacén: solo se lo toma a sí mismo, y solo si NADIE lo tiene. La
 *    condición "sin responsable" va en el WHERE -> atómico: si dos personas
 *    lo intentan a la vez, solo una afecta filas; la otra recibe el aviso.
 * Al asignarse con éxito, notifica al vendedor dueño de la cirugía.
 */
export async function asignarResponsable(
  id: string,
  responsableId: string | number,
  usuario: UsuarioReq
) {
  if (usuario.rol === 'administrador') {
    const { data, error } = await supabase
      .from('Envios')
      .update({ ResponsableUsuario_Id: responsableId })
      .eq('Id', id)
      .select(SELECT_CON_RESPONSABLE)
      .maybeSingle();
    if (error) return { data: null, error: error.message };
    if (!data) return { data: null, error: 'Envío no encontrado' };
    await notificarAsignacion(id, (data as any).Usuarios?.NombreCompleto);
    return { data, error: null };
  }

  if (usuario.rol === 'almacen') {
    if (String(responsableId) !== String(usuario.id)) {
      return { data: null, error: 'Solo puedes tomar el envío para ti mismo' };
    }

    const { data, error } = await supabase
      .from('Envios')
      .update({ ResponsableUsuario_Id: usuario.id })
      .eq('Id', id)
      .is('ResponsableUsuario_Id', null) // atómico: solo si está libre
      .select(SELECT_CON_RESPONSABLE)
      .maybeSingle();

    if (error) return { data: null, error: error.message };
    if (data) {
      await notificarAsignacion(id, (data as any).Usuarios?.NombreCompleto);
      return { data, error: null };
    }

    return {
      data: null,
      error: (await existeEnvio(id))
        ? 'Este envío ya fue tomado por otra persona'
        : 'Envío no encontrado',
    };
  }

  return { data: null, error: 'No tienes permiso para asignar responsables' };
}

/**
 * Quita el responsable (deja "sin asignar"). Solo en estatus SOLICITADO,
 * y solo el admin o el propio responsable. Condiciones en el WHERE -> atómico.
 */
export async function liberarResponsable(id: string, usuario: UsuarioReq) {
  // Admin: libera cualquiera, mientras siga en SOLICITADO.
  if (usuario.rol === 'administrador') {
    const { data, error } = await supabase
      .from('Envios')
      .update({ ResponsableUsuario_Id: null })
      .eq('Id', id)
      .eq('Estatus', 'SOLICITADO')
      .select(SELECT_CON_RESPONSABLE)
      .maybeSingle();
    if (error) return { data: null, error: error.message };
    if (data) return { data, error: null };
    return {
      data: null,
      error: (await existeEnvio(id))
        ? 'Solo puedes soltar el envío mientras está en Solicitado'
        : 'Envío no encontrado',
    };
  }

  // Almacén: solo el suyo y solo en SOLICITADO.
  const { data, error } = await supabase
    .from('Envios')
    .update({ ResponsableUsuario_Id: null })
    .eq('Id', id)
    .eq('ResponsableUsuario_Id', usuario.id)
    .eq('Estatus', 'SOLICITADO')
    .select(SELECT_CON_RESPONSABLE)
    .maybeSingle();

  if (error) return { data: null, error: error.message };
  if (data) return { data, error: null };

  const { data: actual } = await supabase
    .from('Envios')
    .select('ResponsableUsuario_Id, Estatus')
    .eq('Id', id)
    .maybeSingle();
  if (!actual) return { data: null, error: 'Envío no encontrado' };
  if (actual.Estatus !== 'SOLICITADO') {
    return { data: null, error: 'Solo puedes soltar el envío mientras está en Solicitado' };
  }
  return { data: null, error: 'Solo puedes soltar un envío que tú tomaste' };
}