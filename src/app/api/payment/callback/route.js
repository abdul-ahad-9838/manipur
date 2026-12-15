// Easebuzz callback route for the convocation payment (replace your existing file)
import { NextResponse } from "next/server";
import mongoose from "mongoose";

// callback for convocation page calls from easebuzz pay

import dbConnect from "@/lib/mongodb";
import Payment from "@/models/Payment";
import Convocation from "@/models/Convocation";
import { verifyResponseHash } from "@/lib/easebuzz";
import { signTxn } from "@/lib/receiptToken";

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://miu.co.in";

const BASE_PAGE = "/pay-convocation";

// Easebuzz status mapping
const mapStatus = (status) => {
  switch (status) {
    case "success":
      return "success";
    case "userCancelled":
      return "userCancelled";
    case "dropped":
      return "dropped";
    case "pending":
      return "pending";
    default:
      return "failed";
  }
};

// Redirect helper
const go = (path) => NextResponse.redirect(`${baseUrl}${path}`, 303);

const getConvocationReceiptUrl = (txnid) => {
  const token = signTxn(txnid);

  return `/api/convocation/receipt?txnid=${encodeURIComponent(
    txnid,
  )}&t=${encodeURIComponent(token)}`;
};

// Result page URL
const pageFor = (target, txnid) =>
  `${BASE_PAGE}/${target}${txnid ? `?txnid=${encodeURIComponent(txnid)}` : ""}`;

// Success page URL with a signed token, used by the receipt download.
// If signing fails (for example RECEIPT_SECRET is missing), the payment is still a
// success: we redirect without the token and only the receipt button is hidden.
const successPage = (txnid) => {
  const url = pageFor("success", txnid);

  try {
    return `${url}&t=${signTxn(txnid)}`;
  } catch (error) {
    console.error("Receipt token error:", error.message);
    return url;
  }
};

// Amount comparison in paise
const toPaise = (amount) => Math.round(Number(amount) * 100);

// Update Convocation and Payment atomically
const processSuccessfulPayment = async (payment, data) => {
  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      // Always read the latest payment inside transaction
      const currentPayment = await Payment.findById(payment._id).session(
        session,
      );

      if (!currentPayment) {
        throw new Error("Payment record not found");
      }

      // Already processed: duplicate callback
      if (
        currentPayment.status === "success" &&
        currentPayment.convocationUpdated === true
      ) {
        return;
      }

      if (!currentPayment.refId) {
        throw new Error("Payment refId missing");
      }

      // Find Convocation application
      const application = await Convocation.findOne({
        refId: currentPayment.refId,
      }).session(session);

      if (!application) {
        throw new Error(`Convocation not found: ${currentPayment.refId}`);
      }
      // Calculate updated paid amount
      const oldTotalPaid = Number(application.totalPaid || 0);

      const newTotalPaid = Number(
        (oldTotalPaid + Number(currentPayment.amount)).toFixed(2),
      );

      const fee = Number(application.fee || 0);

      // Update Convocation
      application.totalPaid = newTotalPaid;

      application.paymentStatus = newTotalPaid >= fee ? "paid" : "pending";

      application.paymentId = data.easepayid || currentPayment.txnid;

      // Save receipt URL directly from callback
      if (newTotalPaid >= fee) {
        console.log("aaya hai if me");
        application.convocationReceipt = getConvocationReceiptUrl(
          currentPayment.txnid,
        );
        console.log(
          "aane ke baad",
          getConvocationReceiptUrl(currentPayment.txnid),
        );
      }

      await application.save({
        session,
        validateModifiedOnly: true,
      });

      // Mark payment as processed
      currentPayment.status = "success";
      currentPayment.easepayid = data.easepayid || "";

      currentPayment.bankRefNum = data.bank_ref_num || "";

      currentPayment.mode = data.mode || "";

      currentPayment.errorMessage = "";

      currentPayment.gatewayResponse = data;

      currentPayment.convocationUpdated = true;

      await currentPayment.save({ session });
    });
  } finally {
    await session.endSession();
  }
};

export async function POST(request) {
  let txnidForError = "";

  try {
    const formData = await request.formData();

    const data = Object.fromEntries(formData.entries());

    const { txnid, status } = data;
    txnidForError = txnid || "";

    if (!txnid) {
      return go(pageFor("failed"));
    }

    await dbConnect();

    // 1. Find payment
    const payment = await Payment.findOne({ txnid });

    if (!payment) {
      return go(pageFor("failed", txnid));
    }

    // 2. Verify response hash BEFORE processing
    if (!verifyResponseHash(data)) {
      console.error(`Easebuzz hash verification failed: ${txnid}`);

      // Do not modify payment on an unverified callback
      return go(pageFor("failed", txnid));
    }

    // 3. Verify transaction amount
    if (
      !Number.isFinite(Number(data.amount)) ||
      toPaise(data.amount) !== toPaise(payment.amount)
    ) {
      console.error(`Easebuzz amount mismatch: ${txnid}`);

      // Do not modify payment on a mismatched callback
      return go(pageFor("failed", txnid));
    }

    // 4. Map gateway status
    const finalStatus = mapStatus(status);

    // 5. Successful payment
    if (finalStatus === "success") {
      await processSuccessfulPayment(payment, data);

      // success page auto-downloads the receipt using this signed link
      return go(successPage(txnid));
    }

    // 6. Non-success callback
    // Never downgrade an already successful payment
    await Payment.updateOne(
      {
        _id: payment._id,
        status: "pending",
      },
      {
        $set: {
          status: finalStatus,
          easepayid: data.easepayid || "",
          bankRefNum: data.bank_ref_num || "",
          mode: data.mode || "",
          errorMessage: data.error_Message || data.error || "",
          gatewayResponse: data,
        },
      },
    );

    return go(pageFor("failed", txnid));
  } catch (error) {
    console.error("Easebuzz callback error:", txnidForError, error);

    return go(pageFor("failed", txnidForError));
  }
}
