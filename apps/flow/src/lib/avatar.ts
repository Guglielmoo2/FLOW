import { supabase } from '@shared/data/client';

const BUCKET = 'avatars';
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

/**
 * Uploads a new avatar for the currently authenticated user.
 * - Validates file type and size client-side before uploading.
 * - Uploads to Storage at path `{userId}/avatar.{ext}` with upsert=true.
 * - Updates user_metadata.avatar_url via supabase.auth.updateUser(), which
 *   triggers onAuthStateChange so AuthContext refreshes automatically.
 * - Returns the new public URL (with cache-busting query param).
 */
export async function uploadAvatar(file: File): Promise<string> {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error('Formato non supportato. Usa JPG, PNG, WebP o GIF.');
  }
  if (file.size > MAX_SIZE_BYTES) {
    throw new Error('Il file supera il limite di 5 MB.');
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Utente non autenticato.');

  const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
  const path = `${user.id}/avatar.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { upsert: true, contentType: file.type });
  if (uploadError) throw uploadError;

  const { data: { publicUrl } } = supabase.storage
    .from(BUCKET)
    .getPublicUrl(path);

  // Cache-busting: l'URL pubblico è lo stesso ad ogni upload (stesso path),
  // quindi aggiungiamo ?t=timestamp per forzare il browser a ricaricare l'immagine.
  const urlWithBust = `${publicUrl}?t=${Date.now()}`;

  const { error: updateError } = await supabase.auth.updateUser({
    data: { avatar_url: urlWithBust },
  });
  if (updateError) throw updateError;

  return urlWithBust;
}
