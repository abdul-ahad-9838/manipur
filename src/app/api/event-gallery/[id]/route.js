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

    // Update Order
    if (body.order !== undefined) {
      if (typeof body.order !== "number" || !Number.isFinite(body.order)) {
        return NextResponse.json(
          { message: "order must be a number" },
          { status: 400 },
        );
      }

      updateData.order = body.order;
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

export async function PATCH(request, { params }) {
  try {
    const user = await protect(request);

    if (!user) {
      return NextResponse.json({ message: "Not authorized" }, { status: 401 });
    }

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Invalid ID" }, { status: 400 });
    }

    const { direction } = await request.json();

    if (direction !== "up" && direction !== "down") {
      return NextResponse.json(
        { message: "direction must be 'up' or 'down'" },
        { status: 400 },
      );
    }

    await dbConnect();

    const item = await EventsGallery.findById(id).select("event");

    if (!item) {
      return NextResponse.json({ message: "Not found" }, { status: 404 });
    }

    // Us event ki saari images (GET jaisi hi sorting)
    const siblings = await EventsGallery.find({ event: item.event })
      .sort({ order: 1, createdAt: 1, _id: 1 })
      .select("_id");

    const index = siblings.findIndex((s) => s._id.toString() === id);
    const target = direction === "up" ? index - 1 : index + 1;

    // Already first/last hai, kuch change nahi
    if (target < 0 || target >= siblings.length) {
      return NextResponse.json({ message: "No change" });
    }

    // Swap karke sabko fresh 0..n-1 order do
    [siblings[index], siblings[target]] = [siblings[target], siblings[index]];

    await EventsGallery.bulkWrite(
      siblings.map((s, i) => ({
        updateOne: {
          filter: { _id: s._id },
          update: { $set: { order: i } },
        },
      })),
    );

    return NextResponse.json({ message: "Order updated successfully" });
  } catch (error) {
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
