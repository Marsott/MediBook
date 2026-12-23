const dayFormat = new Intl.DateTimeFormat("el-GR", {
  dateStyle: "full",
  timeZone: "Europe/Athens",
});

const calendarDayFormat = new Intl.DateTimeFormat("el-GR", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "Europe/Athens",
});

const timeFormat = new Intl.DateTimeFormat("el-GR", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Athens",
});

export function formatAppointmentDay(date) {
  return dayFormat.format(new Date(date));
}

export function formatAppointmentCalendarDay(date) {
  return calendarDayFormat.format(new Date(date));
}

export function formatAppointmentTime(date) {
  return timeFormat.format(new Date(date));
}
