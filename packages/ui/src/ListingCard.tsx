/**
 * Shared ListingCard - framework-agnostic listing preview.
 * Uses <a> and <img> for zero Next.js dependency.
 * Public app can wrap with Next.js Link/Image or use as-is.
 */
import { useRef, useEffect, type ReactNode } from "react";
import { getPromotionDisplay } from "@apartments/shared";
import { cn } from "./cn.js";

/** Minimal listing shape compatible with ListingResponse */
export interface ListingCardListing {
  id: string;
  title?: string;
  price: number;
  listingType?: string;
  createdAt: string | Date;
  status?: string;
  rejectionReason?: string;
  address?: { city?: string; district?: string };
  media?: Array<{ url: string; isPrimary?: boolean }>;
  promotions?: Array<{ id?: string; type: string }>;
  propertyDetails?: {
    roomCount?: number;
    area?: number;
    floor?: number;
    totalFloors?: number;
    rentalType?: string;
  };
  owner?: { userType?: string; agencyId?: string };
  ownerType?: string;
  residentialComplex?: { id: string };
}

export interface ListingCardLabels {
  complex: string;
  agency: string;
  addToFavorites: string;
  rejected: string;
  rentalMonth: string;
  daily: string;
  /** e.g. "otaqlı" for "3 otaqlı" */
  roomsSuffix: string;
  /** e.g. "m²" */
  areaSuffix: string;
  /** e.g. "mərtəbə" for "12/20 mərtəbə" */
  floorSuffix: string;
}

/** Promotion badge rendered at module scope to avoid re-creation on each render. */
function ListingCardPromotionBadge({ type }: { type: string }) {
  const config = getPromotionDisplay(type);
  return (
    <div className="absolute top-2 right-2 z-20">
      <div
        className={cn(
          "flex items-center justify-center text-sm w-7 h-7 rounded-lg shadow-sm",
          config.color,
        )}
        title={config.labelAz}
      >
        <span className="leading-none" aria-hidden>
          {config.icon}
        </span>
      </div>
    </div>
  );
}

export interface ListingCardProps {
  listing: ListingCardListing;
  href: string;
  labels: ListingCardLabels;
  isFavorite: boolean;
  onFavoriteClick: (e: React.MouseEvent) => void;
  onPromotionImpression?: (ids: string[]) => void;
  onPromotionClick?: () => void;
  formatPrice: (price: number) => string;
  formatDate: (date: Date) => string;
  /** Optional custom favorite button - if not provided, uses default heart button */
  renderFavoriteButton?: (props: {
    onClick: (e: React.MouseEvent) => void;
    isFavorite: boolean;
    ariaLabel: string;
  }) => ReactNode;
  /** Optional link wrapper (e.g. Next.js Link) - receives href, children, onClick. Should render as block for layout. */
  LinkComponent?: (props: {
    href: string;
    children: ReactNode;
    onClick?: () => void;
  }) => ReactNode;
  /** Optional image component (e.g. Next.js Image) - receives src, alt, className */
  ImageComponent?: (props: {
    src: string;
    alt: string;
    className?: string;
    sizes?: string;
  }) => ReactNode;
  className?: string;
}

export function ListingCard({
  listing,
  href,
  labels,
  isFavorite,
  onFavoriteClick,
  onPromotionImpression,
  onPromotionClick,
  formatPrice,
  formatDate,
  renderFavoriteButton,
  LinkComponent,
  ImageComponent,
  className,
}: ListingCardProps) {
  const primaryMedia =
    listing.media?.find((m) => m.isPrimary) || listing.media?.[0];
  const promotions = listing.promotions || [];
  const hasPromotion = (type: string) =>
    promotions.some((p) => p.type === type);
  const isTopPlacement = hasPromotion("top_placement");
  const isFeatured = hasPromotion("featured");
  const isHighlight = hasPromotion("highlight");
  const hasAnyPromotion = isTopPlacement || isFeatured || isHighlight;
  const promotionIds = promotions.filter((p) => p.id).map((p) => p.id!);

  const cardRef = useRef<HTMLDivElement>(null);
  const impressionRecorded = useRef(false);
  useEffect(() => {
    if (
      !hasAnyPromotion ||
      promotionIds.length === 0 ||
      impressionRecorded.current
    )
      return;
    const el = cardRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (impressionRecorded.current) return;
        const [entry] = entries;
        if (entry?.isIntersecting) {
          impressionRecorded.current = true;
          onPromotionImpression?.(promotionIds);
        }
      },
      { threshold: 0.5, rootMargin: "50px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasAnyPromotion, promotionIds.join(","), onPromotionImpression]);

  const handleClick = () => {
    if (hasAnyPromotion && promotionIds.length > 0) {
      onPromotionClick?.();
    }
  };

  const formattedPrice = formatPrice(listing.price);
  const rentalPeriod =
    listing.listingType === "rent" && listing.propertyDetails?.rentalType
      ? listing.propertyDetails.rentalType === "daily"
        ? labels.daily
        : labels.rentalMonth
      : null;

  const isAgencyListing =
    listing.ownerType === "agent" &&
    listing.owner?.userType === "agent" &&
    listing.owner?.agencyId;
  const isFromComplex = !!listing.residentialComplex?.id;

  const features: string[] = [];
  if (listing.propertyDetails?.roomCount) {
    features.push(`${listing.propertyDetails.roomCount} ${labels.roomsSuffix}`);
  }
  if (listing.propertyDetails?.area) {
    features.push(`${listing.propertyDetails.area} ${labels.areaSuffix}`);
  }
  if (listing.propertyDetails?.floor && listing.propertyDetails?.totalFloors) {
    features.push(
      `${listing.propertyDetails.floor}/${listing.propertyDetails.totalFloors} ${labels.floorSuffix}`,
    );
  } else if (listing.propertyDetails?.floor) {
    features.push(`${listing.propertyDetails.floor} ${labels.floorSuffix}`);
  }

  const CardContent = (
    <div
      ref={cardRef}
      className={cn(
        "rounded-lg overflow-hidden bg-white shadow-card h-full flex flex-col",
        className,
      )}
    >
      <div className="relative w-full flex-shrink-0 bg-gray-100 overflow-hidden aspect-[3/2] sm:aspect-[4/3]">
        {primaryMedia ? (
          ImageComponent ? (
            <div className="absolute inset-0">
              <ImageComponent
                src={primaryMedia.url}
                alt={listing.title || "Listing image"}
                className="object-cover"
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
              />
            </div>
          ) : (
            <img
              src={primaryMedia.url}
              alt={listing.title || "Listing image"}
              className="w-full h-full object-cover"
            />
          )
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
            <svg
              className="w-16 h-16 text-gray-300"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
          </div>
        )}
        {renderFavoriteButton ? (
          <div
            className="absolute top-2 left-2 z-10"
            onClick={(e) => e.preventDefault()}
          >
            {renderFavoriteButton({
              onClick: (e) => {
                e.preventDefault();
                e.stopPropagation();
                onFavoriteClick(e);
              },
              isFavorite,
              ariaLabel: labels.addToFavorites,
            })}
          </div>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onFavoriteClick(e);
            }}
            aria-label={labels.addToFavorites}
            className={cn(
              "absolute top-2 left-2 p-1.5 sm:p-2 rounded-full bg-white/90 hover:bg-white shadow z-10 min-w-0",
              isFavorite
                ? "text-red-500 sm:text-red-600"
                : "text-gray-400 sm:text-gray-700",
            )}
          >
            <svg
              className="w-4 h-4 sm:w-5 sm:h-5"
              fill={isFavorite ? "currentColor" : "none"}
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4.318 6.318a4.5 4.5 0 016.364 0L12 7.636l1.318-1.318a4.5 4.5 0 116.364 6.364L12 21.682 4.318 12.682a4.5 4.5 0 010-6.364z"
              />
            </svg>
          </button>
        )}
        {isTopPlacement && <ListingCardPromotionBadge type="top_placement" />}
        {isFeatured && !isTopPlacement && (
          <ListingCardPromotionBadge type="featured" />
        )}
        {isHighlight && !isTopPlacement && !isFeatured && (
          <ListingCardPromotionBadge type="highlight" />
        )}
        <div
          className={cn(
            "absolute right-2 flex flex-col gap-0.5 sm:gap-1 z-10",
            isTopPlacement || isFeatured || isHighlight ? "top-14" : "top-2",
          )}
        >
          {isFromComplex && (
            <div className="bg-green-600 text-white px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-sm text-xs font-medium">
              {labels.complex}
            </div>
          )}
          {isAgencyListing && !isFromComplex && (
            <div className="bg-blue-600 text-white px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-sm text-xs font-medium">
              {labels.agency}
            </div>
          )}
        </div>
      </div>
      <div className="flex-1 flex flex-col min-h-0 p-3 sm:p-4">
        <div className="mb-1 sm:mb-1.5 flex-shrink-0">
          <span className="text-sm sm:text-base md:text-lg font-bold text-gray-900">
            {formattedPrice}
          </span>
          {rentalPeriod && (
            <span className="text-xs sm:text-sm text-gray-600 ml-1">
              /{rentalPeriod}
            </span>
          )}
        </div>
        <div className="text-xs sm:text-sm text-gray-900 mb-1 sm:mb-1.5 min-w-0 line-clamp-1 sm:line-clamp-none">
          {listing.address?.city}
          {listing.address?.district && `, ${listing.address.district}`}
        </div>
        {features.length > 0 && (
          <div className="text-xs sm:text-sm text-gray-700 mb-1.5 sm:mb-2 min-w-0 line-clamp-1 sm:line-clamp-none">
            {features.join(" • ")}
          </div>
        )}
        <div className="mt-auto pt-1.5 sm:pt-2 border-t border-gray-100 flex-shrink-0">
          <span className="text-xs text-gray-500">
            {listing.address?.city},{" "}
            {formatDate(
              listing.createdAt instanceof Date
                ? listing.createdAt
                : new Date(listing.createdAt),
            )}
          </span>
        </div>
        {listing.status === "rejected" && listing.rejectionReason && (
          <div className="mt-3 p-2 bg-red-50 border border-red-200 rounded-sm text-xs">
            <p className="font-medium text-red-800 mb-1">
              ❌ {labels.rejected}
            </p>
            <p className="text-red-700">{listing.rejectionReason}</p>
          </div>
        )}
      </div>
    </div>
  );

  if (LinkComponent) {
    return (
      <LinkComponent href={href} onClick={handleClick}>
        {CardContent}
      </LinkComponent>
    );
  }
  return (
    <a href={href} className="block h-full" onClick={handleClick}>
      {CardContent}
    </a>
  );
}
