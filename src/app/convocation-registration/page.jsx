"use client";

import React, { useEffect, useState } from "react";
import ImageUploader from "@/components/ImageUploader";
import "@/styles/convocation.css";
import Link from "next/link";

const UPLOAD_PROPS = {
    label: "",
    showUrlInput: false,
    maxSize: 500 * 1024,
    allowedMimes: ["image/jpeg", "image/png"],
};

const STEPS = [
    { id: 1, label: "Enrollment" },
    { id: 2, label: "Personal & Photo" },
    { id: 3, label: "Academic Details" },
    { id: 4, label: "Address" },
    { id: 5, label: "Documents & Submit" },
];

const ADDRESS_KEYS = ["Address", "State", "District", "Po", "Pin"];
const LGD_API = "https://india-lgd-index-api.vercel.app/v1";

// Program type (stored in the existing "examPassed" field)
const EXAMS = ["UG", "PG", "PhD"];

const INITIAL_STATE = {
    photoUrl: "",
    fullName: "",
    dob: "",
    gender: "",
    mobile: "",
    whatsapp: "",
    motherName: "",
    fatherName: "",
    sameAsMobile: false,
    email: "",
    marksheetNo: "",
    examPassed: "",
    subjectDept: "",
    topic: "",
    miuRegNo: "",
    yearPassed: "",
    presentAddress: "",
    presentState: "",
    presentDistrict: "",
    presentPo: "",
    presentPin: "",
    sameAsPresent: false,
    permanentAddress: "",
    permanentState: "",
    permanentDistrict: "",
    permanentPo: "",
    permanentPin: "",
    marksheetUrl: "",
    regCertUrl: "",
    declarationUrl: "",
    agreed: false,
};

// DB ISO date -> dd/mm/yyyy
const isoToDmy = (v) => {
    const [y, m, d] = String(v).slice(0, 10).split("-");
    return y && m && d ? `${d}/${m}/${y}` : "";
};

// These fields are auto-filled from the API and locked
const AUTOFILL_KEYS = [
    "fullName",
    "dob",
    "mobile",
    "email",
    "miuRegNo",
    "motherName",
    "fatherName",
];
const LOCKED_STYLE = { background: "#f3f4f6", cursor: "not-allowed" };

function getErrors(form, step) {
    const e = {};
    const need = (name, msg) => {
        if (!String(form[name]).trim() || form[name] === false) e[name] = msg;
    };

    if (step === 2) {
        need("photoUrl", "Passport size photograph is required.");
        need("fullName", "Full name is required.");
        need("fatherName", "Father name is required.");
        need("motherName", "Mother name is required.");
        need("dob", "Date of birth is required.");
        need("gender", "Please select gender.");

        if (!/^[0-9]{10}$/.test(form.mobile))
            e.mobile = "Enter a valid 10-digit mobile number.";
        if (form.whatsapp && !/^[0-9]{10}$/.test(form.whatsapp))
            e.whatsapp = "Enter a valid 10-digit WhatsApp number.";
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
            e.email = "Enter a valid email address.";
    }
    if (step === 3) {
        need("marksheetNo", "Last semester marksheet number is required.");
        need("examPassed", "Please select program type.");
        need("subjectDept", "Please enter course.");
        if (form.examPassed === "PhD")
            need("topic", "Topic is required for PhD students.");
        need("yearPassed", "Please select year of passed.");
    }
    if (step === 4) {
        ["present", "permanent"].forEach((p) => {
            ADDRESS_KEYS.forEach((k) => need(p + k, "This field is required."));
            if (!/^[1-9][0-9]{5}$/.test(form[`${p}Pin`]))
                e[`${p}Pin`] = "Enter a valid 6-digit PIN code.";
        });
    }
    if (step === 5) {
        need("marksheetUrl", "Last semester marksheet upload is required.");
        need("regCertUrl", "Registration certificate upload is required.");
        // declarationUrl is optional
        need(
            "agreed",
            "You must read and agree to all instructions before submitting.",
        );
    }
    return e;
}




export default function ConvocationPage() {
    const [step, setStep] = useState(1);
    const [form, setForm] = useState(INITIAL_STATE);
    const [errors, setErrors] = useState({});
    const [showPreview, setShowPreview] = useState(false);
    const [submittedData, setSubmittedData] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [open, setOpen] = useState(false);

    // enrollment autofill (not sent in the submit payload)
    const [enrollmentNo, setEnrollmentNo] = useState("");
    const [fetching, setFetching] = useState(false);
    const [fetchMsg, setFetchMsg] = useState({ type: "", text: "" });
    const [locked, setLocked] = useState({});
    const [verified, setVerified] = useState(false);

    const [states, setStates] = useState([]);
    const [districtsMap, setDistrictsMap] = useState({});
    const [loadingLocations, setLoadingLocations] = useState(true);

    useEffect(() => {
        fetch(`${LGD_API}/states`)
            .then((res) => res.json())
            .then(({ data }) =>
                setStates(
                    (data || [])
                        .map((s) => s.name)
                        .filter(Boolean)
                        .sort((a, b) => a.localeCompare(b, "en")),
                ),
            )
            .catch((err) => console.error("Failed to fetch states:", err))
            .finally(() => setLoadingLocations(false));
    }, []);

    async function ensureDistrictsForState(stateName) {
        if (!stateName || districtsMap[stateName]?.length) return;
        try {
            const all = (await (await fetch(`${LGD_API}/states`)).json()).data || [];
            const state = all.find(
                (s) => s.name?.toLowerCase() === stateName.toLowerCase(),
            );
            if (!state) return;
            const res = await fetch(`${LGD_API}/districts?state=${state.code}`);
            if (!res.ok) throw new Error("District API failed");
            const json = await res.json();
            const list = [
                ...new Set(
                    (json.data || []).map((d) => d.name?.trim()).filter(Boolean),
                ),
            ].sort((a, b) => a.localeCompare(b, "en"));
            setDistrictsMap((prev) => ({ ...prev, [stateName]: list }));
        } catch (err) {
            console.error("District fetch error:", err);
        }
    }

    function handleStateChange(prefix, value) {
        setField(`${prefix}State`, value);
        setField(`${prefix}District`, "");
        ensureDistrictsForState(value);
    }

    function setField(name, value) {
        setForm((prev) => {
            const next = { ...prev, [name]: value };
            if (prev.sameAsMobile && name === "mobile") next.whatsapp = value;
            if (prev.sameAsPresent && name.startsWith("present"))
                next[name.replace("present", "permanent")] = value;
            return next;
        });
        setErrors((prev) => ({ ...prev, [name]: "" }));
    }

    function handleProgramChange(value) {
        setForm((prev) => ({
            ...prev,
            examPassed: value,
            topic: value === "PhD" ? prev.topic : "",
        }));
        setErrors((prev) => ({ ...prev, examPassed: "", topic: "" }));
    }

    function clearAutofill() {
        setForm((prev) => {
            const next = { ...prev };
            AUTOFILL_KEYS.forEach((k) => {
                if (locked[k]) next[k] = "";
            });
            return next;
        });
        setLocked({});
    }

    function continueManually(prefillRegNo = "") {
        clearAutofill();
        if (prefillRegNo) {
            setForm((prev) => ({ ...prev, miuRegNo: prefillRegNo }));
        }
        setErrors({});
        setVerified(true);
        setStep(2);
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    async function fetchStudent() {
        const id = enrollmentNo.trim().toUpperCase();

        if (!id) {
            setFetchMsg({
                type: "error",
                text: "Please enter enrollment number'.",
            });
            return;
        }

        setFetching(true);
        setFetchMsg({ type: "", text: "" });

        try {
            // STEP 1: Check for an existing convocation application
            const checkRes = await fetch(
                `/api/convocation/get-by-refid/${encodeURIComponent(id)}`,
            );

            const existingData = await checkRes.json().catch(() => ({}));
            const existingRecord = existingData?.data || existingData;

            if (checkRes.ok && existingRecord?._id) {
                const refId = existingRecord.refId;

                if (!refId) {
                    throw new Error("Application reference ID is missing.");
                }

                window.location.href = `/pay-convocation?refId=${encodeURIComponent(refId)}`;

                return;
            }

            if (!checkRes.ok && checkRes.status !== 404) {
                throw new Error(
                    existingData.message || "Unable to check existing application.",
                );
            }

            // STEP 2: Fetch student details
            const res = await fetch(`/api/students/${encodeURIComponent(id)}`);

            const json = await res.json().catch(() => ({}));
            const s = json.data || json.student || json;

            // Student not found -> allow manual form filling
            if (!res.ok || !s?.enrollmentNo) {
                setFetchMsg({
                    type: "error",
                    text: "Student record not found. Please fill in your details manually.",
                });
                continueManually(id);
                return;
            }

            // STEP 3: Student found -> autofill and lock details
            // (school and course are no longer auto-filled)
            const filled = {
                fullName: s.name,
                dob: s.dob ? isoToDmy(s.dob) : "",
                mobile: s.phone,
                email: s.emailAddress,
                miuRegNo: s.enrollmentNo,
                fatherName: s.fatherName,
                motherName: s.motherName,
            };

            const nonEmpty = Object.fromEntries(
                Object.entries(filled).filter(([, v]) => v && String(v).trim()),
            );

            setForm((prev) => ({
                ...prev,
                ...nonEmpty,
                whatsapp:
                    prev.sameAsMobile && nonEmpty.mobile
                        ? nonEmpty.mobile
                        : prev.whatsapp,
            }));

            setLocked(
                Object.fromEntries(Object.keys(nonEmpty).map((k) => [k, true])),
            );

            setErrors({});
            setVerified(true);
            setStep(2);

            setFetchMsg({
                type: "success",
                text: "Student details fetched successfully.",
            });

            window.scrollTo({ top: 0, behavior: "smooth" });
        } catch (err) {
            console.error("Student fetch error:", err);

            setFetchMsg({
                type: "error",
                text: err.message || "Something went wrong. Please try again.",
            });
        } finally {
            setFetching(false);
        }
    }

    function handleSameMobile(checked) {
        setForm((prev) => ({
            ...prev,
            sameAsMobile: checked,
            whatsapp: checked ? prev.mobile : prev.whatsapp,
        }));
        setErrors((prev) => ({ ...prev, whatsapp: "" }));
    }

    function handleSameAddress(checked) {
        setForm((prev) => {
            const next = { ...prev, sameAsPresent: checked };
            if (checked)
                ADDRESS_KEYS.forEach((k) => {
                    next[`permanent${k}`] = prev[`present${k}`];
                });
            return next;
        });
        if (checked) ensureDistrictsForState(form.presentState);
        setErrors({});
    }

    // All steps before the target must be valid
    function goToStep(target) {
        for (let s = 1; s < target; s += 1) {
            const found = getErrors(form, s);

            if (Object.keys(found).length) {
                setErrors(found);
                setStep(s);

                window.scrollTo({ top: 0, behavior: "smooth" });
                return false;
            }
        }

        setErrors({});
        setStep(Math.min(target, STEPS.length));

        window.scrollTo({ top: 0, behavior: "smooth" });
        return true;
    }

    async function handleSubmit(e) {
        e.preventDefault();
        if (submitting || !goToStep(STEPS.length + 1)) return;
        setSubmitting(true);
        try {
            const response = await fetch("/api/convocation", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(form),
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok) {
                alert(
                    result.errors?.join("\n") ||
                    result.message ||
                    "Failed to submit application.",
                );
                return;
            }
            const saved = result.data || result;
            setSubmittedData({
                ...form,
                ...saved,
                submittedAt: new Date(saved.submittedAt || Date.now()).toLocaleString(),
            });
            setOpen(true)
        } catch (error) {
            console.error("Convocation Submission Error:", error);
            alert("Something went wrong. Please try again.");
        } finally {
            setSubmitting(false);
        }
    }

    const errorMsg = (name) =>
        errors[name] && (
            <span className="convocation-error-msg">{errors[name]}</span>
        );

    const group = (
        name,
        label,
        control,
        { required = true, full = false } = {},
    ) => (
        <div
            className={`convocation-form-group ${full ? "convocation-full-width" : ""}`}
        >
            <label className="convocation-label">
                {label} {required && <span className="convocation-required">*</span>}
            </label>
            {control}
            {errorMsg(name)}
        </div>
    );

    const inputProps = (name, base = "convocation-input") => ({
        className: `${base} ${errors[name] ? "convocation-input-error" : ""}`,
        value: form[name],
        readOnly: !!locked[name],
        style: locked[name] ? LOCKED_STYLE : undefined,
        onChange: (e) => setField(name, e.target.value),
    });

    const digits = (name, max, placeholder, extra = {}) => (
        <input
            {...inputProps(name)}
            type="tel"
            maxLength={max}
            placeholder={placeholder}
            onChange={(e) => setField(name, e.target.value.replace(/\D/g, ""))}
            {...extra}
        />
    );

    const select = (name, placeholder, options, extra = {}) => (
        <select
            {...inputProps(name, "convocation-select")}
            {...extra}
            disabled={!!locked[name] || extra.disabled}
        >
            <option value="">{placeholder}</option>
            {options.map((o) => {
                const [value, text] = Array.isArray(o) ? o : [o, o];
                return (
                    <option key={value} value={value}>
                        {text}
                    </option>
                );
            })}
        </select>
    );

    const upload = (name, height, type) => (
        <ImageUploader
            showUrlInput={false}
            requireAuth={false}
            {...UPLOAD_PROPS}
            type={type}
            allowedMimes={
                type === "image"
                    ? ["image/jpeg", "image/png"]
                    : type === "pdf"
                        ? ["application/pdf"]
                        : undefined
            }
            maxSize={
                type === "image"
                    ? 500 * 1024
                    : type === "pdf"
                        ? 5 * 1024 * 1024
                        : undefined
            }
            height={height}
            value={form[name]}
            onChange={(url) => setField(name, url)}
        />
    );

    const addressFields = (p, title) => (
        <div className="convocation-form-grid">
            {group(
                `${p}Address`,
                title,
                <textarea
                    rows={2}
                    placeholder={title}
                    {...inputProps(`${p}Address`, "convocation-textarea")}
                />,
                { full: true },
            )}
            {group(
                `${p}State`,
                "Select State",
                select(
                    `${p}State`,
                    loadingLocations ? "Loading States..." : "Select State",
                    states,
                    {
                        disabled: loadingLocations,
                        onChange: (e) => handleStateChange(p, e.target.value),
                    },
                ),
            )}
            {group(
                `${p}District`,
                "Select District",
                select(
                    `${p}District`,
                    form[`${p}State`] ? "Select District" : "Select State First",
                    districtsMap[form[`${p}State`]] || [],
                    { disabled: !form[`${p}State`] },
                ),
            )}
            {group(
                `${p}Po`,
                "Post Office (P.O.)",
                <input placeholder="Enter P.O." {...inputProps(`${p}Po`)} />,
            )}
            {group(`${p}Pin`, "Pin Code", digits(`${p}Pin`, 6, "Enter Pin Code"))}
        </div>
    );

    const dobField = () => (
        <div style={{ position: "relative" }}>
            <input
                {...inputProps("dob")}
                readOnly
                placeholder="dd/mm/yyyy"
                style={{ width: "100%", ...(locked.dob ? LOCKED_STYLE : {}) }}
            />
            {!locked.dob && (
                <input
                    type="date"
                    aria-label="Date of Birth"
                    min="1950-01-01"
                    max={new Date().toLocaleDateString("en-CA")}
                    value={form.dob.split("/").reverse().join("-")}
                    onClick={(e) => e.target.showPicker?.()}
                    onChange={(e) =>
                        setField("dob", e.target.value.split("-").reverse().join("/"))
                    }
                    style={{
                        position: "absolute",
                        inset: 0,
                        width: "100%",
                        opacity: 0,
                        cursor: "pointer",
                    }}
                />
            )}
        </div>
    );

    const fullAddress = (p) =>
        ["Address", "Po", "District", "State", "Pin"]
            .map((k) => form[p + k])
            .filter(Boolean)
            .join(", ");

    const fileLink = (url) =>
        url ? (
            <a href={url} target="_blank" rel="noreferrer">
                View
            </a>
        ) : (
            "Not uploaded"
        );

    const table = (title, rows) => (
        <div className="convocation-preview-section">
            <h4>{title}</h4>
            <table className="convocation-preview-table">
                <tbody>
                    {rows.map(([k, v]) => (
                        <tr key={k}>
                            <td>{k}</td>
                            <td>{v || "-"}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );

    const modal = (title, close, buttonText, body) => (
        <div className="advisory-overlay" onClick={close}>
            <div className="advisory-modal" onClick={(e) => e.stopPropagation()}>
                <div className="convocation-modal-header">
                    <h3>{title}</h3>
                    <button type="button" className="advisory-close" onClick={close}>
                        ×
                    </button>
                </div>
                <div className="convocation-modal-body">{body}</div>
                <div className="advisory-footer" style={{ gap: 10 }}>
                    <button type="button" className="advisory-btn" onClick={close}>
                        {buttonText}
                    </button>
                    {submittedData && (
                        <Link
                            href={`/pay-convocation?refId=${encodeURIComponent(submittedData?.refId || "")}`}
                            target="_blank"
                            className="btn btn-orange"
                        >
                            Pay Now
                        </Link>
                    )}
                </div>
            </div>
        </div>
    );

    return (
        <main>
            <section className="simple-hero">
                <div className="container">
                    <div className="simple-breadcrumb">
                        <a href="/">Home</a>
                        <span>/</span>
                        <span>Convocation</span>
                    </div>
                    <span className="simple-badge">University Convocation Portal</span>
                    <h1>Convocation Registration Form</h1>
                    <p className="simple-subtitle">
                        Complete all five steps carefully. Registration fee is Rs. {form.examPassed == "PhD" ? 6000 : 5000}
                        (includes Lengyan, Certificate, and Certificate Jacket).
                    </p>
                </div>
            </section>

            <div className="convocation-form-wrapper">
                <div className="convocation-stepper-header">
                    <div className="convocation-stepper-track">
                        <div
                            className="convocation-stepper-progress"
                            style={{ width: `${((step - 1) / (STEPS.length - 1)) * 100}%` }}
                        />
                    </div>
                    {STEPS.map((item) => (
                        <div
                            key={item.id}
                            onClick={() => goToStep(item.id)}
                            className={`convocation-step-item ${step === item.id ? "active" : ""} ${step > item.id ? "completed" : ""}`}
                        >
                            <div className="convocation-step-circle">
                                {step > item.id ? "✓" : item.id}
                            </div>
                            <span className="convocation-step-label">{item.label}</span>
                        </div>
                    ))}
                </div>

                <form onSubmit={handleSubmit} noValidate>
                    <div className="convocation-form-body">
                        {step === 1 && (
                            <div>
                                <h2 className="convocation-section-title">
                                    Enrollment Verification
                                </h2>
                                <p className="convocation-section-subtitle">
                                    Enter your enrollment number and click Get Details, or proceed
                                    manually if your record is not found.
                                </p>
                                <div className="convocation-form-grid">
                                    <div className="convocation-form-group convocation-full-width">
                                        <label className="convocation-label">
                                            Enrollment Number
                                        </label>
                                        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                                            <input
                                                className="convocation-input"
                                                style={{ flex: 1, minWidth: 200 }}
                                                placeholder="e.g. MIU/Course Name/Year/Enrolment Number"
                                                value={enrollmentNo}
                                                onChange={(e) => {
                                                    setEnrollmentNo(e.target.value.toUpperCase());
                                                    setVerified(false);
                                                    if (Object.keys(locked).length) clearAutofill();
                                                    setFetchMsg({ type: "", text: "" });
                                                }}
                                                onKeyDown={(e) => {
                                                    if (e.key === "Enter") {
                                                        e.preventDefault();
                                                        fetchStudent();
                                                    }
                                                }}
                                            />
                                            <button
                                                type="button"
                                                className="btn btn-orange"
                                                onClick={fetchStudent}
                                                disabled={fetching}
                                            >
                                                {fetching ? "Fetching..." : "Get Details"}
                                            </button>
                                        </div>
                                        {fetchMsg.text && (
                                            <span
                                                className={
                                                    fetchMsg.type === "error"
                                                        ? "convocation-error-msg"
                                                        : ""
                                                }
                                                style={
                                                    fetchMsg.type === "success"
                                                        ? { color: "#16a34a", fontSize: 13 }
                                                        : undefined
                                                }
                                            >
                                                {fetchMsg.text}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {step === 2 && (
                            <div>
                                <h2 className="convocation-section-title">
                                    Personal Information & Photograph
                                </h2>
                                <p className="convocation-section-subtitle">
                                    Enter details exactly as they should appear on your official
                                    convocation certificate.
                                </p>
                                <div className="convocation-form-grid">
                                    {group(
                                        "photoUrl",
                                        "Passport Size Photograph (JPEG/PNG, max 500KB)",
                                        upload("photoUrl", 140, "image"),
                                        { full: true },
                                    )}
                                    {group(
                                        "fullName",
                                        "Full Name (Name in Certificate)",
                                        <input
                                            placeholder="Full Name"
                                            {...inputProps("fullName")}
                                        />,
                                    )}
                                    {group(
                                        "gender",
                                        "Select Gender",
                                        select("gender", "Select Gender", [
                                            "Male",
                                            "Female",
                                            "Other",
                                        ]),
                                    )}
                                    {group("dob", "Date of Birth (DD/MM/YYYY)", dobField())}
                                    {group(
                                        "mobile",
                                        "Mobile No.",
                                        digits("mobile", 10, "Mobile No."),
                                    )}
                                    {group(
                                        "fatherName",
                                        "Father's Name",
                                        <input
                                            placeholder="Father's Name"
                                            {...inputProps("fatherName")}
                                        />,
                                    )}
                                    {group(
                                        "motherName",
                                        "Mother's Name",
                                        <input
                                            placeholder="Mother's Name"
                                            {...inputProps("motherName")}
                                        />,
                                    )}
                                    {group(
                                        "whatsapp",
                                        "WhatsApp No.",
                                        <>
                                            {digits("whatsapp", 10, "WhatsApp No.", {
                                                readOnly: form.sameAsMobile,
                                            })}
                                            <label className="convocation-radio-option">
                                                <input
                                                    type="checkbox"
                                                    checked={form.sameAsMobile}
                                                    onChange={(e) => handleSameMobile(e.target.checked)}
                                                />
                                                Same as mobile number
                                            </label>
                                        </>,
                                        { required: false },
                                    )}
                                    {group(
                                        "email",
                                        "Email ID",
                                        <input
                                            type="email"
                                            placeholder="Email Address"
                                            {...inputProps("email")}
                                        />,
                                        { full: true },
                                    )}
                                </div>
                            </div>
                        )}

                        {step === 3 && (
                            <div>
                                <h2 className="convocation-section-title">
                                    Academic & Examination Details
                                </h2>
                                <p className="convocation-section-subtitle">
                                    Provide your program, course and registration details.
                                </p>
                                <div className="convocation-form-grid">
                                    {group(
                                        "marksheetNo",
                                        "Marksheet No. (Last Semester)",
                                        <input
                                            placeholder="Marksheet Number"
                                            {...inputProps("marksheetNo")}
                                        />,
                                    )}

                                    {group(
                                        "examPassed",
                                        "Program Type",
                                        select("examPassed", "Select Program Type", EXAMS, {
                                            onChange: (e) => handleProgramChange(e.target.value),
                                        }),
                                    )}

                                    {group(
                                        "subjectDept",
                                        "Course (Specialization)",
                                        <input
                                            placeholder="Course (Specialization)"
                                            {...inputProps("subjectDept")}
                                        />,
                                    )}

                                    {form.examPassed === "PhD" &&
                                        group(
                                            "topic",
                                            "Topic",
                                            <input placeholder="Topic" {...inputProps("topic")} />,
                                        )}

                                    {group(
                                        "miuRegNo",
                                        "Enrollment Number.",
                                        <input
                                            placeholder="Enrollment Number"
                                            {...inputProps("miuRegNo")}
                                        />,
                                        { required: false },
                                    )}
                                    {group(
                                        "yearPassed",
                                        "Year of Passed",
                                        select("yearPassed", "Select Year of Passed", [
                                            "2026",
                                            "2025",
                                            "2024",
                                            "2023",
                                            "2022",
                                            "2021",
                                        ]),
                                    )}
                                </div>
                            </div>
                        )}

                        {step === 4 && (
                            <div>
                                <h2 className="convocation-section-title">Present Address</h2>
                                <p className="convocation-section-subtitle">
                                    Enter your current residential address details.
                                </p>
                                {addressFields("present", "Present Address")}
                                <label className="convocation-checkbox-banner">
                                    <input
                                        type="checkbox"
                                        checked={form.sameAsPresent}
                                        onChange={(e) => handleSameAddress(e.target.checked)}
                                    />
                                    Same as Present Address
                                </label>
                                <h2 className="convocation-section-title">Permanent Address</h2>
                                <p className="convocation-section-subtitle">
                                    Enter your permanent home address details.
                                </p>
                                {addressFields("permanent", "Permanent Address")}
                            </div>
                        )}

                        {step === 5 && (
                            <div>
                                <h2 className="convocation-section-title">
                                    Documents to be uploaded
                                </h2>
                                <p className="convocation-section-subtitle">
                                    Upload clear PDF files (maximum 5MB each).
                                </p>
                                <div className="convocation-form-grid">
                                    {group(
                                        "marksheetUrl",
                                        "Upload Combined All Semester Marksheets (PDF)",
                                        upload("marksheetUrl", 120, "pdf"),
                                        { full: true },
                                    )}
                                    {group(
                                        "regCertUrl",
                                        "Registration Certificate (PDF)",
                                        upload("regCertUrl", 120, "pdf"),
                                        { full: true },
                                    )}
                                    {group(
                                        "declarationUrl",
                                        "Declaration Notice (PDF)",
                                        upload("declarationUrl", 120, "pdf"),
                                        { full: true, required: false },
                                    )}
                                </div>

                                <div className="convocation-declaration-box">
                                    <p>
                                        The above particulars are true to the best of my knowledge
                                        and belief. Failure to submit the above requirements and
                                        furnishing incorrect or incomplete information will lead to
                                        rejection of the application. However, fee once deposited
                                        shall not be refunded.
                                    </p>
                                </div>

                                <div className="convocation-instructions-box">
                                    <h4>Important Instructions</h4>
                                    <ol className="convocation-instructions-list">
                                        <li>
                                            Note:{" "}
                                            <button
                                                type="button"
                                                className="convocation-preview-trigger"
                                                onClick={() => setShowPreview(true)}
                                            >
                                                Please Click here to Preview
                                            </button>{" "}
                                            and check carefully before submitting the form. Once
                                            submitted record cannot be modified. Photograph should be
                                            in JPEG, JPG or PNG format (max 500KB) and documents in
                                            PDF format (max 5MB).
                                        </li>
                                        <li>
                                            The registration fee shall be Rs.{form.examPassed == "PhD" ? 6000 : 5000} ({form.examPassed == "PhD" ? "Six" : "Five"} Thousand Rupees Only), which includes the cost of the Lengyan,
                                            Certificate and Certificate Jacket.
                                        </li>
                                        <li>
                                            The schedule for the Convocation rehearsal and the
                                            distribution of Lengyan shall be notified separately
                                            through the University website. Students are advised to
                                            visit the University website regularly for further updates
                                            and information.
                                        </li>
                                    </ol>
                                </div>

                                <label className="convocation-agree-label">
                                    <input
                                        type="checkbox"
                                        checked={form.agreed}
                                        onChange={(e) => setField("agreed", e.target.checked)}
                                    />
                                    <span>I have read and agreed to all the instructions.</span>
                                </label>
                                {errorMsg("agreed")}
                            </div>
                        )}
                    </div>

                    <div className="convocation-form-footer">
                        {step > 1 ? (
                            <button
                                type="button"
                                className="btn convocation-btn-outline"
                                onClick={() => goToStep(step - 1)}
                            >
                                Previous
                            </button>
                        ) : (
                            <span />
                        )}
                        <div className="convocation-footer-right">
                            {step === STEPS.length && (
                                <button
                                    type="button"
                                    className="btn btn-black"
                                    onClick={() => setShowPreview(true)}
                                >
                                    Preview Form
                                </button>
                            )}
                            {step < STEPS.length ? (
                                (step > 1 || verified) && (
                                    <button
                                        key="next"
                                        type="button"
                                        className="btn btn-orange"
                                        onClick={() => goToStep(step + 1)}
                                    >
                                        Next Step
                                    </button>
                                )
                            ) : submittedData ? (

                                <Link
                                    href={`/pay-convocation?refId=${encodeURIComponent(submittedData?.refId || "")}`}
                                    target="_blank"
                                    className="btn btn-orange"
                                >
                                    Pay Now
                                </Link>
                            ) : (
                                <button
                                    key="submit"
                                    type="submit"
                                    className="btn btn-orange"
                                    disabled={submitting}
                                >
                                    {submitting ? "Submitting..." : "Submit Registration"}
                                </button>
                            )}
                        </div>
                    </div>
                </form>
            </div>

            {showPreview &&
                modal(
                    "Application Preview",
                    () => setShowPreview(false),
                    "Close Preview",
                    <>
                        {table("Personal Details", [
                            ["Full Name", form.fullName],
                            ["Date of Birth", form.dob],
                            ["Gender", form.gender],
                            ["Farher Name", form.fatherName],
                            ["Mother Name", form.motherName],
                            ["Mobile No.", form.mobile],
                            ["WhatsApp No.", form.whatsapp],
                            ["Email ID", form.email],
                            ["Photograph", fileLink(form.photoUrl)],
                        ])}
                        {table("Academic Details", [
                            ["Marksheet No.", form.marksheetNo],
                            ["Program Type", form.examPassed],
                            ["Course", form.subjectDept],
                            ["Enrollment No.", form.miuRegNo],
                            ["Year of Passed", form.yearPassed],
                            ...(form.examPassed === "PhD" ? [["Topic", form.topic]] : []),
                        ])}
                        {table("Addresses & Documents", [
                            ["Present Address", fullAddress("present")],
                            ["Permanent Address", fullAddress("permanent")],
                            ["Marksheet", fileLink(form.marksheetUrl)],
                            ["Registration Certificate", fileLink(form.regCertUrl)],
                            ["Declaration Notice", fileLink(form.declarationUrl)],
                        ])}
                    </>,
                )}

            {submittedData && open &&
                modal(
                    "Registration Recorded",
                    () => { setOpen(false) },
                    "Done",
                    <>
                        <p>
                            <strong>Reference ID:</strong> {submittedData.refId}
                        </p>
                        <p>
                            <strong>Candidate:</strong> {submittedData.fullName}
                        </p>
                        <p>
                            <strong>Submitted At:</strong> {submittedData.submittedAt}
                        </p>
                        <p
                            className="convocation-section-subtitle"
                            style={{ marginBottom: 0 }}
                        >
                            Your form has been saved. Registration fee: Rs. {form.examPassed == "PhD" ? 6000 : 5000} (payment
                            pending).
                        </p>
                    </>,
                )}
        </main>
    );
}
