/**
 * Formats an hour (0-23) into a 12-hour label.
 * @param {number} hour - Hour of day in 0-23 range.
 * @returns {string} Formatted hour label, e.g., "3:00 PM".
 */
export const formatHour = (hour: number): string => {
  if (hour === 0) return "12:00 AM";
  if (hour < 12) return `${hour}:00 AM`;
  if (hour === 12) return "12:00 PM";
  return `${hour - 12}:00 PM`;
};

/**
 * Returns today's date as YYYY-MM-DD.
 * @returns {string} ISO-like date string.
 */
export const getTodayString = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

/**
 * Formats a Date into YYYY-MM-DD.
 * @param {Date} date - Date to format.
 * @returns {string} ISO-like date string.
 */
export const formatDate = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};
