import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import UserHomeHeader from "../../home/ui/UserHomeHeader";
import HomeFooterSection from "../../home/ui/HomeFooterSection";
import {
  communityApi,
  type CommunityInvitationDetail,
  type CommunityUserSearchResult,
} from "../api/communityApi";
import { copyText } from "../../../shared/utils/copyText";
import "./communityPortal.css";

export default function InvitationManagePage() {
  const id = Number(useParams().id);
  const [invitation, setInvitation] = useState<CommunityInvitationDetail>(),
    [guests, setGuests] = useState<Record<string, unknown>[]>([]),
    [guestToken, setGuestToken] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(true),
    [adding, setAdding] = useState(false),
    [showGuestModal, setShowGuestModal] = useState(false),
    [guestName, setGuestName] = useState(""),
    [guestResults, setGuestResults] = useState<CommunityUserSearchResult[]>([]),
    [selectedCustomer, setSelectedCustomer] =
      useState<CommunityUserSearchResult>(),
    [searchingCustomers, setSearchingCustomers] = useState(false),
    [guestError, setGuestError] = useState("");
  const guestLink = guestToken
    ? `${window.location.origin}/community/invitations/guest/${guestToken}`
    : "";
  async function load() {
    setBusy(true);
    try {
      const [detail, list] = await Promise.all([
        communityApi.invitation(id),
        communityApi.invitationGuests(id),
      ]);
      setInvitation(detail);
      setGuests(list.items);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (id) void load();
  }, [id]);
  useEffect(() => {
    if (!showGuestModal || selectedCustomer || guestName.trim().length < 2) {
      if (guestName.trim().length < 2) setGuestResults([]);
      return;
    }
    const timer = window.setTimeout(() => {
      void searchRegisteredCustomers(true);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [guestName, selectedCustomer, showGuestModal]);
  async function addGuest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedCustomer) {
      setGuestError("Search and select a registered customer first.");
      return;
    }
    const formElement = event.currentTarget,
      form = new FormData(formElement);
    if (existingGuest) {
      setGuestError(
        `${String(existingGuest.name)} is already on this guest list.`,
      );
      return;
    }
    setAdding(true);
    setGuestError("");
    try {
      const result = await communityApi.addInvitationGuest(id, {
        name: selectedCustomer.displayName,
        householdName: form.get("householdName") || undefined,
        householdSize: Number(form.get("householdSize")),
        allowedPlusOnes: Number(form.get("plusOnes")),
        functionIds: invitation?.functions.map((item) => item.id) || [],
      });
      setGuestToken(result.guestToken);
      formElement.reset();
      setGuestName("");
      setGuestResults([]);
      setSelectedCustomer(undefined);
      setShowGuestModal(false);
      await load();
    } catch (error) {
      setGuestError(
        error instanceof Error ? error.message : "Unable to add this guest.",
      );
    } finally {
      setAdding(false);
    }
  }
  async function searchRegisteredCustomers(silent = false) {
    if (guestName.trim().length < 2) {
      if (!silent) setGuestError("Enter at least 2 characters to search.");
      return;
    }
    setSearchingCustomers(true);
    setGuestError("");
    setSelectedCustomer(undefined);
    try {
      const results = await communityApi.searchUsers(guestName.trim());
      setGuestResults(results);
      if (!results.length && !silent)
        setGuestError("No registered customer found.");
    } catch {
      setGuestError("Unable to search registered customers.");
    } finally {
      setSearchingCustomers(false);
    }
  }
  async function remind(guestId?: number) {
    await communityApi.scheduleInvitationReminder(id, {
      guestId,
      channel: "IN_APP",
      scheduledAtUtc: new Date(Date.now() + 60000).toISOString(),
    });
    setMessage(
      guestId
        ? "Guest reminder scheduled."
        : "Reminder scheduled for all guests.",
    );
  }
  const accepted = guests.filter(
      (guest) => guest.rsvpStatus === "ACCEPTED",
    ).length,
    declined = guests.filter((guest) => guest.rsvpStatus === "DECLINED").length,
    pending = guests.length - accepted - declined,
    attending = guests.reduce(
      (sum, guest) => sum + Number(guest.attendingCount || 0),
      0,
    );
  const existingGuest = selectedCustomer
    ? guests.find(
        (guest) =>
          String(guest.name || "")
            .trim()
            .toLowerCase() ===
          selectedCustomer.displayName.trim().toLowerCase(),
      )
    : undefined;
  return (
    <>
      <UserHomeHeader hideAddAction />
      <main className="community-portal invitation-manage">
        <header>
          <div>
            <span>Invitation operations</span>
            <h1>{invitation?.title || "Invitation"}</h1>
            <p>
              {invitation?.invitationType?.replace(/_/g, " ")} ·{" "}
              {invitation?.status} · {invitation?.visibility}
            </p>
          </div>
          <Link to="/community/invitations">← Back to invitations</Link>
        </header>
        {busy ? (
          <div className="community-state">Loading invitation…</div>
        ) : (
          <section className="invitation-manage-workspace">
            <div className="invitation-manage-stats">
              <Stat
                icon="groups"
                value={guests.length}
                label="Invited guests"
              />
              <Stat
                icon="how_to_reg"
                value={accepted}
                label="Accepted"
                tone="green"
              />
              <Stat
                icon="schedule"
                value={pending}
                label="Awaiting RSVP"
                tone="amber"
              />
              <Stat
                icon="event_seat"
                value={attending}
                label="Attending"
                tone="purple"
              />
            </div>
            <section className="invitation-functions-panel">
              <header>
                <div>
                  <span className="material-icons">event</span>
                  <div>
                    <h2>Event schedule</h2>
                    <p>
                      {invitation?.functions.length || 0} function
                      {invitation?.functions.length === 1 ? "" : "s"} planned
                    </p>
                  </div>
                </div>
              </header>
              <div className="invitation-timeline">
                {invitation?.functions.map((item, index) => (
                  <article key={item.id}>
                    <div className="invitation-date-box">
                      <b>
                        {new Date(item.startAtUtc).toLocaleDateString(
                          undefined,
                          { day: "2-digit" },
                        )}
                      </b>
                      <span>
                        {new Date(item.startAtUtc).toLocaleDateString(
                          undefined,
                          { month: "short" },
                        )}
                      </span>
                    </div>
                    <div>
                      <small>FUNCTION {index + 1}</small>
                      <h3>{item.name}</h3>
                      <p>
                        <span className="material-icons">schedule</span>
                        {new Date(item.startAtUtc).toLocaleString()}
                      </p>
                      <p>
                        <span className="material-icons">location_on</span>
                        {item.venueName || item.address || "Venue pending"}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </section>
            <section className="invitation-guests-panel">
              <div className="invitation-panel-heading">
                <div>
                  <h2>Guest list</h2>
                  <p>Add invitees, track RSVPs and schedule reminders.</p>
                </div>
                <div>
                  <button
                    className="invitation-add-guest"
                    onClick={() => {
                      setGuestError("");
                      setGuestName("");
                      setGuestResults([]);
                      setSelectedCustomer(undefined);
                      setShowGuestModal(true);
                    }}
                  >
                    <span className="material-icons">person_add</span>Add guest
                  </button>
                  <button onClick={() => remind()}>
                    <span className="material-icons">notifications_active</span>
                    Remind all
                  </button>
                </div>
              </div>
              {guestToken && (
                <div className="invitation-token">
                  <span className="material-icons">key</span>
                  <div>
                    <strong>Personal guest link created</strong>
                    <p>Send this link to the guest. It opens the invitation and lets them RSVP. It is shown only once.</p>
                    <code>{guestLink}</code>
                    <button
                      type="button"
                      onClick={async () => {
                        setMessage((await copyText(guestLink)) ? "Guest link copied." : "Copy the link above and send it to the guest.");
                      }}
                    >
                      Copy link
                    </button>
                  </div>
                </div>
              )}
              {message && <p className="invitation-success">✓ {message}</p>}
              <div className="invitation-guest-grid">
                {guests.map((guest, index) => {
                  const status = String(guest.rsvpStatus || "PENDING");
                  return (
                    <article key={String(guest.id ?? index)}>
                      <div className="invitation-guest-avatar">
                        {String(guest.name || "G").charAt(0)}
                      </div>
                      <div className="invitation-guest-info">
                        <div>
                          <h3>{String(guest.name)}</h3>
                          <span className={`rsvp-${status.toLowerCase()}`}>
                            {status}
                          </span>
                        </div>
                        <p>
                          {String(
                            guest.householdName ||
                              guest.email ||
                              "Individual guest",
                          )}
                        </p>
                        <small>
                          {Number(guest.attendingCount || 0)} attending ·{" "}
                          {Number(guest.allowedPlusOnes || 0)} plus ones allowed
                        </small>
                      </div>
                      <button
                        onClick={() => remind(Number(guest.id))}
                        title="Schedule reminder"
                      >
                        <span className="material-icons">notifications</span>
                      </button>
                    </article>
                  );
                })}
                {!guests.length && (
                  <div className="invitation-empty">
                    <span className="material-icons">person_add</span>
                    <h3>No guests added yet</h3>
                    <p>Use the form above to build your guest list.</p>
                  </div>
                )}
              </div>
            </section>
            {showGuestModal && (
              <div
                className="community-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="add-guest-title"
                onMouseDown={(event) => {
                  if (event.target === event.currentTarget)
                    setShowGuestModal(false);
                }}
              >
                <div className="community-modal-card invitation-guest-modal">
                  <header>
                    <div>
                      <span className="material-icons">person_add</span>
                      <div>
                        <small>INVITATION GUEST</small>
                        <h2 id="add-guest-title">Add a guest</h2>
                      </div>
                    </div>
                    <button
                      aria-label="Close"
                      onClick={() => setShowGuestModal(false)}
                    >
                      ×
                    </button>
                  </header>
                  <p>
                    Enter a name first. We’ll immediately check whether the
                    guest is already listed.
                  </p>
                  <form className="invitation-guest-form" onSubmit={addGuest}>
                    <label>Find registered customer</label>
                    <div className="invitation-customer-search">
                      <input
                        required
                        autoFocus
                        name="registered-customer-search"
                        autoComplete="new-password"
                        value={guestName}
                        onChange={(event) => {
                          setGuestName(event.target.value);
                          setGuestResults([]);
                          setSelectedCustomer(undefined);
                          setGuestError("");
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault();
                            void searchRegisteredCustomers();
                          }
                        }}
                        placeholder="Name, email, phone or Community ID"
                      />
                      <button
                        type="button"
                        onClick={() => void searchRegisteredCustomers()}
                        disabled={searchingCustomers}
                      >
                        {searchingCustomers ? "Searching…" : "Search"}
                      </button>
                    </div>
                    {guestResults.length > 0 && (
                      <div className="invitation-customer-results">
                        {guestResults.map((customer) => (
                          <button
                            type="button"
                            key={customer.id}
                            className={
                              selectedCustomer?.id === customer.id
                                ? "selected"
                                : ""
                            }
                            onClick={() => {
                              setSelectedCustomer(customer);
                              setGuestName(customer.displayName);
                              setGuestError("");
                            }}
                          >
                            <span className="invitation-customer-avatar">
                              {customer.displayName.charAt(0)}
                            </span>
                            <span>
                              <strong>{customer.displayName}{customer.isCurrentUser ? " (You)" : ""}</strong>
                              <small>
                                {customer.email ||
                                  customer.phone ||
                                  "Registered customer"}
                              </small>
                            </span>
                            {customer.isVerified && (
                              <span className="material-icons">verified_user</span>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                    {selectedCustomer && (
                      <div className="invitation-selected-customer">
                        <span className="material-icons">check_circle</span>
                        <div>
                          <strong>{selectedCustomer.displayName}</strong>
                          <small>Registered customer selected</small>
                        </div>
                      </div>
                    )}
                    {existingGuest && (
                      <div className="invitation-duplicate">
                        <span className="material-icons">warning</span>
                        <div>
                          <strong>Guest already exists</strong>
                          <p>
                            {String(existingGuest.name)} ·{" "}
                            {String(existingGuest.rsvpStatus || "PENDING")}
                          </p>
                        </div>
                      </div>
                    )}
                    <label>
                      Household
                      <input name="householdName" placeholder="Family name" />
                    </label>
                    <div className="invitation-count-fields">
                      <label>
                        Household size
                        <input
                          name="householdSize"
                          type="number"
                          min="1"
                          defaultValue="1"
                        />
                      </label>
                      <label>
                        Plus ones
                        <input
                          name="plusOnes"
                          type="number"
                          min="0"
                          defaultValue="0"
                        />
                      </label>
                    </div>
                    {guestError && (
                      <p className="community-error">{guestError}</p>
                    )}
                    <div className="invitation-modal-actions">
                      <button
                        type="button"
                        onClick={() => setShowGuestModal(false)}
                      >
                        Cancel
                      </button>
                      <button
                        disabled={
                          adding || !!existingGuest || !selectedCustomer
                        }
                      >
                        <span className="material-icons">person_add</span>
                        {adding ? "Adding…" : "Add guest"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </section>
        )}
      </main>
      <HomeFooterSection />
    </>
  );
}
function Stat({
  icon,
  value,
  label,
  tone = "blue",
}: {
  icon: string;
  value: number;
  label: string;
  tone?: string;
}) {
  return (
    <article className={`tone-${tone}`}>
      <span className="material-icons">{icon}</span>
      <div>
        <strong>{value}</strong>
        <small>{label}</small>
      </div>
    </article>
  );
}
