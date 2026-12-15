// app/api/convocation/receipt/route.js
import { NextResponse } from "next/server";

import dbConnect from "@/lib/mongodb";
import Payment from "@/models/Payment";
import Convocation from "@/models/Convocation";
import { verifyTxn } from "@/lib/receiptToken";
import { fillConvocationReceipt } from "@/lib/convocationReceipt";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Easebuzz payment mode codes -> readable text
const MODES = {
  UPI: "UPI",
  NB: "Net Banking",
  CC: "Credit Card",
  DC: "Debit Card",
  MW: "Wallet",
  EMI: "EMI",
};

const json = (message, status) => NextResponse.json({ message }, { status });

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const txnid = searchParams.get("txnid") || "";
    const token = searchParams.get("t") || "";

    // ?inline=1 -> open in the browser (used for printing), otherwise download
    const inline = searchParams.get("inline") === "1";

    // Only links created by our own callback are accepted
    if (!txnid || !verifyTxn(txnid, token)) {
      return json("Invalid receipt link.", 403);
    }

    await dbConnect();

    const payment = await Payment.findOne({ txnid, status: "success" }).lean();

    if (!payment) {
      return json("Payment not found.", 404);
    }

    const application = await Convocation.findOne({
      refId: payment.refId,
    }).lean();

    if (!application) {
      return json("Application not found.", 404);
    }

    if (application.paymentStatus !== "paid") {
      return json("Receipt is available after full payment.", 409);
    }

    const gateway = payment.gatewayResponse || {};

    const pdf = await fillConvocationReceipt(application, {
      mode: MODES[payment.mode] || payment.mode || "Online",
      bank:
        gateway.upi_va ||
        gateway.issuing_bank ||
        gateway.bank_name ||
        payment.bankRefNum ||
        "-",
      transactionId: payment.easepayid || payment.txnid,
      paidAt: payment.updatedAt,
    });

    return new NextResponse(pdf, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="MIU-Convocation-Receipt-${application.refId}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Receipt error:", error);
    return json("Could not generate receipt.", 500);
  }
}
