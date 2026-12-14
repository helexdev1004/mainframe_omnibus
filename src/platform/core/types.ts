// What the platform's API sends to the pages. Shared by both sides.

import type { Phase } from "./dates";

export type { Phase };

export type Role = "admin" | "client";
export type UserStatus = "invited" | "active" | "disabled";
export type WaveType = "free" | "standard";
export type WaveStatus = "draft" | "published" | "cancelled";
export type RequestStatus = "pending" | "approved" | "rejected";

export type Person = { id: string; name: string };
export type GroupRef = { id: string; name: string };

export type SessionUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  locale: string;
  group: GroupRef | null;
};

export type Me = { user: SessionUser | null; demo: boolean };

export type Wave = {
  id: string;
  /** market code, as in scripts/generate-geo.mjs */
  market: string;
  type: WaveType;
  status: WaveStatus;
  questionsDue: string;
  fieldworkStart: string;
  fieldworkEnd: string;
  deliveryDate: string;
  sampleSize: number;
  basePriceCents: number;
  includedQuestions: number;
  extraPriceCents: number;
  maxQuestions: number | null;
  /** fieldwork languages, as ISO 639-1 codes */
  languages: string[];
  notes: string;
  /** where the wave stands today, between its four dates */
  phase: Phase;
};

export type PublicWaves = { today: string; waves: Wave[] };

export type Question = {
  id: string;
  /** 1 = the team's first question in this wave */
  position: number;
  text: string;
  answers: string;
  textEn: string;
  by: Person;
  createdAt: string;
  updatedAt: string | null;
  /** added by the person asking */
  mine: boolean;
  /** what this question adds to the team's total */
  priceCents: number;
};

export type Booking = {
  id: string;
  waveId: string;
  status: "active" | "cancelled";
  reference: string;
  by: Person;
  createdAt: string;
  /** made by the person asking */
  mine: boolean;
  basePriceCents: number;
  includedQuestions: number;
  extraPriceCents: number;
  questions: Question[];
  totalCents: number;
};

export type ActivityKind =
  | "booking.created"
  | "booking.cancelled"
  | "question.added"
  | "question.updated"
  | "question.removed";

export type Activity = {
  id: string;
  at: string;
  actor: string;
  kind: ActivityKind;
  /** e.g. { position: 4 } */
  detail: Record<string, string | number>;
};

export type TeamMember = { id: string; name: string; email: string; status: UserStatus; you: boolean };

export type BookingSummary = {
  bookingId: string;
  wave: Wave;
  by: Person;
  questions: number;
  /** how many of them the person asking added */
  mine: number;
  totalCents: number;
};

export type PortalOverview = {
  today: string;
  user: SessionUser;
  team: { name: string; vat: string; members: TeamMember[] };
  /** the team's bookings, soonest wave first */
  bookings: BookingSummary[];
  /** published waves that have not finished */
  waves: Wave[];
};

export type PortalWave = {
  today: string;
  wave: Wave;
  booking: Booking | null;
  activity: Activity[];
};

export type QuestionInput = { text: string; answers: string; textEn: string };

/* ------------------------------------------------------------------ */
/* Admin                                                               */
/* ------------------------------------------------------------------ */
export type NotificationKind =
  | "request.new"
  | "meeting.new"
  | "booking.new"
  | "questions.added"
  | "booking.cancelled"
  | "user.activated";

export type AdminNotification = {
  id: string;
  at: string;
  kind: NotificationKind;
  detail: Record<string, string>;
  read: boolean;
};

export type Settings = {
  basePriceCents: number;
  includedQuestions: number;
  extraPriceCents: number;
  freeMaxQuestions: number;
  sampleSize: number;
  /** who is emailed about requests and bookings; empty = every admin */
  notifyEmails: string;
};

export type AdminWaveRow = Wave & { bookings: number; questions: number; totalCents: number };

export type AdminDashboard = {
  today: string;
  stats: {
    pendingRequests: number;
    pendingMeetings: number;
    clients: number;
    groups: number;
    openWaves: number;
    upcomingWaves: number;
    bookings: number;
    questions: number;
    bookedCents: number;
  };
  notifications: AdminNotification[];
  unread: number;
  /** waves whose questions are due soon */
  deadlines: AdminWaveRow[];
};

export type GroupSuggestion = { group: GroupRef; reason: "vat" | "domain" | "name" };

export type AdminRequest = {
  id: string;
  firstName: string;
  lastName: string;
  company: string;
  email: string;
  vat: string;
  locale: string;
  status: RequestStatus;
  note: string;
  createdAt: string;
  decidedAt: string | null;
  decidedBy: string | null;
  /** existing groups this person probably belongs to */
  suggestions: GroupSuggestion[];
};

export type AdminRequests = { requests: AdminRequest[]; groups: GroupRef[] };

export type AdminUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  status: UserStatus;
  locale: string;
  group: GroupRef | null;
  createdAt: string;
  lastLoginAt: string | null;
};

export type AdminGroup = {
  id: string;
  name: string;
  vat: string;
  notes: string;
  createdAt: string;
  members: number;
  bookings: number;
  questions: number;
  totalCents: number;
};

export type AdminClients = { users: AdminUser[]; groups: AdminGroup[]; me: string };

export type AdminWaves = { today: string; waves: AdminWaveRow[]; defaults: Settings };

export type AdminBooking = Booking & { group: GroupRef; cancelledAt: string | null };

export type AdminWaveDetail = { today: string; wave: Wave; bookings: AdminBooking[] };

export type AdminBookingRow = {
  id: string;
  status: "active" | "cancelled";
  createdAt: string;
  reference: string;
  wave: Pick<Wave, "id" | "market" | "type" | "questionsDue" | "fieldworkStart" | "phase">;
  group: GroupRef;
  by: Person;
  questions: number;
  totalCents: number;
};

/** One question of one booking, flattened for a spreadsheet. */
export type ExportRow = {
  market: string;
  type: WaveType;
  questionsDue: string;
  fieldworkStart: string;
  fieldworkEnd: string;
  deliveryDate: string;
  group: string;
  reference: string;
  position: number;
  text: string;
  answers: string;
  textEn: string;
  addedBy: string;
  addedAt: string;
  priceCents: number;
};

export type AdminBookings = { today: string; bookings: AdminBookingRow[]; rows: ExportRow[] };

export type AdminMeeting = {
  id: string;
  firstName: string;
  lastName: string;
  company: string;
  email: string;
  phone: string;
  format: "video" | "phone";
  /** when suits them, in their words */
  times: string;
  topic: string;
  locale: string;
  status: "pending" | "arranged";
  createdAt: string;
  handledAt: string | null;
  handledBy: string | null;
};

export type AdminEmail = {
  id: string;
  at: string;
  to: string;
  subject: string;
  body: string;
  kind: string;
  status: "sent" | "logged" | "failed";
  error: string;
};

/* ------------------------------------------------------------------ */
/* Errors                                                              */
/* ------------------------------------------------------------------ */
/** What a failed call returns: { error: { code, fields? } } */
export type ApiFailure = { code: string; fields?: Record<string, string> };
