// app/api/auth/sync/route.ts
//
// Called by the client after Clerk sign-in to ensure the user exists in our DB.
// Creates the user record if it doesn't exist, or updates name/imageUrl if it does.
// ─────────────────────────────────────────────────────────────────────────────

import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? "";

export async function POST() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const clerkUser = await currentUser();
    if (!clerkUser) {
      return NextResponse.json(
        { error: "Could not fetch Clerk user." },
        { status: 500 }
      );
    }

    const email =
      clerkUser.emailAddresses?.[0]?.emailAddress ?? "";
    const name =
      [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") ||
      null;
    const imageUrl = clerkUser.imageUrl ?? null;

    const isAdmin = email === ADMIN_EMAIL;
    const role = isAdmin ? "ADMIN" : "CLIENT";

    const user = await prisma.user.upsert({
      where: { clerkId: userId },
      create: {
        clerkId: userId,
        email,
        name,
        imageUrl,
        role,
      },
      update: {
        email,
        name,
        imageUrl,
        role,
      },
    });

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        isAdmin,
      },
      created: true,
    });
  } catch (error) {
    console.error("[POST /api/auth/sync]", error);
    return NextResponse.json(
      { error: "Failed to sync user." },
      { status: 500 }
    );
  }
}
