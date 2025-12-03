export const formatHour = (hour: number): string => {
  if (hour === 0) return "12:00 AM";
  if (hour < 12) return `${hour}:00 AM`;
  if (hour === 12) return "12:00 PM";
  return `${hour - 12}:00 PM`;
};

export const getTodayString = () => new Date().toISOString().split("T")[0];

export const formatDate = (date: Date) => {
  return date.toISOString().split("T")[0];
};
