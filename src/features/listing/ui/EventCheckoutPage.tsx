import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import UserHomeHeader from "../../home/ui/UserHomeHeader";
import HomeFooterSection from "../../home/ui/HomeFooterSection";
import PhoneNumberInput from "../../../shared/components/PhoneNumberInput";
import PaymentProcessingOverlay from "../../../shared/components/PaymentProcessingOverlay";
import { startRazorpayPayment } from "../../../shared/payments/razorpayCheckout";
import { getMyProfile } from "../../dashboard/api/profileApi";
import {
  confirmEventTicketPayment,
  getEventTicketApiErrorMessage,
  validateEventTicketCoupon,
} from "../../dashboard/api/eventTicketsApi";
import "./eventCheckout.css";

/** Written by EventDetailPage when the customer presses "Book now". */
export const EVENT_CART_KEY = "chaodesi_event_cart";

type EventCart = {
  event: {
    title: string;
    date?: string;
    time?: string;
    venue?: string;
    address?: string;
    organizer?: string;
    listingId: number;
  };
  items: { name: string; price: number; qty: number }[];
  rates?: { tx: number; tax: number; conv: number };
  currency?: string;
};

const defaultRates = { tx: 0.09, tax: 0.091, conv: 4 };

function readCart(): EventCart | null {
  try {
    const cart = JSON.parse(localStorage.getItem(EVENT_CART_KEY) || "null") as EventCart | null;
    if (!cart?.event?.listingId || !Array.isArray(cart.items)) return null;
    const items = cart.items.filter((item) => item && item.qty > 0 && item.price >= 0);
    return items.length ? { ...cart, items } : null;
  } catch {
    return null;
  }
}

const round = (value: number) => Math.round(value * 100) / 100;

export default function EventCheckoutPage() {
  const navigate = useNavigate();
  const [cart] = useState(readCart);
  const currency = (cart?.currency || "USD").toUpperCase();
  const money = (value: number) =>
    new Intl.NumberFormat(undefined, { style: "currency", currency }).format(value);

  const [name, setName] = useState(localStorage.getItem("fullName") || "");
  const [email, setEmail] = useState(localStorage.getItem("email") || "");
  const [phone, setPhone] = useState(localStorage.getItem("mobileNumber") || "");
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState<{ code: string; discount: number }>();
  const [couponMessage, setCouponMessage] = useState<{ text: string; ok: boolean }>();
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");
  const [booking, setBooking] = useState<{ reference: string; emailSent: boolean }>();

  useEffect(() => {
    let active = true;
    void getMyProfile()
      .then(({ profile }) => {
        if (!active || !profile) return;
        setName((value) => value || profile.fullName || "");
        setEmail((value) => value || profile.email || "");
        setPhone((value) => value || profile.mobileNumber || "");
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const amounts = useMemo(() => {
    const rates = cart?.rates || defaultRates;
    const subtotal = round((cart?.items || []).reduce((sum, item) => sum + item.price * item.qty, 0));
    const transactionFee = round(subtotal * rates.tx);
    const convenienceFee = subtotal > 0 ? round(rates.conv) : 0;
    const tax = round(subtotal * rates.tax);
    const beforeDiscount = round(subtotal + transactionFee + convenienceFee + tax);
    const discount = Math.min(coupon?.discount || 0, beforeDiscount);
    return { subtotal, transactionFee, convenienceFee, tax, beforeDiscount, discount, total: round(beforeDiscount - discount) };
  }, [cart, coupon]);

  async function applyCoupon() {
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setCouponMessage({ text: "Enter a coupon code.", ok: false });
      return;
    }
    setCheckingCoupon(true);
    setCouponMessage(undefined);
    try {
      const result = await validateEventTicketCoupon(code, amounts.subtotal);
      setCoupon({ code, discount: Number(result.discountAmount) || 0 });
      setCouponMessage({ text: `${code} applied.`, ok: true });
    } catch (reason) {
      setCoupon(undefined);
      setCouponMessage({ text: getEventTicketApiErrorMessage(reason), ok: false });
    } finally {
      setCheckingCoupon(false);
    }
  }

  async function pay(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!cart || paying) return;
    if (!name.trim()) return setError("Enter the attendee name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError("Enter a valid email address for the tickets.");
    if (phone.replace(/\D/g, "").length < 7) return setError("Enter a valid mobile number.");
    setError("");
    setPaying(true);
    try {
      const payment =
        amounts.total > 0
          ? await startRazorpayPayment({
              amount: amounts.total,
              currency,
              receipt: `EVT-${cart.event.listingId}-${Date.now()}`.slice(0, 40),
              description: `Tickets: ${cart.event.title}`.slice(0, 250),
              prefill: { name: name.trim(), email: email.trim(), contact: phone.trim() },
            })
          : undefined;
      const result = await confirmEventTicketPayment({
        listingId: Number(cart.event.listingId),
        eventTitle: cart.event.title,
        eventDate: cart.event.date || "",
        eventTime: cart.event.time || "",
        venue: cart.event.venue || cart.event.address || "",
        name: name.trim(),
        email: email.trim(),
        mobileNumber: phone.trim(),
        subtotalAmount: amounts.subtotal,
        feeAmount: round(amounts.transactionFee + amounts.convenienceFee),
        taxAmount: amounts.tax,
        totalAmount: amounts.total,
        couponCode: coupon?.code || null,
        currency,
        paymentProvider: "Razorpay",
        paymentToken: payment?.paymentToken,
        items: cart.items.map((item) => ({ name: item.name, quantity: item.qty, price: item.price })),
      });
      localStorage.removeItem(EVENT_CART_KEY);
      setBooking({ reference: String(result?.bookingReference || ""), emailSent: result?.emailSent !== false });
      toast.success("Your tickets are booked.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (reason) {
      setError(getEventTicketApiErrorMessage(reason));
    } finally {
      setPaying(false);
    }
  }

  return (
    <>
      <UserHomeHeader />
      <PaymentProcessingOverlay visible={paying} />
      <main className="event-checkout">
        <header className="event-checkout-head">
          <h1>{booking ? "Booking confirmed" : "Checkout"}</h1>
          {cart && !booking ? (
            <Link to={`/event-details?id=${encodeURIComponent(cart.event.listingId)}`}>← Back to event</Link>
          ) : null}
        </header>

        {!cart && !booking ? (
          <section className="event-checkout-card event-checkout-empty">
            <span className="material-icons" aria-hidden="true">confirmation_number</span>
            <h2>No tickets selected</h2>
            <p>Choose an event and select your tickets to check out.</p>
            <Link className="event-checkout-primary" to="/events">Browse events</Link>
          </section>
        ) : null}

        {booking ? (
          <section className="event-checkout-card event-checkout-empty">
            <span className="material-icons event-checkout-ok" aria-hidden="true">check_circle</span>
            <h2>Thank you, your tickets are booked</h2>
            {booking.reference ? <p>Booking reference: <b>{booking.reference}</b></p> : null}
            <p>{booking.emailSent ? `The tickets were sent to ${email}.` : "We could not email the tickets right now."} You can always find them under Payment &amp; plan.</p>
            <div className="event-checkout-actions">
              <button className="event-checkout-primary" type="button" onClick={() => navigate("/dashboard/payment")}>View my bookings</button>
              <Link to="/events">Browse more events</Link>
            </div>
          </section>
        ) : null}

        {cart && !booking ? (
          <div className="event-checkout-layout">
            <form className="event-checkout-card" onSubmit={pay} noValidate>
              <h2>Attendee details</h2>
              <label>
                Full name
                <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
              </label>
              <label>
                Email for tickets
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
              </label>
              <label>
                Mobile number
                <PhoneNumberInput value={phone} onChange={setPhone} required />
              </label>
              <h2>Coupon</h2>
              <div className="event-checkout-coupon">
                <input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Coupon code"
                  aria-label="Coupon code"
                  disabled={Boolean(coupon)}
                />
                {coupon ? (
                  <button type="button" onClick={() => { setCoupon(undefined); setCouponMessage(undefined); }}>Remove</button>
                ) : (
                  <button type="button" onClick={applyCoupon} disabled={checkingCoupon}>{checkingCoupon ? "Checking…" : "Apply"}</button>
                )}
              </div>
              {couponMessage ? (
                <p className={couponMessage.ok ? "event-checkout-success" : "event-checkout-error"} role="status">{couponMessage.text}</p>
              ) : null}
              {error ? <p className="event-checkout-error" role="alert">{error}</p> : null}
              <button className="event-checkout-primary event-checkout-pay" disabled={paying}>
                <span className="material-icons" aria-hidden="true">lock</span>
                {paying ? "Processing…" : amounts.total > 0 ? `Pay ${money(amounts.total)} securely` : "Confirm free tickets"}
              </button>
              <p className="event-checkout-note">Payments are processed securely by Razorpay.</p>
            </form>

            <aside className="event-checkout-card event-checkout-summary">
              <h2>{cart.event.title}</h2>
              <ul className="event-checkout-meta">
                {cart.event.date || cart.event.time ? (
                  <li><span className="material-icons" aria-hidden="true">event</span>{[cart.event.date, cart.event.time].filter(Boolean).join(" · ")}</li>
                ) : null}
                {cart.event.venue || cart.event.address ? (
                  <li><span className="material-icons" aria-hidden="true">place</span>{cart.event.venue || cart.event.address}</li>
                ) : null}
              </ul>
              <dl>
                {cart.items.map((item) => (
                  <div key={item.name}>
                    <dt>{item.name} <small>× {item.qty}</small></dt>
                    <dd>{money(item.price * item.qty)}</dd>
                  </div>
                ))}
                <div><dt>Subtotal</dt><dd>{money(amounts.subtotal)}</dd></div>
                <div><dt>Transaction fee</dt><dd>{money(amounts.transactionFee)}</dd></div>
                <div><dt>Convenience fee</dt><dd>{money(amounts.convenienceFee)}</dd></div>
                <div><dt>Tax</dt><dd>{money(amounts.tax)}</dd></div>
                {amounts.discount > 0 ? (
                  <div className="event-checkout-discount"><dt>Discount ({coupon?.code})</dt><dd>-{money(amounts.discount)}</dd></div>
                ) : null}
                <div className="event-checkout-total"><dt>Total</dt><dd>{money(amounts.total)}</dd></div>
              </dl>
            </aside>
          </div>
        ) : null}
      </main>
      <HomeFooterSection />
    </>
  );
}
