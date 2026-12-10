import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Convocation from "@/models/Convocation";

export async function GET(request, { params }) {
  try {
    await dbConnect();

    let { id } = await params;

    const application = await Convocation.findOne({
      $or: [
        { refId: { $regex: `^${id}$`, $options: "i" } },
        { miuRegNo: { $regex: `^${id}$`, $options: "i" } },
      ],
    });

    if (!application) {
      return NextResponse.json(
        { message: "Application not found." },
        { status: 404 },
      );
    }

    return NextResponse.json(application, { status: 200 });
  } catch (error) {
    console.error("Convocation GET Error:", error);

    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
