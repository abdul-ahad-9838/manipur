import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import Convocation from "@/models/Convocation";
import dbConnect from "@/lib/mongodb";
import { protect } from "@/lib/auth";
import ReceiptCounter from "@/models/ReceiptCounter";

export const runtime = "nodejs";

const generateReceiptNo = async (yearPassed) => {
  try {
    const counter = await ReceiptCounter.findOneAndUpdate(
      { _id: String(yearPassed) },
      { $inc: { seq: 1 } },
      {
        new: true,
        upsert: true,
        setDefaultsOnInsert: true,
      },
    );

    return String(counter.seq).padStart(4, "0");
  } catch (error) {
    // Handle simultaneous first-time counter creation
    if (error.code === 11000) {
      const counter = await ReceiptCounter.findOneAndUpdate(
        { _id: String(yearPassed) },
        { $inc: { seq: 1 } },
        { new: true },
      );

      if (counter) {
        return String(counter.seq).padStart(4, "0");
      }
    }

    throw error;
  }
};

// Generate unique application reference ID
const generateRefId = () => {
  return `CONV-${randomBytes(4).toString("hex").toUpperCase()}`;
};

// Convert frontend address fields into nested address object
const getAddress = (data, prefix) => ({
  address: data[`${prefix}Address`],
  state: data[`${prefix}State`],
  district: data[`${prefix}District`],
  po: data[`${prefix}Po`],
  pin: data[`${prefix}Pin`],
});

export async function POST(request) {
  try {
    await dbConnect();

    const body = await request.json();

    // Basic request validation
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid request data.",
        },
        { status: 400 },
      );
    }

    // Declaration validation
    if (body.agreed !== true) {
      return NextResponse.json(
        {
          success: false,
          message: "Please accept all instructions before submitting.",
        },
        { status: 400 },
      );
    }

    // Address data
    const presentAddress = getAddress(body, "present");

    const receiptNo = await generateReceiptNo(body.yearPassed);

    const fee = body.examPassed === "PhD" ? 6000 : 5000;

    console.log(receiptNo);

    const permanentAddress = body.sameAsPresent
      ? { ...presentAddress }
      : getAddress(body, "permanent");

    // Prepare database payload
    const applicationData = {
      photoUrl: body.photoUrl,
      fullName: body.fullName,
      dob: body.dob,
      gender: body.gender,
      fatherName: body.fatherName,
      motherName: body.motherName,

      mobile: body.mobile,
      whatsapp: body.whatsapp || "",
      sameAsMobile: body.sameAsMobile === true,
      email: body.email,

      // Academic details
      marksheetNo: body.marksheetNo,
      examPassed: body.examPassed, // Program type: UG / PG / PhD
      subjectDept: body.subjectDept,
      miuRegNo: (body.miuRegNo || "").toUpperCase(),
      topic: body.examPassed === "PhD" ? body.topic || "" : "", // Topic only for PhD
      yearPassed: body.yearPassed,

      receiptNo,

      // Addresses
      presentAddress,
      permanentAddress,
      sameAsPresent: body.sameAsPresent === true,

      // Documents
      marksheetUrl: body.marksheetUrl,
      regCertUrl: body.regCertUrl,
      declarationUrl: body.declarationUrl || "", // Optional

      agreed: true,

      // Server-controlled fields
      fee,
      paymentStatus: "pending",
      paymentId: "",
      status: "submitted",
      submittedAt: new Date(),
    };

    // Generate reference ID and save application
    let savedApplication = null;

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        savedApplication = await Convocation.create({
          ...applicationData,
          refId: generateRefId(),
        });

        break;
      } catch (error) {
        // Retry only if reference ID is duplicated
        if (error.code === 11000 && error.keyPattern?.refId && attempt < 2) {
          continue;
        }

        throw error;
      }
    }

    if (!savedApplication) {
      throw new Error("Unable to generate application reference ID.");
    }

    return NextResponse.json(
      {
        success: true,
        message: "Convocation application submitted successfully.",
        data: {
          refId: savedApplication.refId,
          fullName: savedApplication.fullName,
          submittedAt: savedApplication.submittedAt,
          fee: savedApplication.fee,
          paymentStatus: savedApplication.paymentStatus,
          status: savedApplication.status,
          receiptNo: savedApplication.receiptNo,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Convocation API Error:", error);

    // Mongoose validation errors
    if (error.name === "ValidationError") {
      const errors = Object.values(error.errors).map((item) => item.message);

      return NextResponse.json(
        {
          success: false,
          message: "Please check the submitted information.",
          errors,
        },
        { status: 400 },
      );
    }

    // Duplicate reference ID or other unique constraint
    if (error.code === 11000) {
      return NextResponse.json(
        {
          success: false,
          message: "Duplicate application data found.",
        },
        { status: 409 },
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "Something went wrong while submitting your application.",
      },
      { status: 500 },
    );
  }
}

export async function GET(request) {
  try {
    // const user = await protect(request);

    // if (!user) {
    //   return NextResponse.json({ message: "Not authorized" }, { status: 401 });
    // }

    await dbConnect();

    const applications = await Convocation.find({}).sort({ createdAt: -1 });

    return NextResponse.json(applications);
  } catch (error) {
    console.error("Convocation GET Error:", error);

    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
