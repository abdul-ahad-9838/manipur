
"use client";

import React, { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import "@/styles/PayOnline.css";
import API from "@/lib/api";

const ALLOWED_PAY_HOSTS = [
  "pay.easebuzz.in",
  "testpay.easebuzz.in",
];

export default function PayOnlinePage() {
  const searchParams = useSearchParams();

  // URL: /pay-online?refId=CONV-D81E54DB
  const refId = searchParams.get("refId");

  const [student, setStudent] = useState(null);

  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    amount: "",
    purpose: "Convocation Fee",
  });

  const [loading, setLoading] = useState(false);
  const [fetchingStudent, setFetchingStudent] = useState(true);
  const [serverError, setServerError] = useState("");

  // Fetch student details using reference ID
  useEffect(() => {
    let isMounted = true;

    const fetchStudent = async () => {
      if (!refId) {
        setServerError("Reference ID is missing.");
        setFetchingStudent(false);
        return;
      }

      try {
        setFetchingStudent(true);
        setServerError("");

        const data = await API(
          `/convocation/get-by-refid/${encodeURIComponent(refId)}`,
          {
            method: "GET",
            cache: "no-store",
          }
        );

        if (!data.status == "200") {
          throw new Error(
            data.message || "Student record not found."
          );
        }


        const record = data.data;

        if (record.paymentStatus === "success") {
          throw new Error("This convocation fee has already been paid.");
        }

        if (!record.fee || Number(record.fee) <= 0) {
          throw new Error("Invalid convocation fee.");
        }

        if (isMounted) {
          setStudent(record);

          setForm({
            name: record.fullName || "",
            phone: record.mobile || "",
            email: record.email || "",
            amount: String(record.fee),
            purpose: "Convocation Fee",
          });
        }
      } catch (error) {
        if (isMounted) {
          setServerError(
            error.message || "Unable to fetch student details."
          );
          setStudent(null);
        }
      } finally {
        if (isMounted) {
          setFetchingStudent(false);
        }
      }
    };

    fetchStudent();

    return () => {
      isMounted = false;
    };
  }, [refId]);

  // Payment submit
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    if (!student || !student.refId) {
      setServerError("Student details are not available.");
      return;
    }

    if (!/^\d{10}$/.test(form.phone)) {
      setServerError("Invalid student mobile number.");
      return;
    }

    if (!/^\S+@\S+\.\S+$/.test(form.email)) {
      setServerError("Invalid student email address.");
      return;
    }

    if (!Number.isInteger(Number(form.amount)) || Number(form.amount) <= 0) {
      setServerError("Invalid payment amount.");
      return;
    }

    setLoading(true);
    setServerError("");

    try {
      const res = await fetch("/api/payment/initiate3", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          refId: student.refId,
          name: student.fullName,
          phone: student.mobile,
          email: student.email,
          amount: student.fee,
          purpose: "Convocation Fee",
          miuRegNo: student.miuRegNo,
          marksheetNo: student.marksheetNo,
          yearPassed: student.yearPassed,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(
          data.message || "Unable to initiate payment."
        );
      }

      // Validate Easebuzz redirect URL
      let url;

      try {
        url = new URL(data.redirectUrl);
      } catch {
        throw new Error("Invalid payment URL received.");
      }

      if (
        url.protocol !== "https:" ||
        !ALLOWED_PAY_HOSTS.includes(url.hostname)
      ) {
        throw new Error("Invalid payment URL received.");
      }

      window.location.href = url.toString();
    } catch (error) {
      setServerError(
        error.message || "Network error. Please try again."
      );
      setLoading(false);
    }
  };

  // Loading
  if (fetchingStudent) {
    return (
      <div className="pay-page">
        <div className="pay-card">
          <div className="pay-header">
            <h1 className="pay-title">
              Online Payment
            </h1>
            <p className="pay-subtitle">
              Manipur International University
            </p>
          </div>

          <div className="pay-form">
            <p style={{ textAlign: "center" }}>
              Loading student details...
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Error / Student not found
  if (!student) {
    return (
      <div className="pay-page">
        <div className="pay-card">
          <div className="pay-header">
            <img
              src="/images/MIU_Logo.webp"
              alt="MIU Logo"
              className="pay-logo"
            />

            <h1 className="pay-title">
              Online Payment
            </h1>

            <p className="pay-subtitle">
              Manipur International University
            </p>
          </div>

          <div className="pay-server-error" role="alert">
            {serverError || "Student record not found."}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pay-page">
      <div className="pay-card">

        {/* Header */}
        <div className="pay-header">
          <div className="pay-logo-wrap">
            <img
              src="/images/MIU_Logo.webp"
              alt="MIU Logo"
              className="pay-logo"
            />
          </div>

          <h1 className="pay-title">
            Online Payment
          </h1>

          <p className="pay-subtitle">
            Manipur International University
          </p>
        </div>

        {/* Student Information */}
        <div className="pay-form">

          <div className="pay-field">
            <label>Reference ID</label>
            <input
              type="text"
              value={student.refId || ""}
              readOnly
            />
          </div>

          <div className="pay-field">
            <label>Registration Number</label>
            <input
              type="text"
              value={student.miuRegNo || ""}
              readOnly
            />
          </div>

          <div className="pay-field">
            <label>Full Name</label>
            <input
              type="text"
              value={form.name}
              readOnly
            />
          </div>

          <div className="pay-field">
            <label>Mobile Number</label>
            <input
              type="tel"
              value={form.phone}
              readOnly
            />
          </div>

          <div className="pay-field">
            <label>Email ID</label>
            <input
              type="email"
              value={form.email}
              readOnly
            />
          </div>

          <div className="pay-field">
            <label>Marksheet Number</label>
            <input
              type="text"
              value={student.marksheetNo || ""}
              readOnly
            />
          </div>

          <div className="pay-field">
            <label>Year Passed</label>
            <input
              type="text"
              value={student.yearPassed || ""}
              readOnly
            />
          </div>

          <div className="pay-field">
            <label>Purpose</label>
            <input
              type="text"
              value={form.purpose}
              readOnly
            />
          </div>

          <div className="pay-field">
            <label>
              Amount (₹)
              <span className="pay-req">*</span>
            </label>

            <input
              type="number"
              value={form.amount}
              readOnly
            />

            <small className="pay-amount-note">
              Convocation fee as per university record.
            </small>
          </div>

          {/* Error */}
          {serverError && (
            <div
              className="pay-server-error"
              role="alert"
            >
              {serverError}
            </div>
          )}

          {/* Submit */}
          <form onSubmit={handleSubmit}>
            <button
              type="submit"
              className="pay-btn"
              disabled={loading}
            >
              {loading ? (
                <span className="pay-spinner">
                  Processing...
                </span>
              ) : (
                <>
                  🔒 Pay ₹
                  {Number(form.amount).toLocaleString("en-IN")}
                </>
              )}
            </button>
          </form>

          <p className="pay-secure-note">
            🔐 Secured by <strong>Easebuzz</strong> Payment
            Gateway. Your payment information is encrypted
            and secure.
          </p>

        </div>
      </div>
    </div>
  );
}
