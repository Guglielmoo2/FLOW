export interface Venue {
  id: string;
  name: string;
  location: string;
  status: 'active' | 'maintenance' | 'closed';
  image: string;
}

export interface Metric {
  label: string;
  value: string | number;
  change?: number;
  trend?: 'up' | 'down' | 'neutral';
}

export interface Table {
  id: string;
  number: string;
  capacity: number;
  status: 'available' | 'occupied' | 'reserved' | 'cleaning';
  x: number;
  y: number;
  type: 'standard' | 'vip' | 'booth';
  totalSpend?: number;
  reservedBottles?: string[];
  guestName?: string | null;
  seatedAt?: string | null;
}

export interface Event {
  id: string;
  title: string;
  date: string;
  time: string;
  venue: string;
  category: string;
  image: string;
  status: 'upcoming' | 'live' | 'completed';
}

export interface StaffMember {
  id: string;
  name: string;
  role: 'PR' | 'Manager';
  status: 'on-duty' | 'off-duty' | 'on-break';
  performance: number; // 0-100
  shiftStart: string;
  shiftEnd: string;
  avatar: string;
  venue: string;
  totalRevenueGenerated?: number;
  commissionRate?: number; // e.g., 0.20 for 20%
  tablesManaged?: number;
}
