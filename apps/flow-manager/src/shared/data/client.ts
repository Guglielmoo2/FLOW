// =============================================================
// FLOW — Supabase Client
// Single shared instance for both FLOW and FLOW Manager.
// Import `supabase` from here — never create multiple instances.
// =============================================================

/// <reference types="vite/client" />
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    '[FLOW] Missing Supabase env vars. ' +
    'Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

// ------------------------------------
// DB column → camelCase mapping helpers
// Supabase returns snake_case; we expose camelCase in the app.
// ------------------------------------

/** Maps a raw DB row (snake_case) to a camelCase domain object */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function toCamel<T>(row: Record<string, any>): T {
  const result: Record<string, unknown> = {};
  for (const key of Object.keys(row)) {
    const camelKey = key.replace(/_([a-z])/g, (_, char) => char.toUpperCase());
    result[camelKey] = row[key];
  }
  return result as T;
}

/** Maps an array of raw DB rows to camelCase domain objects */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function toCamelArray<T>(rows: Record<string, any>[]): T[] {
  return rows.map((row) => toCamel<T>(row));
}

/** Maps a camelCase input object to snake_case for DB writes */
export function toSnake(obj: unknown): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const key of Object.keys(obj as object)) {
    const snakeKey = key.replace(/([A-Z])/g, '_$1').toLowerCase();
    result[snakeKey] = (obj as Record<string, unknown>)[key];
  }
  return result;
}
