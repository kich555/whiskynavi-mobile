export const MAX_ATTACHED_IMAGES = 5;
export const MAX_IMAGE_FILE_BYTES = 10 * 1024 * 1024;
export const SUPPORTED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type SupportedImageMimeType =
  (typeof SUPPORTED_IMAGE_MIME_TYPES)[number];

export type PickedImageAsset = {
  uri: string;
  fileName?: string | null;
  mimeType?: string | null;
  fileSize?: number | null;
};

export type ValidatedImageAsset =
  | {
      ok: true;
      mimeType: SupportedImageMimeType;
      fileName: string;
    }
  | {
      ok: false;
      error: string;
    };

const MIME_ALIASES: Record<string, SupportedImageMimeType> = {
  "image/jpeg": "image/jpeg",
  "image/jpg": "image/jpeg",
  "image/png": "image/png",
  "image/webp": "image/webp",
};

const EXTENSION_TO_MIME: Record<string, SupportedImageMimeType> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

const DEFAULT_FILE_NAMES: Record<SupportedImageMimeType, string> = {
  "image/jpeg": "photo.jpg",
  "image/png": "photo.png",
  "image/webp": "photo.webp",
};

export function normalizeImageMimeType(
  mimeType?: string | null,
  fileNameOrUri?: string | null,
): SupportedImageMimeType | null {
  const cleanedMime = mimeType?.split(";")[0]?.trim().toLowerCase();
  if (cleanedMime && cleanedMime !== "application/octet-stream") {
    return MIME_ALIASES[cleanedMime] ?? null;
  }

  if (!fileNameOrUri) return null;
  const pathOnly = fileNameOrUri.split(/[?#]/)[0] ?? "";
  const match = /\.([a-z0-9]+)$/i.exec(pathOnly.trim());
  if (!match) return null;
  return EXTENSION_TO_MIME[match[1]!.toLowerCase()] ?? null;
}

export function normalizeImagePickerAsset(asset: {
  uri: string;
  fileName?: string | null;
  mimeType?: string | null;
  fileSize?: number | null;
}): PickedImageAsset {
  return {
    uri: asset.uri,
    fileName: asset.fileName ?? null,
    mimeType: asset.mimeType ?? null,
    fileSize: asset.fileSize ?? null,
  };
}

export function normalizeDocumentPickerAsset(asset: {
  uri: string;
  name?: string | null;
  mimeType?: string | null;
  size?: number | null;
}): PickedImageAsset {
  return {
    uri: asset.uri,
    fileName: asset.name ?? null,
    mimeType: asset.mimeType ?? null,
    fileSize: asset.size ?? null,
  };
}

export function capAssetsToRemainingSlots<T>(
  assets: readonly T[],
  currentCount: number,
  maxCount = MAX_ATTACHED_IMAGES,
): T[] {
  const remaining = Math.max(0, maxCount - currentCount);
  if (remaining === 0) return [];
  return assets.slice(0, remaining);
}

export function validateImageAsset(
  asset: PickedImageAsset,
  remainingSlots: number,
): ValidatedImageAsset {
  if (remainingSlots <= 0) {
    return {
      ok: false,
      error: `사진은 최대 ${MAX_ATTACHED_IMAGES}장까지 첨부할 수 있습니다.`,
    };
  }
  if ((asset.fileSize ?? 0) > MAX_IMAGE_FILE_BYTES) {
    return { ok: false, error: "사진은 10MB 이하로 선택해 주세요." };
  }
  const mimeType = normalizeImageMimeType(
    asset.mimeType,
    asset.fileName ?? asset.uri,
  );
  if (!mimeType) {
    return { ok: false, error: "JPEG, PNG, WebP 사진을 선택해 주세요." };
  }
  const trimmedName = asset.fileName?.trim();
  return {
    ok: true,
    mimeType,
    fileName: trimmedName || DEFAULT_FILE_NAMES[mimeType],
  };
}
