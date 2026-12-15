import mongoose from "mongoose";

const receiptCounterSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      required: true,
    },

    seq: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    collection: "receiptcounters",
  },
);

const ReceiptCounter =
  mongoose.models.ReceiptCounter ||
  mongoose.model("ReceiptCounter", receiptCounterSchema);

export default ReceiptCounter;
