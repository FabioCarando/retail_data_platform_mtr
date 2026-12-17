const formatter = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" });

export function italianDate(value: string | Date = new Date()) {
  // A date or timestamp without offset already represents local calendar time.
  if (typeof value === "string" && !/(Z|[+-]\d{2}:?\d{2})$/i.test(value)) {
    return value.slice(0, 10);
  }
  return formatter.format(new Date(value));
}

export function monthStart(offset: number) {
  const [year, month] = italianDate().split("-").map(Number);
  const day = new Date(Date.UTC(year, month - 1 + offset, 1));
  return romeTimestamp(day.toISOString().slice(0, 10), "00");
}

// Determine the offset at the requested hour, including DST transition days.
export function romeTimestamp(day: string, hour = "12") {
  const local = day + "T" + hour + ":00:00";
  const probe = new Date(Date.parse(local + "Z") - 3600000);
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Europe/Rome", timeZoneName: "longOffset",
  }).formatToParts(probe);
  return local + parts.find(part => part.type === "timeZoneName")!.value.slice(3);
}
