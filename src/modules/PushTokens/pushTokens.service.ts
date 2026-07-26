import { supabase } from '../../lib/supabase';

// Guarda (o actualiza) el token de notificaciones push de un dispositivo.
// Un mismo usuario puede tener varios dispositivos; el token es único,
// así que reinstalar/reloguear en el mismo dispositivo actualiza la fila.
export async function guardarPushToken(usuarioId: string, token: string, plataforma: string) {
  const { error } = await supabase
    .from('PushTokens')
    .upsert(
      { Usuario_Id: usuarioId, Token: token, Plataforma: plataforma },
      { onConflict: 'Token' }
    );

  return { error: error?.message ?? null };
}
