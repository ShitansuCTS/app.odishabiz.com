export class CategoryApiError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = "CategoryApiError";
    this.status = status;
  }
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_NAME_LENGTH = 120;
const MAX_META_TITLE_LENGTH = 200;
const MAX_META_DESCRIPTION_LENGTH = 500;

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function parseBoolean(value, fieldName) {
  if (typeof value === "boolean") return value;
  if (value === "true" || value === "1") return true;
  if (value === "false" || value === "0") return false;
  throw new CategoryApiError(`${fieldName} must be true or false.`);
}

export async function parseCategoryPayload(request) {
  const contentType = request.headers.get("content-type") || "";
  let source;
  let image = null;

  if (contentType.includes("application/json")) {
    try {
      source = await request.json();
    } catch {
      throw new CategoryApiError("Request body contains invalid JSON.");
    }
    if (!isRecord(source)) throw new CategoryApiError("Request body must be a JSON object.");
  } else if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    source = Object.fromEntries(formData.entries());
    const imagePart = formData.get("image");
    if (imagePart && typeof imagePart === "object" && typeof imagePart.arrayBuffer === "function" && imagePart.size > 0) {
      image = imagePart;
    }
  } else {
    throw new CategoryApiError("Send JSON or multipart form data.");
  }

  const payload = {};
  if (Object.hasOwn(source, "name")) {
    if (typeof source.name !== "string") throw new CategoryApiError("Name must be text.");
    payload.name = source.name.trim();
    if (!payload.name) throw new CategoryApiError("Name is required.");
    if (payload.name.length > MAX_NAME_LENGTH) throw new CategoryApiError(`Name cannot exceed ${MAX_NAME_LENGTH} characters.`);
  }
  if (Object.hasOwn(source, "order")) {
    const order = Number(source.order);
    if (!Number.isSafeInteger(order) || order < 0) throw new CategoryApiError("Order must be a non-negative whole number.");
    payload.order = order;
  }
  for (const [field, maxLength] of [["metaTitle", MAX_META_TITLE_LENGTH], ["metaDescription", MAX_META_DESCRIPTION_LENGTH]]) {
    if (Object.hasOwn(source, field)) {
      if (typeof source[field] !== "string") throw new CategoryApiError(`${field} must be text.`);
      payload[field] = source[field].trim();
      if (payload[field].length > maxLength) throw new CategoryApiError(`${field} cannot exceed ${maxLength} characters.`);
    }
  }
  if (Object.hasOwn(source, "isActive")) payload.isActive = parseBoolean(source.isActive, "isActive");
  if (image) {
    if (image.type && !image.type.startsWith("image/")) throw new CategoryApiError("Category image must be an image file.");
    if (image.size > MAX_IMAGE_BYTES) throw new CategoryApiError("Category image must be 5 MB or smaller.");
  }
  payload.image = image;
  return payload;
}

export function validateCreateCategory(payload) {
  if (!payload.name) throw new CategoryApiError("Name is required.");
}

export function validateUpdateCategory(payload) {
  const hasChanges = ["name", "order", "metaTitle", "metaDescription", "isActive"].some((field) => Object.hasOwn(payload, field)) || Boolean(payload.image);
  if (!hasChanges) throw new CategoryApiError("Provide at least one category field to update.");
}
