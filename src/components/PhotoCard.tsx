import { Card } from "@/components/ui/card";
import { AuthenticatedImage } from "@/components/AuthenticatedImage";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, ShoppingCart, Heart, Eye, MapPin, Calendar } from "lucide-react";
import { UserPhoto } from "@/services/api/user.service";
import { aiService } from "@/services/api/ai.service";
import { cn } from "@/lib/utils";

interface PhotoCardProps {
  photo: UserPhoto;
  onDownload: (photoId: string) => void;
  onBuy?: () => void;
  onToggleFavorite?: () => void;
  isDownloading: boolean;
  onClick: () => void;
  authenticatedPreview?: boolean;
}

export const PhotoCard = ({
  photo,
  onDownload,
  onBuy,
  onToggleFavorite,
  isDownloading,
  onClick,
  authenticatedPreview = false,
}: PhotoCardProps) => {
  const isPurchased = photo.is_purchased === true || photo.is_purchased === 1;
  const isFree =
    photo.is_for_sale === false ||
    (photo.price_cash === 0 && photo.price_points === 0);

  const cta = isPurchased
    ? ("DOWNLOAD" as const)
    : isFree
    ? ("FREE_DOWNLOAD" as const)
    : photo.cta || ("BUY" as const);

  const isStandalone = photo.type === "standalone";

  // ✅ FIX: standalone photos use photo_id for download, event photos use event_photo_id
  const downloadId = isStandalone
    ? photo.photo_id
    : photo.event_photo_id || photo.photo_id;

  const handleAction = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (cta === "BUY") {
      onBuy?.();
    } else {
      onDownload(downloadId);
    }
  };

  const handleFavoriteToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleFavorite?.();
  };

  const priceDisplay =
    photo.price_display ||
    (photo.price_cash && photo.price_cash > 0
      ? `Rp ${photo.price_cash.toLocaleString("id-ID")}`
      // HIDDEN: FotoPoin price display
      // : photo.price_points && photo.price_points > 0
      // ? `${photo.price_points} FotoPoin`
      : "Beli");

  return (
    <Card
      className="group cursor-pointer overflow-hidden border border-slate-200 bg-white transition-colors hover:border-slate-300"
      onClick={onClick}
    >
      {/* Image Container */}
      <div className="relative aspect-square overflow-hidden bg-slate-100">
        {authenticatedPreview ? (
          <AuthenticatedImage
            src={photo.preview_url || aiService.getPreviewUrl(photo.photo_id)}
            alt={photo.filename}
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            loading="lazy"
          />
        ) : (
          <img
            src={photo.preview_url || aiService.getPreviewUrl(photo.photo_id)}
            alt={photo.filename}
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            loading="lazy"
          />
        )}

        {/* Overlay Gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        {/* Top row: match badge + favorite button */}
        <div className="absolute top-2 left-2 right-2 flex items-start justify-between gap-2">
          <div className="flex flex-col gap-1">
            {photo.similarity && photo.similarity > 0 && (
              <Badge className="border-emerald-200 bg-emerald-50 text-emerald-700">
                {Math.round((photo.similarity || 0) * 100)}% Match
              </Badge>
            )}
            {/* ✅ NEW: standalone badge so user knows this isn't an event photo */}
            {isStandalone && (
              <Badge className="border-blue-200 bg-blue-50 text-blue-700">
                <MapPin className="h-3 w-3 mr-1" />
                Standalone
              </Badge>
            )}
          </div>

          {onToggleFavorite && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleFavoriteToggle}
              className={cn(
 "h-8 w-8 p-0 rounded-full shadow-sm backdrop-blur-sm transition-all duration-300",
                photo.is_favorited
                  ? "bg-red-500 hover:bg-red-600 text-white"
                  : "bg-white/95 text-slate-700 hover:bg-white"
              )}
            >
              <Heart
                className={cn(
 "h-4 w-4 transition-all",
                  photo.is_favorited && "fill-current"
                )}
              />
            </Button>
          )}
        </div>

        {/* Purchase Status Badge */}
        {isPurchased && (
          <div className="absolute top-2 left-2">
            <Badge className="border-blue-200 bg-blue-50 text-blue-700">
              <Download className="h-3 w-3 mr-1" />
              Dimiliki
            </Badge>
          </div>
        )}

        {/* Bottom Info on hover */}
        <div className="absolute bottom-0 left-0 right-0 p-3 transform translate-y-full group-hover:translate-y-0 transition-transform duration-300">
          <div className="space-y-2">
            {isStandalone ? (
              <>
                {photo.place_name && (
                  <p className="text-xs text-white/90 font-semibold truncate flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {photo.place_name}
                  </p>
                )}
                <p className="text-xs text-white/80 truncate">
                  {photo.photographer_name}
                </p>
              </>
            ) : (
              <>
                <p className="text-xs text-white/90 font-semibold truncate flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {photo.event_name || "Event Tidak Diketahui"}
                </p>
                {photo.event_location && (
                  <p className="text-xs text-white/80 truncate flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {photo.event_location}
                  </p>
                )}
                {photo.event_date && (
                  <p className="text-xs text-white/80">
                    {new Date(photo.event_date).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Action Section */}
      <div className="border-t border-slate-100 bg-white p-3">
        <Button
          onClick={handleAction}
          disabled={isDownloading}
          className={cn(
 "w-full font-medium transition-colors",
            cta === "BUY" && "bg-amber-400 text-amber-950 hover:bg-amber-300",
            (cta === "DOWNLOAD" || cta === "FREE_DOWNLOAD") && "bg-blue-600 hover:bg-blue-700"
          )}
        >
          {isDownloading ? (
            <span className="flex items-center gap-2">
              <div className="h-4 w-4 border border-white/30 border-t-white rounded-full animate-spin" />
              Mengunduh...
            </span>
          ) : (
            <span className="flex items-center gap-2">
              {cta === "BUY" && (
                <>
                  <ShoppingCart className="h-4 w-4" />
                  {priceDisplay}
                </>
              )}
              {(cta === "DOWNLOAD" || cta === "FREE_DOWNLOAD") && (
                <>
                  <Download className="h-4 w-4" />
                  {cta === "FREE_DOWNLOAD" ? "Download Gratis" : "Unduh"}
                </>
              )}
              {cta === "VIEW" && (
                <>
                  <Eye className="h-4 w-4" />
                  Lihat
                </>
              )}
            </span>
          )}
        </Button>
      </div>
    </Card>
  );
};