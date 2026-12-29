import jwt from "jsonwebtoken";

const ALLOWED_ROLES = new Set(["admin", "user"]);

export function verifyAuthToken(token) {
  const secret = process.env.JWT_SECRET;
  if (!token || !secret) return null;

  try {
    const payload = jwt.verify(token, secret);
    if (typeof payload !== "object" || !payload.id || !ALLOWED_ROLES.has(payload.role)) {
      return null;
    }
    return { id: String(payload.id), role: payload.role };
  } catch {
    return null;
  }
}

export function authCookieOptions(maxAge) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  };
}
