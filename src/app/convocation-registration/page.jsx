"use client";

import React, { useEffect, useState } from "react";
import ImageUploader from "@/components/ImageUploader";
import "@/styles/convocation.css";
import API from "@/lib/api";
import Link from "next/link";

const UPLOAD_PROPS = {
    label: "",
    showUrlInput: false,
    maxSize: 500 * 1024,
    allowedMimes: ["image/jpeg", "image/png"],
};

const STEPS = [
    { id: 1, label: "Personal & Photo" },
    { id: 2, label: "Academic Details" },
    { id: 3, label: "Address" },
    { id: 4, label: "Documents & Submit" },
];

const ADDRESS_KEYS = ["Address", "State", "District", "Po", "Pin"];
const LGD_API = "https://india-lgd-index-api.vercel.app/v1";
const SUBJECTS = [
    "School of Engineering and Information Technology",
    "School of Commerce and Management",
    "School of Science",
    "School of Vocational Studies",
    "School of Arts and Humanities",
    "School of Fire & Safety",
    "School of Library and Information Science",
    "School of Paramedical Sciences",
    "School of Journalism & Mass Communication",
    "School of Design",
];
const EXAMS = [["UG", "Undergraduate (UG)"], ["PG", "Postgraduate (PG)"], ["Diploma", "Diploma / Certificate"]];

const INITIAL_STATE = {
    photoUrl: "", fullName: "", dob: "", gender: "", mobile: "", whatsapp: "", sameAsMobile: false, email: "",
    marksheetNo: "", examPassed: "", school: "", subjectDept: "", miuRegNo: "", yearPassed: "",
    presentAddress: "", presentState: "", presentDistrict: "", presentPo: "", presentPin: "",
    sameAsPresent: false,
    permanentAddress: "", permanentState: "", permanentDistrict: "", permanentPo: "", permanentPin: "",
    marksheetUrl: "", agreed: false,
};


function getErrors(form, step) {
    const e = {};
    const need = (name, msg) => { if (!String(form[name]).trim() || form[name] === false) e[name] = msg; };

    if (step === 1) {
        need("photoUrl", "Passport size photograph is required.");
        need("fullName", "Full name is required.");
        need("dob", "Date of birth is required.");
        need("gender", "Please select gender.");
        if (!/^[0-9]{10}$/.test(form.mobile)) e.mobile = "Enter a valid 10-digit mobile number.";
        if (form.whatsapp && !/^[0-9]{10}$/.test(form.whatsapp)) e.whatsapp = "Enter a valid 10-digit WhatsApp number.";
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = "Enter a valid email address.";
    }
    if (step === 2) {
        need("marksheetNo", "Last semester marksheet number is required.");
        need("examPassed", "Please select examination passed.");
        need("school", "Please select school.");
        need("subjectDept", "Please select course.");
        need("yearPassed", "Please select year of passed.");
    }
    if (step === 3) {
        ["present", "permanent"].forEach((p) => {
            ADDRESS_KEYS.forEach((k) => need(p + k, "This field is required."));
            if (!/^[1-9][0-9]{5}$/.test(form[`${p}Pin`])) e[`${p}Pin`] = "Enter a valid 6-digit PIN code.";
        });
    }
    if (step === 4) {
        need("marksheetUrl", "Last semester marksheet upload is required.");
        need("agreed", "You must read and agree to all instructions before submitting.");
    }
    return e;
}

export default function ConvocationPage() {
    const [step, setStep] = useState(1);
    const [form, setForm] = useState(INITIAL_STATE);
    const [errors, setErrors] = useState({});
    const [stepError, setStepError] = useState("");
    const [showPreview, setShowPreview] = useState(false);
    const [submittedData, setSubmittedData] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const [schools, setSchools] = useState(SUBJECTS);
    const [courses, setCourses] = useState([]);
    const [loadingCourses, setLoadingCourses] = useState(false);
    const [states, setStates] = useState([]);
    const [districtsMap, setDistrictsMap] = useState({});
    const [loadingLocations, setLoadingLocations] = useState(true);

    useEffect(() => {
        fetch(`${LGD_API}/states`)
            .then((res) => res.json())
            .then(({ data }) => setStates((data || []).map((s) => s.name).filter(Boolean).sort((a, b) => a.localeCompare(b, "en"))))
            .catch((err) => console.error("Failed to fetch states:", err))
            .finally(() => setLoadingLocations(false));

        API.get("/settings/schools-section")
            .then(({ data }) => {
                const list = data?.content?.schools;
                if (list?.length) setSchools(list.map((s) => s.name));
            })
            .catch(() => { });
    }, []);

    // selected school ke courses
    useEffect(() => {
        setCourses([]);
        if (!form.school) {
            setLoadingCourses(false);
            return;
        }
        let active = true;
        setLoadingCourses(true);
        API.get(`/courses/client/${encodeURIComponent(form.school)}`)
            .then(({ data }) => { if (active) setCourses(data || []); })
            .catch((err) => console.error("Course fetch error:", err))
            .finally(() => { if (active) setLoadingCourses(false); });
        return () => { active = false; };
    }, [form.school]);

    async function ensureDistrictsForState(stateName) {
        if (!stateName || districtsMap[stateName]?.length) return;
        try {
            const all = (await (await fetch(`${LGD_API}/states`)).json()).data || [];
            const state = all.find((s) => s.name?.toLowerCase() === stateName.toLowerCase());
            if (!state) return;
            const res = await fetch(`${LGD_API}/districts?state=${state.code}`);
            if (!res.ok) throw new Error("District API failed");
            const json = await res.json();
            const list = [...new Set((json.data || []).map((d) => d.name?.trim()).filter(Boolean))]
                .sort((a, b) => a.localeCompare(b, "en"));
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
            if (prev.sameAsPresent && name.startsWith("present")) next[name.replace("present", "permanent")] = value;
            return next;
        });
        setErrors((prev) => ({ ...prev, [name]: "" }));
    }

    function handleSameMobile(checked) {
        setForm((prev) => ({ ...prev, sameAsMobile: checked, whatsapp: checked ? prev.mobile : prev.whatsapp }));
        setErrors((prev) => ({ ...prev, whatsapp: "" }));
    }

    function handleSameAddress(checked) {
        setForm((prev) => {
            const next = { ...prev, sameAsPresent: checked };
            if (checked) ADDRESS_KEYS.forEach((k) => { next[`permanent${k}`] = prev[`present${k}`]; });
            return next;
        });
        if (checked) ensureDistrictsForState(form.presentState);
        setErrors({});
    }

    // target se pehle ke saare steps valid hone chahiye
    function goToStep(target) {
        for (let s = 1; s < target; s += 1) {
            const found = getErrors(form, s);
            if (Object.keys(found).length) {
                setErrors(found);
                setStep(s);
                setStepError(`Please complete "${STEPS[s - 1].label}" first.`);
                window.scrollTo({ top: 0, behavior: "smooth" });
                return false;
            }
        }
        setErrors({});
        setStepError("");
        setStep(Math.min(target, 4));
        window.scrollTo({ top: 0, behavior: "smooth" });
        return true;
    }

    async function handleSubmit(e) {
        e.preventDefault();
        if (submitting || !goToStep(5)) return;
        setSubmitting(true);
        try {
            const response = await fetch("/api/convocation", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(form),
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok) {
                alert(result.errors?.join("\n") || result.message || "Failed to submit application.");
                return;
            }
            const saved = result.data || result;
            setSubmittedData({ ...form, ...saved, submittedAt: new Date(saved.submittedAt || Date.now()).toLocaleString() });
        } catch (error) {
            console.error("Convocation Submission Error:", error);
            alert("Something went wrong. Please try again.");
        } finally {
            setSubmitting(false);
        }
    }

    const errorMsg = (name) => errors[name] && <span className="convocation-error-msg">{errors[name]}</span>;

    const group = (name, label, control, { required = true, full = false } = {}) => (
        <div className={`convocation-form-group ${full ? "convocation-full-width" : ""}`}>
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
        onChange: (e) => setField(name, e.target.value),
    });

    const digits = (name, max, placeholder, extra = {}) => (
        <input {...inputProps(name)} type="tel" maxLength={max} placeholder={placeholder}
            onChange={(e) => setField(name, e.target.value.replace(/\D/g, ""))} {...extra} />
    );

    const select = (name, placeholder, options, extra = {}) => (
        <select {...inputProps(name, "convocation-select")} {...extra}>
            <option value="">{placeholder}</option>
            {options.map((o) => {
                const [value, text] = Array.isArray(o) ? o : [o, o];
                return <option key={value} value={value}>{text}</option>;
            })}
        </select>
    );

    const upload = (name, height) => (
        <ImageUploader showUrlInput={false} requireAuth={false} type={["image", "pdf"]} {...UPLOAD_PROPS} height={height} value={form[name]} onChange={(url) => setField(name, url)} />
    );

    const addressFields = (p, title) => (
        <div className="convocation-form-grid">
            {group(`${p}Address`, title, <textarea rows={2} placeholder={title} {...inputProps(`${p}Address`, "convocation-textarea")} />, { full: true })}
            {group(`${p}State`, "Select State", select(`${p}State`, loadingLocations ? "Loading States..." : "Select State", states, { disabled: loadingLocations, onChange: (e) => handleStateChange(p, e.target.value) }))}
            {group(`${p}District`, "Select District", select(`${p}District`, form[`${p}State`] ? "Select District" : "Select State First", districtsMap[form[`${p}State`]] || [], { disabled: !form[`${p}State`] }))}
            {group(`${p}Po`, "Post Office (P.O.)", <input placeholder="Enter P.O." {...inputProps(`${p}Po`)} />)}
            {group(`${p}Pin`, "Pin Code", digits(`${p}Pin`, 6, "Enter Pin Code"))}
        </div>
    );

    const dobField = () => (
        <div style={{ position: "relative" }}>
            <input {...inputProps("dob")} readOnly placeholder="dd/mm/yyyy" style={{ width: "100%" }} />
            <input type="date" aria-label="Date of Birth" min="1950-01-01" max={new Date().toLocaleDateString("en-CA")}
                value={form.dob.split("/").reverse().join("-")}
                onClick={(e) => e.target.showPicker?.()}
                onChange={(e) => setField("dob", e.target.value.split("-").reverse().join("/"))}
                style={{ position: "absolute", inset: 0, width: "100%", opacity: 0, cursor: "pointer" }} />
        </div>
    );

    const fullAddress = (p) => ["Address", "Po", "District", "State", "Pin"].map((k) => form[p + k]).filter(Boolean).join(", ");

    const fileLink = (url) => url ? <a href={url} target="_blank" rel="noreferrer">View</a> : "Not uploaded";

    const table = (title, rows) => (
        <div className="convocation-preview-section">
            <h4>{title}</h4>
            <table className="convocation-preview-table">
                <tbody>
                    {rows.map(([k, v]) => <tr key={k}><td>{k}</td><td>{v || "-"}</td></tr>)}
                </tbody>
            </table>
        </div>
    );

    const modal = (title, close, buttonText, body) => (
        <div className="advisory-overlay" onClick={close}>
            <div className="advisory-modal" onClick={(e) => e.stopPropagation()}>
                <div className="convocation-modal-header">
                    <h3>{title}</h3>
                    <button type="button" className="advisory-close" onClick={close}>×</button>
                </div>
                <div className="convocation-modal-body">{body}</div>
                <div className="advisory-footer" style={{ gap: 10 }}>
                    <button type="button" className="advisory-btn" onClick={close}>{buttonText}</button>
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
                        <a href="/">Home</a><span>/</span><span>Convocation</span>
                    </div>
                    <span className="simple-badge">University Convocation Portal</span>
                    <h1>Convocation Registration Form</h1>
                    <p className="simple-subtitle">
                        Complete all four steps carefully. Registration fee is Rs. 5000 (includes Lengyan, Certificate, and Certificate Jacket).
                    </p>
                </div>
            </section>

            <div className="convocation-form-wrapper">
                <div className="convocation-stepper-header">
                    <div className="convocation-stepper-track">
                        <div className="convocation-stepper-progress" style={{ width: `${((step - 1) / (STEPS.length - 1)) * 76}%` }} />
                    </div>
                    {STEPS.map((item) => (
                        <div key={item.id} onClick={() => goToStep(item.id)}
                            className={`convocation-step-item ${step === item.id ? "active" : ""} ${step > item.id ? "completed" : ""}`}>
                            <div className="convocation-step-circle">{step > item.id ? "✓" : item.id}</div>
                            <span className="convocation-step-label">{item.label}</span>
                        </div>
                    ))}
                </div>

                <form onSubmit={handleSubmit} noValidate>
                    <div className="convocation-form-body">
                        {stepError && Object.values(errors).some(Boolean) && (
                            <p className="convocation-error-msg" role="alert">{stepError}</p>
                        )}

                        {step === 1 && (
                            <div>
                                <h2 className="convocation-section-title">Personal Information & Photograph</h2>
                                <p className="convocation-section-subtitle">Enter details exactly as they should appear on your official convocation certificate.</p>
                                <div className="convocation-form-grid">
                                    {group("photoUrl", "Passport Size Photograph (JPEG/PNG, max 500KB)", upload("photoUrl", 140), { full: true })}
                                    {group("fullName", "Full Name (Name in Certificate)", <input placeholder="Full Name" {...inputProps("fullName")} />)}
                                    {group("dob", "Date of Birth (DD/MM/YYYY)", dobField())}
                                    {group("gender", "Select Gender", select("gender", "Select Gender", ["Male", "Female", "Other"]))}
                                    {group("mobile", "Mobile No.", digits("mobile", 10, "Mobile No."))}
                                    {group("whatsapp", "WhatsApp No.", (
                                        <>
                                            {digits("whatsapp", 10, "WhatsApp No.", { readOnly: form.sameAsMobile })}
                                            <label className="convocation-radio-option">
                                                <input type="checkbox" checked={form.sameAsMobile} onChange={(e) => handleSameMobile(e.target.checked)} />
                                                Same as mobile number
                                            </label>
                                        </>
                                    ), { required: false })}
                                    {group("email", "Email ID", <input type="email" placeholder="Email Address" {...inputProps("email")} />, { full: true })}
                                </div>
                            </div>
                        )}

                        {step === 2 && (
                            <div>
                                <h2 className="convocation-section-title">Academic & Examination Details</h2>
                                <p className="convocation-section-subtitle">Provide your examination, course and registration details.</p>
                                <div className="convocation-form-grid">
                                    {group("marksheetNo", "Marksheet No. (Last Semester)", <input placeholder="Marksheet Number" {...inputProps("marksheetNo")} />)}
                                    {group("examPassed", "Examination Passed", select("examPassed", "Select Examination", EXAMS))}
                                    {group("school", "School", select("school", "Select School", schools, {
                                        onChange: (e) => {
                                            setField("school", e.target.value);
                                            setField("subjectDept", "");
                                        },
                                    }))}
                                    {group("subjectDept", "Course", select(
                                        "subjectDept",
                                        !form.school ? "Select School First" : loadingCourses ? "Loading Courses..." : courses.length ? "Select Course" : "No courses found",
                                        courses.map((c) => c.title),
                                        { disabled: !form.school || loadingCourses },
                                    ))}
                                    {group("miuRegNo", "MIU Registration No.", <input placeholder="Registration Number" {...inputProps("miuRegNo")} />, { required: false })}
                                    {group("yearPassed", "Year of Passed", select("yearPassed", "Select Year of Passed", ["2026", "2025", "2024", "2023"]))}
                                </div>
                            </div>
                        )}

                        {step === 3 && (
                            <div>
                                <h2 className="convocation-section-title">Present Address</h2>
                                <p className="convocation-section-subtitle">Enter your current residential address details.</p>
                                {addressFields("present", "Present Address")}
                                <label className="convocation-checkbox-banner">
                                    <input type="checkbox" checked={form.sameAsPresent} onChange={(e) => handleSameAddress(e.target.checked)} />
                                    Same as Present Address
                                </label>
                                <h2 className="convocation-section-title">Permanent Address</h2>
                                <p className="convocation-section-subtitle">Enter your permanent home address details.</p>
                                {addressFields("permanent", "Permanent Address")}
                            </div>
                        )}

                        {step === 4 && (
                            <div>
                                <h2 className="convocation-section-title">Documents to be uploaded</h2>
                                <p className="convocation-section-subtitle">Upload clear scans or photos in JPEG, JPG, or PNG format (maximum 500KB each).</p>
                                <div className="convocation-form-grid">
                                    {group("marksheetUrl", "Upload Marksheet (Last Semester)", upload("marksheetUrl", 120), { full: true })}
                                </div>

                                <div className="convocation-declaration-box">
                                    <p>
                                        The above particulars are true to the best of my knowledge and belief. Failure to submit the above
                                        requirements and furnishing incorrect or incomplete information will lead to rejection of the
                                        application. However, fee once deposited shall not be refunded.
                                    </p>
                                </div>

                                <div className="convocation-instructions-box">
                                    <h4>Important Instructions</h4>
                                    <ol className="convocation-instructions-list">
                                        <li>
                                            Note:{" "}
                                            <button type="button" className="convocation-preview-trigger" onClick={() => setShowPreview(true)}>
                                                Please Click here to Preview
                                            </button>{" "}
                                            and check carefully before submitting the form. Once submitted record cannot be modified. Upload
                                            files type should be JPEG, JPG or PNG format.
                                        </li>
                                        <li>Upload files size should be maximum of 500KB.</li>
                                        <li>The registration fee shall be Rs.5000 (Rupees One Thousand Two Hundred only), which includes the cost of the Lengyan, Certificate and Certificate Jacket.</li>
                                        <li>The schedule for the Convocation rehearsal and the distribution of Lengyan shall be notified separately through the University website. Students are advised to visit the University website regularly for further updates and information.</li>
                                    </ol>
                                </div>

                                <label className="convocation-agree-label">
                                    <input type="checkbox" checked={form.agreed} onChange={(e) => setField("agreed", e.target.checked)} />
                                    <span>I have read and agreed to all the instructions.</span>
                                </label>
                                {errorMsg("agreed")}
                            </div>
                        )}
                    </div>

                    <div className="convocation-form-footer">
                        {step > 1 ? (
                            <button type="button" className="btn convocation-btn-outline" onClick={() => goToStep(step - 1)}>Previous</button>
                        ) : <span />}
                        <div className="convocation-footer-right">
                            <button type="button" className="btn btn-black" onClick={() => setShowPreview(true)}>Preview Form</button>
                            {step < 4 ? (
                                <button key="next" type="button" className="btn btn-orange" onClick={() => goToStep(step + 1)}>Next Step</button>
                            ) : (
                                <button key="submit" type="submit" className="btn btn-orange" disabled={submitting}>{submitting ? "Submitting..." : "Submit Registration"}</button>
                            )}
                        </div>
                    </div>
                </form>
            </div>

            {showPreview && modal("Application Preview", () => setShowPreview(false), "Close Preview", (
                <>
                    {table("Personal Details", [
                        ["Full Name", form.fullName], ["Date of Birth", form.dob], ["Gender", form.gender],
                        ["Mobile No.", form.mobile], ["WhatsApp No.", form.whatsapp], ["Email ID", form.email],
                        ["Photograph", fileLink(form.photoUrl)],
                    ])}
                    {table("Academic Details", [
                        ["Marksheet No.", form.marksheetNo], ["Examination Passed", form.examPassed],
                        ["School", form.school], ["Course", form.subjectDept], ["MIU Registration No.", form.miuRegNo],
                        ["Year of Passed", form.yearPassed],
                    ])}
                    {table("Addresses & Documents", [
                        ["Present Address", fullAddress("present")], ["Permanent Address", fullAddress("permanent")],
                        ["Marksheet", fileLink(form.marksheetUrl)],
                    ])}
                </>
            ))}

            {submittedData && modal("Registration Recorded", () => setSubmittedData(null), "Done", (
                <>
                    <p><strong>Reference ID:</strong> {submittedData.refId}</p>
                    <p><strong>Candidate:</strong> {submittedData.fullName}</p>
                    <p><strong>Submitted At:</strong> {submittedData.submittedAt}</p>
                    <p className="convocation-section-subtitle" style={{ marginBottom: 0 }}>
                        Your form has been saved. Registration fee: Rs. 5000 (payment pending).
                    </p>
                </>
            ))}
        </main>
    );
}