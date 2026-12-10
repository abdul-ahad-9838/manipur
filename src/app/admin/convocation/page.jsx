"use client";

import { useEffect, useState } from "react";
import API from "@/lib/api";
import toast from "react-hot-toast";
import Link from "next/link";

export default function AdminConvocation() {
    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(null);
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("all");

    const fetchApplications = async () => {
        try {
            const { data } = await API.get("/convocation", {
                params: { _t: Date.now() },
                headers: { "Cache-Control": "no-cache" },
            });

            setApplications(data);
        } catch (error) {
            toast.error("Error fetching applications.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchApplications();
    }, []);

    const updatePaymentStatus = async (id, paymentStatus) => {
        setUpdating(id);

        try {
            await API.patch(`/convocation/${id}`, { paymentStatus });

            setApplications((prev) =>
                prev.map((item) =>
                    item._id === id ? { ...item, paymentStatus } : item
                )
            );

            toast.success("Payment status updated.");
        } catch (error) {
            toast.error(
                error.response?.data?.message || "Error updating payment status."
            );
        } finally {
            setUpdating(null);
        }
    };

    const filteredApplications = applications.filter((item) => {
        const query = search.toLowerCase();

        const matchesSearch =
            item.fullName?.toLowerCase().includes(query) ||
            item.mobile?.includes(query) ||
            item.email?.toLowerCase().includes(query) ||
            item.refId?.toLowerCase().includes(query);

        const matchesFilter =
            filter === "all" || item.paymentStatus === filter;

        return matchesSearch && matchesFilter;
    });

    return (
        <div style={{ padding: 20, maxWidth: 1400, margin: "auto" }}>
            <div className="faq-top-row">
                <h1>🎓 Convocation Applications</h1>
            </div>

            <div style={{ display: "flex", gap: 10, margin: "20px 0", flexWrap: "wrap" }}>
                <input
                    placeholder="Search name, mobile, email, ref ID..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    style={{ padding: 10, flex: 1, minWidth: 200 }}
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
                    <table style={{
                        width: "100%",
                        borderCollapse: "collapse",
                        fontSize: 13,
                        whiteSpace: "nowrap"
                    }}>
                        <thead>
                            <tr style={{ background: "#222", color: "#fff" }}>
                                {[
                                    "S.No",
                                    "Reference",
                                    "Name",
                                    "DOB",
                                    "Mobile",
                                    "Email",
                                    "School",
                                    "Course / Subject",
                                    "Year",
                                    "Fee",
                                    "Payment",
                                    "Details"
                                ].map((heading) => (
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
                                    <td style={cellStyle}>{item.refId}</td>
                                    <td style={cellStyle}>{item.fullName}</td>
                                    <td style={cellStyle}>{item.dob}</td>
                                    <td style={cellStyle}>{item.mobile}</td>
                                    <td style={cellStyle}>{item.email}</td>
                                    <td style={cellStyle}>{item.school}</td>
                                    <td style={cellStyle}>{item.subjectDept}</td>
                                    <td style={cellStyle}>{item.yearPassed}</td>
                                    <td style={cellStyle}>₹{item.fee}</td>

                                    <td style={cellStyle}>
                                        <select
                                            value={item.paymentStatus}
                                            disabled={updating === item._id}
                                            onChange={(e) =>
                                                updatePaymentStatus(item._id, e.target.value)
                                            }
                                            style={{
                                                padding: 5,
                                                borderRadius: 5,
                                                color: item.paymentStatus === "paid" ? "green" : "#b77900"
                                            }}
                                        >
                                            <option value="pending">Pending</option>
                                            <option value="paid">Paid</option>
                                        </select>
                                    </td>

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
                                    <td colSpan={12} style={{ padding: 20, textAlign: "center" }}>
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