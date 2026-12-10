import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Course from "@/models/Course";

export async function GET(request, { params }) {
  try {
    await dbConnect();

    const { school } = await params;

    const schoolName = decodeURIComponent(school).replace(/-/g, " ");

    const course = await Course.find({
      school: { $regex: `^${schoolName}$`, $options: "i" },
      isActive: { $ne: false },
    }).select("title");

    if (!course) {
      return NextResponse.json({ message: "Not found" }, { status: 404 });
    }

    return NextResponse.json(course);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
