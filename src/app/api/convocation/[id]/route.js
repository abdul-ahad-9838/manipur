import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Convocation from "@/models/Convocation";
import { protect } from "@/lib/auth";

export async function PATCH(request, { params }) {
  try {
    const user = await protect(request);

    if (!user) {
      return NextResponse.json({ message: "Not authorized" }, { status: 401 });
    }

    await dbConnect();

    const { id } = await params;
    const { paymentStatus } = await request.json();

    if (!["pending", "paid"].includes(paymentStatus)) {
      return NextResponse.json(
        { message: "Invalid payment status." },
        { status: 400 },
      );
    }

    const application = await Convocation.findByIdAndUpdate(
      id,
      { $set: { paymentStatus } },
      { new: true, runValidators: true },
    );

    if (!application) {
      return NextResponse.json(
        { message: "Application not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Payment status updated successfully.",
      data: application,
    });
  } catch (error) {
    console.error("Convocation PATCH Error:", error);

    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}

export async function GET(request, { params }) {
  try {
    const user = await protect(request);

    if (!user) {
      return NextResponse.json({ message: "Not authorized" }, { status: 401 });
    }

    await dbConnect();

    const { id } = await params;

    const application = await Convocation.findById(id);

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
