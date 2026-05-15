/**
 * Re-export ImageUploadControlled from @apartments/ui with admin i18n and toast wiring.
 */
import { ImageUploadControlled, type ImageItem } from "@apartments/ui";
import { useI18n } from "@/shared/contexts/I18nContext";
import { useToast } from "@/shared/contexts/ToastContext";

export type { ImageItem };

interface ImageUploadProps {
  label: string;
  value?: ImageItem[];
  onChange: (items: ImageItem[]) => void;
  multiple?: boolean;
  maxImages?: number;
  compact?: boolean;
}

export function ImageUpload({
  label,
  value = [],
  onChange,
  multiple = true,
  maxImages = 20,
  compact = false,
}: ImageUploadProps) {
  const { t } = useI18n();
  const { showToast } = useToast();

  return (
    <ImageUploadControlled
      label={label}
      value={value}
      onChange={onChange}
      multiple={multiple}
      maxImages={maxImages}
      compact={compact}
      labels={{
        url: t("common.imageUpload.url"),
        file: t("common.imageUpload.file"),
        add: t("common.imageUpload.add"),
        change: t("common.imageUpload.change"),
        remove: t("common.imageUpload.remove"),
        image: t("common.image"),
        urlPlaceholder: t("common.imageUpload.urlPlaceholder"),
        maxImages: t("common.imageUpload.maxImages"),
        singleOnly: t("common.imageUpload.singleOnly"),
        fileNotImage: t("common.imageUpload.fileNotImage"),
        count: t("common.imageUpload.count"),
      }}
      onToast={(msg, type) => showToast(msg, type)}
    />
  );
}
