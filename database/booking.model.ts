import {
  HydratedDocument,
  Model,
  Types,
  model,
  models,
  Schema,
} from "mongoose";

import { Event } from "./event.model";

export interface BookingAttributes {
  eventId: Types.ObjectId;
  email: string;
}

type BookingDocument = HydratedDocument<BookingAttributes>;

const isValidEmail = (value: string): boolean =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim().toLowerCase());

const bookingSchema = new Schema<BookingAttributes>(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: "Event",
      required: [true, "Event reference is required"],
      index: true,
    },
    email: {
      type: String,
      required: [true, "Booking email is required"],
      trim: true,
      lowercase: true,
      validate: {
        validator: isValidEmail,
        message: "Booking email must be a valid email address",
      },
    },
  },
  {
    timestamps: true,
  },
);

// Index bookings by event for faster lookups and report queries.
bookingSchema.index({ eventId: 1 });

bookingSchema.pre("save", async function (this: BookingDocument) {
  // Reject bookings that point at a missing event before the write completes.
  if (this.isNew || this.isModified("eventId")) {
    const eventExists = await Event.exists({ _id: this.eventId });

    if (!eventExists) {
      throw new Error("Cannot create a booking for a missing event.");
    }
  }
});

export const Booking =
  (models.Booking as Model<BookingAttributes> | undefined) ??
  model<BookingAttributes>("Booking", bookingSchema);
