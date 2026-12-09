import { NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import EventsGallery from "@/models/EventsGallery";
import Event from "@/models/Event";
import { protect } from "@/lib/auth";

export async function GET(request) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const eventId = searchParams.get("eventId");

    const filter = { isActive: { $ne: false } };

    if (eventId) {
      if (!mongoose.Types.ObjectId.isValid(eventId)) {
        return NextResponse.json(
          { message: "Invalid event ID" },
          { status: 400 },
        );
      }

      filter.event = eventId;
    }

    const items = await EventsGallery.find(filter)
      .populate("event", "title coverImage eventDate isActive")
      .sort({ order: 1, createdAt: 1 });

    return NextResponse.json(items);
  } catch (error) {
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const user = await protect(request);

    if (!user) {
      return NextResponse.json({ message: "Not authorized" }, { status: 401 });
    }

    await dbConnect();

    const body = await request.json();

    if (!body?.event || !mongoose.Types.ObjectId.isValid(body.event)) {
      return NextResponse.json(
        { message: "Valid event ID is required" },
        { status: 400 },
      );
    }

    if (!body?.image || typeof body.image !== "string" || !body.image.trim()) {
      return NextResponse.json(
        { message: "Image is required" },
        { status: 400 },
      );
    }

    const parentEvent = await Event.findById(body.event);

    if (!parentEvent) {
      return NextResponse.json(
        { message: "Referenced event not found" },
        { status: 404 },
      );
    }

    let nextOrder;
    if (typeof body.order === "number") {
      nextOrder = body.order;
    } else {
      const last = await EventsGallery.findOne({ event: body.event })
        .sort({ order: -1 })
        .select("order");
      nextOrder = (last?.order ?? -1) + 1;
    }

    const galleryItem = new EventsGallery({
      event: body.event,
      image: body.image.trim(),
      order: nextOrder,
      isActive: body.isActive !== false,
    });

    const created = await galleryItem.save();

    await created.populate("event", "title coverImage eventDate isActive");

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { message: error.message || "Invalid data" },
      { status: 400 },
    );
  }
}
