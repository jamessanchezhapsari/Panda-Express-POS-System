// API Configuration
export const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:8080";

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: `${API_BASE_URL}/api/auth/login`,
    LOGOUT: `${API_BASE_URL}/api/auth/logout`,
    ME: `${API_BASE_URL}/api/auth/me`,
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
  },
  MENU_ITEMS: {
    ALL: `${API_BASE_URL}/api/menu-items`,
    BY_ID: (id: string | number) => `${API_BASE_URL}/api/menu-items/${id}`,
    CREATE: `${API_BASE_URL}/api/menu-items`,
    UPDATE_PRICE: (id: string | number) =>
      `${API_BASE_URL}/api/menu-items/${id}/price`,
    DELETE: (id: string | number) => `${API_BASE_URL}/api/menu-items/${id}`,
    UPDATE_INGREDIENTS: (id: string | number) =>
      `${API_BASE_URL}/api/menu-items/${id}/ingredients`,
  },
  INVENTORY: {
    ALL: `${API_BASE_URL}/api/inventory`,
    BY_ID: (id: string | number) => `${API_BASE_URL}/api/inventory/${id}`,
    CREATE: `${API_BASE_URL}/api/inventory`,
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
    UPDATE_EMPLOYEE_ROLE: (id: string | number) =>
      `${API_BASE_URL}/api/manager/employee/${id}/role`,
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
} as const;
