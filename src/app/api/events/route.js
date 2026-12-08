import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Event from "@/models/Event";
import { protect } from "@/lib/auth";

export async function GET() {
  try {
    await dbConnect();
    const events = await Event.find({ isActive: { $ne: false } }).sort({
      eventDate: -1,
      createdAt: -1,
    });
    return NextResponse.json(events);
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

    const event = new Event({
      title: body.title?.trim(),
      desc: body.desc?.trim() || "",
      coverImage: body.coverImage?.trim() || "",
      eventDate: body.eventDate || null,
      isActive: body.isActive !== false,
    });

    const created = await event.save();
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { message: error.message || "Invalid data" },
      { status: 400 },
    );
  }
}
