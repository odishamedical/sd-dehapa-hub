import { storage } from "@/lib/firebase";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

const isAlreadyPermanent = (url: string) => {
  return (
    !url ||
    url.includes("firebasestorage.googleapis.com") ||
    url.includes("firebasestorage.app") ||
    url.includes("ui-avatars.com")
  );
};

/**
 * Downloads a single external image through /api/image-proxy and uploads it
 * permanently to Firebase Storage under directory/{safeListingId}/.
 */
export const persistSingleImageToStorage = async (
  rawUrl: string,
  listingId: string,
  prefix = "crawled"
): Promise<string> => {
  if (!rawUrl || isAlreadyPermanent(rawUrl)) return rawUrl;

  try {
    const fetchUrl = rawUrl.startsWith("/api/image-proxy")
      ? rawUrl
      : `/api/image-proxy?url=${encodeURIComponent(rawUrl)}`;

    const res = await fetch(fetchUrl);
    if (!res.ok) {
      console.warn(`Failed to proxy image (${res.status}):`, rawUrl);
      return rawUrl;
    }

    const blob = await res.blob();
    const ext = blob.type.includes("png") ? "png" : blob.type.includes("webp") ? "webp" : "jpg";
    const safeId = (listingId || `listing_${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, "_");
    const fileName = `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${ext}`;
    const storageRef = ref(storage, `directory/${safeId}/${fileName}`);

    const uploadPromise = uploadBytes(storageRef, blob, {
      contentType: blob.type || "image/jpeg",
    });
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("Image upload timeout")), 20000)
    );

    await Promise.race([uploadPromise, timeoutPromise]);
    return await getDownloadURL(storageRef);
  } catch (err) {
    console.error("Failed to persist crawled image:", err);
    return rawUrl;
  }
};

/**
 * Persists a crawler listing's primary image, rawImages, and galleryImages to Firebase Storage.
 */
export const persistListingImagesToStorage = async (listing: {
  id: string;
  image?: string;
  rawImages?: string[];
  galleryImages?: string[];
}) => {
  const rawList = (listing.rawImages || []).slice(0, 5);
  const persistedRawImages = await Promise.all(
    rawList.map((url, idx) => persistSingleImageToStorage(url, listing.id, `raw_${idx}`))
  );

  let persistedPrimary = listing.image || "";
  if (persistedPrimary) {
    const matchIdx = rawList.indexOf(persistedPrimary);
    if (matchIdx !== -1 && persistedRawImages[matchIdx]) {
      persistedPrimary = persistedRawImages[matchIdx];
    } else {
      persistedPrimary = await persistSingleImageToStorage(persistedPrimary, listing.id, "primary");
    }
  } else if (persistedRawImages.length > 0) {
    persistedPrimary = persistedRawImages[0];
  }

  const persistedGalleryImages = await Promise.all(
    (listing.galleryImages || []).map((url, idx) =>
      persistSingleImageToStorage(url, listing.id, `gal_${idx}`)
    )
  );

  return {
    image: persistedPrimary,
    rawImages: persistedRawImages,
    galleryImages: persistedGalleryImages,
  };
};
