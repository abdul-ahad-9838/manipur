import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import { generateRequestHash, EASEBUZZ_API_BASE } from "@/lib/easebuzz";
import Payment from "@/models/Payment";
import Convocation from "@/models/Convocation";

// Easebuzz dashboard me jis account ka label "MIU" hai, usi me settlement hoga
const SPLIT_LABEL = process.env.EASEBUZZ_SPLIT_LABEL || "MIU";

export async function POST(request) {
  try {
    const { name, email, phone, amount, purpose, refId } = await request.json();

    if (!name || !email || !phone || !amount || !purpose) {
      return NextResponse.json(
        { success: false, message: "All fields are required" },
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

    let cleanRefId = "";

    if (refId) {
      // ---- Convocation payment: application check ----
      cleanRefId = String(refId).trim();

      const application = await Convocation.findOne({ refId: cleanRefId });

      if (!application) {
        return NextResponse.json(
          { success: false, message: "Application not found" },
          { status: 404 },
        );
      }

      if (application.paymentStatus === "paid") {
        return NextResponse.json(
          {
            success: false,
            message: "Convocation fee is already paid for this application",
          },
          { status: 400 },
        );
      }
    }

    // Amount wahi jo frontend se aaya (pehle jaisa)
    const numAmount = parseFloat(amount);

    if (isNaN(numAmount) || numAmount <= 0) {
      return NextResponse.json(
        { success: false, message: "Invalid amount" },
        { status: 400 },
      );
    }

    const txnid =
      "MIU" +
      Date.now() +
      Math.random().toString(36).substring(2, 7).toUpperCase();

    // Hash aur request dono me EXACT same values use honi chahiye
    const formattedAmount = numAmount.toFixed(1);
    const productinfo = purpose
      .replace(/[^a-zA-Z0-9 ]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const firstname = name.trim();
    const emailTrimmed = email.trim();
    const phoneTrimmed = phone.trim();
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://miu.co.in";

    // Puri amount MIU account ko
    // NOTE: split_payments hash me shamil NAHI hota
    const splitPayments = JSON.stringify({
      [SPLIT_LABEL]: parseFloat(formattedAmount),
    });

    await Payment.create({
      txnid,
      refId: cleanRefId,
      name: firstname,
      email: emailTrimmed,
      phone: phoneTrimmed,
      amount: numAmount,
      purpose: productinfo,
      status: "pending",
    });

    const hash = generateRequestHash({
      txnid,
      amount: formattedAmount,
      productinfo,
      firstname,
      email: emailTrimmed,
    });

    const params = new URLSearchParams({
      key,
      txnid,
      amount: formattedAmount,
      productinfo,
      firstname,
      phone: phoneTrimmed,
      email: emailTrimmed,
      surl: `${baseUrl}/api/payment/callback`,
      furl: `${baseUrl}/api/payment/callback`,
      split_payments: splitPayments,
      hash,
    });

    const res = await fetch(`${EASEBUZZ_API_BASE}/payment/initiateLink`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
    });

    const result = await res.json();

    if (result.status !== 1) {
      console.error("Easebuzz initiate failed:", result);
      await Payment.updateOne(
        { txnid },
        {
          status: "failed",
          errorMessage: String(
            result.error_desc || result.data || "Initiate failed",
          ),
        },
      );
      return NextResponse.json(
        {
          success: false,
          message:
            result.error_desc || result.data || "Payment initiation failed",
        },
        { status: 400 },
      );
    }

    // result.data = access_key
    return NextResponse.json({
      success: true,
      redirectUrl: `${EASEBUZZ_API_BASE}/pay/${result.data}`,
    });
  } catch (error) {
    console.error("Payment initiate error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}
