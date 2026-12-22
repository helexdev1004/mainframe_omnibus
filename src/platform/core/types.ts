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
  /** a client gets the weekly email of upcoming waves */
  weeklyEmail: boolean;
};

export type Me ={ user: SessionUser | null; demo: boolean };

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
  /** the question's type and instructions: "Single choice", "Multiple choice, up to 3"… */
  instructions: string;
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
  /** the booking's price terms (copied from the wave when it was booked) */
  includedQuestions: number;
  extraPriceCents: number;
};

/** The price a wave request is quoted: the standard terms in its market. */
export type RequestQuote = { basePriceCents: number; includedQuestions: number; extraPriceCents: number };

/**
 * A team's request for a wave in a market that has none. It waits for the
 * team's approval ("new"); once handled ("done") it was approved (a wave was
 * scheduled), declined, or withdrawn by the client who asked. Requests
 * answered before December 18, 2026 have no outcome, start date or price.
 */
export type WaveRequest = {
  id: string;
  /** market code, or "other" (the note then says which) */
  market: string;
  /** "2027-03": the month of the start date (or, before start dates, the month asked for) */
  month: string;
  /** the start the client would like, "2027-01-21" */
  startDate: string | null;
  note: string;
  status: "new" | "done";
  outcome: "approved" | "declined" | "withdrawn" | null;
  /** the team's message with its answer ("" when there is none) */
  answer: string;
  /** the price shown when it was requested */
  quote: RequestQuote | null;
  /** the wave that answers it, once approved */
  wave: { id: string; fieldworkStart: string } | null;
  by: Person;
  createdAt: string;
};

export type PortalOverview = {
  today: string;
  user: SessionUser;
  team: { name: string; vat: string; members: TeamMember[] };
  /** the team's bookings, soonest wave first */
  bookings: BookingSummary[];
  /**
   * published waves whose fieldwork has not ended, plus the team's own booked
   * waves until their results are delivered
   */
  waves: Wave[];
  /** the team's requests for waves, newest first */
  waveRequests: WaveRequest[];
  /** what a requested wave costs (the standard prices), and the start dates it can ask for */
  requestTerms: {
    basePriceCents: number;
    /** base prices that differ, by market */
    marketPrices: Record<string, number>;
    includedQuestions: number;
    extraPriceCents: number;
    /** the earliest start: two working days from today */
    earliest: string;
    latest: string;
  };
};

export type PortalWave = {
  today: string;
  wave: Wave;
  booking: Booking | null;
  activity: Activity[];
};

export type QuestionInput = { text: string; answers: string; instructions: string };

/* ------------------------------------------------------------------ */
/* Admin                                                               */
/* ------------------------------------------------------------------ */
export type NotificationKind =
  | "request.new"
  | "meeting.new"
  | "booking.new"
  | "questions.added"
  | "questions.updated"
  | "questions.removed"
  | "booking.cancelled"
  | "user.activated"
  | "waveRequest.new"
  | "waveRequest.withdrawn";

/**
 * How the team is emailed about what comes in (the dashboard's
 * notifications): once an hour between 9:00 and 18:00 Brussels time, listing
 * the unread ones, on weekdays or every day; each one straight away (only
 * requests, bookings, cancellations and meetings); or not at all.
 */
export type TeamEmails = "weekdays" | "everyDay" | "instant" | "off";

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
  /** questions a team sends free of charge in a free wave */
  freeQuestions: number;
  /**
   * base prices that differ from `basePriceCents`, in cents, by market code;
   * a market not listed costs `basePriceCents`
   */
  marketPrices: Record<string, number>;
  sampleSize: number;
  /** who gets the team's notification emails; empty = every admin */
  notifyEmails: string;
  /** when they get them (teamDigest.ts) */
  teamEmails: TeamEmails;
  /**
   * the team's own inbox, sent a blind copy of every email to a client
   * (except those holding a link that signs in); empty = no copies
   */
  bccEmail: string;
  /** the weekly email of upcoming waves to clients, Mondays at 10:00 (weekly.ts) */
  weeklyEmail: boolean;
  /** an outside booking page (Cal.com) for "Book a meeting"; empty = the calendar below */
  meetingLink: string;
  /** days visitors can book a meeting on: "1,2,3,4,5" (1 = Monday … 7 = Sunday) */
  meetingDays: string;
  /** hours on those days, Central European Time: "09:00-12:00, 13:00-17:00" */
  meetingHours: string;
  /** length of a meeting, and the step between start times */
  meetingMinutes: number;
  /** the earliest a meeting can be booked, in hours from now */
  meetingNoticeHours: number;
  /** how far ahead meetings can be booked */
  meetingWeeksAhead: number;
  /** days with no meetings (holidays): "2026-12-24, 2026-12-25" */
  meetingClosedDates: string;
};

/** The free meeting times of one day. */
export type SlotDay = { date: string; times: { time: string; startsAt: string }[] };

export type MeetingSlots = {
  /** the time zone the times are in */
  timeZone: string;
  minutes: number;
  days: SlotDay[];
  /**
   * An outside booking page (Cal.com) the team uses instead of this
   * calendar; `days` is then empty. Null when meetings are booked here.
   */
  link: string | null;
};

export type AdminWaveRow = Wave & { bookings: number; questions: number; totalCents: number };

export type AdminDashboard = {
  today: string;
  stats: {
    pendingRequests: number;
    /** clients' requests for a wave, not yet marked as done */
    pendingWaveRequests: number;
    pendingMeetings: number;
    upcomingMeetings: number;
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

export type AdminWaveRequest = WaveRequest & {
  group: GroupRef;
  email: string;
  handledAt: string | null;
  handledBy: string | null;
  /** for a waiting request: a wave in its market open for booking (in its month if possible), if any */
  openWave: { id: string; fieldworkStart: string } | null;
};

export type AdminRequests = {
  requests: AdminRequest[];
  groups: GroupRef[];
  /** clients' requests for waves in markets that have none, newest first */
  waveRequests: AdminWaveRequest[];
  /** for creating the wave that answers a request */
  today: string;
  defaults: Settings;
};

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
  instructions: string;
  addedBy: string;
  addedAt: string;
  priceCents: number;
};

export type AdminBookings = { today: string; bookings: AdminBookingRow[]; rows: ExportRow[] };

/**
 * booked    – the visitor chose a time in the calendar: confirmed
 * pending   – they wrote when suits them: the team has to agree a time
 * arranged  – the team agreed a time with them by email
 * cancelled – called off by the team
 */
export type MeetingStatus = "booked" | "pending" | "arranged" | "cancelled";

export type AdminMeeting = {
  id: string;
  firstName: string;
  lastName: string;
  company: string;
  email: string;
  phone: string;
  format: "video" | "phone";
  /** the booked time (UTC), when they chose one in the calendar */
  startsAt: string | null;
  minutes: number;
  /** when suits them, in their words, when they did not */
  times: string;
  topic: string;
  locale: string;
  status: MeetingStatus;
  createdAt: string;
  handledAt: string | null;
  handledBy: string | null;
  /** booked on the "Book a meeting" page's own calendar, or on Cal.com */
  source: "site" | "cal";
};

/**
 * How much of each there is: what "Clear all data" deletes (waves only when
 * asked; client accounts and groups unless they are kept).
 */
export type DataCounts = {
  clients: number;
  groups: number;
  bookings: number;
  questions: number;
  requests: number;
  waveRequests: number;
  meetings: number;
  notifications: number;
  emails: number;
  waves: number;
};

/** Where the weekly email to clients stands (admin Settings). */
export type WeeklyStatus = {
  enabled: boolean;
  /** the Monday it last went out ("2026-12-21"), if ever */
  lastSentOn: string | null;
  /** how many clients it went to then */
  lastCount: number;
  /** clients who would get it now (active, and not turned off) */
  recipients: number;
  /** waves it would list now: this month's and next month's still open for booking */
  waves: number;
};

/** Where the team's hourly notification email stands (admin Settings). */
export type TeamDigestStatus = {
  mode: TeamEmails;
  /** when it last went (UTC), and how many new notifications it had */
  lastSentAt: string | null;
  lastCount: number;
  /** notifications not read yet, and how many of them came in since the last one */
  unread: number;
  fresh: number;
  /** who gets it */
  recipients: string[];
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
  /** the blind copy's address, if one was sent */
  bcc: string;
  /** whether its designed version was kept (GET /admin/emails/design); not for emails recorded before December 2026 */
  designed: boolean;
};

/* ------------------------------------------------------------------ */
/* Errors                                                              */
/* ------------------------------------------------------------------ */
/** What a failed call returns: { error: { code, fields? } } */
export type ApiFailure = { code: string; fields?: Record<string, string> };
