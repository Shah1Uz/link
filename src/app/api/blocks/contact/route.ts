import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const contactSubmitSchema = z.object({
  profileId: z.string().min(1),
  name: z.string().trim().min(1, "Name is required").max(80),
  email: z.string().trim().email("Please enter a valid email"),
  phone: z.string().trim().max(40).optional(),
  subject: z.string().trim().max(120).optional(),
  message: z.string().trim().min(2, "Please write a message").max(1500),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = contactSubmitSchema.parse(body);

    const profile = await prisma.profile.findUnique({
      where: { id: parsed.profileId },
      select: { id: true, isPublished: true, contactFormEnabled: true },
    });

    if (!profile || !profile.isPublished || !profile.contactFormEnabled) {
      return NextResponse.json(
        { error: "Contact form is currently closed" },
        { status: 404 }
      );
    }

    const created = await prisma.contactSubmission.create({
      data: {
        profileId: profile.id,
        name: parsed.name,
        email: parsed.email,
        phone: parsed.phone || null,
        subject: parsed.subject || null,
        message: parsed.message,
      },
      select: { id: true, createdAt: true },
    });

    return NextResponse.json({ success: true, id: created.id }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to send inquiry" },
      { status: 400 }
    );
  }
}
