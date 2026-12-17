import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import Convocation from "@/models/Convocation";
import dbConnect from "@/lib/mongodb";
import ReceiptCounter from "@/models/ReceiptCounter";

export const runtime = "nodejs";

// Generate receipt number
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

// Generate unique reference ID
const generateRefId = () => {
  return `CONV-${randomBytes(4).toString("hex").toUpperCase()}`;
};

// Address helper
const getAddress = (data, prefix) => ({
  address: data[`${prefix}Address`],
  state: data[`${prefix}State`],
  district: data[`${prefix}District`],
  po: data[`${prefix}Po`],
  pin: data[`${prefix}Pin`],
});

// ===============================
// POST - Submit Application
// ===============================

export async function POST(request) {
  try {
    await dbConnect();

    const body = await request.json();

    // Basic validation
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

    // Normalize MIU Registration Number
    const miuRegNo = (body.miuRegNo || "").trim().toUpperCase();

    // =====================================
    // CHECK EXISTING APPLICATION BY MIU REG
    // =====================================

    if (miuRegNo) {
      const existingApplication = await Convocation.findOne({
        miuRegNo,
      });

      if (existingApplication) {
        return NextResponse.json(
          {
            success: true,
            alreadySubmitted: true,
            message:
              "Entry already submitted with this MIU Registration Number.",

            data: {
              refId: existingApplication.refId,
              fullName: existingApplication.fullName,
              miuRegNo: existingApplication.miuRegNo,
              receiptNo: existingApplication.receiptNo,
              submittedAt: existingApplication.submittedAt,
              fee: existingApplication.fee,
              paymentStatus: existingApplication.paymentStatus,
              status: existingApplication.status,
            },
          },
          { status: 201 },
        );
      }
    }

    // =====================================
    // ADDRESS DETAILS
    // =====================================

    const presentAddress = getAddress(body, "present");

    const permanentAddress = body.sameAsPresent
      ? { ...presentAddress }
      : getAddress(body, "permanent");

    // =====================================
    // RECEIPT NUMBER & FEE
    // =====================================

    const receiptNo = await generateReceiptNo(body.yearPassed);

    const fee = body.examPassed === "PhD" ? 6000 : 5000;

    // =====================================
    // APPLICATION DATA
    // =====================================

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
      examPassed: body.examPassed,
      subjectDept: body.subjectDept,

      miuRegNo,

      topic: body.examPassed === "PhD" ? body.topic || "" : "",

      yearPassed: body.yearPassed,

      receiptNo,

      // Addresses
      presentAddress,
      permanentAddress,
      sameAsPresent: body.sameAsPresent === true,

      // Documents
      marksheetUrl: body.marksheetUrl,
      regCertUrl: body.regCertUrl,
      declarationUrl: body.declarationUrl || "",

      agreed: true,

      // Server controlled fields
      fee,
      paymentStatus: "pending",
      paymentId: "",
      status: "submitted",
      submittedAt: new Date(),
    };

    // =====================================
    // SAVE APPLICATION
    // =====================================

    let savedApplication = null;

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        savedApplication = await Convocation.create({
          ...applicationData,
          refId: generateRefId(),
        });

        break;
      } catch (error) {
        // Duplicate reference ID or MIU registration number
        if (error.code === 11000) {
          // If MIU registration number already exists
          if (error.keyPattern?.miuRegNo) {
            const existingApplication = await Convocation.findOne({
              miuRegNo,
            });

            if (existingApplication) {
              return NextResponse.json(
                {
                  success: false,
                  alreadySubmitted: true,
                  message:
                    "Entry already submitted with this MIU Registration Number.",
                  data: {
                    refId: existingApplication.refId,
                    fullName: existingApplication.fullName,
                    miuRegNo: existingApplication.miuRegNo,
                    receiptNo: existingApplication.receiptNo,
                    submittedAt: existingApplication.submittedAt,
                    fee: existingApplication.fee,
                    paymentStatus: existingApplication.paymentStatus,
                    status: existingApplication.status,
                  },
                },
                { status: 409 },
              );
            }
          }

          // Retry only for duplicate reference ID
          if (error.keyPattern?.refId && attempt < 2) {
            continue;
          }
        }

        throw error;
      }
    }

    if (!savedApplication) {
      throw new Error("Unable to generate application reference ID.");
    }

    // =====================================
    // SUCCESS RESPONSE
    // =====================================

    return NextResponse.json(
      {
        success: true,
        alreadySubmitted: false,
        message: "Convocation application submitted successfully.",

        data: {
          refId: savedApplication.refId,
          fullName: savedApplication.fullName,
          miuRegNo: savedApplication.miuRegNo,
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

    // Duplicate key error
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

// ===============================
// GET - Fetch Applications
// ===============================

export async function GET(request) {
  try {
    await dbConnect();

    const applications = await Convocation.find({}).sort({ createdAt: 1 });

    return NextResponse.json(applications);
  } catch (error) {
    console.error("Convocation GET Error:", error);

    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
