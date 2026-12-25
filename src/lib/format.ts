import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Teach the merger our font sizes, or it mistakes them for text colours.
const twMerge = extendTailwindMerge({ extend: { classGroups: { "font-size": [{ text: ["greeting", "title", "key", "section", "body", "small"] }] } } });

export const cn = (...v: ClassValue[]) => twMerge(clsx(v));

const inrFmt = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
export const num = (n: number) => inrFmt.format(Math.round(n));
export const inr = (n: number) => `${n < 0 ? "-" : ""}₹${num(Math.abs(n))}`;

/** The demo clock. The app never reads the real date. */
export const TODAY = "2026-12-22";
export const BANK_UP_TO = "2026-12-21";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const day = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
export const weekday = (iso: string) => DAYS[new Date(`${iso}T00:00:00Z`).getUTCDay()];
export const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
export const daysBetween = (a: string, b: string) =>
  Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const list = (xs: string[]) =>
  xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
export const parseAmount = (s: string) => Number(s.replace(/[^\d]/g, "")) || 0;
