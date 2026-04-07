-- =============================================================
-- FLOW — Migration 20260404000006
-- RPC: increment_tickets_sold
--
-- Atomically increments quantity_sold on a ticket tier.
-- Uses FOR UPDATE row-level locking to prevent concurrent
-- over-sells. Automatically transitions sales_status to
-- 'sold_out' when capacity is reached.
--
-- SECURITY model:
--   SECURITY DEFINER so the UPDATE bypasses the RLS policy
--   that restricts writes to venue_admin/manager/editor roles.
--   This allows the future customer app (apps/flow/) to
--   purchase tickets without needing a venue role.
--   SET search_path = '' prevents search-path injection.
--   GRANT EXECUTE is restricted to 'authenticated' only —
--   anonymous users cannot increment sold counts.
--
-- Idempotent: DROP IF EXISTS + CREATE OR REPLACE.
-- =============================================================

-- Drop first to allow signature changes on re-run
DROP FUNCTION IF EXISTS public.increment_tickets_sold(uuid, integer);

CREATE OR REPLACE FUNCTION public.increment_tickets_sold(
  -- Inputs
  p_tier_id  uuid,
  p_quantity integer DEFAULT 1,
  -- Outputs (returned as a single record, not an array)
  OUT success        boolean,
  OUT ticket_tier_id uuid,
  OUT quantity_sold  integer,
  OUT quantity_total integer,
  OUT remaining      integer,
  OUT sales_status   text,
  OUT error_code     text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''                -- prevent search-path injection
AS $$
DECLARE
  v_tier              public.event_ticket_tiers%ROWTYPE;
  v_new_quantity_sold integer;
  v_new_status        public.sales_status;
BEGIN
  -- ── Safe defaults for all output columns ──────────────────
  success        := false;
  ticket_tier_id := p_tier_id;
  quantity_sold  := 0;
  quantity_total := 0;
  remaining      := 0;
  sales_status   := null;
  error_code     := null;

  -- ── 1. Validate input ────────────────────────────────────
  IF p_quantity <= 0 THEN
    error_code := 'invalid_quantity';
    RETURN;
  END IF;

  -- ── 2. Lock the row (prevents concurrent over-sells) ─────
  --    FOR UPDATE acquires an exclusive row lock.
  --    If another transaction has already locked this row,
  --    this statement waits until the lock is released.
  SELECT *
  INTO   v_tier
  FROM   public.event_ticket_tiers
  WHERE  id = p_tier_id
  FOR    UPDATE;

  -- ── 3. Tier must exist ───────────────────────────────────
  IF NOT FOUND THEN
    error_code := 'tier_not_found';
    RETURN;
  END IF;

  -- Populate output fields with current DB values (useful
  -- even in error paths so the caller can read current state)
  ticket_tier_id := v_tier.id;
  quantity_sold  := v_tier.quantity_sold;
  quantity_total := v_tier.quantity_total;
  remaining      := v_tier.quantity_total - v_tier.quantity_sold;
  sales_status   := v_tier.sales_status::text;

  -- ── 4. Check sales_status ────────────────────────────────
  CASE v_tier.sales_status
    WHEN 'paused'   THEN error_code := 'sales_paused';    RETURN;
    WHEN 'sold_out' THEN error_code := 'already_sold_out'; RETURN;
    WHEN 'ended'    THEN error_code := 'sales_ended';      RETURN;
    ELSE NULL; -- 'on_sale' → continue
  END CASE;

  -- ── 5. Check availability ────────────────────────────────
  v_new_quantity_sold := v_tier.quantity_sold + p_quantity;

  IF v_new_quantity_sold > v_tier.quantity_total THEN
    error_code := 'insufficient_stock';
    RETURN;
  END IF;

  -- ── 6. Determine new sales_status ────────────────────────
  IF v_new_quantity_sold >= v_tier.quantity_total THEN
    v_new_status := 'sold_out';
  ELSE
    v_new_status := v_tier.sales_status;   -- keep 'on_sale'
  END IF;

  -- ── 7. Atomic update ─────────────────────────────────────
  UPDATE public.event_ticket_tiers
  SET
    quantity_sold = v_new_quantity_sold,
    sales_status  = v_new_status,
    updated_at    = now()
  WHERE id = p_tier_id;

  -- ── 8. Return success ────────────────────────────────────
  success        := true;
  quantity_sold  := v_new_quantity_sold;
  remaining      := v_tier.quantity_total - v_new_quantity_sold;
  sales_status   := v_new_status::text;
  error_code     := null;
END;
$$;

-- ── Permissions ───────────────────────────────────────────────
-- Revoke default public execute, then grant to authenticated only.
REVOKE ALL  ON FUNCTION public.increment_tickets_sold(uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_tickets_sold(uuid, integer) TO authenticated;

-- ── Documentation ─────────────────────────────────────────────
COMMENT ON FUNCTION public.increment_tickets_sold(uuid, integer) IS
  'Atomically increments quantity_sold for a ticket tier. '
  'Acquires a FOR UPDATE row lock to prevent concurrent over-sells. '
  'Transitions sales_status to sold_out when quantity_total is reached. '
  'Returns a single record: success + current counts + error_code on failure. '
  'SECURITY DEFINER: bypasses RLS so both venue staff and future customers '
  'can call it. GRANT restricted to authenticated role only.';

-- =============================================================
-- Rollback notes:
--   DROP FUNCTION public.increment_tickets_sold(uuid, integer);
-- =============================================================
