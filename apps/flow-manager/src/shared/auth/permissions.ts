// =============================================================
// FLOW — Permission Helpers
//
// Two layers:
//  1. Client-side guards — fast, derived from the membership
//     already loaded in memory. Use for UI show/hide.
//  2. Database-side guards — RLS policies enforce the same
//     rules server-side. Client guards are UX, not security.
//
// Usage:
//   const { role } = useMyMembership(venueId);
//   if (!canEditEvent(role)) return <Forbidden />;
// =============================================================

import type { VenueRole } from '../domain/types';
import { roleAtLeast, MANAGER_APP_ROLES, PUBLISH_ROLES, TEAM_MANAGEMENT_ROLES } from './roles';

// ------------------------------------
// VENUE-LEVEL GUARDS
// ------------------------------------

/** Can the user see/enter the venue at all? */
export function canReadVenue(role: VenueRole | null | undefined): boolean {
  if (!role) return false;
  return true; // any membership grants read access
}

/** Can the user perform admin actions on the venue? */
export function canManageVenue(role: VenueRole | null | undefined): boolean {
  if (!role) return false;
  return roleAtLeast(role, 'venue_admin');
}

/** Can the user access FLOW Manager (the backoffice)? */
export function canAccessManager(role: VenueRole | null | undefined): boolean {
  if (!role) return false;
  return MANAGER_APP_ROLES.includes(role);
}

// ------------------------------------
// EVENT GUARDS
// ------------------------------------

/** Can the user create or edit a draft event? */
export function canEditEvent(role: VenueRole | null | undefined): boolean {
  if (!role) return false;
  return roleAtLeast(role, 'editor');
}

/** Can the user publish an event (set status to 'published')? */
export function canPublishEvent(role: VenueRole | null | undefined): boolean {
  if (!role) return false;
  return PUBLISH_ROLES.includes(role);
}

/** Can the user delete or cancel events? */
export function canDeleteEvent(role: VenueRole | null | undefined): boolean {
  if (!role) return false;
  return roleAtLeast(role, 'manager');
}

// ------------------------------------
// TABLE GUARDS
// ------------------------------------

/** Can the user view the floor plan and table details? */
export function canViewTables(role: VenueRole | null | undefined): boolean {
  if (!role) return false;
  return roleAtLeast(role, 'staff');
}

/** Can the user update table status (occupied, cleaning, etc.)? */
export function canUpdateTableStatus(role: VenueRole | null | undefined): boolean {
  if (!role) return false;
  return roleAtLeast(role, 'staff');
}

/** Can the user create/delete tables (floor plan management)? */
export function canManageTables(role: VenueRole | null | undefined): boolean {
  if (!role) return false;
  return roleAtLeast(role, 'editor');
}

// ------------------------------------
// ANALYTICS GUARDS
// ------------------------------------

/** Can the user view analytics dashboards? */
export function canViewAnalytics(role: VenueRole | null | undefined): boolean {
  if (!role) return false;
  return roleAtLeast(role, 'viewer');
}

/** Can the user view detailed financial analytics? */
export function canViewFinancialAnalytics(role: VenueRole | null | undefined): boolean {
  if (!role) return false;
  return roleAtLeast(role, 'manager');
}

// ------------------------------------
// STAFF GUARDS
// ------------------------------------

/** Can the user view the staff list? */
export function canViewStaff(role: VenueRole | null | undefined): boolean {
  if (!role) return false;
  return roleAtLeast(role, 'staff');
}

/** Can the user manage (add/edit/remove) staff members? */
export function canManageStaff(role: VenueRole | null | undefined): boolean {
  if (!role) return false;
  return roleAtLeast(role, 'manager');
}

// ------------------------------------
// TEAM / MEMBERSHIP GUARDS
// ------------------------------------

/** Can the user view the team members list? */
export function canViewTeam(role: VenueRole | null | undefined): boolean {
  if (!role) return false;
  return roleAtLeast(role, 'manager');
}

/** Can the user invite/remove team members or change roles? */
export function canManageTeam(role: VenueRole | null | undefined): boolean {
  if (!role) return false;
  return TEAM_MANAGEMENT_ROLES.includes(role);
}

// ------------------------------------
// BOOKING GUARDS
// ------------------------------------

/** Can the user view all venue bookings? */
export function canViewBookings(role: VenueRole | null | undefined): boolean {
  if (!role) return false;
  return roleAtLeast(role, 'staff');
}

/** Can the user confirm/cancel bookings? */
export function canManageBookings(role: VenueRole | null | undefined): boolean {
  if (!role) return false;
  return roleAtLeast(role, 'staff');
}

// ------------------------------------
// TEMPLATE GUARDS
// ------------------------------------

/** Can the user use and view templates? */
export function canViewTemplates(role: VenueRole | null | undefined): boolean {
  if (!role) return false;
  return roleAtLeast(role, 'editor');
}

/** Can the user create/edit/delete templates? */
export function canManageTemplates(role: VenueRole | null | undefined): boolean {
  if (!role) return false;
  return roleAtLeast(role, 'editor');
}

// ------------------------------------
// COMPOSITE CHECK
// ------------------------------------

export interface VenuePermissions {
  canReadVenue: boolean;
  canManageVenue: boolean;
  canAccessManager: boolean;
  canEditEvent: boolean;
  canPublishEvent: boolean;
  canDeleteEvent: boolean;
  canViewTables: boolean;
  canUpdateTableStatus: boolean;
  canManageTables: boolean;
  canViewAnalytics: boolean;
  canViewFinancialAnalytics: boolean;
  canViewStaff: boolean;
  canManageStaff: boolean;
  canViewTeam: boolean;
  canManageTeam: boolean;
  canViewBookings: boolean;
  canManageBookings: boolean;
  canViewTemplates: boolean;
  canManageTemplates: boolean;
}

/**
 * Returns all permissions for a given role in one object.
 * Useful for passing down through context to avoid prop drilling.
 *
 * Usage:
 *   const perms = getPermissions(membership?.role ?? null);
 *   if (perms.canPublishEvent) { ... }
 */
export function getPermissions(role: VenueRole | null | undefined): VenuePermissions {
  return {
    canReadVenue:             canReadVenue(role),
    canManageVenue:           canManageVenue(role),
    canAccessManager:         canAccessManager(role),
    canEditEvent:             canEditEvent(role),
    canPublishEvent:          canPublishEvent(role),
    canDeleteEvent:           canDeleteEvent(role),
    canViewTables:            canViewTables(role),
    canUpdateTableStatus:     canUpdateTableStatus(role),
    canManageTables:          canManageTables(role),
    canViewAnalytics:         canViewAnalytics(role),
    canViewFinancialAnalytics: canViewFinancialAnalytics(role),
    canViewStaff:             canViewStaff(role),
    canManageStaff:           canManageStaff(role),
    canViewTeam:              canViewTeam(role),
    canManageTeam:            canManageTeam(role),
    canViewBookings:          canViewBookings(role),
    canManageBookings:        canManageBookings(role),
    canViewTemplates:         canViewTemplates(role),
    canManageTemplates:       canManageTemplates(role),
  };
}
