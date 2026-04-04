import { supabase, toCamelArray } from './client';
import type { AuditLog } from '../domain/types';
import type { WriteAuditInput } from '../domain/contracts';

const TABLE = 'audit_logs';

export const auditService = {
  /**
   * Write an audit log entry.
   * Call this after every significant state-changing operation.
   * Silently ignores errors — audit failures must not block business logic.
   */
  async write(input: WriteAuditInput): Promise<void> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      await supabase.from(TABLE).insert({
        venue_id:      input.venueId ?? null,
        actor_user_id: user?.id ?? null,
        entity_type:   input.entityType,
        entity_id:     input.entityId,
        action:        input.action,
        before_json:   input.beforeJson ?? null,
        after_json:    input.afterJson ?? null,
      });
    } catch {
      // Audit failures are non-fatal — log to console only
      console.warn('[FLOW audit] Failed to write audit log', input);
    }
  },

  /** List audit logs for a venue (manager/admin only, enforced by RLS) */
  async listByVenue(
    venueId: string,
    opts: { entityType?: string; entityId?: string; limit?: number } = {}
  ): Promise<AuditLog[]> {
    let query = supabase
      .from(TABLE)
      .select('*')
      .eq('venue_id', venueId)
      .order('created_at', { ascending: false })
      .limit(opts.limit ?? 100);

    if (opts.entityType) query = query.eq('entity_type', opts.entityType);
    if (opts.entityId)   query = query.eq('entity_id', opts.entityId);

    const { data, error } = await query;
    if (error) throw error;
    return toCamelArray<AuditLog>(data ?? []);
  },

  /** List audit logs for a specific entity */
  async listByEntity(entityType: string, entityId: string): Promise<AuditLog[]> {
    const { data, error } = await supabase
      .from(TABLE)
      .select('*')
      .eq('entity_type', entityType)
      .eq('entity_id', entityId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return toCamelArray<AuditLog>(data ?? []);
  },
};
