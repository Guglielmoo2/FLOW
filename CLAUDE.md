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
        components/
          Header.tsx | BottomNav.tsx | EventCard.tsx
        pages/
          Login.tsx | Home.tsx | EventDetail.tsx | Bookings.tsx
          Profile.tsx | Map.tsx | Messages.tsx
      vite.config.ts                ← alias @shared → ../flow-manager/src/shared
      tsconfig.json
  supabase/
    config.toml
    migrations/                     ← 18 migrazioni applicate in produzione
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
  CLAUDE.md
  AUDIT13.md                        ← audit cumulativo aggiornato (stato corrente)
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
- **Tutte le pagine di entrambe le app usano dati reali da Supabase** — nessun mock data (eccezione: `Messages.tsx` in flow, backend non implementato)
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
| `bookings` | Con `staff_id` FK per tracciare il PR di riferimento |
| `analytics_snapshots` | Snapshot JSON per analytics e AI |
| `calendar_notes` | Note per giorno su calendario del manager |
| `audit_logs` | Log immutabili di ogni azione significativa |

---

## Coding Rules

- **Non modificare** le pagine in `src/pages/` (di entrambe le app) senza chiedere prima
- Ogni query di lista deve accettare `venueId` esplicitamente
- Ogni write significativo nel manager deve passare per `auditService.write()`
- Nessun accesso diretto al DB senza passare da `src/shared/data/`
- SQL: proponi sempre migration file + indici + note di rollback
- I type mismatch tra `src/types.ts` (legacy UI manager) e `src/shared/domain/types.ts` si risolvono con mapper, non modificando la UI
- Nuove migrazioni: numerare con timestamp `YYYYMMDDNNNNNN_nome.sql` — la prossima sarà `20260409000019_...`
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

## Stato implementazione — cosa manca

| Feature | App | Priorità |
|---|---|---|
| Backend Messages (tabella `messages`) | flow | Alta |
| QR code biglietto dopo prenotazione | flow | Media |
| Upload foto profilo diretto | flow | Media |
| EventEditor — ricarica evento esistente da route params | flow-manager | Media |
| Flow Points — sistema gamification completo | flow | Bassa |
| Sistema Social / Followers | flow | Bassa |
| Coordinate venue nuovi (solo seed ha lat/lng) | entrambe | Bassa |

---

## Documentazione

- `AUDIT13.md` — audit cumulativo completo: tutto ciò che è stato costruito dall'inizio ad oggi
- `IMPLEMENTATION_NOTES.md` — decisioni architetturali e guida al wiring (storico)
