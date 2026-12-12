"use client";

import React, { useEffect, useState } from "react";

const ROW_HEIGHT = 52;
const BUFFER = 8;
const CONTAINER_HEIGHT = 600;

const headers = [
    "S.No.", "Enrollment No.", "Student Name", "Admission Session", "Date of Birth", "Course",
    "Sub Course", "Father Name", "Mother Name", "Email Address", "Phone", "Actions",
];

export default function AdminStudentsTable({
    students = [],
    allTotal = 0,
    showForm,
    onAddStudent,
    onEdit,
    onDelete,
    onToggleActive,
    onRangeChange,
}) {
    const [scrollTop, setScrollTop] = useState(0);

    // students.length = total filtered students, isliye scrollbar usi hisaab se banta hai
    const totalRows = students.length;
    const visibleCount = Math.ceil(CONTAINER_HEIGHT / ROW_HEIGHT) + BUFFER * 2;
    const startIndex = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - BUFFER);
    const endIndex = Math.min(totalRows, startIndex + visibleCount);

    // scroll rukne ke thodi der baad hi fetch
    useEffect(() => {
        const timer = setTimeout(() => onRangeChange(startIndex, endIndex), 150);
        return () => clearTimeout(timer);
    }, [startIndex, endIndex, onRangeChange]);

    const spacer = (height) =>
        height > 0 && (
            <tr aria-hidden="true">
                <td colSpan={headers.length} style={{ height, padding: 0, border: 0 }} />
            </tr>
        );

    if (students.length === 0) {
        // database me students hain, par is filter me koi nahi
        if (allTotal > 0) {
            return (
                <div className="admin-students-empty">
                    <h3>No matching students</h3>
                    <p>Try adjusting your search or course filter.</p>
                </div>
            );
        }

        return (
            <div className="admin-students-empty">
                <h3>No students found</h3>
                <p>Add your first student to get started.</p>
                {!showForm && (
                    <button
                        type="button"
                        className="admin-students-btn admin-students-btn-primary"
                        onClick={onAddStudent}
                    >
                        + Add First Student
                    </button>
                )}
            </div>
        );
    }

    return (
        <div
            className="admin-students-table-wrapper"
            style={{ height: CONTAINER_HEIGHT, overflow: "auto", position: "relative" }}
            onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
        >
            <table
                className="admin-students-table"
                style={{ width: "auto", tableLayout: "fixed", borderCollapse: "separate", borderSpacing: 0 }}
            >
                <thead>
                    <tr>
                        {headers.map((header) => (
                            <th
                                key={header}
                                className={header === "Actions" ? "admin-students-actions-heading" : ""}
                                style={{ position: "sticky", top: 0, zIndex: 2, background: "#f3f3f3", color: "#000" }}
                            >
                                {header}
                            </th>
                        ))}
                    </tr>
                </thead>

                <tbody>
                    {spacer(startIndex * ROW_HEIGHT)}

                    {Array.from({ length: endIndex - startIndex }, (_, offset) => {
                        const index = startIndex + offset;
                        const student = students[index];

                        if (!student) {
                            return (
                                <tr key={`loading-${index}`} style={{ height: ROW_HEIGHT }}>
                                    <td className="admin-students-serial">{index + 1}</td>
                                    <td colSpan={headers.length - 1}>Loading...</td>
                                </tr>
                            );
                        }

                        return (
                            <tr key={student._id} style={{ height: ROW_HEIGHT }}>
                                <td className="admin-students-serial">{index + 1}</td>
                                <td>
                                    <span className="admin-students-enrollment">
                                        {student.enrollmentNo || "-"}
                                    </span>
                                </td>
                                <td className="admin-students-name">{student.name || "-"}</td>
                                <td>{student.admissionSession || "-"}</td>
                                <td>
                                    {student.dob
                                        ? new Date(student.dob).toLocaleDateString("en-GB", {
                                            day: "2-digit",
                                            month: "2-digit",
                                            year: "numeric",
                                        })
                                        : "-"}
                                </td>
                                <td>{student.course || "-"}</td>
                                <td>{student.subCourse || "-"}</td>
                                <td>{student.fatherName || "-"}</td>
                                <td>{student.motherName || "-"}</td>
                                <td className="admin-students-email">{student.emailAddress || "-"}</td>
                                <td className="admin-students-phone">{student.phone || "-"}</td>
                                <td className="admin-students-row-actions">
                                    <label className="admin-students-toggle">
                                        <input
                                            type="checkbox"
                                            checked={student.isActive !== false}
                                            onChange={() => onToggleActive(student)}
                                            aria-label="Toggle active status"
                                        />
                                        <span className="admin-students-slider"></span>
                                    </label>
                                    <button
                                        type="button"
                                        className="admin-students-action-btn admin-students-edit-btn"
                                        onClick={() => onEdit(student)}
                                    >
                                        Edit
                                    </button>
                                    <button
                                        type="button"
                                        className="admin-students-action-btn admin-students-delete-btn"
                                        onClick={() => onDelete(student._id)}
                                    >
                                        Delete
                                    </button>
                                </td>
                            </tr>
                        );
                    })}

                    {spacer((totalRows - endIndex) * ROW_HEIGHT)}
                </tbody>
            </table>
        </div>
    );
}