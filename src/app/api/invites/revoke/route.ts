import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? "";

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { clerkId: userId },
      select: { id: true, email: true },
    });

    if (!user || user.email !== ADMIN_EMAIL) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const body = await request.json();
    const { inviteId } = body;

    if (!inviteId) {
      return NextResponse.json({ error: "inviteId is required." }, { status: 400 });
    }

    const invite = await prisma.workspaceInvite.findUnique({ where: { id: inviteId } });

    if (!invite) {
      return NextResponse.json({ error: "Invite not found." }, { status: 404 });
    }

    if (invite.status !== "PENDING") {
      return NextResponse.json(
        { error: `Cannot revoke invite with status: ${invite.status}` },
        { status: 400 }
      );
    }

    const updatedInvite = await prisma.workspaceInvite.update({
      where: { id: inviteId },
      data: { status: "REVOKED" },
    });

    return NextResponse.json({ success: true, invite: updatedInvite });
  } catch (error) {
    console.error("[POST /api/invites/revoke]", error);
    return NextResponse.json({ error: "Failed to revoke invite." }, { status: 500 });
  }
}
