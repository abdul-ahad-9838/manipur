// Admin-only: returns all event gallery items including inactive ones
import { protect } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import EventsGallery from "@/models/EventsGallery";
import mongoose from "mongoose";
import { NextResponse } from "next/server";

export async function GET(request) {
  try {
    const user = await protect(request);
    if (!user) {
      return NextResponse.json({ message: "Not authorized" }, { status: 401 });
    }

    await dbConnect();

    const { searchParams } = new URL(request.url);
    const eventId = searchParams.get("eventId");

    const filter = {};
    if (eventId) {
      if (!mongoose.Types.ObjectId.isValid(eventId)) {
        return NextResponse.json(
          { message: "Invalid event ID" },
          { status: 400 },
        );
      }
      filter.event = eventId;
    }

    const events = await EventsGallery.find(filter)
      .populate("event", "title coverImage eventDate isActive")
      .sort({ order: 1, createdAt: 1 });

    return NextResponse.json(events);
  } catch (error) {
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
