"use client";

import { useId, useState } from "react";
import { LANGUAGES, LOCALES } from "@/i18n/config";
import { api } from "@/platform/client/api";
import { useLoad } from "@/platform/client/hooks";
import type { AdminClients, AdminGroup, AdminUser } from "@/platform/core/types";
import Field from "../Field";
import { Plus } from "../platform/icons";
import { Dialog, initials, LoadProblem, Loading, SelectField, Submit, TextArea } from "../platform/ui";
import {
  ConfirmDelete,
  errorMessage,
  euros,
  Failure,
  fieldMessage,
  fieldsOf,
  Head,
  moment,
  type AdminView,
} from "./common";

/* ---- a user: new or existing ---- */
function UserDialog({
  user,
  groups,
  me,
  onClose,
  onSaved,
}: {
  /** null: a new account */
  user: AdminUser | null;
  groups: AdminGroup[];
  me: string;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState(user?.firstName ?? "");
  const [lastName, setLastName] = useState(user?.lastName ?? "");
  const [role, setRole] = useState<"client" | "admin">(user?.role ?? "client");
  const [groupId, setGroupId] = useState(user?.group?.id ?? groups[0]?.id ?? "");
  const [locale, setLocale] = useState(user?.locale ?? "en");
  const [disabled, setDisabled] = useState(user?.status === "disabled");
  // a new account: an emailed link (the default), or a password typed here
  const [direct, setDirect] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const self = user?.id === me;
  const typed = (user || direct) && password ? { password } : {};

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setFailure(null);
    setFields({});
    const body = { firstName, lastName, role, groupId: role === "client" ? groupId : "", locale, ...typed };
    try {
      if (user) {
        await api("POST /admin/users/update", { id: user.id, ...body, disabled });
        onSaved(`${firstName} ${lastName} is saved${password ? ", with the new password" : ""}.`);
      } else if (direct && !password) {
        setFields({ password: "required" });
        setFailure("Please check the highlighted fields.");
        setBusy(false);
      } else {
        await api("POST /admin/users/create", { email, ...body });
        onSaved(
          direct
            ? `The account is created with the password you set. No email was sent.`
            : `The account is created and an activation link has been emailed to ${email}.`,
        );
      }
    } catch (error) {
      setFields(fieldsOf(error));
      setFailure(errorMessage(error));
      setBusy(false);
    }
  };

  return (
    <form noValidate onSubmit={save} className="pf-compact">
      <div className="pf-form-grid" data-cols="2">
        {!user && (
          <div className="pf-span-all">
            <Field
              id={`${id}-email`}
              name="email"
              label="Email address"
              type="email"
              autoComplete="off"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              error={fieldMessage(fields.email)}
              hint={direct ? "No email is sent: give them the password yourself." : "They receive a link to choose their password."}
            />
          </div>
        )}
        <Field
          id={`${id}-first`}
          name="firstName"
          label="First name"
          value={firstName}
          maxLength={60}
          onChange={(event) => setFirstName(event.target.value)}
          error={fieldMessage(fields.firstName)}
        />
        <Field
          id={`${id}-last`}
          name="lastName"
          label="Last name"
          value={lastName}
          maxLength={60}
          onChange={(event) => setLastName(event.target.value)}
          error={fieldMessage(fields.lastName)}
        />
        <SelectField
          id={`${id}-role`}
          label="Role"
          value={role}
          disabled={self}
          onChange={(event) => setRole(event.target.value as "client" | "admin")}
        >
          <option value="client">Client</option>
          <option value="admin">Main Frame admin</option>
        </SelectField>
        <SelectField
          id={`${id}-locale`}
          label="Language of emails"
          value={locale}
          onChange={(event) => setLocale(event.target.value)}
        >
          {LOCALES.map((code) => (
            <option key={code} value={code}>
              {LANGUAGES[code].label}
            </option>
          ))}
        </SelectField>
        {role === "client" && (
          <div className="pf-span-all">
            <SelectField
              id={`${id}-group`}
              label="Client group"
              value={groupId}
              onChange={(event) => setGroupId(event.target.value)}
              error={fieldMessage(fields.groupId)}
              hint="Everyone in a group sees the group's bookings and shares its price."
            >
              {groups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
            </SelectField>
          </div>
        )}
        {!user && (
          <label className="pf-check pf-span-all">
            <input type="checkbox" checked={direct} onChange={(event) => setDirect(event.target.checked)} />
            Set a password now instead of emailing an activation link
          </label>
        )}
        {(user || direct) && (
          <div className="pf-span-all">
            <Field
              id={`${id}-password`}
              name="password"
              label={user ? "New password" : "Password"}
              optional={user ? "optional" : undefined}
              type="password"
              autoComplete="new-password"
              maxLength={200}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              error={fieldMessage(fields.password)}
              hint={
                user
                  ? "Leave empty to keep the current password. A new one logs them out everywhere, and links emailed before stop working."
                  : "At least 10 characters. The account is ready at once."
              }
            />
          </div>
        )}
        {user && !self && (
          <label className="pf-check pf-span-all">
            <input type="checkbox" checked={disabled} onChange={(event) => setDisabled(event.target.checked)} />
            Disabled: this person cannot log in
          </label>
        )}
      </div>
      <Failure message={failure} />
      <div className="pf-dialog-actions">
        <Submit busy={busy} className="btn btn-sun pf-btn">
          {user ? "Save" : direct ? "Create account" : "Create and send link"}
        </Submit>
        <button type="button" className="btn pf-btn-plain pf-btn" onClick={onClose}>
          Cancel
        </button>
      </div>
    </form>
  );
}

/* ---- a group: new or existing ---- */
function GroupDialog({
  group,
  onClose,
  onSaved,
}: {
  group: AdminGroup | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const id = useId();
  const [name, setName] = useState(group?.name ?? "");
  const [vat, setVat] = useState(group?.vat ?? "");
  const [notes, setNotes] = useState(group?.notes ?? "");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  const run = async (work: () => Promise<unknown>, message: string) => {
    setBusy(true);
    setFailure(null);
    setFields({});
    try {
      await work();
      onSaved(message);
    } catch (error) {
      setFields(fieldsOf(error));
      setFailure(errorMessage(error));
      setBusy(false);
    }
  };

  return (
    <form
      noValidate
      className="pf-compact"
      onSubmit={(event) => {
        event.preventDefault();
        void run(
          () =>
            group
              ? api("POST /admin/groups/update", { id: group.id, name, vat, notes })
              : api("POST /admin/groups/create", { name, vat, notes }),
          `${name} is saved.`,
        );
      }}
    >
      <div className="pf-form-grid" data-cols="2">
        <Field
          id={`${id}-name`}
          name="name"
          label="Company / group name"
          value={name}
          maxLength={120}
          onChange={(event) => setName(event.target.value)}
          error={fieldMessage(fields.name)}
        />
        <Field
          id={`${id}-vat`}
          name="vat"
          label="VAT / Tax ID"
          value={vat}
          maxLength={40}
          onChange={(event) => setVat(event.target.value)}
          error={fieldMessage(fields.vat)}
        />
        <div className="pf-span-all">
          <TextArea
            id={`${id}-notes`}
            label="Internal notes"
            optional="optional"
            hint="Seen by admins only: billing contact, agreements…"
            rows={3}
            maxLength={2000}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
        </div>
      </div>
      <Failure message={failure} />
      <div className="pf-dialog-actions">
        <Submit busy={busy} className="btn btn-sun pf-btn">
          Save
        </Submit>
        <button type="button" className="btn pf-btn-plain pf-btn" onClick={onClose}>
          Cancel
        </button>
      </div>
    </form>
  );
}

const STATUS_TONE = { active: "good", invited: "sun", disabled: "bad" } as const;
const STATUS_LABEL = { active: "Active", invited: "Invited", disabled: "Disabled" } as const;

export default function Clients({ toast }: AdminView) {
  const state = useLoad<AdminClients>("GET /admin/clients");
  const [user, setUser] = useState<AdminUser | "new" | null>(null);
  const [group, setGroup] = useState<AdminGroup | "new" | null>(null);
  const [search, setSearch] = useState("");
  const [failure, setFailure] = useState<string | null>(null);
  const [deletingUser, setDeletingUser] = useState<AdminUser | null>(null);
  const [deletingGroup, setDeletingGroup] = useState<AdminGroup | null>(null);

  if (!state.data) {
    return state.error ? (
      <LoadProblem message={errorMessage(state.error)} retry="Try again" onRetry={state.reload} />
    ) : (
      <Loading label="Loading…" />
    );
  }

  const { users, groups, me } = state.data;
  const query = search.trim().toLowerCase();
  const shownUsers = users.filter((entry) =>
    !query
      ? true
      : `${entry.firstName} ${entry.lastName} ${entry.email} ${entry.group?.name ?? ""}`.toLowerCase().includes(query),
  );

  const saved = (message: string) => {
    setUser(null);
    setGroup(null);
    toast(message);
    void state.reload();
  };

  const sendLink = async (entry: AdminUser) => {
    setFailure(null);
    try {
      await api("POST /admin/users/link", { id: entry.id });
      toast(
        entry.status === "invited"
          ? `A new activation link has been emailed to ${entry.email}.`
          : `A password reset link has been emailed to ${entry.email}.`,
      );
    } catch (error) {
      setFailure(errorMessage(error));
    }
  };

  return (
    <>
      <Head
        title="Clients"
        lede="Client groups are companies: everyone in a group sees the group's bookings, and the group pays one base price per wave."
      >
        <button type="button" className="btn btn-sun pf-btn" onClick={() => setGroup("new")}>
          <Plus size={17} />
          New group
        </button>
        <button type="button" className="btn btn-ink pf-btn" onClick={() => setUser("new")}>
          <Plus size={17} />
          New user
        </button>
      </Head>

      <section className="pf-card" aria-labelledby="ad-groups">
        <h2 id="ad-groups" className="pf-h2 mb-4">
          Client groups
        </h2>
        <div className="pf-table-wrap">
          <table className="pf-table">
            <thead>
              <tr>
                <th>Group</th>
                <th>VAT / Tax ID</th>
                <th className="pf-num">Members</th>
                <th className="pf-num">Bookings</th>
                <th className="pf-num">Questions</th>
                <th className="pf-num">Booked</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {groups.map((entry) => (
                <tr key={entry.id}>
                  <td>
                    <strong>{entry.name}</strong>
                    {entry.notes && <span className="pf-small pf-muted block">{entry.notes}</span>}
                  </td>
                  <td>{entry.vat}</td>
                  <td className="pf-num">{entry.members}</td>
                  <td className="pf-num">{entry.bookings}</td>
                  <td className="pf-num">{entry.questions}</td>
                  <td className="pf-num">{euros(entry.totalCents)}</td>
                  <td className="pf-num">
                    <span className="inline-flex gap-4">
                      <button type="button" className="pf-text-btn" onClick={() => setGroup(entry)}>
                        Edit
                      </button>
                      <button
                        type="button"
                        className="pf-text-btn pf-text-danger"
                        aria-label={`Delete ${entry.name}`}
                        onClick={() => setDeletingGroup(entry)}
                      >
                        Delete
                      </button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!groups.length && <p className="pf-empty">No client groups yet.</p>}
      </section>

      <section className="pf-card pf-section" aria-labelledby="ad-users">
        <div className="pf-section-head">
          <h2 id="ad-users" className="pf-h2">
            People
          </h2>
          <input
            type="search"
            className="field-input pf-compact max-w-[300px]"
            placeholder="Search name, email or group"
            aria-label="Search people"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        {failure && <p className="field-error mb-3">{failure}</p>}
        <div className="pf-table-wrap">
          <table className="pf-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Role</th>
                <th>Group</th>
                <th>Status</th>
                <th>Last login</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {shownUsers.map((entry) => (
                <tr key={entry.id}>
                  <td>
                    <span className="pf-who">
                      <span className="pf-initials" data-tone={entry.role === "admin" ? undefined : "soft"}>
                        {initials(`${entry.firstName} ${entry.lastName}`)}
                      </span>
                      <span className="min-w-0">
                        <strong>
                          {entry.firstName} {entry.lastName}
                        </strong>
                        {entry.id === me && <span className="pf-muted"> · you</span>}
                        <span className="pf-small pf-muted block">{entry.email}</span>
                      </span>
                    </span>
                  </td>
                  <td>{entry.role === "admin" ? "Admin" : "Client"}</td>
                  <td>{entry.group?.name ?? ""}</td>
                  <td>
                    <span className="pf-chip" data-tone={STATUS_TONE[entry.status]}>
                      {STATUS_LABEL[entry.status]}
                    </span>
                  </td>
                  <td className="pf-nowrap">{entry.lastLoginAt ? moment(entry.lastLoginAt) : "Never"}</td>
                  <td className="pf-num">
                    <span className="inline-flex gap-4">
                      {entry.status !== "disabled" && entry.id !== me && (
                        <button type="button" className="pf-text-btn" onClick={() => sendLink(entry)}>
                          {entry.status === "invited" ? "Resend invite" : "Send reset link"}
                        </button>
                      )}
                      <button type="button" className="pf-text-btn" onClick={() => setUser(entry)}>
                        Edit
                      </button>
                      {entry.id !== me && (
                        <button
                          type="button"
                          className="pf-text-btn pf-text-danger"
                          aria-label={`Delete ${entry.firstName} ${entry.lastName}`}
                          onClick={() => setDeletingUser(entry)}
                        >
                          Delete
                        </button>
                      )}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Dialog
        open={user !== null}
        onClose={() => setUser(null)}
        title={user === "new" ? "New user" : user ? `${user.firstName} ${user.lastName}` : ""}
        closeLabel="Close"
        wide
      >
        {user !== null && (
          <UserDialog
            user={user === "new" ? null : user}
            groups={groups}
            me={me}
            onClose={() => setUser(null)}
            onSaved={saved}
          />
        )}
      </Dialog>

      <Dialog
        open={group !== null}
        onClose={() => setGroup(null)}
        title={group === "new" ? "New client group" : group ? group.name : ""}
        closeLabel="Close"
        wide
      >
        {group !== null && (
          <GroupDialog group={group === "new" ? null : group} onClose={() => setGroup(null)} onSaved={saved} />
        )}
      </Dialog>

      <ConfirmDelete
        open={deletingUser !== null}
        onClose={() => setDeletingUser(null)}
        title={`Delete ${deletingUser ? `${deletingUser.firstName} ${deletingUser.lastName}` : ""}?`}
        confirm="Delete account"
        onConfirm={async () => {
          if (!deletingUser) return;
          await api("POST /admin/users/delete", { id: deletingUser.id });
          setDeletingUser(null);
          toast(`${deletingUser.firstName} ${deletingUser.lastName} is deleted.`);
          void state.reload();
        }}
      >
        <p className="pf-muted">
          The account goes for good, and {deletingUser?.firstName} is logged out. No one is emailed. Someone who made
          bookings or wrote questions cannot be deleted on their own: delete those bookings first, or their whole client
          group with everything in it.
        </p>
      </ConfirmDelete>

      <ConfirmDelete
        open={deletingGroup !== null}
        onClose={() => setDeletingGroup(null)}
        title={`Delete ${deletingGroup?.name ?? ""}?`}
        confirm={deletingGroup && deletingGroup.members + deletingGroup.bookings > 0 ? "Delete group and everything in it" : "Delete group"}
        onConfirm={async () => {
          if (!deletingGroup) return;
          await api("POST /admin/groups/delete", { id: deletingGroup.id, everything: true });
          setDeletingGroup(null);
          toast(`${deletingGroup.name} is deleted.`);
          void state.reload();
        }}
      >
        {deletingGroup && deletingGroup.members + deletingGroup.bookings > 0 ? (
          <>
            <p className="pf-muted">Everything in it goes too, for good:</p>
            <ul className="pf-gone">
              <li>
                <strong>{deletingGroup.members}</strong> {deletingGroup.members === 1 ? "person" : "people"}, with their
                logins and the access requests they came from
              </li>
              <li>
                <strong>{deletingGroup.bookings}</strong> {deletingGroup.bookings === 1 ? "booking" : "bookings"} with{" "}
                <strong>{deletingGroup.questions}</strong> {deletingGroup.questions === 1 ? "question" : "questions"} (
                {euros(deletingGroup.totalCents)})
              </li>
            </ul>
            <p className="pf-muted mt-3">No one is emailed. Use this for test data; for a real client, disable the accounts instead.</p>
          </>
        ) : (
          <p className="pf-muted">The group is empty: no people, no bookings.</p>
        )}
      </ConfirmDelete>
    </>
  );
}
