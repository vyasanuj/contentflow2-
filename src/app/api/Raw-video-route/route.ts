// app/api/upload/raw-video/route.ts
//
// Who can upload : ADMIN  ✅  |  CLIENT ✅ (only to their own workspace projects)
// Cloudinary folder   : "raw-videos"
// Cloudinary public_id: "{projectName} raw video"
// DB fileName         : "{projectName} raw video"
// ─────────────────────────────────────────────────────────────────────────────

import { NextRequest, NextResponse } from "next/server";
import { auth }                      from "@clerk/nextjs/server";
import { prisma }                    from "@/lib/prisma";
import {
  cloudinaryEnvCheck,
  uploadVideoToCloudinary,
} from "@/lib/cloudinary";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? "";
const MAX_FILE_SIZE_BYTES = 500 * 1024 * 1024; // 500 MB hard cap

export async function POST(request: NextRequest) {
  try {
    // ── 1. Cloudinary env guard ─────────────────────────────────────────────
    const envError = cloudinaryEnvCheck();
    if (envError) {
      return NextResponse.json({ error: envError }, { status: 500 });
    }

    // ── 2. Auth — must be signed in ────────────────────────────────────────
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized. Please sign in." }, { status: 401 });
    }

    // ── 3. Resolve user from DB ─────────────────────────────────────────────
    const user = await prisma.user.findUnique({
      where: { clerkId: userId },
      select: { id: true, email: true, role: true },
    });

    if (!user) {
      return NextResponse.json(
        { error: "User not found. Make sure your account is synced." },
        { status: 404 }
      );
    }

    const isAdmin = user.email === ADMIN_EMAIL;

    // ── 4. Parse multipart form ─────────────────────────────────────────────
    const formData  = await request.formData();
    const file      = formData.get("file")      as File   | null;
    const projectId = formData.get("projectId") as string | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    if (!projectId) {
      return NextResponse.json({ error: "projectId is required." }, { status: 400 });
    }

    // ── 5. File size guard ──────────────────────────────────────────────────
    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: `File exceeds the ${MAX_FILE_SIZE_BYTES / 1024 / 1024} MB limit.` },
        { status: 413 }
      );
    }

    // ── 6. Validate file is a video ─────────────────────────────────────────
    if (!file.type.startsWith("video/")) {
      return NextResponse.json(
        { error: "Invalid file type. Only video files are accepted." },
        { status: 422 }
      );
    }

    // ── 7. Fetch the project + its workspace ────────────────────────────────
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        workspace: {
          select: { id: true, clientId: true },
        },
        rawVideo: true,
      },
    });

    if (!project) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    // ── 8. Authorisation ────────────────────────────────────────────────────
    //   Admin   → can upload to any project
    //   Client  → can only upload to a project whose workspace they belong to
    if (!isAdmin) {
      const isWorkspaceClient = project.workspace.clientId === user.id;
      if (!isWorkspaceClient) {
        return NextResponse.json(
          { error: "Forbidden. You do not have access to this project." },
          { status: 403 }
        );
      }
    }

    // ── 9. Build Cloudinary identifiers ────────────────────────────────────
    //   Convention: "{projectName} raw video"
    const publicId = `${project.name} raw video`;

    // ── 10. Upload to Cloudinary ────────────────────────────────────────────
    const bytes  = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const cloudinaryResult = await uploadVideoToCloudinary(
      buffer,
      publicId,
      "raw-videos"
    );

    // ── 11. Upsert RawVideo in DB ───────────────────────────────────────────
    //   upsert so re-uploads (overwrite) keep a single DB row per project
    const rawVideo = await prisma.rawVideo.upsert({
      where: { projectId },
      create: {
        projectId,
        fileName:           publicId,                       // "{projectName} raw video"
        cloudinaryPublicId: cloudinaryResult.public_id,
        cloudinaryUrl:      cloudinaryResult.secure_url,
        format:             cloudinaryResult.format ?? null,
        durationSeconds:    cloudinaryResult.duration ?? null,
        sizeBytes:          BigInt(cloudinaryResult.bytes),
        width:              cloudinaryResult.width  ?? null,
        height:             cloudinaryResult.height ?? null,
      },
      update: {
        // Overwritten — refresh all metadata
        fileName:           publicId,
        cloudinaryPublicId: cloudinaryResult.public_id,
        cloudinaryUrl:      cloudinaryResult.secure_url,
        format:             cloudinaryResult.format ?? null,
        durationSeconds:    cloudinaryResult.duration ?? null,
        sizeBytes:          BigInt(cloudinaryResult.bytes),
        width:              cloudinaryResult.width  ?? null,
        height:             cloudinaryResult.height ?? null,
      },
    });

    // BigInt is not JSON-serialisable — convert before responding
    return NextResponse.json({
      success: true,
      rawVideo: {
        ...rawVideo,
        sizeBytes: rawVideo.sizeBytes?.toString() ?? null,
      },
    });
  } catch (error) {
    console.error("[POST /api/upload/raw-video]", error);
    return NextResponse.json(
      { error: "Raw video upload failed. Please try again." },
      { status: 500 }
    );
  }
}