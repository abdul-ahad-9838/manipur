// lib/receiptToken.js
import { createHmac, timingSafeEqual } from "crypto";

// Uses RECEIPT_SECRET if set, otherwise falls back to the existing EASEBUZZ_SALT,
// so no extra environment variable is required.
const secret = () => {
  const value = process.env.RECEIPT_SECRET || process.env.EASEBUZZ_SALT;

  if (!value) {
    throw new Error("RECEIPT_SECRET or EASEBUZZ_SALT is missing.");
  }

  return value;
};

// Short signed token for one txnid. Nobody without the secret can create it.
export const signTxn = (txnid) =>
  createHmac("sha256", secret())
    .update(`receipt:${String(txnid)}`)
    .digest("hex")
    .slice(0, 32);

export const verifyTxn = (txnid, token) => {
  try {
    const expected = Buffer.from(signTxn(txnid));
    const given = Buffer.from(String(token || ""));
    return expected.length === given.length && timingSafeEqual(expected, given);
  } catch {
    return false;
  }
};
