import { NextRequest, NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? "";

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const body = await request.json();
    const { token } = body;

    if (!token) {
      return NextResponse.json({ error: "Token is required." }, { status: 400 });
    }

    // 1. Find invite
    const invite = await prisma.workspaceInvite.findUnique({
      where: { token },
      include: { workspace: true },
    });

    if (!invite) {
      return NextResponse.json({ error: "Invalid invite token." }, { status: 404 });
    }

    // 2. Validate invite status and expiry
    if (invite.status === "ACCEPTED") {
      return NextResponse.json({ error: "This invite has already been accepted." }, { status: 400 });
    }
    if (invite.status === "REVOKED") {
      return NextResponse.json({ error: "This invite has been revoked." }, { status: 400 });
    }
    if (new Date() > invite.expiresAt) {
      // Auto-update to expired if we notice it
      if (invite.status === "PENDING") {
        await prisma.workspaceInvite.update({
          where: { id: invite.id },
          data: { status: "EXPIRED" },
        });
      }
      return NextResponse.json({ error: "This invite has expired." }, { status: 400 });
    }

    // 3. Ensure user exists in our DB (sync if necessary)
    let user = await prisma.user.findUnique({ where: { clerkId: userId } });
    if (!user) {
      const clerkUser = await currentUser();
      if (!clerkUser) {
        return NextResponse.json({ error: "Could not fetch Clerk user details." }, { status: 500 });
      }

      const email = clerkUser.emailAddresses?.[0]?.emailAddress ?? "";
      const name = [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") || null;
      const imageUrl = clerkUser.imageUrl ?? null;
      const role = email === ADMIN_EMAIL ? "ADMIN" : "CLIENT";

      user = await prisma.user.create({
        data: { clerkId: userId, email, name, imageUrl, role },
      });
    }

    // 4. Accept invite transactionally
    await prisma.$transaction([
      prisma.workspaceInvite.update({
        where: { id: invite.id },
        data: { status: "ACCEPTED", acceptedById: user.id },
      }),
      // Assign user as the client for this workspace
      prisma.workspace.update({
        where: { id: invite.workspaceId },
        data: { clientId: user.id },
      }),
    ]);

    return NextResponse.json({
      success: true,
      workspace: { id: invite.workspace.id, name: invite.workspace.name },
    });
  } catch (error) {
    console.error("[POST /api/invites/accept]", error);
    return NextResponse.json({ error: "Failed to accept invite." }, { status: 500 });
  }
}
