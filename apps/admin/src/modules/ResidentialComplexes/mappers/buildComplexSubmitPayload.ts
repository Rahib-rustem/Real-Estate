import type { ComplexFormData } from "../models/complex-form.types";

/** Coerce value to number for API; omit if invalid/empty */
export function toNumber(v: unknown): number | undefined {
  if (v === "" || v === null || v === undefined) return undefined;
  const n = Number(v);
  return isNaN(n) ? undefined : n;
}

/** Parse totalFloors: supports "27", "27-30" (takes first), or number */
export function parseTotalFloors(
  v: string | number | undefined,
): number | undefined {
  if (v === "" || v === null || v === undefined) return undefined;
  if (typeof v === "number") return isNaN(v) ? undefined : v;
  const s = String(v).trim();
  if (!s) return undefined;
  const first = s.includes("-") ? s.split("-")[0].trim() : s;
  const n = Number(first);
  return isNaN(n) ? undefined : n;
}

export interface ResolvedComplexImages {
  logoUrl: string;
  coverImageUrl: string;
  images: string[];
  apartmentTypes: Array<{ imageUrl: string; [key: string]: unknown }>;
}

/** Build API payload after images are resolved — same shape as legacy modal submit */
export function buildComplexSubmitPayload(
  formData: ComplexFormData,
  resolved: ResolvedComplexImages,
): Record<string, unknown> {
  return {
    ...formData,
    amenities: (formData.amenities || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    features: (formData.features || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    coverImageUrl:
      resolved.coverImageUrl ||
      (resolved.images?.length > 0 ? resolved.images[0] : ""),
    images: resolved.images,
    logoUrl: resolved.logoUrl,
    apartmentTypes: resolved.apartmentTypes.filter(
      (plan) => (plan.bedrooms as number) > 0,
    ),
    lat: toNumber(formData.lat) ?? 0,
    lng: toNumber(formData.lng) ?? 0,
    totalFloors: parseTotalFloors(formData.totalFloors),
    priceRangeMin: toNumber(formData.priceRangeMin) ?? 0,
    priceRangeMax: toNumber(formData.priceRangeMax) ?? 0,
  };
}
