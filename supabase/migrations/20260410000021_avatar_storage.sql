-- Migration: 20260410000021_avatar_storage
-- Crea bucket 'avatars' (public) e policy RLS per upload avatar utente.
-- Rollback:
--   DROP POLICY IF EXISTS "avatars_public_read"    ON storage.objects;
--   DROP POLICY IF EXISTS "avatars_user_insert"    ON storage.objects;
--   DROP POLICY IF EXISTS "avatars_user_update"    ON storage.objects;
--   DROP POLICY IF EXISTS "avatars_user_delete"    ON storage.objects;
--   DELETE FROM storage.buckets WHERE id = 'avatars';

-- 1. Crea il bucket pubblico (idempotente)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'avatars',
  'avatars',
  true,
  5242880,   -- 5 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

-- 2. RLS policies su storage.objects

-- Lettura pubblica (chiunque può vedere gli avatar)
CREATE POLICY "avatars_public_read"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'avatars');

-- Ogni utente può caricare solo nella propria cartella: avatars/{user_id}/...
CREATE POLICY "avatars_user_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Aggiornamento (upsert) sulla propria cartella
CREATE POLICY "avatars_user_update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Eliminazione sulla propria cartella
CREATE POLICY "avatars_user_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
