import { NextRequest, NextResponse } from "next/server";

import { connectToDatabase } from "@/lib/mongodb";
import { Event } from "@/database";

type RouteContext = {
  params: Promise<{ slug?: string }> | { slug?: string };
};

type EventSlugResponse = {
  message: string;
  event?: unknown;
};

const isValidSlug = (slug: string): boolean =>
  /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);

export async function GET(
  _request: NextRequest,
  context: RouteContext,
): Promise<NextResponse<EventSlugResponse>> {
  try {
    const { slug } = await context.params;

    if (!slug || typeof slug !== "string") {
      return NextResponse.json(
        { message: "Slug is required." },
        { status: 400 },
      );
    }

    const normalizedSlug = slug.trim().toLowerCase();

    if (!normalizedSlug || !isValidSlug(normalizedSlug)) {
      return NextResponse.json(
        { message: "Invalid slug format." },
        { status: 400 },
      );
    }

    await connectToDatabase();

    const event = await Event.findOne({ slug: normalizedSlug }).lean().exec();

    if (!event) {
      return NextResponse.json(
        { message: "Event not found." },
        { status: 404 },
      );
    }

    return NextResponse.json(
      { message: "Event fetched successfully.", event },
      { status: 200 },
    );
  } catch (error) {
    console.error("Failed to fetch event by slug:", error);

    return NextResponse.json(
      {
        message: "Failed to fetch event.",
        event: undefined,
      },
      { status: 500 },
    );
  }
}
