import crypto from "node:crypto";

function settings() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) throw new Error("Category image storage is not configured.");
  return { cloudName, apiKey, apiSecret };
}

function signature(params, apiSecret) {
  const value = Object.keys(params).sort().map((key) => `${key}=${params[key]}`).join("&");
  return crypto.createHash("sha1").update(value + apiSecret).digest("hex");
}

export async function uploadCategoryImage(file) {
  const { cloudName, apiKey, apiSecret } = settings();
  const timestamp = Math.floor(Date.now() / 1000);
  const signedParams = { folder: "categories", timestamp };
  const body = new FormData();
  body.set("file", new Blob([await file.arrayBuffer()], { type: file.type || "application/octet-stream" }), file.name || "category-image");
  body.set("api_key", apiKey);
  body.set("folder", signedParams.folder);
  body.set("timestamp", String(timestamp));
  body.set("signature", signature(signedParams, apiSecret));
  const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`, { method: "POST", body, signal: AbortSignal.timeout(30000) });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.secure_url || !result.public_id) throw new Error("Category image upload failed.");
  return { imageUrl: result.secure_url, imagePublicId: result.public_id };
}

export async function destroyCategoryImage(publicId) {
  if (!publicId) return;
  const { cloudName, apiKey, apiSecret } = settings();
  const timestamp = Math.floor(Date.now() / 1000);
  const signedParams = { public_id: publicId, timestamp };
  const body = new FormData();
  body.set("public_id", publicId);
  body.set("api_key", apiKey);
  body.set("timestamp", String(timestamp));
  body.set("signature", signature(signedParams, apiSecret));
  const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/destroy`, { method: "POST", body, signal: AbortSignal.timeout(15000) });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.result === "error") throw new Error("Category image cleanup failed.");
}
