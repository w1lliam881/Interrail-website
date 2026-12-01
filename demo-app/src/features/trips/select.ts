import type { Trip } from "./schema";

export function latestTrip(trips: Trip[]) {
  return [...trips].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
}
