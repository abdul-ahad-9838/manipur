
"use client";

import { useEffect, useState } from "react";
import API from "@/lib/api";
import toast from "react-hot-toast";
import Link from "next/link";

export default function AdminConvocation() {
    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [paymentFilter, setPaymentFilter] = useState("all");

    const fetchApplications = async () => {
        try {
            setLoading(true);

            const { data } = await API.get("/convocation", {
                params: { _t: Date.now() },
                headers: { "Cache-Control": "no-cache" },
            });

            setApplications(
                Array.isArray(data) ? data : data?.data || []
            );
        } catch (error) {
            toast.error("Error fetching applications.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchApplications();
    }, []);

    const formatDate = (date) => {
        if (!date) return "-";

        const parsed = new Date(date);

        if (isNaN(parsed.getTime())) return date;

        return parsed.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    };

    const formatAmount = (amount) =>
        `₹${Number(amount || 0).toLocaleString("en-IN")}`;

    const getAddress = (address) => {
        if (!address) return "-";

        return [
            address.address,
            address.po,
            address.district,
            address.state,
            address.pin,
        ].filter(Boolean).join(", ");
    };

    const filteredApplications = applications.filter((item) => {
        const query = search.toLowerCase().trim();

        const searchableFields = [
            item.fullName,
            item.mobile,
            item.whatsapp,
            item.email,
            item.refId,
            item.miuRegNo,
            item.marksheetNo,
            item.paymentId,
            item.examPassed,
            item.subjectDept,
            item.topic,
        ];

        const matchesSearch = searchableFields.some((value) =>
            String(value || "").toLowerCase().includes(query)
        );

        const matchesPayment =
            paymentFilter === "all" ||
            item.paymentStatus === paymentFilter;



        return matchesSearch && matchesPayment;
    });

    const tableHeaders = [
        "S.No.",
        "Reference ID",
        "Registration No.",
        "Name",
        "DOB",
        "Gender",
        "Father Name",
        "Mother Name",
        "Mobile",
        "WhatsApp",
        "Email",
        "Program Type",
        "Course (Specialization)",
        "Research Topic",
        "Marksheet No.",
        "Year Passed",
        "Present Address",
        "Permanent Address",
        "Fee",
        "Total Paid",
        "Payment Status",
        "Payment ID",
        "Submitted At",
        "Documents",
        "Details",
    ];

    return (
        <div style={{ padding: 20, maxWidth: 1800, margin: "auto" }}>
            <div className="faq-top-row">
                <h1>🎓 Convocation Applications</h1>
            </div>

            <div
                style={{
                    display: "flex",
                    gap: 10,
                    margin: "20px 0",
                    flexWrap: "wrap",
                }}
            >
                <input
                    placeholder="Search name, mobile, email, ref ID, registration..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    style={{
                        padding: 10,
                        flex: 1,
                        minWidth: 250,
                    }}
                />

                <select
                    value={paymentFilter}
                    onChange={(e) => setPaymentFilter(e.target.value)}
                    style={{ padding: 10 }}
                >
                    <option value="all">All Payments</option>
                    <option value="pending">Pending</option>
                    <option value="paid">Paid</option>
                </select>

                <button
                    className="btn btn-orange"
                    onClick={fetchApplications}
                >
                    Refresh
                </button>
            </div>

            <div style={{ marginBottom: 12 }}>
                <strong>Total Applications:</strong>{" "}
                {filteredApplications.length}
            </div>

            {loading ? (
                <p>Loading applications...</p>
            ) : (
                <div style={{ overflowX: "auto" }}>
                    <table
                        style={{
                            width: "100%",
                            borderCollapse: "collapse",
                            fontSize: 13,
                            whiteSpace: "nowrap",
                        }}
                    >
                        <thead>
                            <tr style={{ background: "#222", color: "#fff" }}>
                                {tableHeaders.map((heading) => (
                                    <th
                                        key={heading}
                                        style={{
                                            padding: 10,
                                            textAlign: "left",
                                        }}
                                    >
                                        {heading}
                                    </th>
                                ))}
                            </tr>
                        </thead>

                        <tbody>
                            {filteredApplications.map((item, index) => {
                                // const balance =
                                //     Number(item.fee || 0) -
                                //     Number(item.totalPaid || 0);

                                return (
                                    <tr
                                        key={item._id}
                                        style={{ borderBottom: "1px solid #ddd" }}
                                    >
                                        <td style={cellStyle}>{index + 1}</td>
                                        <td style={cellStyle}>{item.refId || "-"}</td>
                                        <td style={cellStyle}>{item.miuRegNo || "-"}</td>
                                        <td style={cellStyle}>
                                            <strong>{item.fullName || "-"}</strong>
                                        </td>
                                        <td style={cellStyle}>{item.dob || "-"}</td>
                                        <td style={cellStyle}>{item.gender || "-"}</td>
                                        <td style={cellStyle}>{item.fatherName || "-"}</td>
                                        <td style={cellStyle}>{item.motherName || "-"}</td>
                                        <td style={cellStyle}>{item.mobile || "-"}</td>
                                        <td style={cellStyle}>{item.whatsapp || "-"}</td>
                                        <td style={cellStyle}>{item.email || "-"}</td>
                                        <td style={cellStyle}>{item.examPassed || "-"}</td>
                                        <td style={cellStyle}>{item.subjectDept || "-"}</td>
                                        <td style={cellStyle}>{item.topic || "-"}</td>
                                        <td style={cellStyle}>{item.marksheetNo || "-"}</td>
                                        <td style={cellStyle}>{item.yearPassed || "-"}</td>

                                        <td
                                            style={{
                                                ...cellStyle,
                                                whiteSpace: "normal",
                                                minWidth: 220,
                                            }}
                                        >
                                            {getAddress(item.presentAddress)}
                                        </td>

                                        <td
                                            style={{
                                                ...cellStyle,
                                                whiteSpace: "normal",
                                                minWidth: 220,
                                            }}
                                        >
                                            {getAddress(item.permanentAddress)}
                                        </td>

                                        <td style={cellStyle}>
                                            {formatAmount(item.fee)}
                                        </td>
                                        <td style={cellStyle}>
                                            {formatAmount(item.totalPaid)}
                                        </td>

                                        <td
                                            style={{
                                                ...cellStyle,
                                                fontWeight: 600,
                                                color:
                                                    item.paymentStatus === "paid"
                                                        ? "green"
                                                        : "#b77900",
                                                textTransform: "capitalize",
                                            }}
                                        >
                                            {item.paymentStatus || "pending"}
                                        </td>

                                        <td style={cellStyle}>
                                            {item.paymentId || "-"}
                                        </td>

                                        <td style={cellStyle}>
                                            {formatDate(item.submittedAt)}
                                        </td>

                                        <td style={cellStyle}>
                                            <div style={{ display: "flex", gap: 8 }}>
                                                {item.photoUrl && (
                                                    <a href={item.photoUrl} target="_blank" rel="noreferrer">
                                                        Photo
                                                    </a>
                                                )}

                                                {item.marksheetUrl && (
                                                    <a href={item.marksheetUrl} target="_blank" rel="noreferrer">
                                                        Marksheet
                                                    </a>
                                                )}

                                                {item.regCertUrl && (
                                                    <a href={item.regCertUrl} target="_blank" rel="noreferrer">
                                                        Registration
                                                    </a>
                                                )}

                                                {item.declarationUrl && (
                                                    <a href={item.declarationUrl} target="_blank" rel="noreferrer">
                                                        Declaration
                                                    </a>
                                                )}
                                            </div>
                                        </td>

                                        <td style={cellStyle}>
                                            <Link
                                                href={`/admin/convocation/${item._id}`}
                                                className="btn btn-orange"
                                                style={{
                                                    padding: "5px 10px",
                                                    fontSize: 12,
                                                }}
                                            >
                                                View
                                            </Link>
                                        </td>
                                    </tr>
                                );
                            })}

                            {filteredApplications.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={tableHeaders.length}
                                        style={{
                                            padding: 20,
                                            textAlign: "center",
                                        }}
                                    >
                                        No applications found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

const cellStyle = {
    padding: "9px 10px",
    textAlign: "left",
    borderBottom: "1px solid #eee",
};
