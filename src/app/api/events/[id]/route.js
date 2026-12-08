import { NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import Event from "@/models/Event";
import { protect } from "@/lib/auth";
import EventsGallery from "@/models/EventsGallery";

export async function PUT(request, { params }) {
  try {
    const user = await protect(request);
    if (!user) {
      return NextResponse.json({ message: "Not authorized" }, { status: 401 });
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Invalid ID" }, { status: 400 });
    }

    await dbConnect();
    const body = await request.json();

    const updateData = {};
    if (body.title !== undefined) {
      updateData.title =
        typeof body.title === "string" ? body.title.trim() : body.title;
    }
    if (body.desc !== undefined) {
      updateData.desc =
        typeof body.desc === "string" ? body.desc.trim() : body.desc;
    }
    if (body.coverImage !== undefined) {
      updateData.coverImage =
        typeof body.coverImage === "string"
          ? body.coverImage.trim()
          : body.coverImage;
    }
    if (body.eventDate !== undefined) {
      updateData.eventDate = body.eventDate || null;
    }
    if (body.isActive !== undefined) {
      updateData.isActive = Boolean(body.isActive);
    }

    const updatedEvent = await Event.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!updatedEvent) {
      return NextResponse.json({ message: "Not found" }, { status: 404 });
    }

    return NextResponse.json(updatedEvent);
  } catch (error) {
    return NextResponse.json(
      { message: error.message || "Invalid data" },
      { status: 400 },
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const user = await protect(request);

    if (!user) {
      return NextResponse.json({ message: "Not authorized" }, { status: 401 });
    }

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Invalid ID" }, { status: 400 });
    }

    await dbConnect();

    // Check event exists
    const event = await Event.findById(id);

    console.log(id);

    if (!event) {
      return NextResponse.json({ message: "Not found" }, { status: 404 });
    }

    // Delete all related gallery records
    const deletedGallery = await EventsGallery.deleteMany({
      event: id,
    });

    // Delete main event
    await Event.findByIdAndDelete(id);

    return NextResponse.json({
      message: "Event and gallery deleted successfully",
      deletedGalleryCount: deletedGallery.deletedCount,
    });
  } catch (error) {
    console.error("Event delete error:", error);

    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
