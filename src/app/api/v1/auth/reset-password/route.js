import crypto from "crypto";
import bcrypt from "bcryptjs";
import User from "@/models/UserModel";
import { connectDB } from "@/lib/dbConnect";
import { NextResponse } from "next/server";

const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/;
const INVALID_LINK_MESSAGE =
  "This reset link is invalid, expired, or has already been used.";

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Enter a new password." },
      { status: 400 }
    );
  }

  const token = typeof body?.token === "string" ? body.token : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const confirmPassword = typeof body?.confirmPassword === "string" ? body.confirmPassword : "";

  if (!/^[a-f0-9]{64}$/i.test(token)) {
    return NextResponse.json(
      { success: false, message: INVALID_LINK_MESSAGE },
      { status: 400 }
    );
  }
  if (!password || !confirmPassword) {
    return NextResponse.json(
      { success: false, message: "Enter a new password." },
      { status: 400 }
    );
  }
  if (password !== confirmPassword) {
    return NextResponse.json(
      { success: false, message: "Passwords do not match." },
      { status: 400 }
    );
  }
  if (password.length > 128 || !PASSWORD_PATTERN.test(password)) {
    return NextResponse.json(
      {
        success: false,
        message:
          "Use at least 8 characters with uppercase and lowercase letters, a number, and a special character (@$!%*?&).",
      },
      { status: 400 }
    );
  }

  try {
    const hashedToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");
    const saltRounds = Math.min(
      Math.max(Number.parseInt(process.env.SALT_ROUNDS, 10) || 10, 10),
      14
    );
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    await connectDB();
    const result = await User.updateOne(
      {
        resetPasswordToken: hashedToken,
        resetPasswordExpires: { $gt: new Date() },
      },
      {
        $set: { password: hashedPassword },
        $unset: {
          resetPasswordToken: 1,
          resetPasswordExpires: 1,
        },
      }
    );

    if (result.modifiedCount !== 1) {
      return NextResponse.json(
        { success: false, message: INVALID_LINK_MESSAGE },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Password updated. You can now sign in with your new password.",
    });
  } catch (error) {
    console.error(
      "Reset password request failed:",
      error?.message || "Unknown error"
    );
    return NextResponse.json(
      { success: false, message: "Unable to reset your password right now." },
      { status: 500 }
    );
  }
}

