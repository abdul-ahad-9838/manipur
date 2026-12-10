import mongoose from "mongoose";

const PaymentSchema = new mongoose.Schema(
  {
    txnid: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
    },

    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },

    purpose: {
      type: String,
      required: true,
    },

    refId: {
      type: String,
      index: true,
      default: "",
    },

    status: {
      type: String,
      enum: ["pending", "success", "failed", "userCancelled", "dropped"],
      default: "pending",
    },

    easepayid: {
      type: String,
      default: "",
    },

    bankRefNum: {
      type: String,
      default: "",
    },

    mode: {
      type: String,
      default: "",
    },

    errorMessage: {
      type: String,
      default: "",
    },

    gatewayResponse: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },

    // Prevent duplicate Convocation accounting
    convocationUpdated: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

const Payment =
  mongoose.models.Payment || mongoose.model("Payment", PaymentSchema);

export default Payment;
