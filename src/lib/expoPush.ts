import { Expo, ExpoPushMessage } from 'expo-server-sdk';
import { supabase } from './supabase';

const expo = new Expo();

/**
 * Envía una notificación push a TODOS los dispositivos registrados
 * de un usuario, vía el Expo Push Service (no usa Firebase directo).
 * No lanza: si falla, solo lo registra en consola para no romper
 * la acción que la disparó (asignar responsable, etc.).
 */
export async function enviarNotificacion(
  usuarioId: number | string,
  titulo: string,
  cuerpo: string,
  data?: Record<string, unknown>
) {
  try {
    const { data: tokens, error } = await supabase
      .from('PushTokens')
      .select('Token')
      .eq('Usuario_Id', usuarioId);

    if (error || !tokens || tokens.length === 0) return;

    const mensajes: ExpoPushMessage[] = tokens
      .filter((t) => Expo.isExpoPushToken(t.Token))
      .map((t) => ({
        to: t.Token,
        sound: 'default',
        title: titulo,
        body: cuerpo,
        data: data ?? {},
      }));

    if (mensajes.length === 0) return;

    const chunks = expo.chunkPushNotifications(mensajes);
    for (const chunk of chunks) {
      await expo.sendPushNotificationsAsync(chunk);
    }
  } catch (err) {
    console.error('[push] Error enviando notificación:', err);
  }
}

/**
 * Envía una notificación a TODOS los dispositivos registrados
 * (todos los usuarios, todos los roles). Para avisos globales,
 * como una cirugía nueva.
 */
export async function enviarNotificacionATodos(
  titulo: string,
  cuerpo: string,
  data?: Record<string, unknown>
) {
  try {
    const { data: tokens, error } = await supabase.from('PushTokens').select('Token');

    if (error || !tokens || tokens.length === 0) {
      console.log('[push] Broadcast sin destinatarios (0 tokens registrados)');
      return;
    }

    const mensajes: ExpoPushMessage[] = tokens
      .filter((t) => Expo.isExpoPushToken(t.Token))
      .map((t) => ({
        to: t.Token,
        sound: 'default',
        title: titulo,
        body: cuerpo,
        data: data ?? {},
      }));

    if (mensajes.length === 0) return;

    const chunks = expo.chunkPushNotifications(mensajes);
    for (const chunk of chunks) {
      const tickets = await expo.sendPushNotificationsAsync(chunk);
      console.log('[push] Broadcast enviado, tickets:', JSON.stringify(tickets));
    }
  } catch (err) {
    console.error('[push] Error enviando notificación masiva:', err);
  }
}
