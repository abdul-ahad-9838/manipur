import { NextResponse } from "next/server";
import Student from "@/models/Student";
import dbConnect from "@/lib/mongodb";
import { protect } from "@/lib/auth";

// Search text me . * ( jaise characters regex na ban jaayein
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export async function GET(request) {
  try {
    const user = await protect(request);
    console.log("called");
    if (!user) {
      return NextResponse.json({ message: "Not authorized" }, { status: 401 });
    }

    await dbConnect();

    const { searchParams } = new URL(request.url);

    // limit na ho to purana response (poora array), taaki doosre pages na tootein
    if (!searchParams.has("limit")) {
      const all = await Student.find().sort({ createdAt: -1 });
      return NextResponse.json(all, { status: 200 });
    }

    const limit = Math.min(
      Math.max(parseInt(searchParams.get("limit"), 10) || 20, 1),
      100,
    );
    const skip = Math.max(parseInt(searchParams.get("skip"), 10) || 0, 0);
    const search = (searchParams.get("search") || "").trim();
    const course = searchParams.get("course") || "";

    const query = {};

    if (course) query.course = course;

    if (search) {
      const regex = { $regex: escapeRegex(search), $options: "i" };
      query.$or = [
        { name: regex },
        { enrollmentNo: regex },
        { emailAddress: regex },
        { phone: regex },
      ];
    }

    const [students, total, allTotal, courses] = await Promise.all([
      // _id se order stable rehta hai (import me createdAt same ho sakta hai)
      Student.find(query)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit),
      Student.countDocuments(query),
      Student.countDocuments(),
      Student.distinct("course"),
    ]);

    return NextResponse.json(
      {
        students,
        total,
        allTotal,
        courses: courses.filter(Boolean).sort(),
        hasMore: skip + students.length < total,
      },
      { status: 200 },
    );
  } catch (error) {
    return NextResponse.json(
      { message: error.message || "Failed to fetch students" },
      { status: 500 },
    );
  }
}

export async function POST(request) {
  try {
    const user = await protect(request);

    if (!user) {
      return NextResponse.json({ message: "Not authorized" }, { status: 401 });
    }

    await dbConnect();

    const {
      enrollmentNo,
      rollNumber,
      admissionSession,
      name,
      dob,
      course,
      subCourse,
      fatherName,
      motherName,
      emailAddress,
      phone,
      aadharNumber,
    } = await request.json();

    const student = new Student({
      enrollmentNo,
      rollNumber,
      admissionSession,
      name,
      dob,
      course,
      subCourse,
      fatherName,
      motherName,
      emailAddress,
      phone,
      aadharNumber,
    });

    const created = await student.save();

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { message: error.message || "Invalid data" },
      { status: 400 },
    );
  }
}
