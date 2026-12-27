export const MAX_LOADED_PHOTO_URIS = 500;

const loadedPhotoUris = new Set<string>();

export function isPhotoUriLoaded(uri?: string | null): boolean {
  return Boolean(uri && loadedPhotoUris.has(uri));
}

export function markPhotoUriLoaded(uri: string): void {
  if (!uri || loadedPhotoUris.has(uri)) return;
  if (loadedPhotoUris.size >= MAX_LOADED_PHOTO_URIS) {
    const oldest = loadedPhotoUris.values().next().value;
    if (oldest !== undefined) loadedPhotoUris.delete(oldest);
  }
  loadedPhotoUris.add(uri);
}

export function clearLoadedPhotoUris(): void {
  loadedPhotoUris.clear();
}

export function getLoadedPhotoUriCount(): number {
  return loadedPhotoUris.size;
}
