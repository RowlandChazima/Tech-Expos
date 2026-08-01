import { HydratedDocument, Model, model, models, Schema } from "mongoose";

export interface EventAttributes {
  title: string;
  slug: string;
  description: string;
  overview: string;
  image: string;
  venue: string;
  location: string;
  date: string;
  time: string;
  mode: string;
  audience: string;
  agenda: string[];
  organizer: string;
  tags: string[];
}

type EventDocument = HydratedDocument<EventAttributes>;

const isNonEmptyString = (value: string): boolean =>
  typeof value === "string" && value.trim().length > 0;

const formatSlug = (title: string): string =>
  title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const formatDate = (value: string): string => {
  const parsedDate = new Date(value);

  if (Number.isNaN(parsedDate.getTime())) {
    throw new Error("Event date must be a valid date string.");
  }

  return parsedDate.toISOString();
};

const formatTime = (value: string): string => {
  const trimmedValue = value.trim();
  const amPmMatch = trimmedValue.match(/^(\d{1,2})(?::(\d{2}))?\s*([ap]m)$/i);

  if (amPmMatch) {
    const hours = Number(amPmMatch[1]);
    const minutes = Number(amPmMatch[2] ?? "00");
    const meridiem = amPmMatch[3].toLowerCase();

    if (hours < 1 || hours > 12 || minutes < 0 || minutes > 59) {
      throw new Error("Event time must be a valid clock time.");
    }

    const normalizedHours = meridiem === "pm" ? (hours % 12) + 12 : hours % 12;

    return `${String(normalizedHours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
  }

  const twentyFourHourMatch = trimmedValue.match(/^(\d{1,2}):(\d{2})$/);

  if (twentyFourHourMatch) {
    const hours = Number(twentyFourHourMatch[1]);
    const minutes = Number(twentyFourHourMatch[2]);

    if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
      throw new Error("Event time must be a valid 24-hour time.");
    }

    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
  }

  throw new Error("Event time must use a 24-hour or AM/PM time format.");
};

const nonEmptyStringArray = (values: string[]): boolean =>
  Array.isArray(values) && values.length > 0 && values.every(isNonEmptyString);

const eventSchema = new Schema<EventAttributes>(
  {
    title: {
      type: String,
      required: [true, "Event title is required"],
      trim: true,
      validate: {
        validator: isNonEmptyString,
        message: "Event title cannot be empty",
      },
    },
    slug: {
      type: String,
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Event description is required"],
      trim: true,
      validate: {
        validator: isNonEmptyString,
        message: "Event description cannot be empty",
      },
    },
    overview: {
      type: String,
      required: [true, "Event overview is required"],
      trim: true,
      validate: {
        validator: isNonEmptyString,
        message: "Event overview cannot be empty",
      },
    },
    image: {
      type: String,
      required: [true, "Event image is required"],
      trim: true,
      validate: {
        validator: isNonEmptyString,
        message: "Event image cannot be empty",
      },
    },
    venue: {
      type: String,
      required: [true, "Event venue is required"],
      trim: true,
      validate: {
        validator: isNonEmptyString,
        message: "Event venue cannot be empty",
      },
    },
    location: {
      type: String,
      required: [true, "Event location is required"],
      trim: true,
      validate: {
        validator: isNonEmptyString,
        message: "Event location cannot be empty",
      },
    },
    date: {
      type: String,
      required: [true, "Event date is required"],
      trim: true,
      validate: {
        validator: isNonEmptyString,
        message: "Event date cannot be empty",
      },
    },
    time: {
      type: String,
      required: [true, "Event time is required"],
      trim: true,
      validate: {
        validator: isNonEmptyString,
        message: "Event time cannot be empty",
      },
    },
    mode: {
      type: String,
      required: [true, "Event mode is required"],
      trim: true,
      validate: {
        validator: isNonEmptyString,
        message: "Event mode cannot be empty",
      },
    },
    audience: {
      type: String,
      required: [true, "Event audience is required"],
      trim: true,
      validate: {
        validator: isNonEmptyString,
        message: "Event audience cannot be empty",
      },
    },
    agenda: {
      type: [String],
      required: [true, "Event agenda is required"],
      validate: {
        validator: nonEmptyStringArray,
        message: "Event agenda must contain at least one non-empty item",
      },
    },
    organizer: {
      type: String,
      required: [true, "Event organizer is required"],
      trim: true,
      validate: {
        validator: isNonEmptyString,
        message: "Event organizer cannot be empty",
      },
    },
    tags: {
      type: [String],
      required: [true, "Event tags are required"],
      validate: {
        validator: nonEmptyStringArray,
        message: "Event tags must contain at least one non-empty item",
      },
    },
  },
  {
    timestamps: true,
  },
);

// Keep the slug unique while still deriving it from the event title.
eventSchema.index({ slug: 1 }, { unique: true });

eventSchema.pre("save", function (this: EventDocument) {
  if (this.isNew || this.isModified("title")) {
    this.slug = formatSlug(this.title);
  }

  // Normalize schedule fields before the document is persisted.
  this.date = formatDate(this.date);
  this.time = formatTime(this.time);
});

export const Event =
  (models.Event as Model<EventAttributes> | undefined) ??
  model<EventAttributes>("Event", eventSchema);
