import { TZ } from "./config";

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

export function rupiah(n: number) {
  return "Rp" + n.toLocaleString("id-ID");
}

export function jam(iso: string) {
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TZ,
  }).format(new Date(iso));
}

export function tanggalJam(iso: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TZ,
  }).format(new Date(iso));
}

export function queueLabel(n: number) {
  return "#" + String(n).padStart(3, "0");
}

/** Awal hari ini dalam WIB (UTC+7, tanpa DST), sebagai ISO string UTC. */
export function startOfDayWIB(daysAgo = 0) {
  const wib = new Date(Date.now() + WIB_OFFSET_MS);
  wib.setUTCHours(0, 0, 0, 0);
  return new Date(wib.getTime() - WIB_OFFSET_MS - daysAgo * 86_400_000).toISOString();
}

/** Slot ambil per 15 menit, mulai dari sekarang + waktu siap. */
export function pickupSlots(leadMinutes: number, count = 12) {
  const step = 15 * 60 * 1000;
  const first = Math.ceil((Date.now() + leadMinutes * 60 * 1000) / step) * step;
  return Array.from({ length: count }, (_, i) => new Date(first + i * step).toISOString());
}

export function minutesBetween(fromIso: string, toIso: string) {
  return Math.max(0, Math.round((new Date(toIso).getTime() - new Date(fromIso).getTime()) / 60000));
}
