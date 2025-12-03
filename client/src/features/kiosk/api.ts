import { API_BASE_URL } from "@/config";

export type Customer = { id: number; email: string; full_name?: string };

const BASE = API_BASE_URL;

export async function kioskFetchMenu() {
  const r = await fetch(`${BASE}/api/kiosk/menu`, { credentials: "include" });
  if (!r.ok) throw new Error("menu_fetch_failed");
  return r.json();
}

export async function kioskCreateOrder(body: unknown) {
  const r = await fetch(`${BASE}/api/kiosk/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error("order_failed");
  return r.json();
}

// --- Customer auth ---
export async function customerLogin(email: string, password: string) {
  const r = await fetch(`${BASE}/api/customer/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email, password }),
  });
  if (!r.ok) throw new Error("login_failed");
  return r.json() as Promise<{ customer: Customer }>;
}

export async function customerLogout() {
  await fetch(`${BASE}/api/customer/logout`, { method: "POST", credentials: "include" });
}

export async function getCustomerMe() {
  const r = await fetch(`${BASE}/api/customer/me`, { credentials: "include" });
  if (!r.ok) return null;
  return r.json() as Promise<{ customer: Customer }>;
}
