"use client";

import { Activity, useState } from "react";
import API from "@/lib/api";
import toast from "react-hot-toast";
import "@/styles/AdminStudent.css";
import * as XLSX from "xlsx";
import AdminStudentsTable from "@/components/admin/AdminStudentsTable";
import useInfiniteStudents from "@/hooks/useInfiniteStudents";

const fields = [
    { name: "enrollmentNo", label: "Enrollment No", type: "text", required: true },
    { name: "rollNumber", label: "Roll Number", type: "text" },
    { name: "admissionSession", label: "Admission Session", type: "text", placeholder: "2026-27", required: true },
    { name: "name", label: "Student Name", type: "text", required: true },
    { name: "fatherName", label: "Father Name", type: "text", required: true },
    { name: "motherName", label: "Mother Name", type: "text" },
    { name: "dob", label: "Date of Birth", type: "date", required: true },
    { name: "course", label: "Course", type: "text", required: true },
    { name: "subCourse", label: "Sub Course", type: "text", required: true },
    { name: "emailAddress", label: "Email Address", type: "email", required: true },
    { name: "phone", label: "Contact Number", type: "tel", required: true },
    { name: "aadharNumber", label: "Aadhar Number", type: "text" },
];

const emptyForm = Object.fromEntries(fields.map((f) => [f.name, ""]));

const normalizeHeader = (value) =>
    String(value ?? "").replace(/^\uFEFF/, "").trim().toLowerCase().replace(/[\s_-]+/g, "");

const normalizeRow = (row) =>
    Object.fromEntries(Object.entries(row).map(([key, value]) => [normalizeHeader(key), value]));

const toIsoDate = (year, month, day) => {
    const date = new Date(year, month - 1, day);
    const valid =
        date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;

    return valid ? `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}` : "";
};

const normalizeDate = (value) => {
    if (!value) return "";

    if (value instanceof Date) {
        if (Number.isNaN(value.getTime())) return "";
        // +12 ghante: timezone ki wajah se date ek din peeche na ho
        const d = new Date(value.getTime() + 12 * 60 * 60 * 1000);
        return toIsoDate(d.getFullYear(), d.getMonth() + 1, d.getDate());
    }

    const text = String(value).trim();

    let match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (match) return toIsoDate(Number(match[1]), Number(match[2]), Number(match[3]));

    // DD/MM/YYYY ya DD-MM-YYYY
    match = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    if (match) return toIsoDate(Number(match[3]), Number(match[2]), Number(match[1]));

    return "";
};

export default function AdminStudents() {
    const [form, setForm] = useState(emptyForm);
    const [editId, setEditId] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [saving, setSaving] = useState(false);
    const [importing, setImporting] = useState(false);

    // Input ki values (API call sirf Apply par hoti hai)
    const [searchTerm, setSearchTerm] = useState("");
    const [filterCourse, setFilterCourse] = useState("");

    const {
        students, setStudents, total, allTotal, courses,
        loading, error, loadRange,
        applyFilters, removeStudent, reload, retry,
    } = useInfiniteStudents();

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const openAddForm = () => {
        setForm(emptyForm);
        setEditId(null);
        setShowForm(true);
    };

    const handleCancel = () => {
        setForm(emptyForm);
        setEditId(null);
        setShowForm(false);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);

        try {
            if (editId) {
                await API.put(`/students/${editId}`, form);
                toast.success("Student updated successfully.");
            } else {
                await API.post("/students", form);
                toast.success("Student added successfully.");
            }

            handleCancel();
            await reload();
        } catch (err) {
            toast.error(err.response?.data?.message || "Error saving student.");
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (student) => {
        setForm({
            ...Object.fromEntries(fields.map((f) => [f.name, student[f.name] || ""])),
            dob: student.dob ? student.dob.slice(0, 10) : "",
        });
        setEditId(student._id);
        setShowForm(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleToggleActive = async (student) => {
        const next = student.isActive === false;

        try {
            const { data } = await API.patch(`/students/${student._id}`, { isActive: next });

            setStudents((prev) =>
                prev.map((s) => (s._id === student._id ? { ...s, isActive: data.isActive } : s))
            );
            toast.success(next ? "Student activated." : "Student deactivated.");
        } catch (err) {
            toast.error(err.response?.data?.message || "Error updating status.");
        }
    };

    const handleDelete = async (id) => {
        if (!confirm("Delete this student?")) return;

        try {
            await API.delete(`/students/${id}`);
            removeStudent(id);
            toast.success("Student deleted successfully.");
        } catch (err) {
            toast.error(err.response?.data?.message || "Error deleting student.");
        }
    };

    const handleApply = (e) => {
        e.preventDefault();
        applyFilters({ search: searchTerm, course: filterCourse });
    };

    const handleClear = () => {
        setSearchTerm("");
        setFilterCourse("");
        applyFilters({ search: "", course: "" });
    };

    const handleExcelImport = async (e) => {
        const input = e.target;
        const file = input.files?.[0];
        if (!file) return;

        setImporting(true);

        try {
            const workbook = XLSX.read(await file.arrayBuffer(), { type: "array", cellDates: true });
            const sheet = workbook.Sheets[workbook.SheetNames[0]];

            if (!sheet) {
                toast.error("Excel sheet not found.");
                return;
            }

            const rows = XLSX.utils.sheet_to_json(sheet, { defval: "", raw: false });
            // DOB ke liye asli (raw) value chahiye
            const rawRows = XLSX.utils.sheet_to_json(sheet, { defval: "", raw: true });

            if (!rows.length) {
                toast.error("Excel file is empty.");
                return;
            }

            const payload = rows
                .map((row, index) => {
                    const data = normalizeRow(row);
                    const get = (...keys) => {
                        const key = keys.map(normalizeHeader).find((k) => k in data);
                        return String(key ? data[key] ?? "" : "").trim();
                    };

                    return {
                        enrollmentNo: get("Enrollment No"),
                        admissionSession: get("Adm Session", "Admission Session"),
                        name: get("Student Name"),
                        rollNumber: get("Roll Number"),
                        dob: normalizeDate(normalizeRow(rawRows[index]).dob),
                        course: get("Course"),
                        subCourse: get("Sub Course"),
                        fatherName: get("Father Name"),
                        motherName: get("Mother Name"),
                        emailAddress: get("Email"),
                        phone: get("Contact"),
                        aadharNumber: get("Aadhar Number"),
                    };
                })
                .filter((student) => Object.values(student).some(Boolean));

            const { data } = await API.post("/students/import", { students: payload });
            toast.success(data.message || "Students imported successfully.");
            await reload();
        } catch (err) {
            console.error("Excel import error:", err);
            toast.error(err.response?.data?.message || "Excel import failed.");
        } finally {
            setImporting(false);
            input.value = "";
        }
    };

    return (
        <div className="admin-students-page">
            <div className="admin-students-container">
                <div className="admin-students-header">
                    <div className="admin-students-heading">
                        <h1>🎓 Manage Students</h1>
                        <p>Manage student records and admission details.</p>
                    </div>

                    <div className="admin-students-header-actions">
                        <button
                            type="button"
                            className="admin-students-btn admin-students-btn-primary"
                            onClick={showForm ? handleCancel : openAddForm}
                        >
                            {showForm ? "Cancel" : "+ Add Student"}
                        </button>
                        <button
                            type="button"
                            className="admin-students-btn admin-students-btn-dark"
                            onClick={() => window.history.back()}
                        >
                            ← Back
                        </button>
                        <label className="admin-students-btn admin-students-btn-outline">
                            {importing ? "Importing..." : "📥 Import Excel"}
                            <input
                                type="file"
                                accept=".xlsx,.xls"
                                onChange={handleExcelImport}
                                disabled={importing}
                                hidden
                            />
                        </label>
                    </div>
                </div>

                <Activity mode={showForm ? "visible" : "hidden"}>
                    <form className="admin-students-form-card" onSubmit={handleSubmit}>
                        <div className="admin-students-section-heading">
                            <div>
                                <span className="admin-students-section-label">STUDENT DETAILS</span>
                                <h2>{editId ? "Edit Student" : "Add New Student"}</h2>
                                <p>Enter the student&apos;s information below.</p>
                            </div>
                        </div>

                        <div className="admin-students-form-grid">
                            {fields.map((field) => (
                                <div className="admin-students-field" key={field.name}>
                                    <label htmlFor={`student-${field.name}`}>
                                        {field.label}
                                        {field.required && <span className="admin-students-required">*</span>}
                                    </label>
                                    <input
                                        id={`student-${field.name}`}
                                        name={field.name}
                                        type={field.type}
                                        value={form[field.name]}
                                        onChange={handleChange}
                                        placeholder={field.placeholder || `Enter ${field.label}`}
                                        required={field.required}
                                    />
                                </div>
                            ))}
                        </div>

                        <div className="admin-students-form-footer">
                            <p>
                                <span className="admin-students-required">*</span> Required fields
                            </p>
                            <div className="admin-students-form-actions">
                                <button
                                    type="button"
                                    className="admin-students-btn admin-students-btn-outline"
                                    onClick={handleCancel}
                                    disabled={saving}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="admin-students-btn admin-students-btn-primary"
                                    disabled={saving}
                                >
                                    {saving ? "Saving..." : editId ? "Update Student" : "Create Student"}
                                </button>
                            </div>
                        </div>
                    </form>
                </Activity>

                <div className="admin-students-list-card">
                    <div className="admin-students-list-header">
                        <div>
                            <span className="admin-students-section-label">RECORDS</span>
                            <h2>All Students</h2>
                            <p>View and manage registered student records.</p>
                        </div>
                        <span className="admin-students-count">
                            {total} of {allTotal} {allTotal === 1 ? "Student" : "Students"}
                        </span>
                    </div>

                    <form className="admin-students-filter-bar" onSubmit={handleApply}>
                        <div className="admin-students-search-box">
                            <input
                                type="text"
                                placeholder="🔍 Search by name, enrollment no, email or phone..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <div className="admin-students-course-filter">
                            <select value={filterCourse} onChange={(e) => setFilterCourse(e.target.value)}>
                                <option value="">All Courses</option>
                                {courses.map((course) => (
                                    <option key={course} value={course}>{course}</option>
                                ))}
                            </select>
                        </div>
                        <button type="submit" className="admin-students-btn admin-students-btn-primary">
                            Apply
                        </button>
                        <button
                            type="button"
                            className="admin-students-btn admin-students-btn-outline"
                            onClick={handleClear}
                        >
                            Clear
                        </button>
                    </form>

                    {(students.length > 0 || !loading) && (
                        <AdminStudentsTable
                            students={students}
                            allTotal={allTotal}
                            onRangeChange={loadRange}
                            showForm={showForm}
                            onAddStudent={openAddForm}
                            onEdit={handleEdit}
                            onDelete={handleDelete}
                            onToggleActive={handleToggleActive}
                        />
                    )}
                    <div className="admin-students-list-footer">
                        {loading ? (
                            "Loading..."
                        ) : error ? (
                            <button
                                type="button"
                                className="admin-students-btn admin-students-btn-outline"
                                onClick={retry}
                            >
                                Retry
                            </button>
                        ) : (
                            <>
                                Showing <strong>{total}</strong> student records
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}