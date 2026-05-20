import type { ListingResponse } from "@/lib/apartments-shared";
import type { RoomFilter } from "../models/plan.types";

export function filterAndSortListings(
  listings: ListingResponse[],
  roomFilter: RoomFilter,
  sortKey: string,
): ListingResponse[] {
  let result =
    roomFilter === "all"
      ? listings
      : listings.filter((l) => l.propertyDetails?.roomCount?.toString() === roomFilter);

  return [...result].sort((a, b) => {
    switch (sortKey) {
      case "date":
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      case "area_asc":
        return (a.propertyDetails?.area || 0) - (b.propertyDetails?.area || 0);
      case "price_asc":
        return (a.price || 0) - (b.price || 0);
      case "price_desc":
        return (b.price || 0) - (a.price || 0);
      default:
        return 0;
    }
  });
}
