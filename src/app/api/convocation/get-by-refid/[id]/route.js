import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Convocation from "@/models/Convocation";

export async function GET(request, { params }) {
  try {
    await dbConnect();

    const { id } = await params;

    const application = await Convocation.findOne({ refId: id });

    if (!application) {
      return NextResponse.json(
        { message: "Application not found." },
        { status: 404 },
      );
    }

    return NextResponse.json(application);
  } catch (error) {
    console.error("Convocation GET Error:", error);

    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
