# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Struttura progetto

```
FLOW/                               ← root del monorepo
  apps/
    flow-manager/                   ← app backoffice (React + Vite)
      src/
        pages/                      ← pagine esistenti (non modificare senza chiedere)
        components/
        context/
        lib/
        types.ts                    ← tipi legacy UI (non rimuovere)
        shared/                     ← layer DB condiviso
          domain/
            types.ts                ← tipi dominio (mirror del DB, camelCase)
            contracts.ts            ← input/output shapes dei service
          data/
            client.ts               ← Supabase client singleton
            venues.ts | events.ts | tables.ts | staff.ts
            tickets.ts | templates.ts | bookings.ts
            analytics.ts | memberships.ts | audit.ts
          auth/
            roles.ts                ← gerarchia ruoli
            permissions.ts          ← 19 helper functions + getPermissions()
      package.json
      vite.config.ts
      tsconfig.json
    flow/                           ← app utente (da costruire)
  supabase/
    config.toml
    migrations/
      20260403000001_initial_schema.sql
      20260403000002_indexes.sql
      20260403000003_rls_policies.sql
      20260403000004_seed.sql
  CLAUDE.md
  AUDIT.md
  IMPLEMENTATION_NOTES.md
  .env.local.example
```

## Product

FLOW è un ecosistema con due app distinte:
- **FLOW Manager** (`apps/flow-manager`) — backoffice: creazione eventi, pubblicazione, analytics
- **FLOW** (`apps/flow`) — app utente: ricerca eventi, scoperta, interazioni (da costruire)

## Stack attuale (flow-manager)

| Layer | Tecnologia |
|---|---|
| Frontend | React 19 + TypeScript + Vite |
| Styling | Tailwind CSS 4 |
| Routing | React Router DOM v7 |
| Animazioni | Motion (Framer Motion) |
| Charts | Recharts |
| AI | Google Gemini (gemini-3.1-pro-preview) |
| Database | PostgreSQL via Supabase |
| Auth | Supabase Auth |
| Client DB | @supabase/supabase-js |
| Multi-tenancy | Row Level Security (RLS) |

## Architettura dati

- Il tenant è il **venue** — ogni entità di business ha `venue_id`
- Accesso controllato da RLS a livello DB (non solo app)
- `venue_memberships` è la pivot per RBAC
- Gerarchia ruoli: `super_admin > venue_admin > manager > editor > staff > viewer > customer`
- Le pagine usano ancora **mock data hardcoded** — il layer `src/shared/data/` è pronto ma non ancora cablato

## Coding Rules

- Non modificare le pagine in `src/pages/` senza chiedere prima
- Ogni query di lista deve accettare `venueId` esplicitamente
- Ogni write significativo deve passare per `auditService.write()`
- Nessun accesso diretto ai dati senza passare da `src/shared/data/`
- SQL: proponi sempre migration + indici + rollback notes
- I type mismatch tra `src/types.ts` (legacy UI) e `src/shared/domain/types.ts` (DB) si risolvono con mapper, non modificando la UI

## Env variables

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
GEMINI_API_KEY=...
```
Template in `.env.local.example` (root e `apps/flow-manager/`)

## Priority Flows (ordine consigliato)

1. **Setup Supabase** — migrazioni + env → dati reali nel DB
2. **Login manager** — pagina auth + AuthContext + protezione route
3. **VenueSelection** → `venueService.list()` ← più semplice, sblocca tutto
4. **EventsAgenda** → `eventService.listByVenue()`
5. **Operations** → `tableService.listByVenue()`
6. **Staffing** → `staffService.listByVenue()`
7. **EventEditor save** → `eventService.create/update` + audit
8. **Analytics/Dashboard** → `analyticsService.getLatest()`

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

### Supabase progetto

- **URL**: `https://ijbjxsrivdnfodqlzhsf.supabase.co`
- Anon key e service role key in `.env.local` (non committare)
- Per dev locale: `supabase start` → usa le credenziali stampate a terminale

## Documentazione

- `AUDIT.md` — audit completo del layer DB creato
- `IMPLEMENTATION_NOTES.md` — decisioni architetturali e guida al wiring
