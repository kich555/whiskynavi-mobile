import { describe, expect, it } from "vitest";
import {
  capAssetsToRemainingSlots,
  MAX_IMAGE_FILE_BYTES,
  normalizeDocumentPickerAsset,
  normalizeImageMimeType,
  normalizeImagePickerAsset,
  validateImageAsset,
} from "@/lib/image-attachment";

describe("image attachment normalization and validation", () => {
  it("normalizes explicit MIME types and infers missing MIME types from file extensions", () => {
    expect(normalizeImageMimeType("image/jpeg")).toBe("image/jpeg");
    expect(normalizeImageMimeType("IMAGE/JPG; charset=binary")).toBe(
      "image/jpeg",
    );
    expect(normalizeImageMimeType("image/png")).toBe("image/png");
    expect(normalizeImageMimeType("image/webp")).toBe("image/webp");
    expect(normalizeImageMimeType(undefined, "IMG_001.JPG")).toBe("image/jpeg");
    expect(
      normalizeImageMimeType(
        "application/octet-stream",
        "file:///tmp/photo.webp?v=1",
      ),
    ).toBe("image/webp");
    expect(normalizeImageMimeType(null, "tasting.PNG")).toBe("image/png");
    expect(normalizeImageMimeType("image/gif", "anim.gif")).toBeNull();
    expect(normalizeImageMimeType("application/pdf", "doc.pdf")).toBeNull();
    expect(normalizeImageMimeType("image/heic", "photo.heic")).toBeNull();
    expect(normalizeImageMimeType(undefined, "no-extension")).toBeNull();
  });

  it("validates 10MB file size boundary, MIME support, and remaining slots", () => {
    const valid = validateImageAsset(
      {
        uri: "file:///a.jpg",
        fileName: "a.jpg",
        mimeType: "image/jpeg",
        fileSize: MAX_IMAGE_FILE_BYTES,
      },
      1,
    );
    expect(valid).toEqual({
      ok: true,
      mimeType: "image/jpeg",
      fileName: "a.jpg",
    });

    const tooLarge = validateImageAsset(
      {
        uri: "file:///big.jpg",
        mimeType: "image/jpeg",
        fileSize: MAX_IMAGE_FILE_BYTES + 1,
      },
      2,
    );
    expect(tooLarge).toEqual({
      ok: false,
      error: "사진은 10MB 이하로 선택해 주세요.",
    });

    const unsupported = validateImageAsset(
      {
        uri: "file:///anim.gif",
        fileName: "anim.gif",
        mimeType: "image/gif",
        fileSize: 1024,
      },
      2,
    );
    expect(unsupported).toEqual({
      ok: false,
      error: "JPEG, PNG, WebP 사진을 선택해 주세요.",
    });

    const full = validateImageAsset(
      { uri: "file:///a.png", mimeType: "image/png", fileSize: 1024 },
      0,
    );
    expect(full.ok).toBe(false);
  });

  it("caps selected assets to remaining attachment slots", () => {
    expect(capAssetsToRemainingSlots([1, 2, 3, 4], 3)).toEqual([1, 2]);
    expect(capAssetsToRemainingSlots([1, 2], 5)).toEqual([]);
    expect(capAssetsToRemainingSlots([1, 2], 0)).toEqual([1, 2]);
  });

  it("normalizes both ImagePickerAsset and DocumentPickerAsset shapes", () => {
    const fromImagePicker = normalizeImagePickerAsset({
      uri: "file:///cam.jpg",
      fileName: "cam.jpg",
      mimeType: "image/jpeg",
      fileSize: 4096,
    });
    const fromDocumentPicker = normalizeDocumentPickerAsset({
      uri: "content://docs/1",
      name: "bottle.webp",
      mimeType: "image/webp",
      size: 8192,
    });

    expect(fromImagePicker).toEqual({
      uri: "file:///cam.jpg",
      fileName: "cam.jpg",
      mimeType: "image/jpeg",
      fileSize: 4096,
    });
    expect(fromDocumentPicker).toEqual({
      uri: "content://docs/1",
      fileName: "bottle.webp",
      mimeType: "image/webp",
      fileSize: 8192,
    });
  });
});
