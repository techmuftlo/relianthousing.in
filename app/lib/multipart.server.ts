import { isFileEntry, saveUploadedFile } from "./upload.server";

function parseJsonValue(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

function parseJsonArray<T = any>(raw: FormDataEntryValue | null, fallback: T[] = []): T[] {
  if (typeof raw !== "string" || !raw.trim()) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export async function parseBlogPayload(request: Request): Promise<Record<string, any>> {
  const contentType = request.headers.get("content-type") || "";
  if (!contentType.includes("multipart/form-data")) {
    return (await request.json()) || {};
  }

  const formData = await request.formData();
  const data: Record<string, any> = {};
  const jsonKeys = new Set(["tags", "faqs", "content", "featured", "readingTime", "views"]);

  for (const [key, value] of formData.entries()) {
    if (isFileEntry(value)) {
      if (key === "coverImage" && value.size > 0) {
        data.coverImage = await saveUploadedFile(value, {
          folder: "blogs/images",
          kind: "image",
        });
      }
      continue;
    }

    if (typeof value === "string") {
      data[key] = jsonKeys.has(key) ? parseJsonValue(value) : value;
    }
  }

  return data;
}

export async function parseEventPayload(
  request: Request,
  options: { isUpdate?: boolean } = {}
): Promise<Record<string, any>> {
  const contentType = request.headers.get("content-type") || "";
  if (!contentType.includes("multipart/form-data")) {
    return (await request.json()) || {};
  }

  const formData = await request.formData();
  const data: Record<string, any> = {};

  for (const field of ["title", "slug", "description"]) {
    const value = formData.get(field);
    if (typeof value === "string") {
      data[field] = value;
    }
  }

  const hasExistingImages = formData.has("existingImages");
  const existingImages = parseJsonArray<string>(formData.get("existingImages"), []).filter(
    (item): item is string => typeof item === "string" && item.trim().length > 0
  );

  const imageEntries = formData.getAll("images");
  const uploadedImages: string[] = [];

  for (const entry of imageEntries) {
    if (isFileEntry(entry)) {
      if (entry.size > 0) {
        const url = await saveUploadedFile(entry, {
          folder: "events/images",
          kind: "image",
        });
        uploadedImages.push(url);
      }
    } else if (typeof entry === "string" && entry.trim()) {
      uploadedImages.push(entry.trim());
    }
  }

  if (!options.isUpdate || hasExistingImages || uploadedImages.length > 0) {
    data.images = [...existingImages, ...uploadedImages];
  }

  return data;
}

export async function parseProjectPayload(request: Request): Promise<Record<string, any>> {
  const contentType = request.headers.get("content-type") || "";
  if (!contentType.includes("multipart/form-data")) {
    return (await request.json()) || {};
  }

  const formData = await request.formData();
  const data: Record<string, any> = {};

  const jsonKeys = new Set([
    "keywords",
    "amenities",
    "buildingAmenities",
    "otherAmenities",
    "locationHighlights",
    "gallery",
    "floorPlans",
  ]);

  const indexedGalleryFiles: Array<{ catIdx: number; fileIdx: number; file: File }> = [];
  const indexedFloorPlanFiles: Array<{ planIdx: number; fileIdx: number; file: File }> = [];
  const indexedAmenityFiles = new Map<number, File>();

  for (const [key, value] of formData.entries()) {
    if (isFileEntry(value)) {
      if (value.size === 0) continue;

      if (key === "coverImage") {
        data.coverImage = await saveUploadedFile(value, {
          folder: "projects/images",
          kind: "image",
        });
      } else if (key === "image") {
        data.image = await saveUploadedFile(value, {
          folder: "projects/images",
          kind: "image",
        });
      } else if (key === "brochure") {
        data.brochure = await saveUploadedFile(value, {
          folder: "projects/brochures",
          kind: "pdf",
        });
      } else {
        const amenityMatch = key.match(/^amenityImages_(\d+)$/);
        if (amenityMatch) {
          indexedAmenityFiles.set(Number(amenityMatch[1]), value);
          continue;
        }
        const galleryMatch = key.match(/^galleryImages_(\d+)_(\d+)$/);
        if (galleryMatch) {
          indexedGalleryFiles.push({
            catIdx: Number(galleryMatch[1]),
            fileIdx: Number(galleryMatch[2]),
            file: value,
          });
          continue;
        }
        const floorPlanMatch = key.match(/^floorPlanImages_(\d+)_(\d+)$/);
        if (floorPlanMatch) {
          indexedFloorPlanFiles.push({
            planIdx: Number(floorPlanMatch[1]),
            fileIdx: Number(floorPlanMatch[2]),
            file: value,
          });
        }
      }
      continue;
    }

    if (typeof value === "string") {
      data[key] = jsonKeys.has(key) ? parseJsonValue(value) : value;
    }
  }

  if (Array.isArray(data.amenities)) {
    for (const [idx, file] of indexedAmenityFiles.entries()) {
      if (data.amenities[idx]) {
        data.amenities[idx].image = await saveUploadedFile(file, {
          folder: "projects/images",
          kind: "image",
        });
      }
    }
  }

  if (Array.isArray(data.gallery) && indexedGalleryFiles.length > 0) {
    indexedGalleryFiles.sort((a, b) => a.catIdx - b.catIdx || a.fileIdx - b.fileIdx);
    for (const { catIdx, file } of indexedGalleryFiles) {
      if (data.gallery[catIdx]) {
        if (!Array.isArray(data.gallery[catIdx].images)) {
          data.gallery[catIdx].images = [];
        }
        const url = await saveUploadedFile(file, {
          folder: "projects/images",
          kind: "image",
        });
        data.gallery[catIdx].images.push(url);
      }
    }
  }

  if (Array.isArray(data.floorPlans) && indexedFloorPlanFiles.length > 0) {
    indexedFloorPlanFiles.sort((a, b) => a.planIdx - b.planIdx || a.fileIdx - b.fileIdx);
    for (const { planIdx, file } of indexedFloorPlanFiles) {
      if (data.floorPlans[planIdx]) {
        if (!Array.isArray(data.floorPlans[planIdx].images)) {
          data.floorPlans[planIdx].images = [];
        }
        const url = await saveUploadedFile(file, {
          folder: "projects/images",
          kind: "image",
        });
        data.floorPlans[planIdx].images.push(url);
      }
    }
  }

  return data;
}

