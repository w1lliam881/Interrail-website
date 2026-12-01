/**
 * Accommodation – provider-agnostic contracts (groundwork only; no UI or live data yet).
 *
 * Saved stays are stored in the `stays` table. Search results come from an `AccommodationProvider`.
 * Planned providers, each requiring explicit approval before use:
 *  - "manual": the user enters a stay themselves (free).
 *  - "link":   an outbound search link built from destination + dates (free, no API, no scraping).
 *  - approved partner APIs or affiliate programmes (e.g. Airbnb only if official access is granted).
 * Never scrape third-party sites or use unofficial APIs. Never imply in-app booking without an official integration.
 */
import type { Destination } from "@/features/destinations/data";

export type StayKind = "hostel" | "hotel" | "apartment" | "budget" | "other";
export type DataStatus = "confirmed" | "estimated" | "unavailable";

export type StayOffer = {
  provider: string;
  externalId: string;
  name: string;
  kind: StayKind;
  photoUrl?: string;
  lat?: number;
  lon?: number;
  price?: { amount: number; currency: string; per: "night" | "stay"; status: DataStatus };
  /** Where the user completes the booking (always on the provider's site). */
  bookingUrl: string;
};

export type StaySearch = {
  destination: Destination;
  checkIn: string; // YYYY-MM-DD
  checkOut: string;
  guests: number;
  kinds?: StayKind[];
  maxPricePerNight?: { amount: number; currency: string };
};

export interface AccommodationProvider {
  id: string;
  /** Shown in the UI so users know where results come from. */
  label: string;
  /** Whether results include live prices/availability (false for link-only providers). */
  live: boolean;
  search(query: StaySearch): Promise<StayOffer[]>;
}
