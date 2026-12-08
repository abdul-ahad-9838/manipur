import { NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import EventsGallery from "@/models/EventsGallery";
import Event from "@/models/Event";
import { protect } from "@/lib/auth";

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

    // Update Event ID
    if (body.event !== undefined) {
      if (!body.event || !mongoose.Types.ObjectId.isValid(body.event)) {
        return NextResponse.json(
          { message: "Valid event ID is required" },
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

      updateData.event = body.event;
    }

    // Update Image
    if (body.image !== undefined) {
      if (typeof body.image !== "string" || !body.image.trim()) {
        return NextResponse.json(
          { message: "Valid image is required" },
          { status: 400 },
        );
      }

      updateData.image = body.image.trim();
    }

    // Update Active Status
    if (body.isActive !== undefined) {
      if (typeof body.isActive !== "boolean") {
        return NextResponse.json(
          { message: "isActive must be a boolean" },
          { status: 400 },
        );
      }

      updateData.isActive = body.isActive;
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { message: "No valid fields provided for update" },
        { status: 400 },
      );
    }

    const updatedItem = await EventsGallery.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }).populate("event", "title coverImage eventDate isActive");

    if (!updatedItem) {
      return NextResponse.json({ message: "Not found" }, { status: 404 });
    }

    return NextResponse.json(updatedItem);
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

    const deletedItem = await EventsGallery.findByIdAndDelete(id);

    if (!deletedItem) {
      return NextResponse.json({ message: "Not found" }, { status: 404 });
    }

    return NextResponse.json({
      message: "Gallery item deleted successfully",
    });
  } catch (error) {
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
