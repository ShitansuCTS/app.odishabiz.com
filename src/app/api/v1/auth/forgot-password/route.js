import crypto from "crypto";
import { Resend } from "resend";
import User from "@/models/UserModel";
import { connectDB } from "@/lib/dbConnect";
import { NextResponse } from "next/server";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESET_TOKEN_LIFETIME_MS = 15 * 60 * 1000;
const GENERIC_MESSAGE =
  "If an account matches that email, we will send a password reset link.";

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Enter a valid email address." },
      { status: 400 }
    );
  }

  const email =
    typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!email || email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return NextResponse.json(
      { success: false, message: "Enter a valid email address." },
      { status: 400 }
    );
  }

  const baseUrl = process.env.BASE_URL;
  const resendApiKey = process.env.RESEND_API_KEY;
  if (!baseUrl || !resendApiKey) {
    console.error("Password reset is missing mail configuration.");
    return NextResponse.json(
      { success: false, message: "Password reset is temporarily unavailable." },
      { status: 503 }
    );
  }

  try {
    const appUrl = new URL(baseUrl);
    await connectDB();
    const user = await User.findOne({ email }).select("_id");

    if (user) {
      const resetToken = crypto.randomBytes(32).toString("hex");
      const hashedToken = crypto
        .createHash("sha256")
        .update(resetToken)
        .digest("hex");
      const tokenExpiry = new Date(Date.now() + RESET_TOKEN_LIFETIME_MS);

      await User.updateOne(
        { _id: user._id },
        {
          $set: {
            resetPasswordToken: hashedToken,
            resetPasswordExpires: tokenExpiry,
          },
        }
      );

      const resetUrl = new URL(
        "/auth/cover/reset-password?token=" + encodeURIComponent(resetToken),
        appUrl
      ).toString();

      try {
        const resend = new Resend(resendApiKey);
        const result = await resend.emails.send({
          from:
            process.env.RESEND_FROM_EMAIL ||
            "Odisha Biz <noreply@odishabiz.com>",
          to: email,
          subject: "Reset your Odisha Biz password",
          html: [
            '<div style="font-family:Arial,sans-serif;line-height:1.6;color:#172033">',
            "<h2>Reset your password</h2>",
            "<p>We received a request to reset the password for your Odisha Biz account.</p>",
            '<p><a href="',
            resetUrl,
            '" style="display:inline-block;padding:12px 18px;background:#111827;color:#fff;text-decoration:none;border-radius:6px">Reset password</a></p>',
            "<p>This link expires in 15 minutes and can only be used once. If you did not request this, you can ignore this email.</p>",
            "</div>",
          ].join(""),
        });

        if (result.error) throw new Error(result.error.message);
      } catch (error) {
        await User.updateOne(
          {
            _id: user._id,
            resetPasswordToken: hashedToken,
          },
          {
            $unset: {
              resetPasswordToken: 1,
              resetPasswordExpires: 1,
            },
          }
        );
        console.error(
          "Password reset email delivery failed:",
          error?.message || "Unknown error"
        );
      }
    }

    return NextResponse.json({ success: true, message: GENERIC_MESSAGE });
  } catch (error) {
    console.error(
      "Forgot password request failed:",
      error?.message || "Unknown error"
    );
    return NextResponse.json(
      { success: false, message: "Unable to process the request right now." },
      { status: 500 }
    );
  }
}
