/**
 * @fileoverview API configuration and endpoint definitions.
 * Centralizes all API URLs and provides type-safe endpoint builders.
 * @module config
 */

/**
 * Base URL for all API requests.
 * Uses VITE_API_URL environment variable or defaults to localhost.
 * @constant {string}
 */
export const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:8080";

/**
 * API endpoint definitions organized by feature.
 * Provides static URLs and builder functions for dynamic routes.
 * @constant
 */
export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: `${API_BASE_URL}/api/auth/login`,
    LOGOUT: `${API_BASE_URL}/api/auth/logout`,
    ME: `${API_BASE_URL}/api/auth/me`,
    REFRESH: `${API_BASE_URL}/api/auth/refresh`,
  },
  MENU: {
    ALL: `${API_BASE_URL}/api/menu-items`,
    BY_ID: (id: string | number) => `${API_BASE_URL}/api/menu-items/${id}`,
  },
  COMBO: {
    TYPES: `${API_BASE_URL}/api/combo-types`,
  },
  ORDER: {
    CREATE: `${API_BASE_URL}/api/order`,
    BY_ID: (id: string | number) => `${API_BASE_URL}/api/order/${id}`,
    RECENT: (limit: number) => `${API_BASE_URL}/api/order/recent/${limit}`,
    UNFINISHED: `${API_BASE_URL}/api/order/unfinished`,
    STATUS: (id: string | number) => `${API_BASE_URL}/api/order/${id}/status`,
    DETAILS: (id: string | number) => `${API_BASE_URL}/api/order/${id}/details`,
    CANCEL: (id: string | number) => `${API_BASE_URL}/api/order/${id}/cancel`,
    REFUND: (id: string | number) => `${API_BASE_URL}/api/order/${id}/refund`,
    EDIT: (id: string | number) => `${API_BASE_URL}/api/order/${id}`,
    DELETE: (id: string | number) => `${API_BASE_URL}/api/order/${id}`,
    LASTCOMPLETED: `${API_BASE_URL}/api/order/lastcompleted`,
    SEARCH: (params: {
      order_id?: string;
      date_from?: string;
      date_to?: string;
      status?: string;
      limit?: number;
    }) => {
      const searchParams = new URLSearchParams();
      if (params.order_id) searchParams.append("order_id", params.order_id);
      if (params.date_from) searchParams.append("date_from", params.date_from);
      if (params.date_to) searchParams.append("date_to", params.date_to);
      if (params.status) searchParams.append("status", params.status);
      if (params.limit) searchParams.append("limit", params.limit.toString());
      return `${API_BASE_URL}/api/order/search?${searchParams.toString()}`;
    },
  },
  MENU_ITEMS: {
    ALL: `${API_BASE_URL}/api/menu-items`,
    BY_ID: (id: string | number) => `${API_BASE_URL}/api/menu-items/${id}`,
    CREATE: `${API_BASE_URL}/api/menu-items`,
    UPDATE: (id: string | number) => `${API_BASE_URL}/api/menu-items/${id}`,
    UPDATE_PRICE: (id: string | number) =>
      `${API_BASE_URL}/api/menu-items/${id}/price`,
    DELETE: (id: string | number) => `${API_BASE_URL}/api/menu-items/${id}`,
    INGREDIENTS: (id: string | number) =>
      `${API_BASE_URL}/api/menu-items/${id}/ingredients`,
    UPDATE_INGREDIENTS: (id: string | number) =>
      `${API_BASE_URL}/api/menu-items/${id}/ingredients`,
  },
  INVENTORY: {
    ALL: `${API_BASE_URL}/api/inventory`,
    BY_ID: (id: string | number) => `${API_BASE_URL}/api/inventory/${id}`,
    CREATE: `${API_BASE_URL}/api/inventory`,
    UPDATE: (id: string | number) => `${API_BASE_URL}/api/inventory/${id}`,
    UPDATE_QUANTITY: (id: string | number) =>
      `${API_BASE_URL}/api/inventory/${id}/quantity`,
    DELETE: (id: string | number) => `${API_BASE_URL}/api/inventory/${id}`,
    RESTOCK_HISTORY: (limit: number) =>
      `${API_BASE_URL}/api/inventory/restock-history/${limit}`,
  },
  MANAGER: {
    XREPORT: `${API_BASE_URL}/api/manager/xreport`,
    ZREPORT: `${API_BASE_URL}/api/manager/zreport`,
    PRODUCT_USE: (startTime: string, endTime: string) =>
      `${API_BASE_URL}/api/manager/productuse/${startTime}/${endTime}`,
    TOP_ITEMS: (startTime: string, endTime: string) =>
      `${API_BASE_URL}/api/manager/topitems/${startTime}/${endTime}`,
    CASH_TOTALS: `${API_BASE_URL}/api/manager/cashtotals`,
    INVENTORY: `${API_BASE_URL}/api/manager/inventory`,
    RESTOCK_HISTORY: `${API_BASE_URL}/api/manager/restockhistory`,
    RESTOCK_REPORT: `${API_BASE_URL}/api/manager/restockreport`,
    EMPLOYEES: `${API_BASE_URL}/api/manager/employees`,
    SALES_BY_DAY: (startDate: string, endDate: string) =>
      `${API_BASE_URL}/api/manager/sales/day/${startDate}/${endDate}`,
    SALES_BY_ITEM: (startTime: string, endTime: string) =>
      `${API_BASE_URL}/api/manager/sales/item/${startTime}/${endTime}`,
    UPDATE_INVENTORY_AVAILABILITY: (id: string | number) =>
      `${API_BASE_URL}/api/manager/inventory/${id}/availability`,
    UPDATE_MENU_AVAILABILITY: (id: string | number) =>
      `${API_BASE_URL}/api/manager/menu-item/${id}/availability`,
    INSERT_EMPLOYEE: `${API_BASE_URL}/api/manager/employee/insert`,
    GET_EMPLOYEE: (id: string | number) =>
      `${API_BASE_URL}/api/manager/employees/${id}`,
    UPDATE_EMPLOYEE: (id: string | number) =>
      `${API_BASE_URL}/api/manager/employee/${id}`,
    DELETE_EMPLOYEE: (id: string | number) =>
      `${API_BASE_URL}/api/manager/employee/${id}/delete`,
  },
  CUSTOMER: {
    LOGIN: `${API_BASE_URL}/api/customer/login`,
    LOGOUT: `${API_BASE_URL}/api/customer/logout`,
    ME: `${API_BASE_URL}/api/customer/me`,
    QR_CREATE_SESSION: `${API_BASE_URL}/api/customer/qr-login/session`,
    QR_SESSION_STATUS: (code: string) =>
      `${API_BASE_URL}/api/customer/qr-login/session/${code}/status`,
    QR_CLAIM: `${API_BASE_URL}/api/customer/qr-login/claim`,
  },
  KIOSK_MANAGEMENT: {
    ALL: `${API_BASE_URL}/api/kiosk-management`,
    BY_ID: (id: string | number) =>
      `${API_BASE_URL}/api/kiosk-management/${id}`,
    CREATE: `${API_BASE_URL}/api/kiosk-management`,
    UPDATE_STATUS: (id: string | number) =>
      `${API_BASE_URL}/api/kiosk-management/${id}/status`,
    UPDATE: (id: string | number) =>
      `${API_BASE_URL}/api/kiosk-management/${id}`,
    DELETE: (id: string | number) =>
      `${API_BASE_URL}/api/kiosk-management/${id}`,
    HEARTBEAT: (id: string | number) =>
      `${API_BASE_URL}/api/kiosk-management/${id}/heartbeat`,
    STATUS: (id: string | number) =>
      `${API_BASE_URL}/api/kiosk-management/${id}/status`,
  },
  KIOSK: {
    ACTIVE_KIOSKS: `${API_BASE_URL}/api/kiosk/active-kiosks`,
    LIMITED_TIME: `${API_BASE_URL}/api/kiosk/limited-time`,
  },
  KITCHEN: {
    ORDERS: `${API_BASE_URL}/api/kitchen/orders`,
    COMPLETE_ORDER: (id: string | number) =>
      `${API_BASE_URL}/api/kitchen/orders/${id}/complete`,
    VERIFY: `${API_BASE_URL}/api/kitchen/verify`,
  },
  KITCHEN_STATUS: {
    GET: `${API_BASE_URL}/api/kitchen-status`,
    UPDATE: `${API_BASE_URL}/api/kitchen-status/status`,
    HEARTBEAT: `${API_BASE_URL}/api/kitchen-status/heartbeat`,
  },
  SYSTEM_SETTINGS: {
    ALL: `${API_BASE_URL}/api/system-settings`,
    BY_KEY: (key: string) => `${API_BASE_URL}/api/system-settings/${key}`,
    UPDATE: `${API_BASE_URL}/api/system-settings`,
    GEOCODE_SEARCH: (query: string) =>
      `${API_BASE_URL}/api/system-settings/geocode/search?q=${encodeURIComponent(
        query
      )}`,
  },
  premiumSettings: `${API_BASE_URL}/api/premium-settings`,
} as const;
