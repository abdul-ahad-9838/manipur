
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import API from "@/lib/api";
import toast from "react-hot-toast";

export default function ConvocationDetails() {
    const { id } = useParams();
    const router = useRouter();

    const [application, setApplication] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchApplication = async () => {
            try {
                const { data } = await API.get(`/convocation/${id}`);
                setApplication(data?.data || data);
            } catch (error) {
                toast.error("Application not found.");
            } finally {
                setLoading(false);
            }
        };

        if (id) fetchApplication();
    }, [id]);

    if (loading) return <p style={{ padding: 30 }}>Loading...</p>;

    if (!application) {
        return <p style={{ padding: 30 }}>Application not found.</p>;
    }

    const formatAmount = (amount) =>
        `₹${Number(amount || 0).toLocaleString("en-IN")}`;

    const formatDate = (date) => {
        if (!date) return "-";

        const parsed = new Date(date);

        if (isNaN(parsed.getTime())) return date;

        return parsed.toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    const Detail = ({ label, value }) => (
        <div style={{ marginBottom: 15, minWidth: 0 }}>
            <small style={{ color: "#777", display: "block", marginBottom: 5 }}>
                {label}
            </small>
            <div style={{ fontWeight: 500, overflowWrap: "anywhere" }}>
                {value !== undefined && value !== null && value !== ""
                    ? value
                    : "-"}
            </div>
        </div>
    );

    const Section = ({ title, children }) => (
        <div
            style={{
                background: "#fff",
                border: "1px solid #ddd",
                borderRadius: 10,
                padding: 20,
                marginBottom: 20,
            }}
        >
            <h3 style={{ marginTop: 0, marginBottom: 20 }}>{title}</h3>

            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                    gap: 12,
                }}
            >
                {children}
            </div>
        </div>
    );

    const Document = ({ label, url }) => (
        <div style={{ marginBottom: 15 }}>
            <div style={{ marginBottom: 15, minWidth: 0 }}>
                <small style={{ color: "#777", display: "block", marginBottom: 5 }}>
                    {label}
                </small>
            </div>

            {url && (
                <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-orange"
                    style={{
                        display: "inline-block",
                        padding: "7px 12px",
                        fontSize: 13,
                        textDecoration: "none",
                    }}
                >
                    {label == "Receipt" ? "Download" : "View Document"}
                </a>
            )}
        </div>
    );

    const a = application;

    const balance =
        Number(a.fee || 0) - Number(a.totalPaid || 0);

    return (
        <div style={{ maxWidth: 1100, margin: "auto", padding: 20 }}>
            <div
                style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 10,
                    marginBottom: 25,
                }}
            >
                <h1>🎓 Convocation Details</h1>

                <button
                    className="btn btn-black"
                    onClick={() => router.back()}
                >
                    ← Back
                </button>
            </div>

            <Section title="Application Information">
                <Detail label="Reference ID" value={a.refId} />
                <Detail label="Recipt Number" value={a.receiptNo} />
                <Detail label="Application ID" value={a._id} />
                <Detail label="Application Status" value={a.status} />
                <Detail label="Submitted Date" value={formatDate(a.submittedAt)} />
                <Detail label="Created At" value={formatDate(a.createdAt)} />
                <Detail label="Last Updated" value={formatDate(a.updatedAt)} />
                <Detail label="Registration Fee" value={formatAmount(a.fee)} />
                <Detail label="Total Paid" value={formatAmount(a.totalPaid)} />
                <Detail label="Balance Amount" value={formatAmount(balance)} />
                <Detail label="Payment Status" value={a.paymentStatus} />
                <Detail label="Payment ID" value={a.paymentId} />
            </Section>

            <Section title="Personal Details">
                <Detail label="Full Name" value={a.fullName} />
                <Detail label="Date of Birth" value={a.dob} />
                <Detail label="Gender" value={a.gender} />
                <Detail label="Father Name" value={a.fatherName} />
                <Detail label="Mother Name" value={a.motherName} />
                <Detail label="Mobile" value={a.mobile} />
                <Detail label="WhatsApp" value={a.whatsapp} />
                <Detail
                    label="Same as Mobile"
                    value={a.sameAsMobile ? "Yes" : "No"}
                />
                <Detail label="Email" value={a.email} />
            </Section>

            <Section title="Academic Details">
                <Detail label="Marksheet Number" value={a.marksheetNo} />
                <Detail label="Examination Passed" value={a.examPassed} />
                <Detail label="Department / Subject" value={a.subjectDept} />
                <Detail label="MIU Registration No." value={a.miuRegNo} />
                <Detail label="Research Topic" value={a.topic} />
                <Detail label="Year Passed" value={a.yearPassed} />
            </Section>

            <Section title="Present Address">
                <Detail label="Address" value={a.presentAddress?.address} />
                <Detail label="State" value={a.presentAddress?.state} />
                <Detail label="District" value={a.presentAddress?.district} />
                <Detail label="Post Office" value={a.presentAddress?.po} />
                <Detail label="PIN Code" value={a.presentAddress?.pin} />
            </Section>

            <Section title="Permanent Address">
                <Detail
                    label="Same as Present Address"
                    value={a.sameAsPresent ? "Yes" : "No"}
                />
                <Detail label="Address" value={a.permanentAddress?.address} />
                <Detail label="State" value={a.permanentAddress?.state} />
                <Detail label="District" value={a.permanentAddress?.district} />
                <Detail label="Post Office" value={a.permanentAddress?.po} />
                <Detail label="PIN Code" value={a.permanentAddress?.pin} />
            </Section>

            <Section title="Uploaded Documents">
                <Document label="Photograph" url={a.photoUrl} />
                <Document label="Marksheet" url={a.marksheetUrl} />
                <Document label="Registration Certificate" url={a.regCertUrl} />
                <Document label="Declaration Document" url={a.declarationUrl} />
                <Document label="Receipt" url={a.convocationReceipt} />
            </Section>

            <Section title="Declaration">
                <Detail
                    label="Agreed to Instructions"
                    value={a.agreed ? "Yes" : "No"}
                />
            </Section>
        </div>
    );
}
