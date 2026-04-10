# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Struttura progetto

```
FLOW/                               ← root del monorepo
  apps/
    flow-manager/                   ← app backoffice (React + Vite) — COMPLETATA
      src/
        pages/                      ← tutte le pagine cablate a Supabase
        components/
        context/
          AuthContext.tsx            ← Supabase Auth (signIn, signOut, user, venue)
          VenueContext.tsx           ← venue selezionato corrente
        lib/
        types.ts                    ← tipi legacy UI (non rimuovere — mappati con mapper)
        shared/                     ← layer DB condiviso (usato anche da apps/flow)
          domain/
            types.ts                ← tipi dominio (mirror del DB, camelCase)
            contracts.ts            ← input/output shapes dei service
          data/
            client.ts               ← Supabase client singleton + toCamel/toSnake
            venues.ts | events.ts | tables.ts | staff.ts
            tickets.ts | templates.ts | bookings.ts
            analytics.ts | memberships.ts | audit.ts | calendarNotes.ts
            messages.ts             ← messagesService: conversazioni + messaggi user↔venue (listMyConversations, listVenueConversations, startConversation, listMessages, sendMessage, markAsRead)
          auth/
            roles.ts                ← gerarchia ruoli
            permissions.ts          ← 19 helper functions + getPermissions()
      package.json
      vite.config.ts
      tsconfig.json
    flow/                           ← app utente — COMPLETATA (7 pagine live)
      src/
        App.tsx                     ← router + swipe nav + ConditionalBottomNav
        context/
          AuthContext.tsx            ← Supabase Auth standalone (signIn, signOut, user)
        lib/
          avatar.ts                 ← uploadAvatar(): valida tipo/size, upload a storage `avatars/{uid}/avatar.{ext}`, aggiorna user_metadata.avatar_url con cache-bust
        components/
          Header.tsx | BottomNav.tsx | EventCard.tsx
        pages/
          Login.tsx | Home.tsx | EventDetail.tsx | Bookings.tsx
          Profile.tsx | Map.tsx | Messages.tsx
      vite.config.ts                ← alias @shared → ../flow-manager/src/shared
      tsconfig.json
  supabase/
    config.toml
    migrations/                     ← 21 migrazioni applicate in produzione
      20260403000001_initial_schema.sql
      20260403000002_indexes.sql
      20260403000003_rls_policies.sql
      20260403000004_seed.sql
      20260404000005_handle_new_user.sql
      20260404000006_rpc_increment_tickets_sold.sql
      20260407000007_calendar_notes.sql
      20260407000008_fix_calendar_notes_policies_and_trigger.sql
      20260407000009_fix_calendar_notes_cleanup.sql
      20260407000010_analytics_snapshots_auto_generation.sql
      20260407000011_fix_generate_venue_snapshot_weekly_date.sql
      20260407000012_sync_auth_user_updates.sql
      20260408000013_venues_public_read.sql
      20260408000014_staff_operational_fields.sql
      20260408000015_event_tables_reserved_bottles.sql
      20260409000016_event_tables_checkin.sql
      20260409000017_bookings_staff_id.sql
      20260409000018_venues_coordinates.sql
      20260409000019_messages.sql        ← conversations + messages + RLS + trigger
      20260409000020_booking_token.sql   ← colonna booking_token (16 char hex, unique index)
      20260410000021_avatar_storage.sql  ← bucket `avatars` pubblico + 4 RLS policies
  CLAUDE.md
  AUDIT16.md                        ← audit cumulativo aggiornato (stato corrente)
  IMPLEMENTATION_NOTES.md
  .env.local.example
```

---

## Product

FLOW è un ecosistema con due app distinte:
- **FLOW Manager** (`apps/flow-manager`) — backoffice: gestione eventi, operazioni live, analytics, staffing
- **FLOW** (`apps/flow`) — app utente: scoperta eventi, prenotazioni biglietti e tavoli, mappa venue, profilo

---

## Stack

Identico in entrambe le app:

| Layer | Tecnologia |
|---|---|
| Frontend | React 19 + TypeScript + Vite |
| Styling | Tailwind CSS 4 |
| Routing | React Router DOM v7 |
| Animazioni | Motion (Framer Motion) |
| Charts | Recharts (solo flow-manager) |
| AI | Google Gemini `gemini-3.1-pro-preview` (solo flow-manager) |
| Mappa | react-leaflet + leaflet (solo flow) |
| Database | PostgreSQL via Supabase |
| Auth | Supabase Auth |
| Client DB | @supabase/supabase-js |
| Multi-tenancy | Row Level Security (RLS) |

---

## Architettura dati

- Il tenant è il **venue** — ogni entità di business ha `venue_id`
- Accesso controllato da RLS a livello DB (non solo app)
- `venue_memberships` è la pivot per RBAC
- Gerarchia ruoli: `super_admin > venue_admin > manager > editor > staff > viewer > customer`
- **Tutte le pagine di entrambe le app usano dati reali da Supabase** — zero mock data in tutte le pagine inclusa `Messages.tsx`
- `@shared` alias in `apps/flow/vite.config.ts` punta a `../flow-manager/src/shared` — i service sono condivisi

---

## Schema DB — tabelle principali

| Tabella | Descrizione |
|---|---|
| `users` | Mirror di auth.users, con global_role |
| `venues` | Tenant principale. Ha `lat`, `lng`, `address` per la mappa |
| `venue_memberships` | RBAC pivot user↔venue |
| `events` | Con status (draft/published/archived/cancelled) e visibility |
| `event_ticket_tiers` | Biglietti per evento, con `quantity_sold` gestita da RPC atomica |
| `event_tables` | Tavoli con `status`, `guest_name`, `seated_at`, `reserved_bottles` |
| `staff_members` | Con `shift_start`, `shift_end`, `performance` |
| `bookings` | Con `staff_id` FK per tracciare il PR di riferimento. `booking_token` (16 char hex, unique, auto-generato da DB) per QR check-in |
| `analytics_snapshots` | Snapshot JSON per analytics e AI |
| `calendar_notes` | Note per giorno su calendario del manager |
| `audit_logs` | Log immutabili di ogni azione significativa |
| `conversations` | Chat 1-1 user↔venue. Unique su `(user_id, venue_id)`. `last_message_at` aggiornato da trigger. `Conversation` type ha `userName/userEmail/userAvatarUrl` (manager) e `venueName/venueImageUrl` (customer) |
| `messages` | Singoli messaggi con `sender_id`, `body`, `read_at`. Max 2000 caratteri |

---

## Coding Rules

- **Non modificare** le pagine in `src/pages/` (di entrambe le app) senza chiedere prima
- Ogni query di lista deve accettare `venueId` esplicitamente
- Ogni write significativo nel manager deve passare per `auditService.write()`
- Nessun accesso diretto al DB senza passare da `src/shared/data/`
- SQL: proponi sempre migration file + indici + note di rollback
- I type mismatch tra `src/types.ts` (legacy UI manager) e `src/shared/domain/types.ts` si risolvono con mapper, non modificando la UI
- Nuove migrazioni: numerare con timestamp `YYYYMMDDNNNNNN_nome.sql` — la prossima sarà `20260410000022_...`
- Dopo ogni modifica TypeScript: `tsc --noEmit` su entrambe le app prima di considerare done

---

## Env variables

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
GEMINI_API_KEY=...          ← solo flow-manager (AI Insights)
```

Template in `.env.local.example` (root e `apps/flow-manager/`).  
`apps/flow/` usa le stesse variabili Supabase (stesso progetto).

---

## Ambiente di sviluppo

| Tool | Versione |
|---|---|
| Node.js | v25.8.2 |
| npm | 11.11.1 |
| Supabase CLI | 2.84.2 |

### Dipendenze chiave (flow-manager)

| Pacchetto | Versione |
|---|---|
| react | ^19.0.0 |
| react-router-dom | ^7.13.2 |
| @supabase/supabase-js | ^2.101.1 |
| tailwindcss | ^4.1.14 |
| vite | ^6.2.0 |
| typescript | ~5.8.2 |
| motion | ^12.23.24 |
| recharts | ^3.8.1 |
| @google/genai | ^1.29.0 |
| lucide-react | ^0.546.0 |
| date-fns | ^4.1.0 |

### Dipendenze aggiuntive (flow)

| Pacchetto | Motivo |
|---|---|
| react-leaflet | Mappa interattiva |
| leaflet | Core Leaflet |
| @types/leaflet | Tipi TypeScript |

### Supabase progetto

- **URL**: `https://ijbjxsrivdnfodqlzhsf.supabase.co`
- Anon key e service role key in `.env.local` (non committare)
- Per dev locale: `supabase start` → usa le credenziali stampate a terminale
- Per applicare nuove migrazioni: `supabase db push`

---

## Roadmap v1 — milestone

### Milestone A — v1.0 Beta — COMPLETATA ✅
| # | Feature | App | Stato |
|---|---|---|---|
| A1 | Messages backend | flow | ✅ Done |
| A2 | QR / token univoco per booking | flow | ✅ Done |
| A3 | Upload avatar profilo | flow | ✅ Done |
| A4 | EventEditor reload evento esistente da URL params | flow-manager | ✅ Done |
| A5 | Coordinate venue nuovi da Manager UI | entrambe | ✅ Done |
| A6 | Analytics completi (Weekly Revenue, Peak Hours, Revenue Sources) | flow-manager | ✅ Done |

### Milestone B — v1.1
| # | Feature | Dettaglio |
|---|---|---|
| B1 | Realtime Messages | Supabase Realtime subscription in Messages.tsx |
| B2 | Manager reply dedicato | Reply base già in Dashboard (tab Messaggi). Pagina Messages separata in flow-manager per gestione completa |
| B3 | QR scan check-in | Operations.tsx scanner → match booking_token |
| B4 | Stories DB | Tabella stories + Supabase Storage |
| B5 | Push notifications | Edge Function su insert messages |

### Milestone C — v1.2+
| # | Feature | Dettaglio |
|---|---|---|
| C1 | Flow Points reali | Tabella flow_points, trigger su bookings confirmed |
| C2 | Followers | Tabella follows, contatori derivati |
| C3 | Badges | Tabella badges + user_badges, trigger |
| C4 | Leaderboard | Ranking utenti per Flow Points per venue |

---

## Note architetturali — Messages

- La chat view in `Messages.tsx` è un overlay `fixed inset-0 z-[200]` — copre la BottomNav (`z-50`) per permettere all'input bar di essere visibile
- `messagesService` espone 6 metodi:
  - `listMyConversations()` — customer app: conversazioni dell'utente loggato, join su `venues`
  - `listVenueConversations(venueId)` — manager app: tutte le conversazioni del venue, join su `users`
  - `startConversation({venueId})` — crea o recupera conversazione esistente (safe, no race condition)
  - `listMessages(conversationId)` — messaggi cronologici di una conversazione
  - `sendMessage({conversationId, body})` — invia messaggio come utente corrente
  - `markAsRead(conversationId)` — marca come letti i messaggi non propri
- RLS già preparate per manager reply: policy `conversations_select_venue_staff` e `messages_insert_venue_staff` usando `has_venue_role()`
- `Dashboard.tsx` in flow-manager ha pannello destra con toggle **Chat team** (mock) / **Messaggi** (reale via `listVenueConversations`). Il manager può leggere e rispondere ai messaggi dei clienti FLOW
- La storia/stories row in Messages.tsx è un placeholder visivo — nessun backend (Milestone B4)

---

## Note architetturali — Avatar Upload

- Bucket Supabase Storage: `avatars` (pubblico, max 5 MB, tipi: jpeg/png/webp/gif)
- Path: `{userId}/avatar.{ext}` — stessa path ad ogni re-upload (upsert: true)
- Cache-busting: `?t={Date.now()}` aggiunto alla URL pubblica e salvato in `user_metadata.avatar_url`
- Auth refresh: `supabase.auth.updateUser({ data: { avatar_url } })` → trigger `USER_UPDATED` → `AuthContext` già in ascolto → zero manual state management

---

## Note architetturali — Analytics

- `bookingService.revenueByType(venueId)` aggrega `total_amount` per `booking_type` filtrando su `status IN ('confirmed','completed')`
- Revenue Sources: fallback 65/25/10 con badge "Stima" se `revTotal === 0` (no crash)
- Peak Hours: matrice `number[5][7]` da `events.start_time` × `events.date`. Slot 0=20-22h, 1=22-00h, 2=00-02h, 3=02-04h, 4=04-06h. Etichette italiane (LUN-DOM)
- Weekly Revenue trend: confronto 2 snapshot settimanali più recenti. Badge "Snapshot" se esiste solo 1 snapshot
- `UpdateVenueInput` include `address?: string | null`, `lat?: number | null`, `lng?: number | null` — passati direttamente a `toSnake()` senza trasformazioni (già snake_case)

---

## Documentazione

- `AUDIT16.md` — audit cumulativo aggiornato (stato corrente — Milestone A completa)
- `IMPLEMENTATION_NOTES.md` — decisioni architetturali e guida al wiring (storico)
