export const IS_DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";

export const CONFIGURED_ADMIN_ADDRESSES: string[] = (
  process.env.NEXT_PUBLIC_ADMIN_ADDRESSES ?? ""
)
  .split(",")
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

export function isAuthorizedAdmin(address?: string | null): boolean {
  if (!address || CONFIGURED_ADMIN_ADDRESSES.length === 0) return false;
  return CONFIGURED_ADMIN_ADDRESSES.includes(address.toLowerCase());
}
