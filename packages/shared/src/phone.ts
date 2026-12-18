/** Uganda mobile numbers, as people type them: 0772 123456, +256 772 123456, 256772123456. */
export type Network = "mtn" | "airtel";

/** Returns the number as 2567XXXXXXXX, or null when it is not a Uganda mobile number. */
export function normalizeUgPhone(input: string): string | null {
  const digits = input.replace(/[\s()-]/g, "").replace(/^\+/, "");
  let local: string;
  if (/^2567\d{8}$/.test(digits)) local = digits.slice(3);
  else if (/^07\d{8}$/.test(digits)) local = digits.slice(1);
  else if (/^7\d{8}$/.test(digits)) local = digits;
  else return null;
  return `256${local}`;
}

// Prefixes after the leading 7: MTN 76, 77, 78, 79; Airtel 70, 74, 75.
const MTN = ["76", "77", "78", "79"];
const AIRTEL = ["70", "74", "75"];

/** Guesses the network from the prefix. Ported numbers exist, so the reader can always change it. */
export function detectNetwork(msisdn: string): Network | null {
  const prefix = msisdn.slice(3, 5);
  if (MTN.includes(prefix)) return "mtn";
  if (AIRTEL.includes(prefix)) return "airtel";
  return null;
}

/** "•••• 3456": enough to recognise on a receipt, not enough to misuse. */
export function phoneHint(msisdn: string): string {
  return `•••• ${msisdn.slice(-4)}`;
}
