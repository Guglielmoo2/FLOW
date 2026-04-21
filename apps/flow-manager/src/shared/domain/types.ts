// =============================================================
// FLOW — Shared Domain Types
// Mirrors the database schema exactly.
// Both FLOW (customer app) and FLOW Manager import from here.
// =============================================================

// ------------------------------------
// ENUMS
// ------------------------------------

export type VenueStatus = 'active' | 'maintenance' | 'closed';

export type VenueRole =
  | 'super_admin'
  | 'venue_admin'
  | 'manager'
  | 'editor'
  | 'staff'
  | 'viewer'
  | 'customer';

export type MembershipStatus = 'active' | 'inactive' | 'pending';

export type EventStatus = 'draft' | 'published' | 'archived' | 'cancelled';

export type EventVisibility = 'public' | 'private' | 'unlisted';

export type SalesStatus = 'on_sale' | 'paused' | 'sold_out' | 'ended';

export type TableType = 'standard' | 'vip' | 'booth';

export type TableStatus = 'available' | 'occupied' | 'reserved' | 'cleaning';

export type MemberType = 'internal' | 'freelance' | 'external';

export type BookingType = 'ticket' | 'table' | 'hybrid';

export type BookingStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed' | 'no_show';

export type SnapshotType = 'daily' | 'weekly' | 'monthly' | 'event';

export type AuditAction =
  | 'create'
  | 'update'
  | 'delete'
  | 'publish'
  | 'archive'
  | 'cancel'
  | 'login'
  | 'logout';

export type GlobalRole = 'super_admin' | 'admin';

// ------------------------------------
// ENTITIES
// ------------------------------------

export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  globalRole: GlobalRole | null;
  createdAt: string;
  updatedAt: string;
}

export interface Venue {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  description: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  timezone: string;
  status: VenueStatus;
  /** Map/discovery fields (migration 022). Nullable until back-filled per venue. */
  category: string | null;
  city: string | null;
  countryCode: string | null;
  featured: boolean;
  /** Populated only by venueService.listHotspots() — not a DB column. */
  trendingScore?: number;
  /** Client-computed: venue has an event currently running. */
  liveNow?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VenueMembership {
  id: string;
  userId: string;
  venueId: string;
  role: VenueRole;
  status: MembershipStatus;
  createdAt: string;
  updatedAt: string;
}

export interface VenueMembershipWithUser extends VenueMembership {
  user: Pick<User, 'id' | 'name' | 'email' | 'avatarUrl'>;
}

export interface Event {
  id: string;
  venueId: string;
  title: string;
  description: string | null;
  category: string | null;
  status: EventStatus;
  visibility: EventVisibility;
  date: string | null;
  startTime: string | null;
  endTime: string | null;
  imageUrl: string | null;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
  /** Populated only by eventService.listPublic() via venues join. Not a DB column. */
  venueName?: string;
}

export interface TicketTier {
  id: string;
  eventId: string;
  venueId: string;
  name: string;
  price: number;
  currency: string;
  quantityTotal: number;
  quantitySold: number;
  salesStatus: SalesStatus;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface EventTable {
  id: string;
  venueId: string;
  eventId: string | null;
  tableNumber: string;
  tableType: TableType;
  capacity: number;
  minSpend: number | null;
  price: number | null;
  status: TableStatus;
  posX: number | null;
  posY: number | null;
  reservedBottles: string[];
  guestName: string | null;
  seatedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StaffMember {
  id: string;
  venueId: string;
  name: string;
  roleTitle: string | null;
  status: string;
  memberType: MemberType;
  imageUrl: string | null;
  phone: string | null;
  email: string | null;
  shiftStart: string | null;  // TIME as string e.g. '22:00:00'
  shiftEnd: string | null;
  performance: number;        // 0–100
  createdAt: string;
  updatedAt: string;
}

export interface EventTemplate {
  id: string;
  venueId: string;
  name: string;
  description: string | null;
  formDataJson: Record<string, unknown>;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TemplateSection {
  id: string;
  templateId: string;
  venueId: string;
  sectionKey: string;
  label: string;
  type: string;
  sortOrder: number;
  configJson: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface EventTemplateWithSections extends EventTemplate {
  sections: TemplateSection[];
}

export interface Booking {
  id: string;
  venueId: string;
  eventId: string | null;
  userId: string | null;
  staffId: string | null;
  bookingType: BookingType;
  status: BookingStatus;
  totalAmount: number;
  currency: string;
  guestName: string | null;
  guestEmail: string | null;
  notes: string | null;
  bookingToken: string;
  createdAt: string;
  updatedAt: string;
}

export interface AnalyticsSnapshot {
  id: string;
  venueId: string;
  eventId: string | null;
  snapshotType: SnapshotType;
  snapshotDate: string;
  payloadJson: Record<string, unknown>;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  venueId: string | null;
  actorUserId: string | null;
  entityType: string;
  entityId: string;
  action: AuditAction;
  beforeJson: Record<string, unknown> | null;
  afterJson: Record<string, unknown> | null;
  createdAt: string;
}

export interface Conversation {
  id: string;
  userId: string;
  venueId: string;
  lastMessageAt: string | null;
  createdAt: string;
  /** Populated via venues join (customer app) */
  venueName?: string;
  venueImageUrl?: string | null;
  /** Populated via users join (manager app) */
  userName?: string;
  userEmail?: string;
  userAvatarUrl?: string | null;
  /** Computed client-side from joined messages */
  lastMessageBody?: string | null;
  unreadCount?: number;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  readAt: string | null;
  createdAt: string;
}

// ------------------------------------
// UTILITY TYPES
// ------------------------------------

/** Strips DB-managed fields for create operations */
export type CreateInput<T> = Omit<T, 'id' | 'createdAt' | 'updatedAt'>;

/** All fields optional except id, for update operations */
export type UpdateInput<T> = Partial<Omit<T, 'id' | 'createdAt' | 'updatedAt'>> & { id: string };

/** Standard paginated list response */
export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

/** Standard filter options for list queries */
export interface ListOptions {
  page?: number;
  pageSize?: number;
  orderBy?: string;
  orderDir?: 'asc' | 'desc';
}
