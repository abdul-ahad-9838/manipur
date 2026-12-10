import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Payment from "@/models/Payment";
import Convocation from "@/models/Convocation";
import { verifyResponseHash } from "@/lib/easebuzz";

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://miu.co.in";

// Saare redirects isi page par jayenge
const BASE_PAGE = "/pay-convocation";

// Easebuzz ke status ko apne enum me map karte hain
// (Easebuzz "failure" bhejta hai, hamare enum me "failed" hai)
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

// 303 zaroori hai taaki POST -> GET me convert ho
const go = (path) => NextResponse.redirect(`${baseUrl}${path}`, 303);

// txnid ho to query me lagao
const pageFor = (target, txnid) =>
  `${BASE_PAGE}/${target}${txnid ? `?txnid=${encodeURIComponent(txnid)}` : ""}`;

// Convocation document me payment paid mark karo
const markConvocationPaid = async (payment, easepayid) => {
  if (!payment.refId) {
    console.error(
      "Convocation not updated: refId missing on payment ${payment.txnid}. ",
    );
    return;
  }

  const result = await Convocation.updateOne(
    { refId: payment.refId },
    {
      $set: {
        paymentStatus: "paid",
        paymentId: easepayid || payment.txnid,
      },
    },
  );

  if (result.matchedCount === 0) {
    console.error(`Convocation not found for refId ${payment.refId}`);
  }
};

export async function POST(request) {
  try {
    const formData = await request.formData();
    const data = Object.fromEntries(formData.entries());
    const { txnid, status } = data;

    if (!txnid) return go(pageFor("failed"));

    await dbConnect();
    const payment = await Payment.findOne({ txnid });
    if (!payment) return go(pageFor("failed"));

    // Pehle se success ho chuka hai (refresh / duplicate callback)
    // Convocation update dobara try karte hain, agar pehle fail hua ho
    if (payment.status === "success") {
      await markConvocationPaid(payment, payment.easepayid);
      return go(pageFor("success", txnid));
    }

    // 1. Hash verify
    if (!verifyResponseHash(data)) {
      payment.status = "failed";
      payment.errorMessage = "Hash mismatch - possible tampering";
      payment.gatewayResponse = data;
      await payment.save();
      return go(pageFor("failed", txnid));
    }

    // 2. Amount cross-check
    if (parseFloat(data.amount) !== payment.amount) {
      payment.status = "failed";
      payment.errorMessage = "Amount mismatch";
      payment.gatewayResponse = data;
      await payment.save();
      return go(pageFor("failed", txnid));
    }

    // 3. Payment document update
    const finalStatus = mapStatus(status);
    payment.status = finalStatus;
    payment.easepayid = data.easepayid;
    payment.bankRefNum = data.bank_ref_num;
    payment.mode = data.mode;
    payment.errorMessage = data.error_Message || data.error || "";
    payment.gatewayResponse = data;
    await payment.save();

    // 4. Success par Convocation document update
    if (finalStatus === "success") {
      await markConvocationPaid(payment, data.easepayid);
    }

    return go(pageFor(finalStatus === "success" ? "success" : "failed", txnid));
  } catch (error) {
    console.error("Callback error:", error);
    return go(pageFor("failed"));
  }
}
