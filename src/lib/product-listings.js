import crypto from "node:crypto";
import { cookies } from "next/headers";
import mongoose from "mongoose";
import Category from "@/models/CategoryModel";
import { verifyAuthToken } from "@/lib/auth";

export const PRODUCT_STATUSES = new Set(["active", "pending", "inactive"]);
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

export function productSuccess(fields, status = 200) {
  return Response.json(
    { success: true, ...fields },
    { status, headers: { "Cache-Control": "no-store" } }
  );
}

export function productError(message, status) {
  return Response.json(
    { success: false, message },
    { status, headers: { "Cache-Control": "no-store" } }
  );
}

export async function getProductSession() {
  const token = (await cookies()).get("token")?.value;
  return verifyAuthToken(token);
}

export function isValidProductId(value) {
  return mongoose.Types.ObjectId.isValid(value);
}

function escapeRegex(value) {
  return value.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
}

export async function resolveCategory(value) {
  const normalized = typeof value === "string" ? value.trim() : "";
  if (!normalized) return null;

  if (mongoose.Types.ObjectId.isValid(normalized)) {
    return Category.findById(normalized).select("_id name slug imageUrl isActive");
  }

  const escaped = escapeRegex(normalized);
  return Category.findOne({
    $or: [
      { slug: normalized.toLowerCase() },
      { name: { $regex: "^" + escaped + "$", $options: "i" } },
    ],
  }).select("_id name slug imageUrl isActive");
}

export function readPagination(searchParams) {
  const pageText = searchParams.get("page") || "1";
  const limitText = searchParams.get("limit") || "10";
  if (!/^\d+$/.test(pageText) || !/^\d+$/.test(limitText)) {
    return { error: "Page and limit must be positive whole numbers." };
  }

  const page = Number(pageText);
  const requestedLimit = Number(limitText);
  if (!Number.isSafeInteger(page) || page < 1) {
    return { error: "Page must be a positive whole number." };
  }
  if (!Number.isSafeInteger(requestedLimit) || requestedLimit < 1) {
    return { error: "Limit must be a positive whole number." };
  }

  return { page, limit: Math.min(requestedLimit, 100) };
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function parseNestedFormValue(formData, key, childKeys) {
  const rawValue = formData.get(key);
  if (typeof rawValue === "string" && rawValue.trim()) {
    const parsed = JSON.parse(rawValue);
    if (!isPlainObject(parsed)) throw new Error(key + " must be a JSON object.");
    return parsed;
  }

  const nested = {};
  for (const childKey of childKeys) {
    const bracketValue = formData.get(key + "[" + childKey + "]");
    const dottedValue = formData.get(key + "." + childKey);
    const value = bracketValue ?? dottedValue;
    if (typeof value === "string") nested[childKey] = value;
  }
  return Object.keys(nested).length ? nested : undefined;
}

export async function parseProductPayload(request) {
  const contentType = request.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    const body = await request.json();
    if (!isPlainObject(body)) throw new Error("Request body must be a JSON object.");
    return { ...body, imageFile: null };
  }
  if (!contentType.includes("multipart/form-data")) {
    throw new Error("Send JSON or multipart form data.");
  }

  const formData = await request.formData();
  const imagePart = formData.get("image");
  const imageFile =
    imagePart && typeof imagePart === "object" && typeof imagePart.arrayBuffer === "function"
      ? imagePart
      : null;

  return {
    title: formData.get("title"),
    description: formData.get("description"),
    category: formData.get("category"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    address: parseNestedFormValue(formData, "address", ["district", "state", "pincode"]),
    socialMedia: parseNestedFormValue(formData, "socialMedia", [
      "facebook",
      "instagram",
      "twitter",
      "linkedin",
      "website",
    ]),
    status: formData.get("status"),
    googlePlaceId: formData.get("googlePlaceId"),
    googleLastUpdated: formData.get("googleLastUpdated"),
    googleRating: formData.get("googleRating"),
    googleReviewsCount: formData.get("googleReviewsCount"),
    imageFile,
  };
}

export function validateRequiredProductFields(payload) {
  const title = typeof payload.title === "string" ? payload.title.trim() : "";
  const description =
    typeof payload.description === "string" ? payload.description.trim() : "";
  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  const phone = typeof payload.phone === "string" ? payload.phone.trim() : "";
  const address = isPlainObject(payload.address) ? payload.address : {};
  const category = typeof payload.category === "string" ? payload.category.trim() : "";

  if (!title) return { error: "Title is required." };
  if (!description) return { error: "Description is required." };
  if (!category) return { error: "Category is required." };
  if (!EMAIL_PATTERN.test(email)) return { error: "Enter a valid email address." };
  if (phone.length < 6) return { error: "Phone must contain at least 6 characters." };

  const district = typeof address.district === "string" ? address.district.trim() : "";
  const state = typeof address.state === "string" ? address.state.trim() : "";
  const pincode = typeof address.pincode === "string" ? address.pincode.trim() : "";
  if (!district || !state || pincode.length < 3) {
    return { error: "District, state, and a pincode of at least 3 characters are required." };
  }

  return {
    value: {
      title,
      description,
      category,
      email,
      phone,
      address: { district, state, pincode },
    },
  };
}

export function validateImageFile(file) {
  if (!file) return null;
  if (file.type && !file.type.startsWith("image/")) {
    return "Listing image must be an image file.";
  }
  if (file.size > MAX_IMAGE_SIZE) {
    return "Listing image must be 5 MB or smaller.";
  }
  return null;
}

function cloudinarySettings() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Image storage is not configured.");
  }
  return { cloudName, apiKey, apiSecret };
}

function signCloudinaryParams(params, apiSecret) {
  const signedText = Object.keys(params)
    .sort()
    .map((key) => key + "=" + params[key])
    .join("&");
  return crypto.createHash("sha1").update(signedText + apiSecret).digest("hex");
}

export async function uploadProductImage(file) {
  const validationError = validateImageFile(file);
  if (validationError) throw new Error(validationError);
  const { cloudName, apiKey, apiSecret } = cloudinarySettings();
  const timestamp = Math.floor(Date.now() / 1000);
  const signedParams = { folder: "listings", timestamp };
  const formData = new FormData();
  formData.set(
    "file",
    new Blob([await file.arrayBuffer()], { type: file.type || "application/octet-stream" }),
    file.name || "listing-image"
  );
  formData.set("api_key", apiKey);
  formData.set("folder", signedParams.folder);
  formData.set("timestamp", String(timestamp));
  formData.set("signature", signCloudinaryParams(signedParams, apiSecret));

  const response = await fetch(
    "https://api.cloudinary.com/v1_1/" + encodeURIComponent(cloudName) + "/image/upload",
    { method: "POST", body: formData, signal: AbortSignal.timeout(30000) }
  );
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.secure_url || !result.public_id) {
    throw new Error("Image upload failed.");
  }
  return { imageUrl: result.secure_url, imagePublicId: result.public_id };
}

export async function destroyProductImage(publicId) {
  if (!publicId) return;
  const { cloudName, apiKey, apiSecret } = cloudinarySettings();
  const timestamp = Math.floor(Date.now() / 1000);
  const signedParams = { public_id: publicId, timestamp };
  const formData = new FormData();
  formData.set("public_id", publicId);
  formData.set("api_key", apiKey);
  formData.set("timestamp", String(timestamp));
  formData.set("signature", signCloudinaryParams(signedParams, apiSecret));

  const response = await fetch(
    "https://api.cloudinary.com/v1_1/" + encodeURIComponent(cloudName) + "/image/destroy",
    { method: "POST", body: formData, signal: AbortSignal.timeout(15000) }
  );
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.result === "error") {
    throw new Error("Image cleanup failed.");
  }
}

export async function findGooglePlaceId(title, address) {
  const apiKey = process.env.GOOGLE_API_KEY;
  if (!apiKey) return "";

  const url = new URL("https://maps.googleapis.com/maps/api/place/findplacefromtext/json");
  url.searchParams.set(
    "input",
    [title, address.district, address.state].filter(Boolean).join(" ")
  );
  url.searchParams.set("inputtype", "textquery");
  url.searchParams.set("fields", "place_id");
  url.searchParams.set("key", apiKey);

  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    const result = await response.json();
    return result.candidates?.[0]?.place_id || "";
  } catch {
    return "";
  }
}

