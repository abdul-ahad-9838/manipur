// lib/convocationReceipt.js
import fs from "fs";
import path from "path";
import { PDFDocument, PDFName, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";

const DIR = path.join(process.cwd(), "public", "convocation-reciept");
const TEMPLATE = path.join(DIR, "receipt-template.pdf");
const FONT_REGULAR = path.join(DIR, "Carlito-Regular.ttf");
const FONT_BOLD = path.join(DIR, "Carlito-Bold.ttf");

/* ---------------------------- small helpers ---------------------------- */

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];
const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

const below1000 = (n) => {
  const h = Math.floor(n / 100);
  const r = n % 100;
  const rest =
    r < 20 ? ONES[r] : `${TENS[Math.floor(r / 10)]} ${ONES[r % 10]}`.trim();
  return [h ? `${ONES[h]} Hundred` : "", rest].filter(Boolean).join(" ");
};

// Indian system: Crore, Lakh, Thousand
export const amountInWords = (num) => {
  let n = Math.floor(Number(num) || 0);
  if (n === 0) return "Rupees Zero Only";
  const parts = [];
  for (const [value, label] of [
    [10000000, "Crore"],
    [100000, "Lakh"],
    [1000, "Thousand"],
  ]) {
    if (n >= value) {
      parts.push(`${below1000(Math.floor(n / value))} ${label}`);
      n %= value;
    }
  }
  if (n) parts.push(below1000(n));
  return `Rupees ${parts.join(" ")} Only`;
};

const formatDate = (value) =>
  new Date(value || Date.now()).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

const formatAmount = (n) =>
  Number(n || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

// "MIU/CONV/2026/0001" -> built from yearPassed + receiptNo (0001...)
export const formatReceiptNo = (app) =>
  app.receiptNo ? `MIU/CONV/${app.yearPassed}/${app.receiptNo}` : "-";

/* ------------------------------ text wrapping ------------------------------ */

function wrapLines(text, font, size, maxWidth) {
  const lines = [];
  let line = "";
  for (const word of String(text).split(/\s+/).filter(Boolean)) {
    const test = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(test, size) <= maxWidth) {
      line = test;
      continue;
    }
    if (line) lines.push(line);
    line = word;
    // a single word wider than the cell: break it by characters
    while (font.widthOfTextAtSize(line, size) > maxWidth && line.length > 1) {
      let cut = line.length - 1;
      while (
        cut > 1 &&
        font.widthOfTextAtSize(line.slice(0, cut), size) > maxWidth
      )
        cut--;
      lines.push(line.slice(0, cut));
      line = line.slice(cut);
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Draw `text` inside a template field's rectangle so it always fits the cell:
 *  1. one line at normal size
 *  2. one line, slightly shrunk (down to minSize)
 *  3. wrapped on 2-3 lines (words are never split; a single long token such as an
 *     email is shrunk instead), always vertically centred in the cell
 */
function drawInRect(
  page,
  rect,
  font,
  text,
  { maxSize = 9.6, minSize = 7.5, align = "left" } = {},
) {
  const value = String(text ?? "").trim();
  if (!value) return;

  const { x, y, width, height } = rect;
  const maxWidth = width - 8; // left + right padding
  const color = rgb(0.12, 0.16, 0.22);
  if (!/\s/.test(value)) minSize = Math.min(minSize, 6);

  let size = maxSize;
  while (size > minSize && font.widthOfTextAtSize(value, size) > maxWidth)
    size -= 0.2;

  let lines = [value];
  if (font.widthOfTextAtSize(value, size) > maxWidth) {
    size = Math.min(maxSize, 8);
    while (true) {
      lines = wrapLines(value, font, size, maxWidth);
      if (lines.length * size * 1.12 <= height - 1 || size <= 5) break;
      size -= 0.25;
    }
  }

  const gap = size * 1.12;
  const cap = size * 0.64; // approx cap height of Carlito/Calibri
  const blockHeight = cap + gap * (lines.length - 1);
  let baseline = y + (height + blockHeight) / 2 - cap;

  for (const line of lines) {
    const w = font.widthOfTextAtSize(line, size);
    const dx =
      align === "right"
        ? width - 4 - w
        : align === "center"
          ? (width - w) / 2
          : 4;
    page.drawText(line, { x: x + dx, y: baseline, size, font, color });
    baseline -= gap;
  }
}

/* ------------------------------ main function ------------------------------ */

/**
 * @param {object} app      Convocation document (from MongoDB)
 * @param {object} payment  { mode, bank, transactionId, paidAt }  (from gateway / DB)
 * @returns {Promise<Uint8Array>} filled + flattened PDF bytes
 */
export async function fillConvocationReceipt(app, payment = {}) {
  const pdf = await PDFDocument.load(fs.readFileSync(TEMPLATE));
  pdf.registerFontkit(fontkit);

  const regular = await pdf.embedFont(fs.readFileSync(FONT_REGULAR), {
    subset: false,
  });
  const bold = await pdf.embedFont(fs.readFileSync(FONT_BOLD), {
    subset: false,
  });
  const form = pdf.getForm();

  const page = pdf.getPage(0);

  // field rectangles in the template are the single source of truth for positions
  const put = (name, text, opts = {}) => {
    const rect = form
      .getTextField(name)
      .acroField.getWidgets()[0]
      .getRectangle();
    drawInRect(page, rect, opts.bold ? bold : regular, text, opts);
  };

  const amount = app.totalPaid > 0 ? app.totalPaid : app.fee;

  put("receiptNo", formatReceiptNo(app), { maxSize: 10.6 });
  put("date", formatDate(payment.paidAt || app.updatedAt), { maxSize: 10.6 });

  put("fullName", app.fullName);
  put("miuRegNo", app.miuRegNo || "-");
  put("fatherName", app.fatherName);
  put("yearPassed", app.yearPassed);
  put("subjectDept", "-");
  put("attendanceMode", app.attendanceMode || "-");
  put("examPassed", app.subjectDept);
  put("mobile", app.mobile);
  put("motherName", app.motherName);
  put("email", app.email);

  put("feeAmount", formatAmount(amount), { maxSize: 10.1, align: "right" });
  put("totalAmount", formatAmount(amount), {
    maxSize: 10.1,
    bold: true,
    align: "right",
  });
  put("amountInWords", amountInWords(amount));

  put("paymentMode", payment.mode || "Online");
  put("transactionId", payment.transactionId || app.paymentId);
  put("bankDetails", payment.bank || "-");
  put("paymentStatus", app.paymentStatus === "paid" ? "PAID" : "PENDING", {
    bold: true,
  });

  // text is drawn directly on the page, so the interactive form is no longer needed
  page.node.delete(PDFName.of("Annots"));
  pdf.catalog.delete(PDFName.of("AcroForm"));

  return pdf.save({ useObjectStreams: false });
}
