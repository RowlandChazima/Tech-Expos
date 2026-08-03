import { NextRequest, NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";

import { Event } from "@/database/event.model";
import { connectToDatabase } from "@/lib/mongodb";

type EventPayload = {
  title: string;
  description: string;
  overview: string;
  venue: string;
  location: string;
  date: string;
  time: string;
  mode: string;
  audience: string;
  organizer: string;
  agenda: string[];
  tags: string[];
  image: string;
};

type ApiError = Error & {
  http_code?: number;
  code?: string;
};

let isCloudinaryConfigured = false;

const getRequiredTextField = (
  formData: FormData,
  fieldName: keyof Omit<EventPayload, "agenda" | "tags" | "image">,
): string | null => {
  const value = formData.get(fieldName);

  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : null;
};

const getListField = (
  formData: FormData,
  fieldName: "agenda" | "tags",
): string[] =>
  formData.getAll(fieldName).flatMap((value) =>
    typeof value === "string"
      ? value
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean)
      : [],
  );

const getErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : "Unknown error";

const getErrorStatus = (error: unknown): number => {
  if (error && typeof error === "object") {
    const typedError = error as ApiError;

    if (typeof typedError.http_code === "number") {
      return typedError.http_code;
    }

    if (typedError.name === "ValidationError") {
      return 400;
    }
  }

  return 500;
};

const configureCloudinary = (): void => {
  if (isCloudinaryConfigured) {
    return;
  }

  const {
    CLOUDINARY_URL,
    CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET,
  } = process.env;

  if (CLOUDINARY_CLOUD_NAME && CLOUDINARY_API_KEY && CLOUDINARY_API_SECRET) {
    cloudinary.config({
      cloud_name: CLOUDINARY_CLOUD_NAME,
      api_key: CLOUDINARY_API_KEY,
      api_secret: CLOUDINARY_API_SECRET,
      secure: true,
    });
    isCloudinaryConfigured = true;
    return;
  }

  if (CLOUDINARY_URL) {
    const parsedUrl = new URL(CLOUDINARY_URL);

    cloudinary.config({
      cloud_name: parsedUrl.hostname,
      api_key: decodeURIComponent(parsedUrl.username),
      api_secret: decodeURIComponent(parsedUrl.password),
      secure: true,
    });
    isCloudinaryConfigured = true;
    return;
  }

  throw new Error(
    "Cloudinary is not configured. Set CLOUDINARY_URL or CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.",
  );
};

export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();
    configureCloudinary();

    const formData = await req.formData();

    const title = getRequiredTextField(formData, "title");
    const description = getRequiredTextField(formData, "description");
    const overview = getRequiredTextField(formData, "overview");
    const venue = getRequiredTextField(formData, "venue");
    const location = getRequiredTextField(formData, "location");
    const date = getRequiredTextField(formData, "date");
    const time = getRequiredTextField(formData, "time");
    const mode = getRequiredTextField(formData, "mode");
    const audience = getRequiredTextField(formData, "audience");
    const organizer = getRequiredTextField(formData, "organizer");
    const agenda = getListField(formData, "agenda");
    const tags = getListField(formData, "tags");

    const requiredFields = [
      title,
      description,
      overview,
      venue,
      location,
      date,
      time,
      mode,
      audience,
      organizer,
    ];

    if (requiredFields.some((field) => field === null)) {
      return NextResponse.json(
        { message: "One or more required event fields are missing or empty." },
        { status: 400 },
      );
    }

    if (agenda.length === 0 || tags.length === 0) {
      return NextResponse.json(
        {
          message: "Agenda and tags must contain at least one value.",
        },
        { status: 400 },
      );
    }

    const file = formData.get("image");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { message: "A valid image file is required." },
        { status: 400 },
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const uploadResult = await new Promise<{ secure_url: string }>(
      (resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          { resource_type: "image", folder: "dev-events" },
          (error, result) => {
            if (error) {
              reject(error);
              return;
            }

            if (!result?.secure_url) {
              reject(
                new Error("Cloudinary upload did not return a secure URL."),
              );
              return;
            }

            resolve({ secure_url: result.secure_url });
          },
        );

        uploadStream.end(buffer);
      },
    );

    const event: EventPayload = {
      title: title!,
      description: description!,
      overview: overview!,
      venue: venue!,
      location: location!,
      date: date!,
      time: time!,
      mode: mode!,
      audience: audience!,
      organizer: organizer!,
      agenda,
      tags,
      image: uploadResult.secure_url,
    };

    const createdEvent = await Event.create(event);

    return NextResponse.json(
      { message: "Event created successfully.", event: createdEvent },
      { status: 201 },
    );
  } catch (error) {
    console.error("Event creation failed:", error);

    const status = getErrorStatus(error);

    return NextResponse.json(
      {
        message:
          status === 500
            ? "Internal Server Error. Event creation failed."
            : "Event creation failed.",
        error: getErrorMessage(error),
      },
      { status },
    );
  }
}

export async function GET() {
  try {
    await connectToDatabase();
    const events = await Event.find().sort({ createdAt: -1 });

    return NextResponse.json(
      { message: "Events fetched successfully", events: events },
      { status: 200 },
    );
  } catch (error) {
    return NextResponse.json(
      { message: "Event fetching failed", error: error },
      { status: 500 },
    );
  }
}
