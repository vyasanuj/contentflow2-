// app/api/auth/me/route.ts
//
// Returns the current signed-in user's profile + role.
// Used by the frontend to decide Admin vs Client view.
// ─────────────────────────────────────────────────────────────────────────────

import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? "";

export async function GET() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in." },
        { status: 401 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { clerkId: userId },
      select: { id: true, email: true, name: true, role: true, imageUrl: true },
    });

    if (!user) {
      return NextResponse.json(
        { error: "User not found. Make sure your account is synced." },
        { status: 404 }
      );
    }

    const isAdmin = user.email === ADMIN_EMAIL;

    return NextResponse.json({
      user: {
        ...user,
        isAdmin,
      },
    });
  } catch (error) {
    console.error("[GET /api/auth/me]", error);
    return NextResponse.json(
      { error: "Failed to fetch user profile." },
      { status: 500 }
    );
  }
}
