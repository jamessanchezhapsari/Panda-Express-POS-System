/**
 * @fileoverview Kiosk API client helpers for menu, orders, and customer auth.
 * @module features/kiosk/api
 */

import { API_BASE_URL } from "@/config";
import { authFetch } from "@/utils/authFetch";

/** Customer shape returned from kiosk auth endpoints. */
export type Customer = { id: number; email: string; full_name?: string };

const BASE = API_BASE_URL;

/**
 * Fetches kiosk menu items.
 * @returns {Promise<any>} Menu payload from the kiosk API.
 * @throws If the fetch fails.
 */
export async function kioskFetchMenu() {
  const r = await authFetch(`${BASE}/api/kiosk/menu`);
  if (!r.ok) throw new Error("menu_fetch_failed");
  return r.json();
}

/**
 * Creates a kiosk order.
 * @param {unknown} body - Order payload to submit.
 * @returns {Promise<any>} Created order response.
 * @throws If the order submission fails.
 */
export async function kioskCreateOrder(body: unknown) {
  const r = await authFetch(`${BASE}/api/kiosk/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error("order_failed");
  return r.json();
}

// --- Customer auth ---

/**
 * Logs in a customer with email/password.
 * @param {string} email - Customer email.
 * @param {string} password - Customer password.
 * @returns {Promise<{ customer: Customer }>} Authenticated customer data.
 * @throws If login fails.
 */
export async function customerLogin(email: string, password: string) {
  const r = await authFetch(`${BASE}/api/customer/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!r.ok) throw new Error("login_failed");
  return r.json() as Promise<{ customer: Customer }>;
}

/**
 * Logs out the current customer session.
 */
export async function customerLogout() {
  await authFetch(`${BASE}/api/customer/logout`, { method: "POST" });
}

/**
 * Retrieves the currently authenticated customer (if any).
 * @returns {Promise<{ customer: Customer } | null>} Customer data or null if unauthenticated.
 */
export async function getCustomerMe() {
  const r = await authFetch(`${BASE}/api/customer/me`);
  if (!r.ok) return null;
  return r.json() as Promise<{ customer: Customer }>;
}
