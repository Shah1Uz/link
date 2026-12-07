export function serializeExclusivePhoto(photo: {
  id: string;
  url: string;
  caption: string | null;
  position: number;
  createdAt?: Date;
}) {
  const isDataUrl = typeof photo.url === "string" && photo.url.startsWith("data:");
  return {
    id: photo.id,
    url: isDataUrl ? `/api/exclusive-photos/${photo.id}/file` : photo.url,
    caption: photo.caption || null,
    position: photo.position,
    createdAt: photo.createdAt ? photo.createdAt.toISOString() : undefined,
  };
}
