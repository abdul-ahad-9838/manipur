import mongoose from "mongoose";

const required = (label) => ({
  type: String,
  trim: true,
  required: [true, `${label} is required.`],
});

const choice = (label, values) => ({
  ...required(label),
  enum: {
    values,
    message: `Invalid ${label}.`,
  },
});

const pattern = (label, regex) => ({
  ...required(label),
  match: [regex, `Invalid ${label}.`],
});

// Address Schema
const addressSchema = new mongoose.Schema(
  {
    address: required("Address"),
    state: required("State"),
    district: required("District"),
    po: required("Post office"),
    pin: pattern("PIN code", /^[1-9][0-9]{5}$/),
  },
  { _id: false },
);

// Convocation Schema
const convocationSchema = new mongoose.Schema(
  {
    // Application Reference ID
    refId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    // Personal Details
    photoUrl: required("Photograph"),

    fullName: required("Full name"),
    motherName: required("Mother name"),
    fatherName: required("Father name"),

    dob: {
      type: String,
      required: true,
      match: [/^\d{2}\/\d{2}\/\d{4}$/, "Invalid Date of birth (dd/mm/yyyy)."],
    },

    gender: choice("Gender", ["Male", "Female", "Other"]),

    mobile: pattern("Mobile number", /^\d{10}$/),

    whatsapp: {
      type: String,
      trim: true,
      default: "",
      match: [/^(\d{10})?$/, "Invalid WhatsApp number."],
    },

    sameAsMobile: {
      type: Boolean,
      default: false,
    },

    email: {
      ...pattern("Email", /^[^\s@]+@[^\s@]+\.[^\s@]+$/),
      lowercase: true,
    },

    // Academic Details
    marksheetNo: required("Marksheet number"),

    // Program type (UG / PG / PhD)
    // Field name kept as "examPassed" so existing records and the API stay compatible
    examPassed: choice("Program type", ["UG", "PG", "PhD"]),

    // "school" field removed
    subjectDept: required("Subject / Department"),

    miuRegNo: {
      type: String,
      trim: true,
      default: "",
    },

    // Required only when program type is PhD
    topic: {
      type: String,
      trim: true,
      default: "",
      required: [
        function () {
          return this.examPassed === "PhD";
        },
        "Topic is required for PhD students.",
      ],
    },

    yearPassed: required("Year of passing"),

    // reciet number like 0001
    receiptNo: {
      type: String,
      required: true,
      trim: true,
    },
    // reciept download link
    convocationReceipt: {
      type: String,
      default: "",
    },

    // Address Details
    presentAddress: {
      type: addressSchema,
      required: true,
    },

    sameAsPresent: {
      type: Boolean,
      default: false,
    },

    permanentAddress: {
      type: addressSchema,
      required: true,
    },

    // Documents
    marksheetUrl: required("Last semester marksheet"),

    // Registration certificate (PDF) - required
    regCertUrl: required("Registration certificate"),

    // Declaration notice (PDF) - optional
    declarationUrl: {
      type: String,
      trim: true,
      default: "",
    },

    // Declaration
    agreed: {
      type: Boolean,
      required: true,
      enum: {
        values: [true],
        message: "Please accept the instructions.",
      },
    },

    // Registration Fee
    fee: {
      type: Number,
      default: 5000,
      min: 0,
    },

    // Total successful payments
    totalPaid: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Payment Status
    paymentStatus: {
      type: String,
      enum: ["pending", "paid"],
      default: "pending",
    },

    // Latest successful payment ID
    paymentId: {
      type: String,
      default: "",
    },

    // Application Status
    status: {
      type: String,
      enum: ["submitted", "under_review", "approved", "rejected"],
      default: "submitted",
    },

    // Submission Date
    submittedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  },
);

const Convocation =
  mongoose.models.Convocation ||
  mongoose.model("Convocation", convocationSchema);

export default Convocation;
