import crypto from "crypto";

const KEY = process.env.EASEBUZZ_KEY;
const SALT = process.env.EASEBUZZ_SALT;

export const EASEBUZZ_API_BASE =
  process.env.EASEBUZZ_ENV === "test"
    ? "https://testpay.easebuzz.in"
    : "https://pay.easebuzz.in";

const sha512 = (str) => crypto.createHash("sha512").update(str).digest("hex");

// Request hash: key|txnid|amount|productinfo|firstname|email|udf1..udf10|salt
export function generateRequestHash({
  txnid,
  amount,
  productinfo,
  firstname,
  email,
  udf1 = "",
  udf2 = "",
  udf3 = "",
  udf4 = "",
  udf5 = "",
  udf6 = "",
  udf7 = "",
  udf8 = "",
  udf9 = "",
  udf10 = "",
}) {
  const str = [
    KEY,
    txnid,
    amount,
    productinfo,
    firstname,
    email,
    udf1,
    udf2,
    udf3,
    udf4,
    udf5,
    udf6,
    udf7,
    udf8,
    udf9,
    udf10,
    SALT,
  ].join("|");
  return sha512(str);
}

// Response hash (reverse):
// salt|status|udf10|udf9|...|udf1|email|firstname|productinfo|amount|txnid|key
export function verifyResponseHash(data) {
  const {
    status = "",
    email = "",
    firstname = "",
    productinfo = "",
    amount = "",
    txnid = "",
    key = "",
    hash = "",
  } = data;

  const str = [
    SALT,
    status,
    data.udf10 || "",
    data.udf9 || "",
    data.udf8 || "",
    data.udf7 || "",
    data.udf6 || "",
    data.udf5 || "",
    data.udf4 || "",
    data.udf3 || "",
    data.udf2 || "",
    data.udf1 || "",
    email,
    firstname,
    productinfo,
    amount,
    txnid,
    key,
  ].join("|");

  return sha512(str) === hash;
}
