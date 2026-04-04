// =============================================================
// FLOW — Role Definitions & Hierarchy
// =============================================================

import type { VenueRole } from '../domain/types';

/**
 * Role hierarchy — higher index = more permissions.
 * Used for "at least X role" comparisons.
 */
export const ROLE_HIERARCHY: VenueRole[] = [
  'customer',
  'viewer',
  'staff',
  'editor',
  'manager',
  'venue_admin',
  'super_admin',
];

/** Returns true if roleA is at least as powerful as roleB */
export function roleAtLeast(roleA: VenueRole, minRole: VenueRole): boolean {
  return ROLE_HIERARCHY.indexOf(roleA) >= ROLE_HIERARCHY.indexOf(minRole);
}

/** Human-readable labels for each role */
export const ROLE_LABELS: Record<VenueRole, string> = {
  super_admin: 'Super Admin',
  venue_admin: 'Venue Admin',
  manager:     'Manager',
  editor:      'Editor',
  staff:       'Staff',
  viewer:      'Viewer',
  customer:    'Customer',
};

/**
 * Roles that can access FLOW Manager (backoffice).
 * 'customer' and 'viewer' only have read access via the customer app.
 */
export const MANAGER_APP_ROLES: VenueRole[] = [
  'super_admin',
  'venue_admin',
  'manager',
  'editor',
  'staff',
];

/** Roles that can publish events */
export const PUBLISH_ROLES: VenueRole[] = [
  'super_admin',
  'venue_admin',
  'manager',
];

/** Roles that can manage team memberships */
export const TEAM_MANAGEMENT_ROLES: VenueRole[] = [
  'super_admin',
  'venue_admin',
];
