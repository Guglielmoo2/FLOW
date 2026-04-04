# FLOW — Database Layer Implementation Notes

## What was built

A production-ready shared database foundation for both **FLOW** (customer app) and **FLOW Manager** (backoffice). No existing UI was modified.

---

## Stack Decision

| Layer | Choice | Reason |
|---|---|---|
| Database | PostgreSQL via Supabase | Hosted, zero-ops, built-in auth |
| Client | `@supabase/supabase-js` | Works in Vite browser apps, no separate API server needed |
| Auth | Supabase Auth | Multi-tenant capable, JWT-based, email + OAuth |
| Multi-tenancy | Row Level Security (RLS) | Enforced at DB level, not just app level |
| Migrations | SQL files in `supabase/migrations/` | Version-controlled, reproducible |

---

## Files Created

```
supabase/
  config.toml                            ← local dev config
  migrations/
    20260403000001_initial_schema.sql    ← 12 tables + enums + auto-updated_at trigger
    20260403000002_indexes.sql           ← all query indexes
    20260403000003_rls_policies.sql      ← Row Level Security per venue + role
    20260403000004_seed.sql              ← 2 venues, 3 users, events, tables, staff, template

src/shared/
  domain/
    types.ts       ← all TypeScript domain types (mirrors DB schema in camelCase)
    contracts.ts   ← typed input/output shapes for every service operation
  data/
    client.ts      ← Supabase client singleton + snake↔camel helpers
    venues.ts      ← venue service
    events.ts      ← event service (manager view + public view)
    tables.ts      ← table service
    staff.ts       ← staff service
    tickets.ts     ← ticket tier service
    templates.ts   ← template + sections service
    bookings.ts    ← booking service
    analytics.ts   ← analytics snapshot service
    memberships.ts ← membership service
    audit.ts       ← audit log writer
  auth/
    roles.ts       ← role hierarchy + labels
    permissions.ts ← all permission helper functions + getPermissions()

.env.local.example ← environment variable template
```

---

## Multi-Tenant Architecture

Every business entity is **scoped to a `venue_id`**. The tenant is the venue.

```
User
 └── VenueMembership (role: venue_admin | manager | editor | staff | viewer | customer)
      └── Venue
           ├── Events
           │    ├── TicketTiers
           │    └── EventTables
           ├── EventTables (venue-level, no event)
           ├── StaffMembers
           ├── EventTemplates
           │    └── TemplateSections
           ├── Bookings
           └── AnalyticsSnapshots
```

Cross-venue data leakage is prevented at two levels:
1. **RLS policies** on every table — `auth.uid()` must be an active member of the venue
2. **Service layer** — every list query requires an explicit `venueId` parameter

---

## How FLOW and FLOW Manager share the same DB safely

Both apps use the same Supabase project and the same PostgreSQL database.

| App | Access Pattern |
|---|---|
| **FLOW Manager** | Authenticated session. Sees all data for venues the user belongs to. Writes gated by role (editor+). |
| **FLOW customer app** | Can be anonymous. Only sees `status=published AND visibility=public` events. Bookings require auth. |

The RLS policy on `events`:
```sql
-- Published + public events are readable by anyone (FLOW customer app)
create policy "events: public read" on public.events
  for select using (
    (status = 'published' and visibility = 'public')
    or public.is_venue_member(venue_id)
    or public.is_super_admin()
  );
```

This single policy handles both apps without any app-level routing tricks.

---

## Role Hierarchy

```
super_admin > venue_admin > manager > editor > staff > viewer > customer
```

| Role | Manager App | Edit Events | Publish | Analytics | Manage Team |
|---|---|---|---|---|---|
| super_admin | ✅ | ✅ | ✅ | ✅ | ✅ |
| venue_admin | ✅ | ✅ | ✅ | ✅ | ✅ |
| manager | ✅ | ✅ | ✅ | ✅ (financial) | ❌ |
| editor | ✅ | ✅ | ❌ | ✅ | ❌ |
| staff | ✅ | ❌ | ❌ | ✅ | ❌ |
| viewer | ❌ | ❌ | ❌ | ✅ | ❌ |
| customer | ❌ | ❌ | ❌ | ❌ | ❌ |

---

## How to Set Up

### Option A — Supabase Cloud (recommended for production)

1. Create a project at [supabase.com](https://supabase.com)
2. Copy `.env.local.example` → `.env.local` and fill in your project URL + anon key
3. In the Supabase SQL editor, run migrations **in order**:
   - `20260403000001_initial_schema.sql`
   - `20260403000002_indexes.sql`
   - `20260403000003_rls_policies.sql`
   - `20260403000004_seed.sql` (optional, dev only)
4. In Supabase Auth settings, create the 3 seed users with matching UUIDs, or update the seed file with real UUIDs

### Option B — Local development with Supabase CLI

```bash
# Install Supabase CLI
brew install supabase/tap/supabase

# Start local stack (Postgres + Auth + Studio on localhost:54323)
supabase start

# Apply migrations
supabase db push

# Open local Studio
open http://localhost:54323
```

---

## Wiring Existing Pages to Real Data

The existing pages use hardcoded mock arrays. Replace them progressively — no need to do it all at once.

### VenueSelection.tsx

```tsx
// Before (mock)
const venues = [
  { id: '1', name: 'Opus Club', ... },
  ...
];

// After (real)
import { venueService } from '../shared/data/venues';
const [venues, setVenues] = useState<Venue[]>([]);
useEffect(() => { venueService.list().then(setVenues); }, []);
```

### EventsAgenda.tsx

```tsx
import { eventService } from '../shared/data/events';
import { useVenue } from '../context/VenueContext';

const { selectedVenue } = useVenue();
const [events, setEvents] = useState<Event[]>([]);
useEffect(() => {
  if (!selectedVenue) return;
  eventService.listByVenue({ venueId: selectedVenue.id }).then(setEvents);
}, [selectedVenue?.id]);
```

### Operations.tsx

```tsx
import { tableService } from '../shared/data/tables';
// Replace the 9 hardcoded tables with:
tableService.listByVenue({ venueId: selectedVenue.id, eventId: activeEventId })
```

### Staffing.tsx

```tsx
import { staffService } from '../shared/data/staff';
staffService.listByVenue({ venueId: selectedVenue.id })
```

---

## Adding Auth to the App

The existing app has no login screen. Next steps:

1. Create `src/pages/Login.tsx` using `supabase.auth.signInWithPassword()`
2. Add an `AuthContext.tsx` to `src/context/` that wraps `supabase.auth.onAuthStateChange()`
3. Protect routes with the existing `ProtectedRoute` component — check for both `session` and `selectedVenue`
4. On login success, call `membershipService.getMyVenues()` to populate the venue picker

---

## Audit Log Pattern

Wrap important writes with an audit entry:

```tsx
import { eventService } from '../shared/data/events';
import { auditService } from '../shared/data/audit';

const before = await eventService.getById(id);
const after = await eventService.publish(id);
await auditService.write({
  venueId: after.venueId,
  entityType: 'event',
  entityId: id,
  action: 'publish',
  beforeJson: before as unknown as Record<string, unknown>,
  afterJson: after as unknown as Record<string, unknown>,
});
```

---

## Known Gaps / Next Steps

1. **`increment_tickets_sold` RPC** — the `ticketService.incrementSold()` call references a Postgres function not yet created. Add this migration when implementing bookings:
   ```sql
   create or replace function public.increment_tickets_sold(p_tier_id uuid, p_quantity int)
   returns void language sql as $$
     update public.event_ticket_tiers
     set quantity_sold = quantity_sold + p_quantity
     where id = p_tier_id;
   $$;
   ```

2. **Auth user creation trigger** — add a DB trigger to auto-insert into `public.users` when a new `auth.users` row is created:
   ```sql
   create or replace function public.handle_new_user()
   returns trigger language plpgsql security definer as $$
   begin
     insert into public.users (id, email, name)
     values (new.id, new.email, coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)));
     return new;
   end;
   $$;

   create trigger on_auth_user_created
     after insert on auth.users
     for each row execute function public.handle_new_user();
   ```

3. **Real-time subscriptions** — the Operations floor plan would benefit from live table status updates:
   ```tsx
   supabase.channel('tables').on('postgres_changes',
     { event: 'UPDATE', schema: 'public', table: 'event_tables', filter: `venue_id=eq.${venueId}` },
     (payload) => updateTable(payload.new)
   ).subscribe();
   ```

4. **EventEditor save** — wire the multi-step form to `eventService.create()` / `eventService.update()`

5. **Analytics snapshots** — replace the hardcoded KPI numbers in `Analytics.tsx` and `AIInsights.tsx` with `analyticsService.getLatest(venueId, 'daily')`
