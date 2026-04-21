// =============================================================
// FLOW — Service Contracts
// Typed input/output shapes for every service operation.
// These are what FLOW and FLOW Manager pass to/receive from services.
// =============================================================

import type {
  BookingStatus,
  BookingType,
  EventStatus,
  EventVisibility,
  ListOptions,
  MemberType,
  SalesStatus,
  TableStatus,
  TableType,
  VenueRole,
  VenueStatus,
} from './types';

// ------------------------------------
// VENUE CONTRACTS
// ------------------------------------

export interface CreateVenueInput {
  name: string;
  slug: string;
  imageUrl?: string;
  description?: string;
  timezone?: string;
  status?: VenueStatus;
}

export interface UpdateVenueInput {
  name?: string;
  imageUrl?: string;
  description?: string;
  timezone?: string;
  status?: VenueStatus;
  address?: string | null;
  lat?: number | null;
  lng?: number | null;
}

export interface ListVenuesOptions extends ListOptions {
  status?: VenueStatus;
  city?: string;
  category?: string;
  featured?: boolean;
}

/**
 * Bounding box in WGS84 degrees.
 * Conventions: south/north are latitudes; west/east are longitudes.
 * When `west > east` the bbox crosses the antimeridian (RPC handles this).
 */
export interface MapBounds {
  south: number;
  west:  number;
  north: number;
  east:  number;
}

export interface ListVenuesInBoundsOptions extends MapBounds {
  /** Upper bound (default 200, DB-clamped to 500). */
  maxRows?: number;
}

export interface ListHotspotsOptions {
  /** Upper bound (default 20, DB-clamped to 100). */
  maxRows?: number;
}

// ------------------------------------
// MEMBERSHIP CONTRACTS
// ------------------------------------

export interface UpsertMembershipInput {
  userId: string;
  venueId: string;
  role: VenueRole;
}

export interface ListMembershipsOptions extends ListOptions {
  venueId: string;
  role?: VenueRole;
}

// ------------------------------------
// EVENT CONTRACTS
// ------------------------------------

export interface CreateEventInput {
  venueId: string;
  title: string;
  description?: string;
  category?: string;
  status?: EventStatus;
  visibility?: EventVisibility;
  date?: string;
  startTime?: string;
  endTime?: string;
  imageUrl?: string;
}

export interface UpdateEventInput {
  title?: string;
  description?: string;
  category?: string;
  status?: EventStatus;
  visibility?: EventVisibility;
  date?: string;
  startTime?: string;
  endTime?: string;
  imageUrl?: string;
}

export interface ListEventsOptions extends ListOptions {
  venueId: string;
  status?: EventStatus;
  visibility?: EventVisibility;
  fromDate?: string;
  toDate?: string;
  category?: string;
}

/** Used by FLOW customer app — only returns published+public events */
export interface ListPublicEventsOptions extends ListOptions {
  fromDate?: string;
  toDate?: string;
  category?: string;
}

// ------------------------------------
// TICKET TIER CONTRACTS
// ------------------------------------

export interface CreateTicketTierInput {
  eventId: string;
  venueId: string;
  name: string;
  price: number;
  currency?: string;
  quantityTotal: number;
  salesStatus?: SalesStatus;
  sortOrder?: number;
}

export interface UpdateTicketTierInput {
  name?: string;
  price?: number;
  quantityTotal?: number;
  quantitySold?: number;
  salesStatus?: SalesStatus;
  sortOrder?: number;
}

// ------------------------------------
// TABLE CONTRACTS
// ------------------------------------

export interface CreateTableInput {
  venueId: string;
  eventId?: string;
  tableNumber: string;
  tableType?: TableType;
  capacity?: number;
  minSpend?: number;
  price?: number;
  status?: TableStatus;
  posX?: number;
  posY?: number;
}

export interface UpdateTableInput {
  tableNumber?: string;
  tableType?: TableType;
  capacity?: number;
  minSpend?: number;
  price?: number;
  status?: TableStatus;
  posX?: number;
  posY?: number;
  eventId?: string | null;
  reservedBottles?: string[];
  guestName?: string | null;
  seatedAt?: string | null;
}

export interface ListTablesOptions extends ListOptions {
  venueId: string;
  eventId?: string;
  status?: TableStatus;
  tableType?: TableType;
}

// ------------------------------------
// STAFF CONTRACTS
// ------------------------------------

export interface CreateStaffInput {
  venueId: string;
  name: string;
  roleTitle?: string;
  status?: string;
  memberType?: MemberType;
  imageUrl?: string;
  phone?: string;
  email?: string;
}

export interface UpdateStaffInput {
  name?: string;
  roleTitle?: string;
  status?: string;
  memberType?: MemberType;
  imageUrl?: string;
  phone?: string;
  email?: string;
  shiftStart?: string | null;
  shiftEnd?: string | null;
  performance?: number;
}

export interface ListStaffOptions extends ListOptions {
  venueId: string;
  memberType?: MemberType;
  status?: string;
}

// ------------------------------------
// TEMPLATE CONTRACTS
// ------------------------------------

export interface CreateTemplateInput {
  venueId: string;
  name: string;
  description?: string;
  formDataJson?: Record<string, unknown>;
}

export interface UpdateTemplateInput {
  name?: string;
  description?: string;
  formDataJson?: Record<string, unknown>;
}

export interface CreateTemplateSectionInput {
  templateId: string;
  venueId: string;
  sectionKey: string;
  label: string;
  type: string;
  sortOrder?: number;
  configJson?: Record<string, unknown>;
}

// ------------------------------------
// BOOKING CONTRACTS
// ------------------------------------

export interface CreateBookingInput {
  venueId: string;
  eventId?: string;
  userId?: string;
  staffId?: string;
  bookingType: BookingType;
  status?: BookingStatus;
  totalAmount: number;
  currency?: string;
  guestName?: string;
  guestEmail?: string;
  notes?: string;
}

export interface UpdateBookingInput {
  status?: BookingStatus;
  notes?: string;
}

export interface ListBookingsOptions extends ListOptions {
  venueId: string;
  eventId?: string;
  staffId?: string;
  status?: BookingStatus;
  bookingType?: BookingType;
}

// ------------------------------------
// ANALYTICS CONTRACTS
// ------------------------------------

export interface CreateSnapshotInput {
  venueId: string;
  eventId?: string;
  snapshotType: 'daily' | 'weekly' | 'monthly' | 'event';
  snapshotDate: string;
  payloadJson: Record<string, unknown>;
}

export interface ListSnapshotsOptions extends ListOptions {
  venueId: string;
  eventId?: string;
  snapshotType?: 'daily' | 'weekly' | 'monthly' | 'event';
  fromDate?: string;
  toDate?: string;
}

// ------------------------------------
// MESSAGES CONTRACTS
// ------------------------------------

export interface SendMessageInput {
  conversationId: string;
  body: string;
}

export interface StartConversationInput {
  venueId: string;
}

export interface ListConversationsOptions extends ListOptions {
  userId?: string;
  venueId?: string;
}

// ------------------------------------
// AUDIT CONTRACTS
// ------------------------------------

export interface WriteAuditInput {
  venueId?: string;
  entityType: string;
  entityId: string;
  action: string;
  beforeJson?: Record<string, unknown>;
  afterJson?: Record<string, unknown>;
}
