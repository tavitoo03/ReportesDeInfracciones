import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, isValid, parse } from "date-fns";
import { es } from "date-fns/locale";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function parseSpanishDate(dateStr: string) {
  if (!dateStr) return null;
  // Try common formats
  const formats = ['dd/MM/yyyy', 'yyyy-MM-dd', 'MM/dd/yyyy', 'dd-MM-yyyy'];
  for (const fmt of formats) {
    const parsed = parse(dateStr, fmt, new Date());
    if (isValid(parsed)) return parsed;
  }
  const d = new Date(dateStr);
  return isValid(d) ? d : null;
}

export function safeFormatDate(date: any, formatStr: string = 'dd/MM/yyyy') {
  if (!date) return 'N/A';
  const d = typeof date === 'string' ? parseSpanishDate(date) : date;
  if (!d || !isValid(d)) return 'N/A';
  return format(d, formatStr, { locale: es });
}
