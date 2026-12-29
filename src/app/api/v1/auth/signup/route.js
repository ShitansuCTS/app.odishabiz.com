
import User from "@/models/UserModel";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/dbConnect";
import { NextResponse } from "next/server";


export async function POST(req) {
    try {
        // 1. Connect to MongoDB
        await connectDB();

        // 2. Parse request body
        const body = await req.json();
        const { name, email, password } = body;

        // 3. Validate required fields
        if (!name?.trim() || !email?.trim() || !password) {
            return NextResponse.json(
                { success: false, message: "All fields are required." },
                { status: 400 }
            );
        }

        // 4. Normalize input
        const normalizedName = name.trim();
        const normalizedEmail = email.trim().toLowerCase();

        // 5. Validate name
        if (normalizedName.length < 2 || normalizedName.length > 100) {
            return NextResponse.json(
                { success: false, message: "Name must be between 2 and 100 characters." },
                { status: 400 }
            );
        }

        // 6. Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(normalizedEmail)) {
            return NextResponse.json(
                { success: false, message: "Please enter a valid email address." },
                { status: 400 }
            );
        }

        // 7. Validate password strength
        const passwordRegex =
            /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/;

        if (!passwordRegex.test(password)) {
            return NextResponse.json(
                {
                    success: false,
                    message:
                        "Password must contain at least 8 characters, uppercase, lowercase, a number, and a special character (@$!%*?&).",
                },
                { status: 400 }
            );
        }

        // 8. Check whether the user already exists
        const existingUser = await User.findOne({
            email: normalizedEmail,
        });

        if (existingUser) {
            return NextResponse.json(
                { success: false, message: "User already exists." },
                { status: 409 }
            );
        }

        // 9. Hash password securely
        const saltRounds = Math.min(
            Math.max(Number.parseInt(process.env.SALT_ROUNDS, 10) || 10, 10),
            14
        );

        const hashedPassword = await bcrypt.hash(password, saltRounds);

        // 10. Create new user
        // Public signup always creates a regular user.
        // Never accept the role from the frontend.
        const newUser = await User.create({
            name: normalizedName,
            email: normalizedEmail,
            password: hashedPassword,
            role: "user",
        });

        // 11. Return safe user information
        // Never expose the password hash or sensitive database fields.
        return NextResponse.json(
            {
                success: true,
                message: "Signup successful.",
                user: {
                    id: newUser._id.toString(),
                    name: newUser.name,
                    email: newUser.email,
                    role: newUser.role,
                },
            },
            { status: 201 }
        );
    } catch (error) {
        // 12. Handle duplicate email race conditions
        if (error.code === 11000) {
            return NextResponse.json(
                { success: false, message: "User already exists." },
                { status: 409 }
            );
        }

        // 13. Log unexpected server errors
        console.error("Signup API Error:", error);

        return NextResponse.json(
            {
                success: false,
                message: "Internal server error. Please try again later.",
            },
            { status: 500 }
        );
    }
}
