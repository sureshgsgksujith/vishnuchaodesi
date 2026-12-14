import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useParams } from "react-router-dom";
import { communityApi } from "../api/communityApi";
import "./communityPortal.css";

type AccessResult = Record<string, unknown>;

/**
 * Public invitation page. Two link shapes open it:
 * - /community/invitations/:token          (shareable link; private invitations also need an access code)
 * - /community/invitations/guest/:guestToken (personal guest link; lets the guest RSVP)
 */
export default function PublicInvitationPage() {
  const { token = "", guestToken = "" } = useParams();
  const [data, setData] = useState<AccessResult>();
  const [loading, setLoading] = useState(true);
  const [needsCode, setNeedsCode] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  const open = useCallback(
    async (accessCode?: string) => {
      setError("");
      try {
        setData(
          await communityApi.accessInvitation({
            publicToken: token || undefined,
            guestToken: guestToken || undefined,
            accessCode: accessCode || undefined,
          }),
        );
        setNeedsCode(false);
      } catch {
        if (accessCode) setError("That access code is not correct.");
        else if (guestToken) setError("This guest link is not valid or the invitation is no longer available.");
        else setNeedsCode(true);
      } finally {
        setLoading(false);
      }
    },
    [token, guestToken],
  );

  useEffect(() => {
    void open();
  }, [open]);

  async function submitCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get("accessCode") || "").trim();
    if (!code) {
      setError("Enter the access code from your host.");
      return;
    }
    await open(code);
  }

  async function rsvp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSending(true);
    setError("");
    try {
      await communityApi.rsvpInvitation(Number(data?.id), {
        guestToken,
        status: form.get("status"),
        attendingCount: Number(form.get("attendingCount")),
        plusOnes: Number(form.get("plusOnes")),
      });
      setSent(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to send your RSVP.");
    } finally {
      setSending(false);
    }
  }

  const functions = Array.isArray(data?.functions)
    ? (data.functions as Record<string, unknown>[])
    : [];
  const guest = data?.guest as Record<string, unknown> | null | undefined;
  const cover = resolveMediaUrl(String(data?.coverImageUrl || ""));

  return (
    <main className="community-portal public-invitation">
      <header>
        <div>
          <span>ChaoDesi invitation</span>
          <h1>{String(data?.title || (loading ? "Opening invitation…" : "Open your invitation"))}</h1>
          {guest?.name ? <p>Dear {String(guest.name)},</p> : null}
        </div>
      </header>
      <section className="community-workspace">
        {loading ? <p className="community-state">Loading invitation…</p> : null}
        {!loading && !data && needsCode ? (
          <form className="community-form" onSubmit={submitCode}>
            <p>This invitation is private. Enter the access code from your host, or open the personal link your host sent you.</p>
            <input name="accessCode" type="password" placeholder="Access code" aria-label="Access code" autoComplete="off" />
            <button>Open invitation</button>
          </form>
        ) : null}
        {data ? (
          <>
            {cover ? <img className="public-invitation-cover" src={cover} alt="" /> : null}
            {data.message ? <p>{String(data.message)}</p> : null}
            {data.hostDetails ? <h3>{String(data.hostDetails)}</h3> : null}
            <div className="community-cards">
              {functions.map((item, index) => (
                <article key={String(item.id ?? index)}>
                  <h3>{String(item.name)}</h3>
                  <p>
                    {formatWhen(String(item.startAtUtc))}
                    {item.venueName ? ` · ${String(item.venueName)}` : ""}
                  </p>
                  {item.dressCode ? <p>Dress code: {String(item.dressCode)}</p> : null}
                  {item.mapUrl ? (
                    <a href={String(item.mapUrl)} target="_blank" rel="noreferrer">
                      Map
                    </a>
                  ) : null}
                </article>
              ))}
            </div>
            {guestToken && !sent ? (
              <form className="community-form" onSubmit={rsvp}>
                <h3>Your RSVP</h3>
                <label>
                  Will you attend?
                  <select name="status" defaultValue={String(guest?.rsvpStatus || "ACCEPTED") === "PENDING" ? "ACCEPTED" : String(guest?.rsvpStatus || "ACCEPTED")}>
                    <option value="ACCEPTED">Yes, I will attend</option>
                    <option value="MAYBE">Maybe</option>
                    <option value="DECLINED">No, I can't attend</option>
                  </select>
                </label>
                <label>
                  Number attending
                  <input name="attendingCount" type="number" min="0" max="100" defaultValue="1" />
                </label>
                <label>
                  Plus-ones
                  <input name="plusOnes" type="number" min="0" max={Number(guest?.allowedPlusOnes ?? 20)} defaultValue="0" />
                </label>
                <button disabled={sending}>{sending ? "Sending…" : "Send RSVP"}</button>
              </form>
            ) : null}
            {!guestToken ? (
              <p className="community-state">To RSVP, use the personal link your host sent you.</p>
            ) : null}
            {sent ? <p className="community-state">Thank you. Your RSVP was recorded.</p> : null}
          </>
        ) : null}
        {error ? <p className="community-error">{error}</p> : null}
      </section>
    </main>
  );
}

function formatWhen(value: string) {
  if (!value) return "";
  // Community times are stored in UTC; older responses omit the zone marker.
  const date = new Date(/[zZ]|[+-]\d\d:\d\d$/.test(value) ? value : `${value}Z`);
  return Number.isNaN(date.valueOf()) ? "" : date.toLocaleString();
}

function resolveMediaUrl(value: string) {
  if (!value || !value.startsWith("/uploads/")) return value;
  const apiBase = import.meta.env.VITE_API_BASE_URL || "https://api.chaodesi.com/api";
  return `${apiBase.replace(/\/api\/?$/i, "")}${value}`;
}
