"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import "@/styles/PayOnline.css";
import API from "@/lib/api";

const ALLOWED_PAY_HOSTS = [
  "pay.easebuzz.in",
  "testpay.easebuzz.in",
];

const PURPOSE = "Convocation Fee";

function LoadingCard() {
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

function PayOnlineContent() {
  const searchParams = useSearchParams();
  const refId = searchParams.get("refId");

  const [student, setStudent] = useState(null);
  const [remainingAmount, setRemainingAmount] = useState(0);

  const [loading, setLoading] = useState(false);
  const [fetchingStudent, setFetchingStudent] = useState(true);
  const [serverError, setServerError] = useState("");

  // Fetch student details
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

        if (!data?.data) {
          throw new Error(
            data?.message || "Student record not found."
          );
        }

        const record = data.data;
        const fee = Number(record.fee || 0);
        const paid = Number(record.totalPaid || 0);
        const remaining = Number((fee - paid).toFixed(2));

        if (!Number.isFinite(fee) || fee <= 0) {
          throw new Error("Invalid convocation fee.");
        }

        if (!Number.isFinite(paid) || paid < 0) {
          throw new Error("Invalid payment record.");
        }

        if (remaining <= 0 || record.paymentStatus === "paid") {
          throw new Error(
            "Your convocation fee has already been fully paid."
          );
        }

        if (isMounted) {
          setStudent(record);
          setRemainingAmount(remaining);
        }
      } catch (error) {
        if (isMounted) {
          setServerError(
            error.message ||
            "Unable to fetch student details."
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

  // Payment submit — always pays the full remaining amount
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    if (!student || !student.refId) {
      setServerError("Student details are not available.");
      return;
    }

    const amount = Number(remainingAmount.toFixed(2));

    if (
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !Number.isSafeInteger(Math.round(amount * 100))
    ) {
      setServerError("Invalid payable amount.");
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
          amount,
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
        error.message ||
        "Network error. Please try again."
      );
      setLoading(false);
    }
  };

  // Loading
  if (fetchingStudent) {
    return <LoadingCard />;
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

        <div className="pay-form">

          {/* Student Information */}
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
              value={student.fullName || ""}
              readOnly
            />
          </div>

          <div className="pay-field">
            <label>Mobile Number</label>
            <input
              type="tel"
              value={student.mobile || ""}
              readOnly
            />
          </div>

          <div className="pay-field">
            <label>Email ID</label>
            <input
              type="email"
              value={student.email || ""}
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
              value={PURPOSE}
              readOnly
            />
          </div>

          {/* Fixed Full Payment Amount */}
          <div className="pay-field">
            <label>Pay Amount (₹)</label>
            <input
              type="text"
              value={remainingAmount.toLocaleString("en-IN")}
              readOnly
            />
            <small className="pay-amount-note">
              Full remaining amount of ₹
              {remainingAmount.toLocaleString("en-IN")} must be paid
              in a single transaction.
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
              disabled={loading || remainingAmount <= 0}
            >
              {loading ? (
                <span className="pay-spinner">
                  Processing...
                </span>
              ) : (
                <>
                  🔒 Pay ₹
                  {remainingAmount.toLocaleString("en-IN")}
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

export default function PayOnlinePage() {
  return (
    <Suspense fallback={<LoadingCard />}>
      <PayOnlineContent />
    </Suspense>
  );
}