-- Migration: 20260409000020_booking_token
-- Aggiunge un token univoco a ogni booking per identificazione/QR code.
-- Rollback:
--   DROP INDEX IF EXISTS idx_bookings_booking_token;
--   ALTER TABLE public.bookings DROP COLUMN IF EXISTS booking_token;

-- 1. Colonna con DEFAULT: ogni nuovo booking riceve un token generato automaticamente.
--    Le righe esistenti ricevono un token casuale via DEFAULT al momento dell'ALTER.
ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS booking_token text
    NOT NULL
    DEFAULT upper(encode(gen_random_bytes(8), 'hex'));

-- 2. Indice univoco per lookup rapido (check-in futuro, Milestone B3)
CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_booking_token
  ON public.bookings (booking_token);
