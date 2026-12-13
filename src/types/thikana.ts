export type UserRole = 'resident' | 'admin' | 'guard';
export type AccountType = 'owner' | 'tenant' | 'admin' | 'guard';
export type ThemeMode = 'light' | 'dark' | 'amoled' | 'glass';
export type Language = 'en' | 'bn';
export type DensityMode = 'spacious' | 'compact';

export type UserProfile = {
  name: string;
  nameBn: string;
  username: string;
  bio: string;
  email: string;
  phone: string;
  accountType: AccountType;
  avatar: string;
  nidVerified: boolean;
  dmpVerified: boolean;
  authProvider: 'email' | 'google' | 'facebook';
};

export type AccentPreset = {
  id: string;
  name: string;
  primary: string;
  secondary: string;
};

export type FlatInfo = {
  id: string;
  flatNumber: string;
  buildingName: string;
  buildingBn: string;
  address: string;
  addressBn: string;
  residentName: string;
  residentNameBn: string;
  ownership: 'Owner' | 'Tenant';
  ownershipBn: string;
  sqft: number;
  floor: number;
  avatar: string;
};

export type VisitorStatus = 'pending' | 'allowed' | 'denied' | 'guard_room' | 'checked_out';
export type VisitorType = 'guest' | 'delivery' | 'service' | 'domestic';

export type GateVisitor = {
  id: string;
  name: string;
  nameBn: string;
  phone: string;
  flatNumber: string;
  purpose: string;
  purposeBn: string;
  type: VisitorType;
  provider?: 'Foodpanda' | 'Pathao' | 'Chaldal' | 'Parcel' | 'Guest' | 'Staff';
  photo: string;
  timestamp: string;
  status: VisitorStatus;
  vehicleNo?: string;
};

export type GuestPass = {
  id: string;
  guestName: string;
  phone: string;
  flatNumber: string;
  validDate: string;
  timeWindow: string;
  passCode: string;
  status: 'active' | 'used' | 'expired';
};

export type BillLineItem = {
  id: string;
  label: string;
  labelBn: string;
  amount: number;
};

export type MonthlyBill = {
  id: string;
  month: string;
  monthBn: string;
  flatNumber: string;
  dueDate: string;
  status: 'unpaid' | 'paid' | 'verifying';
  paymentMethod?: 'bKash' | 'Nagad' | 'Rocket' | 'Card' | 'Bank Receipt';
  transactionId?: string;
  paidAt?: string;
  items: BillLineItem[];
};

export type DomesticStaff = {
  id: string;
  name: string;
  nameBn: string;
  role: string;
  roleBn: string;
  phone: string;
  flatNumber: string;
  isInside: boolean;
  lastActivity: string;
  notifyEntry: boolean;
  notifyExit: boolean;
};

export type SocietyNotice = {
  id: string;
  title: string;
  titleBn: string;
  body: string;
  bodyBn: string;
  category: 'Notice' | 'Maintenance' | 'AGM' | 'Security';
  categoryBn: string;
  date: string;
  author: string;
  pinned: boolean;
};

export type SocietyPoll = {
  id: string;
  question: string;
  questionBn: string;
  closesAt: string;
  votedOptionId: string | null;
  options: {
    id: string;
    label: string;
    labelBn: string;
    votes: number;
  }[];
};

export type ComplaintStatus = 'Submitted' | 'Assigned' | 'Resolved';

export type ComplaintTicket = {
  id: string;
  title: string;
  titleBn: string;
  category: 'Lift' | 'Water' | 'Electrical' | 'Security';
  description: string;
  createdAt: string;
  status: ComplaintStatus;
  assignedTo: string;
  hasPhoto: boolean;
};

export type FlatPaymentRow = {
  flatNumber: string;
  residentName: string;
  occupancy: 'Owner' | 'Tenant';
  month: string;
  year: number;
  datePaid: string;
  rentAmount: number;
  serviceCharge: number;
  utilities: number;
  amount: number;
  status: 'paid' | 'due';
  method?: string;
  remindedAt?: string;
};

export type SocietyExpense = {
  id: string;
  title: string;
  titleBn: string;
  category: 'Salary' | 'Diesel' | 'DESCO' | 'Maintenance' | 'WASA';
  amount: number;
  date: string;
  vendor: string;
  hasMemo: boolean;
  memoRef: string;
};

export type GuardLog = {
  id: string;
  guardName: string;
  guardNameBn: string;
  shift: 'Day Shift' | 'Night Shift';
  checkIn: string;
  checkOut: string;
  patrolCheckpoints: {
    location: string;
    locationBn: string;
    time: string;
    verified: boolean;
  }[];
};

export type LocalVendor = {
  id: string;
  name: string;
  trade: string;
  tradeBn: string;
  phone: string;
  rating: string;
  verifiedBy: string;
};

export type VaultDocument = {
  id: string;
  title: string;
  titleBn: string;
  docNumber: string;
  status: 'Verified' | 'Pending Review';
  updatedAt: string;
};

export type TenantRecord = {
  id: string;
  name: string;
  nameBn: string;
  email: string;
  phone: string;
  nidNumber: string;
  moveInDate: string;
};

export type RentRevision = {
  id: string;
  date: string;
  rentAmount: number;
  serviceCharge: number;
  gasBill: number;
  note: string;
};

export type ManagedFlat = {
  id: string;
  flatNumber: string;
  buildingName: string;
  buildingBn: string;
  sqft: number;
  floor: number;
  ownerName: string;
  ownerEmail: string;
  tenant: TenantRecord | null;
  recurringRent: number;
  recurringServiceCharge: number;
  recurringGasBill: number;
  securityDeposit?: number;
  leaveNoticeMonths: number;
  rentHistory: RentRevision[];
};

export type BuildingProfile = {
  id: string;
  name: string;
  nameBn: string;
  address: string;
  addressBn: string;
  totalFloors: number;
  totalUnits: number;
  caretakerName: string;
  caretakerPhone: string;
  generatorSpec: string;
  waterSource: string;
  defaultLeaveMonths: number;
};

export type TenantResidenceHistory = {
  id: string;
  tenantEmail: string;
  tenantName: string;
  tenantPhone: string;
  tenantNid: string;
  flatNumber: string;
  buildingName: string;
  area: string;
  ownerName: string;
  moveInDate: string;
  moveOutDate: string | null;
  durationMonths: number;
  monthlyRent: number;
  duesCleared: boolean;
  leaveReason?: string;
};

export type TenantMonthlyBill = {
  id: string;
  flatId: string;
  flatNumber: string;
  monthKey: string; // e.g. '2026-12'
  monthLabel: string; // e.g. 'December 2026'
  monthLabelBn: string;
  dueDate: string;
  rentAmount: number; // Auto-repeats every month until owner changes recurringRent
  serviceCharge: number; // Auto-repeats every month until owner changes recurringServiceCharge
  gasBill: number; // Auto-carries or manually updated
  electricityBill: number | null; // Must be entered manually each month by owner
  waterBill: number | null; // Must be entered manually each month by owner
  utilitiesFinalized: boolean;
  status: 'unpaid' | 'paid';
  paymentMethod?: 'bKash' | 'Nagad' | 'Rocket' | 'Card' | 'Bank Receipt';
  transactionId?: string;
  paidAt?: string;
};

export type LeaveNotice = {
  id: string;
  flatId: string;
  flatNumber: string;
  tenantName: string;
  tenantEmail: string;
  requestedAt: string;
  intendedMoveOutDate: string;
  policyMonthsRequired: number;
  reason: string;
  status: 'pending' | 'approved' | 'completed';
  reviewSubmitted?: boolean;
};

export type OwnerReview = {
  id: string;
  flatNumber: string;
  buildingName: string;
  tenantName: string;
  ownerName: string;
  stayDuration: string;
  date: string;
  ownerRating: number; // 1 to 5
  serviceRating: number; // 1 to 5
  wouldRecommend: boolean;
  comment: string;
};

