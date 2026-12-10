"use client";

import { useEffect, useState } from "react";
import API from "@/lib/api";
import toast from "react-hot-toast";
import Link from "next/link";

export default function AdminConvocation() {
    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("all");

    const fetchApplications = async () => {
        try {
            setLoading(true);
            const { data } = await API.get("/convocation", {
                params: { _t: Date.now() },
                headers: { "Cache-Control": "no-cache" },
            });

            setApplications(Array.isArray(data) ? data : data?.data || []);
        } catch (error) {
            toast.error("Error fetching applications.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchApplications();
    }, []);

    const filteredApplications = applications.filter((item) => {
        const query = search.toLowerCase();

        const matchesSearch =
            item.fullName?.toLowerCase().includes(query) ||
            item.mobile?.includes(query) ||
            item.email?.toLowerCase().includes(query) ||
            item.refId?.toLowerCase().includes(query) ||
            item.miuRegNo?.toLowerCase().includes(query) ||
            item.paymentId?.toLowerCase().includes(query);

        const matchesFilter =
            filter === "all" || item.paymentStatus === filter;

        return matchesSearch && matchesFilter;
    });

    const tableHeaders = [
        "S.No",
        "Reference ID",
        "Reg. No.",
        "Name",
        "DOB",
        "Gender",
        "Mobile",
        "Email",
        "Exam",
        "School",
        "Course / Subject",
        "Year",
        "Fee",
        "Paid",
        "Payment Status",
        "Payment ID",
        "Details",
    ];

    return (
        <div style={{ padding: 20, maxWidth: 1500, margin: "auto" }}>
            <div className="faq-top-row">
                <h1>🎓 Convocation Applications</h1>
            </div>

            <div style={{ display: "flex", gap: 10, margin: "20px 0", flexWrap: "wrap" }}>
                <input
                    placeholder="Search name, mobile, email, ref ID, reg no, payment ID..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    style={{ padding: 10, flex: 1, minWidth: 220 }}
                />

                <select
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    style={{ padding: 10 }}
                >
                    <option value="all">All Payments</option>
                    <option value="pending">Pending</option>
                    <option value="paid">Paid</option>
                </select>

                <button className="btn btn-orange" onClick={fetchApplications}>
                    Refresh
                </button>
            </div>

            {loading ? (
                <p>Loading...</p>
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
                                    <th key={heading} style={{ padding: 10, textAlign: "left" }}>
                                        {heading}
                                    </th>
                                ))}
                            </tr>
                        </thead>

                        <tbody>
                            {filteredApplications.map((item, index) => (
                                <tr key={item._id} style={{ borderBottom: "1px solid #ddd" }}>
                                    <td style={cellStyle}>{index + 1}</td>
                                    <td style={cellStyle}>{item.refId || "-"}</td>
                                    <td style={cellStyle}>{item.miuRegNo || "-"}</td>
                                    <td style={cellStyle}>{item.fullName || "-"}</td>
                                    <td style={cellStyle}>{item.dob || "-"}</td>
                                    <td style={cellStyle}>{item.gender || "-"}</td>
                                    <td style={cellStyle}>{item.mobile || "-"}</td>
                                    <td style={cellStyle}>{item.email || "-"}</td>
                                    <td style={cellStyle}>{item.examPassed || "-"}</td>
                                    <td style={cellStyle}>{item.school || "-"}</td>
                                    <td style={cellStyle}>{item.subjectDept || "-"}</td>
                                    <td style={cellStyle}>{item.yearPassed || "-"}</td>
                                    <td style={cellStyle}>₹{Number(item.fee || 0).toLocaleString("en-IN")}</td>
                                    <td style={cellStyle}>₹{Number(item.totalPaid || 0).toLocaleString("en-IN")}</td>
                                    <td
                                        style={{
                                            ...cellStyle,
                                            fontWeight: 600,
                                            color: item.paymentStatus === "paid" ? "green" : "#b77900",
                                        }}
                                    >
                                        {item.paymentStatus || "pending"}
                                    </td>
                                    <td style={cellStyle}>{item.paymentId || "-"}</td>
                                    <td style={cellStyle}>
                                        <Link
                                            href={`/admin/convocation/${item._id}`}
                                            className="btn btn-orange"
                                            style={{ padding: "5px 10px", fontSize: 12 }}
                                        >
                                            View
                                        </Link>
                                    </td>
                                </tr>
                            ))}

                            {filteredApplications.length === 0 && (
                                <tr>
                                    <td colSpan={tableHeaders.length} style={{ padding: 20, textAlign: "center" }}>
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