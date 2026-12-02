export type Role = "USER" | "COMPANY" | "ADMIN";
export type SessionType = "ONLINE" | "IN_PERSON" | "BOTH";

export interface Meta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
export interface Paged<T> {
  items: T[];
  meta: Meta;
}

export interface Badges {
  verified: boolean;
  trusted: boolean;
  expert: boolean;
  progress: {
    completedAsProvider: number;
    hoursEarned: number;
    providerRatingAverage: number | null;
  };
}

export interface Category {
  id: number;
  name: string;
  isHidden: boolean;
  createdAt: string;
}

export interface Skill {
  id: number;
  userId: number;
  categoryId: number;
  kind: "OFFER";
  description: string;
  isPrimary: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  category: { id: number; name: string };
}

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: Role;
  isActive: boolean;
  hoursBalance: number;
  hoursReserved: number;
  hoursAvailable: number;
  sessionPreference: SessionType;
  location: string | null;
  avatarUrl: string | null;
  untilPremium: string | null;
  companyId: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface Profile extends User {
  company: { id: number; name: string } | null;
  badges: Badges;
  isPremium: boolean;
  profileComplete: boolean;
  skills: Skill[];
}

export interface PublicProfile {
  id: number;
  name: string;
  avatarUrl: string | null;
  sessionPreference: SessionType;
  location: string | null;
  createdAt: string;
  skills: { id: number; kind: "OFFER"; description: string; isPrimary: boolean; category: { id: number; name: string } }[];
  isVerified: boolean;
  badges: Badges;
  ratingAverage: number | null;
  ratingCount: number;
}

export interface PersonRef {
  id: number;
  name: string;
  avatarUrl: string | null;
  phone?: string;
  location?: string | null;
}

export interface Suggestion {
  skillId: number;
  description: string;
  category: { id: number; name: string };
  isMutual: boolean;
  isVerified: boolean;
  ratingAverage: number | null;
  ratingCount: number;
  user: { id: number; name: string; avatarUrl: string | null; sessionPreference: SessionType; location: string | null };
}

export type RequestStatus = "PENDING" | "OFFERED" | "REJECTED" | "CANCELLED" | "ACCEPTED" | "EXPIRED";

export interface ServiceRequest {
  id: number;
  studentId: number;
  providerId: number;
  skillId: number;
  description: string;
  status: RequestStatus;
  offerHours: number | null;
  offerDeliveryDays: number | null;
  offerSessionType: SessionType | null;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
  student: PersonRef;
  provider: PersonRef;
  skill: { id: number; description: string; category: { id: number; name: string } };
  agreement?: { id: number; status: AgreementStatus } | null;
}

export type AgreementStatus = "ACTIVE" | "DELIVERED" | "COMPLETED" | "CANCELLED" | "DISPUTED";

export interface Agreement {
  id: number;
  requestId: number;
  studentId: number;
  providerId: number;
  hours: number;
  deliveryDate: string;
  sessionType: SessionType;
  status: AgreementStatus;
  deliveredAt: string | null;
  autoConfirmAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  student: PersonRef;
  provider: PersonRef;
  request: { description: string; skill: { id: number; category: { id: number; name: string } } };
  dispute?: { id: number; status: DisputeStatus } | null;
}

export type DisputeStatus = "AWAITING_PROVIDER" | "OPEN" | "RESOLVED";
export type DisputeDecision = "SPLIT" | "FOR_PROVIDER" | "FOR_STUDENT";

export interface Dispute {
  id: number;
  agreementId: number;
  reason: string;
  providerReply: string | null;
  status: DisputeStatus;
  decision: DisputeDecision | null;
  providerHours: number | null;
  replyDeadline: string;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
  readyForDecision?: boolean;
  agreement: {
    id: number;
    studentId: number;
    providerId: number;
    hours: number;
    status: AgreementStatus;
    sessionType: SessionType;
    deliveryDate: string;
    deliveredAt: string | null;
    request: { description: string };
    student: { id: number; name: string };
    provider: { id: number; name: string };
  };
}

export interface Rating {
  id: number;
  agreementId: number | null;
  workshopId: number | null;
  raterId?: number;
  ratedId?: number;
  stars: number;
  comment: string | null;
  createdAt: string;
}
export interface AgreementRatings {
  mine: Rating | null;
  theirs: Rating | null;
  canRate: boolean;
}
export interface UserRatings extends Paged<Rating & { rater: { id: number; name: string; avatarUrl: string | null } }> {
  average: number | null;
}

export type HourTxType = "GIFT" | "PURCHASE" | "RESERVE" | "TRANSFER" | "REFUND" | "MONTHLY_GRANT";
export interface HourTx {
  id: number;
  userId: number;
  agreementId: number | null;
  type: HourTxType;
  amount: number;
  note: string | null;
  createdAt: string;
}
export interface HoursSummary {
  total: number;
  reserved: number;
  available: number;
}

export type PaymentType = "HOURS" | "SUBSCRIPTION" | "COMPANY_PACKAGE";
export interface Payment {
  id: number;
  userId: number;
  type: PaymentType;
  amount: string;
  createdAt: string;
}
export interface Prices {
  premiumPrice: string;
  hourPrice: string;
  premiumDays: number;
}

export type CompanyStatus = "PENDING" | "APPROVED" | "REJECTED";
export interface MyCompany {
  id: number;
  name: string;
  status: CompanyStatus;
  package: { active: boolean; expiresAt: string | null; price: string };
  maxEmployees: number;
  monthlyHoursPerEmployee: number;
  employeesCount: number;
  employees: { id: number; name: string; email: string; isActive: boolean }[];
}
export interface AdminCompany {
  id: number;
  ownerId: number;
  name: string;
  status: CompanyStatus;
  packageExpiresAt: string | null;
  lastGrantAt: string | null;
  createdAt: string;
  updatedAt: string;
  owner: { id: number; name: string; email: string; phone: string };
  _count: { employees: number };
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: Role;
  isActive: boolean;
  hoursBalance: number;
  hoursReserved: number;
  untilPremium: string | null;
  companyId: number | null;
  createdAt: string;
}

export interface Setting {
  key: string;
  value: string;
  updatedAt: string;
}

export interface PlatformStats {
  users: { active: number; disabled: number };
  companies: Record<string, number>;
  agreements: Record<string, number>;
  completedAgreements: number;
  openDisputes: number;
  payments: { byType: { type: string; count: number; total: number }[]; total: number };
}

export interface AuthPayload {
  user: User;
  accessToken: string;
  refreshToken: string;
}
