import axios from "axios";
import { apiClient } from "../../../shared/api/client";

export type EventTicketItem = {
  name: string;
  quantity: number;
  price: number;
};

export type EventTicketBooking = {
  id: number;
  bookingReference: string;
  listingId: number;
  eventTitle: string;
  eventDate?: string | null;
  eventTime?: string | null;
  venue?: string | null;
  city?: string | null;
  buyerName?: string | null;
  buyerEmail: string;
  buyerPhone?: string | null;
  subtotalAmount: number;
  feeAmount: number;
  taxAmount: number;
  couponCode?: string | null;
  discountAmount: number;
  totalAmount: number;
  currency: string;
  paymentProvider: string;
  paymentStatus: string;
  bookingStatus: string;
  paidAt: string;
  createdAt: string;
  items: EventTicketItem[];
};

export async function getMyEventTicketBookings() {
  const response = await apiClient.get<EventTicketBooking[]>("/EventTickets/mine", {
    timeout: 10000,
  });

  return response.data;
}

export function getEventTicketApiErrorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;

    if (typeof message === "string" && message.trim()) {
      return message;
    }

    if (error.message) {
      return error.message;
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return "Unable to load event ticket bookings.";
}

export type EventTicketPaymentRequest = {
  listingId: number;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  venue: string;
  name: string;
  email: string;
  mobileNumber: string;
  subtotalAmount: number;
  feeAmount: number;
  taxAmount: number;
  totalAmount: number;
  couponCode: string | null;
  currency: string;
  paymentProvider: string;
  paymentToken?: string;
  items: EventTicketItem[];
};

export async function confirmEventTicketPayment(request: EventTicketPaymentRequest) {
  const response = await apiClient.post<{ bookingId: number; bookingReference: string; emailSent: boolean; message: string }>(
    "/EventTickets/payment-success",
    request,
  );
  return response.data;
}

export async function validateEventTicketCoupon(code: string, subtotal: number) {
  const response = await apiClient.get<{ code: string; discountAmount: number; discountText: string }>(
    `/EventTickets/coupons/${encodeURIComponent(code)}/validate`,
    { params: { subtotal } },
  );
  return response.data;
}
