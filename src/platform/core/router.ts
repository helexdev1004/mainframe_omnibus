import * as accounts from "./accounts";
import * as admin from "./admin";
import * as cleanup from "./cleanup";
import { ApiError, isObject, type Ctx, type Input } from "./context";
import { todayIn } from "./dates";
import { flushMail } from "./mail";
import * as meetings from "./meetings";
import * as portal from "./portal";
import * as teamDigest from "./teamDigest";
import type { ApiFailure, PublicWaves } from "./types";
import * as waveRequests from "./waveRequests";
import { toWave, type WaveRow } from "./waves";
import * as weekly from "./weekly";

// The platform's API: every call the pages can make, in one table.
// GET reads, POST changes something.

/** What anyone can see: the published waves that have not finished. */
async function publicWaves(ctx: Ctx): Promise<PublicWaves> {
  const today = todayIn(ctx.now);
  const rows = await ctx.sql.all<WaveRow>(
    `select * from waves where status = 'published' and fieldwork_end >= ?
      order by fieldwork_start, market`,
    [today],
  );
  return { today, waves: rows.map((row) => toWave(row, today)) };
}

type Handler = (ctx: Ctx, input: Input) => Promise<unknown>;

const ROUTES: Record<string, Handler> = {
  "GET /public/waves": publicWaves,
  "POST /public/access-requests": accounts.requestAccess,
  "GET /public/meeting-slots": meetings.slots,
  "POST /public/meeting-requests": meetings.requestMeeting,

  "GET /auth/me": accounts.me,
  "POST /auth/login": accounts.login,
  "POST /auth/logout": accounts.logout,
  "POST /auth/password/forgot": accounts.forgotPassword,
  "GET /auth/password/token": accounts.tokenInfo,
  "POST /auth/password/set": accounts.setPassword,
  "POST /auth/password/change": accounts.changePassword,
  "POST /auth/profile": accounts.updateProfile,

  "GET /portal/overview": portal.overview,
  "GET /portal/wave": portal.wave,
  "POST /portal/book": portal.book,
  "POST /portal/questions/add": portal.addQuestion,
  "POST /portal/questions/update": portal.updateQuestion,
  "POST /portal/questions/delete": portal.deleteQuestion,
  "POST /portal/booking/cancel": portal.cancelBooking,
  "POST /portal/wave-requests": waveRequests.requestWave,
  "POST /portal/wave-requests/withdraw": waveRequests.withdrawWaveRequest,

  // the scheduler (Vercel Cron, vercel.json): the weekly email to clients, on
  // Mondays at 08:00 UTC (10:00 in Brussels in summer) and 09:00 UTC (winter)
  "GET /cron/weekly/summer": weekly.runWeekly,
  "GET /cron/weekly/winter": weekly.runWeekly,
  // (Vercel Schedules, vercel.json) the team's notification email, on the
  // hour from 9:00 to 18:00 in Brussels
  "GET /cron/notifications": teamDigest.runTeamDigest,

  "GET /admin/dashboard": admin.dashboard,
  "POST /admin/notifications/read": admin.readNotifications,
  "GET /admin/requests": admin.requests,
  "POST /admin/requests/approve": admin.approveRequest,
  "POST /admin/requests/reject": admin.rejectRequest,
  "POST /admin/wave-requests/done": waveRequests.markWaveRequest,
  "POST /admin/wave-requests/delete": waveRequests.deleteWaveRequest,
  "GET /admin/meetings": meetings.meetings,
  "POST /admin/meetings/update": meetings.updateMeeting,
  "GET /admin/clients": admin.clients,
  "POST /admin/users/create": admin.createUserByAdmin,
  "POST /admin/users/update": admin.updateUser,
  "POST /admin/users/link": admin.sendAccessLink,
  "POST /admin/groups/create": admin.createGroupByAdmin,
  "POST /admin/groups/update": admin.updateGroup,
  "POST /admin/groups/delete": cleanup.deleteGroup,
  "POST /admin/users/delete": cleanup.deleteUser,
  "POST /admin/bookings/delete": cleanup.deleteBooking,
  "POST /admin/requests/delete": cleanup.deleteRequest,
  "POST /admin/meetings/delete": cleanup.deleteMeeting,
  "POST /admin/notifications/clear": cleanup.clearNotifications,
  "GET /admin/data": cleanup.counts,
  "POST /admin/data/clear": cleanup.clearAllData,
  "GET /admin/waves": admin.waves,
  "POST /admin/waves/create": admin.createWaves,
  "POST /admin/waves/update": admin.updateWave,
  "POST /admin/waves/delete": admin.deleteWave,
  "GET /admin/wave": admin.waveDetail,
  "POST /admin/questions/update": admin.updateQuestionByAdmin,
  "POST /admin/questions/delete": admin.deleteQuestionByAdmin,
  "POST /admin/bookings/cancel": admin.cancelBookingByAdmin,
  "GET /admin/bookings": admin.bookings,
  "GET /admin/emails": admin.emails,
  "GET /admin/emails/design": admin.emailDesign,
  "POST /admin/emails/delete": admin.deleteEmails,
  "GET /admin/settings": admin.settings,
  "POST /admin/settings": admin.updateSettings,
  "GET /admin/weekly": weekly.weeklyStatus,
  "POST /admin/weekly/preview": weekly.previewWeekly,
  "GET /admin/team-digest": teamDigest.teamDigestStatus,
  "POST /admin/team-digest/preview": teamDigest.previewTeamDigest,
  "POST /admin/wave-requests/approve": admin.approveWaveRequest,
};

export type ApiRequest = {
  method: string;
  /** e.g. "/portal/wave" */
  path: string;
  query: Record<string, string>;
  body: unknown;
};

export type ApiResponse =
  | { status: 200; body: unknown }
  | { status: number; body: { error: ApiFailure } };

export async function handle(ctx: Ctx, request: ApiRequest): Promise<ApiResponse> {
  const key = `${request.method} ${request.path.replace(/\/+$/, "")}`;
  const route = ROUTES[key];
  if (!route) return { status: 404, body: { error: { code: "notFound" } } };

  try {
    const input = request.method === "GET" ? request.query : isObject(request.body) ? request.body : {};
    const body = await route(ctx, input);
    await flushMail(ctx);
    return { status: 200, body };
  } catch (error) {
    if (error instanceof ApiError) {
      return { status: error.status, body: { error: { code: error.code, fields: error.fields } } };
    }
    throw error;
  }
}
