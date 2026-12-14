import { useEffect, useMemo, useRef, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import {
  getEventTicketApiErrorMessage,
  getMyEventTicketBookings,
  type EventTicketBooking,
} from "../api/eventTicketsApi";
import { getMyProfile, type UserProfileFormValues } from "../api/profileApi";
import { getMyPlanPayments, getMyPlanUsage, type PlanPayment, type PlanUsage } from "../../pricing/api/pricingApi";
import { formatCurrencyAmount } from "../../../shared/utils/currency";
import { getMyAllServicePostings, type AllServicePosting } from "../api/allServicePostingsApi";
import "../styles/invoice.css";

type InvoiceRecord = {
  id: string;
  type: "Plan" | "Event" | "Service";
  name: string;
  description: string;
  reference: string;
  paymentDate: string;
  amount: number;
  totalBeforeDiscount: number;
  discountAmount: number;
  couponCode?: string | null;
  currency?: string;
  status: string;
  provider: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  eventDate?: string | null;
  eventTime?: string | null;
  lines: Array<{ label: string; quantity: number; amount: number }>;
};

const INVOICE_PAGE_SIZE = 6;

export default function InvoicePage() {
  const [profile, setProfile] = useState<UserProfileFormValues | null>(null);
  const [planUsage, setPlanUsage] = useState<PlanUsage | null>(null);
  const [eventBookings, setEventBookings] = useState<EventTicketBooking[]>([]);
  const [servicePayments, setServicePayments] = useState<AllServicePosting[]>([]);
  const [planPayments, setPlanPayments] = useState<PlanPayment[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [viewedInvoice, setViewedInvoice] = useState<InvoiceRecord | null>(null);

  useEffect(() => {
    let isActive = true;

    setIsLoading(true);
    setErrorMessage("");

    Promise.allSettled([
      getMyProfile(),
      getMyPlanUsage(),
      getMyEventTicketBookings(),
      getMyAllServicePostings(),
      getMyPlanPayments(),
    ])
      .then(([profileResult, planResult, bookingsResult, serviceResult, planPaymentsResult]) => {
        if (!isActive) {
          return;
        }

        if (profileResult.status === "fulfilled") {
          setProfile(profileResult.value.profile);
        }

        if (planResult.status === "fulfilled") {
          setPlanUsage(planResult.value);
        }

        if (bookingsResult.status === "fulfilled") {
          setEventBookings(bookingsResult.value || []);
        } else {
          setErrorMessage(getEventTicketApiErrorMessage(bookingsResult.reason));
        }
        if (serviceResult.status === "fulfilled") setServicePayments(serviceResult.value || []);
        if (planPaymentsResult.status === "fulfilled") setPlanPayments(planPaymentsResult.value || []);
      })
      .finally(() => {
        if (isActive) {
          setIsLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    setPage(1);
  }, [search]);

  const invoices = useMemo(
    () => buildInvoices(profile, planUsage, eventBookings, servicePayments, planPayments),
    [eventBookings, planPayments, planUsage, profile, servicePayments],
  );
  const filteredInvoices = useMemo(
    () => filterInvoices(invoices, search),
    [invoices, search],
  );
  const totalPages = Math.max(1, Math.ceil(filteredInvoices.length / INVOICE_PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedInvoices = filteredInvoices.slice(
    (currentPage - 1) * INVOICE_PAGE_SIZE,
    currentPage * INVOICE_PAGE_SIZE,
  );
  const totalPaid = useMemo(
    () => invoices.reduce((sum, invoice) => sum + invoice.amount, 0),
    [invoices],
  );
  const latestInvoice = invoices[0];

  return (
    <DashboardLayout mainContentClassName="ud-no-rhs dashboard-invoice-main">
      <div className="ud-cen dashboard-invoice-page">
        <div className="log-bor">&nbsp;</div>
        <span className="udb-inst">Invoices</span>

        {isLoading ? <InvoiceLoadingOverlay /> : null}

        <section className="dashboard-invoice-hero">
          <div>
            <span>Payment Invoices</span>
            <h2>Invoice Center</h2>
            <p>
              View, print or save as PDF the invoices for your plan, event ticket
              and service payments.
            </p>
          </div>
          <button
            type="button"
            className="dashboard-invoice-primary"
            onClick={() => latestInvoice && setViewedInvoice(latestInvoice)}
            disabled={!latestInvoice}
          >
            View Latest
          </button>
        </section>

        <section className="dashboard-invoice-summary">
          <SummaryCard label="Invoices" value={String(invoices.length)} tone="blue" />
          <SummaryCard label="Total Paid" value={formatCurrencyAmount(totalPaid)} tone="green" />
          <SummaryCard label="Plan" value={planUsage?.plan?.name || "-"} tone="orange" />
          <SummaryCard label="Latest" value={formatDate(latestInvoice?.paymentDate)} tone="violet" />
        </section>

        <section className="dashboard-invoice-panel">
          <div className="dashboard-invoice-head">
            <div>
              <h3>Payment Invoices</h3>
              <p>{filteredInvoices.length} invoices found</p>
            </div>
            <label className="dashboard-invoice-search">
              <span className="material-icons" aria-hidden="true">search</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search invoices..."
              />
            </label>
          </div>

          {errorMessage ? <div className="alert alert-danger">{errorMessage}</div> : null}

          <div className="table-responsive dashboard-invoice-table-wrap">
            <table className="responsive-table bordered dashboard-invoice-table">
              <thead>
                <tr>
                  <th>No</th>
                  <th>Invoice</th>
                  <th>Reference</th>
                  <th>Payment Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Download</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="dashboard-invoice-empty">Loading invoices...</td>
                  </tr>
                ) : pagedInvoices.length > 0 ? (
                  pagedInvoices.map((invoice, index) => (
                    <tr key={invoice.id}>
                      <td>{(currentPage - 1) * INVOICE_PAGE_SIZE + index + 1}</td>
                      <td>
                        <div className="dashboard-invoice-name">
                          <strong>{invoice.name}</strong>
                          <span>{invoice.description}</span>
                          <em>{invoice.type} invoice</em>
                        </div>
                      </td>
                      <td>
                        <span className="dashboard-invoice-ref">{invoice.reference}</span>
                      </td>
                      <td>{formatDate(invoice.paymentDate)}</td>
                      <td>
                        <b>{formatCurrencyAmount(invoice.amount, invoice.currency)}</b>
                        <span>{invoice.provider}</span>
                      </td>
                      <td>
                        <span className={`dashboard-invoice-status ${isPaidStatus(invoice.status) ? "is-paid" : "is-pending"}`}>
                          {invoice.status}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="dashboard-invoice-download"
                          onClick={() => setViewedInvoice(invoice)}
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="dashboard-invoice-empty">No invoices found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <InvoicePagination
            page={currentPage}
            totalCount={filteredInvoices.length}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </section>
      </div>
      {viewedInvoice ? (
        <InvoiceViewer
          invoice={viewedInvoice}
          profile={profile}
          onClose={() => setViewedInvoice(null)}
        />
      ) : null}
    </DashboardLayout>
  );
}

function SummaryCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "blue" | "green" | "orange" | "violet";
}) {
  return (
    <article className={`dashboard-invoice-summary-card is-${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function InvoicePagination({
  page,
  totalCount,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalCount: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  const goToPage = (nextPage: number) =>
    onPageChange(Math.min(Math.max(nextPage, 1), totalPages));

  return (
    <div className="dashboard-invoice-pagination">
      <span>{totalCount} invoices</span>
      <div>
        <button type="button" disabled={page <= 1} onClick={() => goToPage(page - 1)}>
          Previous
        </button>
        <strong>{page} / {totalPages}</strong>
        <button type="button" disabled={page >= totalPages} onClick={() => goToPage(page + 1)}>
          Next
        </button>
      </div>
    </div>
  );
}

function InvoiceLoadingOverlay() {
  return (
    <div className="dashboard-invoice-loader" role="status" aria-live="polite">
      <div className="dashboard-invoice-loader-card">
        <span className="dashboard-invoice-loader-spinner" aria-hidden="true"></span>
        <strong>Loading invoices</strong>
        <p>Getting your plan and payment invoice data.</p>
      </div>
    </div>
  );
}

function buildInvoices(
  profile: UserProfileFormValues | null,
  planUsage: PlanUsage | null,
  bookings: EventTicketBooking[],
  servicePayments: AllServicePosting[],
  planPayments: PlanPayment[],
): InvoiceRecord[] {
  const plan = planUsage?.plan;
  const records: InvoiceRecord[] = [];
  const fullName = getProfileName(profile);

  if (plan && !planPayments.length) {
    records.push({
      id: `plan-${plan.code}`,
      type: "Plan",
      name: `${plan.name} Plan`,
      description: "Customer dashboard subscription",
      reference: `PLAN-${plan.code.toUpperCase()}`,
      paymentDate: profile?.createdAt || new Date().toISOString(),
      amount: plan.price || 0,
      totalBeforeDiscount: plan.price || 0,
      discountAmount: 0,
      currency: plan.currency,
      status: planUsage?.isPlanExpired ? "Expired" : "Active",
      provider: "Plan payment",
      buyerName: fullName,
      buyerEmail: profile?.email || "",
      buyerPhone: profile?.mobileNumber || "",
      lines: [
        {
          label: `${plan.name} plan`,
          quantity: 1,
          amount: plan.price || 0,
        },
      ],
    });
  }


  planPayments.forEach((payment) => records.push({
    id: `plan-payment-${payment.id}`,
    type: "Plan",
    name: `${payment.planName} Plan`,
    description: "Yellow Pages listing plan",
    reference: payment.paymentReference,
    paymentDate: payment.paidAt || payment.createdAt,
    amount: payment.totalAmount,
    totalBeforeDiscount: payment.subtotalAmount,
    discountAmount: payment.discountAmount,
    couponCode: payment.couponCode,
    currency: payment.currency,
    status: payment.paymentStatus,
    provider: payment.paymentProvider,
    buyerName: fullName,
    buyerEmail: profile?.email || "",
    buyerPhone: profile?.mobileNumber || "",
    lines: [{ label: `${payment.planName} Yellow Pages plan`, quantity: 1, amount: payment.subtotalAmount }],
  }));

  bookings
    .filter((booking) => isPaidStatus(booking.paymentStatus))
    .forEach((booking) => {
      const eventDateText = formatEventDateTime(booking.eventDate, booking.eventTime);
      const locationText = booking.venue || booking.city || "Event ticket booking";
      records.push({
        id: `event-${booking.id}`,
        type: "Event",
        name: booking.eventTitle,
        description: [eventDateText, locationText].filter(Boolean).join(" | "),
        reference: booking.bookingReference,
        paymentDate: booking.paidAt || booking.createdAt,
        amount: booking.totalAmount,
        totalBeforeDiscount: booking.subtotalAmount + booking.feeAmount + booking.taxAmount,
        discountAmount: booking.discountAmount || 0,
        couponCode: booking.couponCode,
        currency: booking.currency,
        status: booking.paymentStatus,
        provider: booking.paymentProvider,
        buyerName: booking.buyerName || fullName,
        buyerEmail: booking.buyerEmail || profile?.email || "",
        buyerPhone: booking.buyerPhone || profile?.mobileNumber || "",
        eventDate: booking.eventDate,
        eventTime: booking.eventTime,
        lines: booking.items.length
          ? booking.items.map((item) => ({
              label: item.name,
              quantity: item.quantity,
              amount: item.price * item.quantity,
            }))
          : [
              {
                label: "Event ticket",
                quantity: 1,
                amount: booking.totalAmount,
              },
            ],
      });
    });

  servicePayments.filter((payment) => isPaidStatus(payment.paymentStatus || "")).forEach((payment) => {
    records.push({
      id: `service-${payment.id}`,
      type: "Service",
      name: payment.businessName,
      description: `${payment.packageCode} Local Service posting`,
      reference: payment.paymentReference || `SERVICE-${payment.id}`,
      paymentDate: payment.paidAt || payment.createdAt,
      amount: payment.totalAmount,
      totalBeforeDiscount: payment.subtotalAmount,
      discountAmount: payment.discountAmount || 0,
      couponCode: payment.couponCode,
      currency: payment.currency,
      status: payment.paymentStatus,
      provider: payment.paymentProvider || "Demo",
      buyerName: payment.contactName || fullName,
      buyerEmail: payment.email || profile?.email || "",
      buyerPhone: `${payment.phoneCountryCode || ""} ${payment.phoneNumber || ""}`.trim(),
      lines: [{ label: `${payment.packageCode} service plan`, quantity: 1, amount: payment.subtotalAmount }],
    });
  });

  return records.sort(
    (first, second) => getDateTime(second.paymentDate) - getDateTime(first.paymentDate),
  );
}

function filterInvoices(invoices: InvoiceRecord[], search: string) {
  const query = search.trim().toLowerCase();

  if (!query) {
    return invoices;
  }

  return invoices.filter((invoice) =>
    [
      invoice.name,
      invoice.description,
      invoice.reference,
      invoice.type,
      invoice.status,
      invoice.provider,
      invoice.buyerName,
      invoice.buyerEmail,
      invoice.buyerPhone,
      invoice.eventDate,
      invoice.eventTime,
      formatEventDateTime(invoice.eventDate, invoice.eventTime),
      formatDate(invoice.paymentDate),
      formatCurrencyAmount(invoice.amount, invoice.currency),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(query),
  );
}

/**
 * Shows the invoice inside the site instead of downloading a file: blob
 * downloads do nothing in the mobile app's WebView. "Print / Save as PDF" opens
 * the browser's print dialog for just the invoice.
 */
function InvoiceViewer({
  invoice,
  profile,
  onClose,
}: {
  invoice: InvoiceRecord;
  profile: UserProfileFormValues | null;
  onClose: () => void;
}) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const html = useMemo(() => buildInvoiceHtml(invoice, profile), [invoice, profile]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    document.body.classList.add("invoice-viewer-open");
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.classList.remove("invoice-viewer-open");
    };
  }, [onClose]);

  const print = () => {
    const frameWindow = frameRef.current?.contentWindow;
    if (!frameWindow) return;
    frameWindow.focus();
    frameWindow.print();
  };

  return (
    <div className="dashboard-invoice-viewer" role="dialog" aria-modal="true" aria-label={`${invoice.type} invoice ${invoice.reference}`}>
      <div className="dashboard-invoice-viewer-bar">
        <strong>{invoice.type} invoice</strong>
        <div>
          <button type="button" className="dashboard-invoice-primary" onClick={print}>
            Print / Save as PDF
          </button>
          <button type="button" className="dashboard-invoice-download" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
      <iframe ref={frameRef} title="Invoice" srcDoc={html} className="dashboard-invoice-viewer-frame" />
    </div>
  );
}

function buildInvoiceHtml(invoice: InvoiceRecord, profile: UserProfileFormValues | null) {
  const eventMeta = invoice.type === "Event"
    ? `
        <div class="box">
          <div class="label">Event Date</div>
          <div class="value">${escapeHtml(formatEventDate(invoice.eventDate))}</div>
          <div class="muted">${escapeHtml(invoice.eventTime || "")}</div>
        </div>
      `
    : "";
  const lines = invoice.lines
    .map(
      (line) => `
        <tr>
          <td>${escapeHtml(line.label)}</td>
          <td>${line.quantity}</td>
          <td>${escapeHtml(formatCurrencyAmount(line.amount, invoice.currency))}</td>
        </tr>
      `,
    )
    .join("");

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(invoice.reference)} Invoice</title>
  <style>
    body { margin: 0; background: #eef5fb; color: #101b32; font-family: Arial, sans-serif; }
    .invoice { max-width: 820px; margin: 32px auto; background: #fff; border: 1px solid #d9e6f6; border-radius: 8px; overflow: hidden; }
    .header { padding: 28px 32px; background: linear-gradient(135deg, #e8f2ff 0%, #ffffff 52%, #fff0df 100%); border-bottom: 1px solid #d9e6f6; }
    .brand { color: #f59e0b; font-size: 28px; font-weight: 900; }
    h1 { margin: 18px 0 6px; font-size: 28px; }
    .muted { color: #607089; font-size: 13px; }
    .section { padding: 24px 32px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
    .box { border: 1px solid #e2ebf6; border-radius: 8px; padding: 14px; }
    .label { color: #64748b; font-size: 11px; font-weight: 900; text-transform: uppercase; }
    .value { margin-top: 5px; font-size: 15px; font-weight: 800; }
    table { width: 100%; border-collapse: collapse; margin-top: 22px; }
    th, td { border-bottom: 1px solid #e2ebf6; padding: 12px; text-align: left; font-size: 13px; }
    th { background: #f7fbff; color: #334155; text-transform: uppercase; font-size: 11px; }
    .total { text-align: right; padding-top: 18px; font-size: 24px; font-weight: 900; }
    .footer { color: #607089; font-size: 12px; padding: 18px 32px 28px; }
    @media (max-width: 600px) {
      .invoice { margin: 0; border: 0; border-radius: 0; }
      .header, .section, .footer { padding-left: 16px; padding-right: 16px; }
      .grid { grid-template-columns: 1fr; }
      .total { font-size: 20px; }
    }
    @media print {
      body { background: #fff; }
      .invoice { margin: 0; border: 0; }
    }
  </style>
</head>
<body>
  <main class="invoice">
    <div class="header">
      <div class="brand">Chao Desi</div>
      <h1>${escapeHtml(invoice.type)} Invoice</h1>
      <div class="muted">Reference: ${escapeHtml(invoice.reference)}</div>
    </div>
    <section class="section">
      <div class="grid">
        <div class="box">
          <div class="label">Bill To</div>
          <div class="value">${escapeHtml(invoice.buyerName || getProfileName(profile))}</div>
          <div class="muted">${escapeHtml(invoice.buyerEmail || profile?.email || "")}</div>
          <div class="muted">${escapeHtml(invoice.buyerPhone || profile?.mobileNumber || "")}</div>
        </div>
        <div class="box">
          <div class="label">Payment</div>
          <div class="value">${escapeHtml(formatDate(invoice.paymentDate))}</div>
          <div class="muted">${escapeHtml(invoice.status)} via ${escapeHtml(invoice.provider)}</div>
        </div>
        ${eventMeta}
      </div>
      <table>
        <thead>
          <tr><th>Item</th><th>Qty</th><th>Amount</th></tr>
        </thead>
        <tbody>${lines}</tbody>
      </table>
      <div class="total" style="font-size:16px">Total Amount: ${escapeHtml(formatCurrencyAmount(invoice.totalBeforeDiscount, invoice.currency))}</div>
      <div class="total" style="font-size:16px;color:#15803d">Discount Amount${invoice.couponCode ? ` (${escapeHtml(invoice.couponCode)})` : ""}: -${escapeHtml(formatCurrencyAmount(invoice.discountAmount, invoice.currency))}</div>
      <div class="total">Pay Amount: ${escapeHtml(formatCurrencyAmount(invoice.amount, invoice.currency))}</div>
    </section>
    <div class="footer">Generated from the Chao Desi customer dashboard.</div>
  </main>
</body>
</html>`;
}

function getProfileName(profile: UserProfileFormValues | null) {
  return (
    profile?.fullName ||
    localStorage.getItem("fullName") ||
    localStorage.getItem("customer_name") ||
    "Customer"
  );
}

function isPaidStatus(status: string) {
  const normalized = status.trim().toLowerCase();
  return ["paid", "active", "completed", "success", "succeeded"].includes(normalized);
}

function getDateTime(value?: string | null) {
  if (!value) {
    return 0;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 0 : date.getTime();
}

function formatDate(value?: string | null) {
  if (!value) {
    return "-";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatEventDate(value?: string | null) {
  if (!value) {
    return "-";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatEventDateTime(date?: string | null, time?: string | null) {
  const dateText = formatEventDate(date);
  const parts = [dateText === "-" ? "" : dateText, time || ""].filter(Boolean);

  return parts.length ? `Event date: ${parts.join(" ")}` : "";
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
