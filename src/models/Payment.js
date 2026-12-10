import mongoose from "mongoose";

const PaymentSchema = new mongoose.Schema(
  {
    txnid: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    amount: { type: Number, required: true },
    purpose: { type: String, required: true },
    refId: { type: String, index: true, default: "" },
    status: {
      type: String,
      enum: ["pending", "success", "failed", "userCancelled", "dropped"],
      default: "pending",
    },
    easepayid: String,
    bankRefNum: String,
    mode: String,
    errorMessage: String,
    gatewayResponse: Object,
  },
  { timestamps: true },
);

export default mongoose.models.Payment ||
  mongoose.model("Payment", PaymentSchema);
