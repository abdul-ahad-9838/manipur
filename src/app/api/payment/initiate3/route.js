import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import { generateRequestHash, EASEBUZZ_API_BASE } from "@/lib/easebuzz";
import Payment from "@/models/Payment";
import Convocation from "@/models/Convocation";

// for convocation pay

const SPLIT_LABEL = process.env.EASEBUZZ_SPLIT_LABEL || "MIU";

export async function POST(request) {
  try {
    const body = await request.json();
    const { refId, amount } = body;

    // 1. Required validation
    if (!refId) {
      return NextResponse.json(
        { success: false, message: "Application reference ID is required" },
        { status: 400 },
      );
    }

    const key = process.env.EASEBUZZ_KEY;
    const salt = process.env.EASEBUZZ_SALT;

    if (!key || !salt) {
      return NextResponse.json(
        { success: false, message: "Payment gateway not configured" },
        { status: 500 },
      );
    }

    await dbConnect();

    // 2. Find Convocation application
    const cleanRefId = String(refId).trim();

    const application = await Convocation.findOne({
      refId: cleanRefId,
    });

    if (!application) {
      return NextResponse.json(
        { success: false, message: "Application not found" },
        { status: 404 },
      );
    }

    // 3. Calculate remaining fee from database
    const fee = Number(application.fee);
    const totalPaid = Number(application.totalPaid || 0);
    const remainingAmount = Number((fee - totalPaid).toFixed(2));

    if (
      !Number.isFinite(fee) ||
      !Number.isFinite(totalPaid) ||
      fee <= 0 ||
      totalPaid < 0 ||
      remainingAmount <= 0
    ) {
      return NextResponse.json(
        { success: false, message: "No outstanding fee available" },
        { status: 400 },
      );
    }

    // 4. Validate requested payment amount
    const requestedAmount = Number(amount);

    if (
      !Number.isFinite(requestedAmount) ||
      requestedAmount <= 0 ||
      !Number.isSafeInteger(Math.round(requestedAmount * 100))
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid payment amount" },
        { status: 400 },
      );
    }

    const numAmount = Number(requestedAmount.toFixed(2));

    if (numAmount > remainingAmount) {
      return NextResponse.json(
        {
          success: false,
          message: `Maximum payable amount is ₹${remainingAmount}`,
          remainingAmount,
        },
        { status: 400 },
      );
    }

    // 5. Handle abandoned/back-pressed pending payments
    // Agar user gateway se back aa gaya hai aur dobara pay kar raha hai,
    // to purane pending attempts ko expire/dropped mark karein.
    await Payment.updateMany(
      {
        refId: cleanRefId,
        status: "pending",
      },
      {
        $set: {
          status: "dropped",
          errorMessage:
            "Superseded by a new payment attempt or user navigated back",
        },
      },
    );

    // 6. Get user details from database, not frontend
    const firstname = application.fullName.trim();
    const email = application.email.trim().toLowerCase();
    const phone = application.mobile.trim();
    const productinfo = "Convocation Registration Fee";
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://miu.co.in";

    // 7. Generate unique transaction ID
    const txnid =
      "MIU" +
      Date.now() +
      Math.random().toString(36).substring(2, 8).toUpperCase();

    // 8. Consistent amount formatting
    const formattedAmount = numAmount.toFixed(2);

    // 9. Easebuzz split payment
    const splitPayments = JSON.stringify({
      [SPLIT_LABEL]: numAmount,
    });

    // 10. Create payment record
    await Payment.create({
      txnid,
      refId: cleanRefId,
      name: firstname,
      email,
      phone,
      amount: numAmount,
      purpose: productinfo,
      status: "pending",
      convocationUpdated: false,
    });

    // 11. Generate request hash
    const hash = generateRequestHash({
      txnid,
      amount: formattedAmount,
      productinfo,
      firstname,
      email,
    });

    // 12. Prepare Easebuzz request
    const params = new URLSearchParams({
      key,
      txnid,
      amount: formattedAmount,
      productinfo,
      firstname,
      phone,
      email,
      surl: `${baseUrl}/api/payment/callback`,
      furl: `${baseUrl}/api/payment/callback`,
      split_payments: splitPayments,
      hash,
    });

    // 13. Initiate payment
    const res = await fetch(`${EASEBUZZ_API_BASE}/payment/initiateLink`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    const result = await res.json();

    if (!res.ok || result.status !== 1 || !result.data) {
      console.error("Easebuzz initiate failed:", result);

      await Payment.updateOne(
        { txnid, status: "pending" },
        {
          $set: {
            status: "failed",
            errorMessage: String(
              result.error_desc || result.data || "Payment initiation failed",
            ),
          },
        },
      );

      return NextResponse.json(
        {
          success: false,
          message: result.error_desc || "Payment initiation failed",
        },
        { status: 400 },
      );
    }

    // 14. Return payment URL
    return NextResponse.json({
      success: true,
      redirectUrl: `${EASEBUZZ_API_BASE}/pay/${result.data}`,
      txnid,
      amount: numAmount,
      remainingAmount: Number((remainingAmount - numAmount).toFixed(2)),
    });
  } catch (error) {
    console.error("Payment initiate error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Server error",
      },
      { status: 500 },
    );
  }
}
