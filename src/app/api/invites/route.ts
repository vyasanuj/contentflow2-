import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { sendInviteEmail } from "@/lib/email";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? "";

export async function GET() {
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

    const invites = await prisma.workspaceInvite.findMany({
      include: {
        workspace: { select: { id: true, name: true } },
        acceptedBy: { select: { id: true, email: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ invites });
  } catch (error) {
    console.error("[GET /api/invites]", error);
    return NextResponse.json({ error: "Failed to fetch invites." }, { status: 500 });
  }
}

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
    const { email, workspaceId } = body;

    if (!email || !workspaceId) {
      return NextResponse.json(
        { error: "email and workspaceId are required." },
        { status: 400 }
      );
    }

    // Check if a pending invite already exists for this email+workspace
    const existingInvite = await prisma.workspaceInvite.findFirst({
      where: {
        email,
        workspaceId,
        status: "PENDING",
      },
    });

    if (existingInvite) {
      return NextResponse.json(
        { error: "A pending invite already exists for this email and workspace." },
        { status: 400 }
      );
    }

    const workspace = await prisma.workspace.findUnique({
      where: { id: workspaceId },
      select: { name: true },
    });

    if (!workspace) {
      return NextResponse.json({ error: "Workspace not found." }, { status: 404 });
    }

    // Create invite (expires in 7 days)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    const invite = await prisma.workspaceInvite.create({
      data: {
        email,
        workspaceId,
        expiresAt,
      },
      include: {
        workspace: { select: { id: true, name: true } },
      },
    });

    // Send email
    const emailResult = await sendInviteEmail({
      email,
      workspaceName: workspace.name,
      token: invite.token,
    });

    if (!emailResult.success) {
      console.error("Failed to send invite email:", emailResult.error);
      // We could optionally delete the invite or mark it failed, but let's just return a warning
      return NextResponse.json({
        invite,
        warning: "Invite created, but failed to send email. You can copy the link manually.",
      }, { status: 201 });
    }

    return NextResponse.json({ invite }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/invites]", error);
    return NextResponse.json({ error: "Failed to create invite." }, { status: 500 });
  }
}
