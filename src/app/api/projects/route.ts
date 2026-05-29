// app/api/projects/route.ts
//
// GET  → list all projects (admin sees all, client sees only theirs)
// POST → create a new project (admin only)
// ─────────────────────────────────────────────────────────────────────────────

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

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

    if (!user) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const isAdmin = user.email === ADMIN_EMAIL;

    const projects = await prisma.project.findMany({
      ...(isAdmin
        ? {}
        : { where: { workspace: { clientId: user.id } } }),
      include: {
        workspace: { select: { id: true, name: true } },
        rawVideo: { select: { id: true, fileName: true, cloudinaryUrl: true } },
        finalVideo: { select: { id: true, fileName: true, cloudinaryUrl: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ projects });
  } catch (error) {
    console.error("[GET /api/projects]", error);
    return NextResponse.json(
      { error: "Failed to fetch projects." },
      { status: 500 }
    );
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
      return NextResponse.json(
        { error: "Forbidden. Only admin can create projects." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { name, description, workspaceId } = body;

    if (!name || !workspaceId) {
      return NextResponse.json(
        { error: "name and workspaceId are required." },
        { status: 400 }
      );
    }

    const project = await prisma.project.create({
      data: { name, description: description ?? null, workspaceId },
    });

    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/projects]", error);
    return NextResponse.json(
      { error: "Failed to create project." },
      { status: 500 }
    );
  }
}
