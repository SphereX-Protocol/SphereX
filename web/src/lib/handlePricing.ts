export const HANDLE_PRICING = {
  len3: 500,
  len4: 100,
  len5Plus: 10,
  periodDays: 365,
  graceDays: 30,
  assetSymbol: "MYRC" as const,
};

export const RESERVED_HANDLES = new Set([
  "teiza",
  "spherex",
  "sovra",
  "mydac",
  "myrc",
  "jpk",
  "bnm",
  "admin",
  "root",
  "support",
  "official",
  "treasury",
  "foundation",
]);

const HANDLE_RE = /^[a-z0-9](?:[a-z0-9-]{1,30}[a-z0-9])$/;

export function normalizeHandleInput(raw: string): string {
  return raw.trim().toLowerCase().replace(/\.teiza$/i, "");
}

export function isReservedHandle(raw: string): boolean {
  return RESERVED_HANDLES.has(normalizeHandleInput(raw));
}

export interface HandleQuote {
  normalized: string;
  valid: boolean;
  reserved: boolean;
  length: number;
  priceMyrc: number;
  tierLabel: string;
  eligibleForVoucher: boolean;
  reason?: string;
}

export function getHandleQuote(rawHandle: string): HandleQuote {
  const normalized = normalizeHandleInput(rawHandle);
  const length = normalized.length;

  if (!normalized) {
    return {
      normalized,
      valid: false,
      reserved: false,
      length: 0,
      priceMyrc: HANDLE_PRICING.len5Plus,
      tierLabel: "Standard (5+ chars)",
      eligibleForVoucher: true,
      reason: "Enter a handle (3 to 32 chars).",
    };
  }

  if (!HANDLE_RE.test(normalized)) {
    return {
      normalized,
      valid: false,
      reserved: false,
      length,
      priceMyrc:
        length === 3
          ? HANDLE_PRICING.len3
          : length === 4
            ? HANDLE_PRICING.len4
            : HANDLE_PRICING.len5Plus,
      tierLabel:
        length === 3
          ? "Rare (3 chars)"
          : length === 4
            ? "Short (4 chars)"
            : "Standard (5+ chars)",
      eligibleForVoucher: length >= 5,
      reason: "Use 3 to 32 lowercase letters, digits, or inner hyphens.",
    };
  }

  if (RESERVED_HANDLES.has(normalized)) {
    return {
      normalized,
      valid: false,
      reserved: true,
      length,
      priceMyrc: 0,
      tierLabel: "Reserved Institutional",
      eligibleForVoucher: false,
      reason: `${normalized}.teiza is reserved for institutional governance.`,
    };
  }

  if (length === 3) {
    return {
      normalized,
      valid: true,
      reserved: false,
      length,
      priceMyrc: HANDLE_PRICING.len3,
      tierLabel: "Rare (3 chars)",
      eligibleForVoucher: false,
    };
  }

  if (length === 4) {
    return {
      normalized,
      valid: true,
      reserved: false,
      length,
      priceMyrc: HANDLE_PRICING.len4,
      tierLabel: "Short (4 chars)",
      eligibleForVoucher: false,
    };
  }

  return {
    normalized,
    valid: true,
    reserved: false,
    length,
    priceMyrc: HANDLE_PRICING.len5Plus,
    tierLabel: "Standard (5+ chars)",
    eligibleForVoucher: true,
  };
}
