"use client";

import React, { useState, useEffect, useContext, Activity } from "react";
import { useRouter } from "next/navigation";
import { AuthContext } from "@/context/AuthContext";
import ImageUploader from "@/components/ImageUploader";
import toast from "react-hot-toast";

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL;

const emptyForm = {
  title: "",
  desc: "",
  coverImage: "",
  eventDate: "",
  isActive: true,
};

/* ---------------------------------------------------------
   Shared fetch helper
- Reads token from sessionStorage
- Sets JSON headers
- Normalizes error handling
- Returns parsed JSON (or null for empty responses)
--------------------------------------------------------- */
function getAuthHeaders() {
  if (typeof window === "undefined") return {};

  try {
    const userInfo = JSON.parse(sessionStorage.getItem("userInfo"));
    return userInfo?.token ? { Authorization: `Bearer ${userInfo.token}` } : {};
  } catch {
    return {};
  }
}

async function apiFetch(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
      ...options.headers,
    },
    cache: "no-store",
  });

  let data = null;
  const contentType = res.headers.get("content-type");
  if (contentType && contentType.includes("application/json")) {
    data = await res.json().catch(() => null);
  }

  if (!res.ok) {
    const message =
      data?.message || `Request failed with status ${res.status}`;
    throw new Error(message);
  }

  return data;
}

async function getEvents() {
  try {
    return await apiFetch("/api/events", { method: "GET" });
  } catch (error) {
    console.error("Events fetch failed:", error);
    return [];
  }
}

async function createEvent(payload) {
  return apiFetch("/api/events", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

async function updateEvent(id, payload) {
  return apiFetch(`/api/events/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

async function deleteEvent(id) {
  return apiFetch(`/api/events/${id}`, {
    method: "DELETE",
  });
}

function formatDateInput(dateValue) {
  if (!dateValue) return "";
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().split("T")[0];
}

export default function AdminEvents() {
  const { user, loading: authLoading } = useContext(AuthContext);
  const router = useRouter();

  const [events, setEvents] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) router.push("/admin/login");
  }, [user, authLoading, router]);

  const fetchEvents = async () => {
    const data = await getEvents();
    setEvents(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    if (user) fetchEvents();
  }, [user]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast.error("Please enter an event title.");
      return;
    }

    const payload = {
      title: form.title.trim(),
      desc: form.desc.trim(),
      coverImage: form.coverImage.trim(),
      eventDate: form.eventDate || null,
      isActive: form.isActive,
    };

    setSaving(true);
    try {
      if (editId) {
        await updateEvent(editId, payload);
        toast.success("Event updated successfully.");
      } else {
        await createEvent(payload);
        toast.success("Event created successfully.");
      }

      setForm(emptyForm);
      setEditId(null);
      setShowForm(false);
      await fetchEvents();
    } catch (err) {
      toast.error(err.message || "Error saving event.");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (event) => {
    setForm({
      title: event.title || "",
      desc: event.desc || "",
      coverImage: event.coverImage || "",
      eventDate: formatDateInput(event.eventDate),
      isActive: event.isActive !== false,
    });
    setEditId(event._id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this event?")) return;

    setDeletingId(id);
    try {
      await deleteEvent(id);
      await fetchEvents();
      toast.success("Event deleted successfully.");
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Error deleting event.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleCancel = () => {
    setForm(emptyForm);
    setEditId(null);
    setShowForm(false);
  };

  if (authLoading || !user) {
    return (
      <div style={{ padding: "160px 20px", textAlign: "center" }}>
        Loading...
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: "80vh",
        background: "#f8f9fa",
      }}
      className="layout-margin"
    >
      <div className="container">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "15px",
            marginBottom: "30px",
          }}
        >
          <h1 style={{ fontSize: "2rem", fontWeight: 900 }}>
            📅 Manage Events
          </h1>

          <div style={{ display: "flex", gap: "10px" }}>
            <button
              onClick={() => {
                setShowForm((p) => !p);
                setEditId(null);
                setForm(emptyForm);
              }}
              className="btn btn-orange"
            >
              {showForm ? "Cancel" : "+ New Event"}
            </button>

            <button
              onClick={() => router.push("/admin/dashboard")}
              className="btn btn-black"
            >
              ← Dashboard
            </button>
          </div>
        </div>

        <Activity mode={showForm ? "visible" : "hidden"}>
          <form
            onSubmit={handleSubmit}
            style={{
              background: "white",
              padding: "30px",
              borderRadius: "12px",
              boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
              marginBottom: "40px",
            }}
          >
            <h2 style={{ marginBottom: "25px", fontSize: "1.4rem" }}>
              {editId ? "Edit Event" : "New Event"}
            </h2>

            <div style={rowStyle}>
              <div style={fieldStyle}>
                <label style={labelStyle}>Title *</label>
                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  required
                  style={inputStyle}
                  placeholder="Event title"
                />
              </div>

              <div style={fieldStyle}>
                <label style={labelStyle}>Event Date</label>
                <input
                  type="date"
                  name="eventDate"
                  value={form.eventDate}
                  onChange={handleChange}
                  style={inputStyle}
                />
              </div>
            </div>

            <div style={{ marginBottom: "20px" }}>
              <ImageUploader
                label="Cover Image"
                value={form.coverImage}
                onChange={(url) =>
                  setForm((prev) => ({ ...prev, coverImage: url }))
                }
                placeholder="https://..."
                height={140}
              />
            </div>

            <div style={{ marginBottom: "20px" }}>
              <label style={labelStyle}>Description</label>
              <textarea
                name="desc"
                value={form.desc}
                onChange={handleChange}
                rows={3}
                style={{ ...inputStyle, resize: "vertical" }}
                placeholder="Event details and highlights"
              />
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                marginBottom: "25px",
              }}
            >
              <input
                type="checkbox"
                name="isActive"
                id="isActive"
                checked={form.isActive}
                onChange={handleChange}
                style={{ width: "18px", height: "18px", cursor: "pointer" }}
              />
              <label
                htmlFor="isActive"
                style={{ fontWeight: "600", cursor: "pointer" }}
              >
                Active (show event)
              </label>
            </div>

            <div style={{ display: "flex", gap: "12px" }}>
              <button
                type="submit"
                disabled={saving}
                className="btn btn-orange"
              >
                {saving ? "Saving..." : editId ? "Update Event" : "Create Event"}
              </button>
              <button
                type="button"
                onClick={handleCancel}
                className="btn btn-black"
              >
                Cancel
              </button>
            </div>
          </form>
        </Activity>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {events.map((event) => {
            const active = event.isActive !== false;
            const formattedDate = event.eventDate
              ? new Date(event.eventDate).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })
              : "";

            return (
              <div
                key={event._id}
                style={{
                  background: "#fff",
                  padding: 20,
                  borderRadius: 12,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 16,
                  flexWrap: "wrap",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 16,
                    flex: 1,
                  }}
                >
                  {event.coverImage && (
                    <img
                      src={event.coverImage}
                      alt={event.title || "Event"}
                      style={{
                        width: 96,
                        height: 72,
                        objectFit: "cover",
                        borderRadius: 8,
                        flexShrink: 0,
                      }}
                    />
                  )}
                  <div>
                    <h3>{event.title || "Untitled Event"}</h3>
                    {event.desc && (
                      <p style={{ color: "#666", fontSize: 13, marginTop: 4 }}>
                        {event.desc}
                      </p>
                    )}
                    <div
                      style={{
                        marginTop: 6,
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        flexWrap: "wrap",
                      }}
                    >
                      <span
                        style={{
                          background: active ? "#d4edda" : "#fff3cd",
                          color: active ? "#155724" : "#856404",
                          padding: "2px 10px",
                          borderRadius: "20px",
                          fontSize: "0.75rem",
                          fontWeight: "700",
                        }}
                      >
                        {active ? "Active" : "Inactive"}
                      </span>
                      {formattedDate && (
                        <span style={{ color: "#555", fontSize: 12 }}>
                          Date: {formattedDate}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", gap: 10 }}>
                  <button
                    onClick={() => handleEdit(event)}
                    className="btn btn-orange"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(event._id)}
                    className="btn btn-black"
                    disabled={deletingId === event._id}
                  >
                    {deletingId === event._id ? "Deleting..." : "Delete"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const rowStyle = {
  display: "flex",
  gap: 20,
  flexWrap: "wrap",
  marginBottom: 20,
};

const fieldStyle = { flex: 1, minWidth: 200 };

const labelStyle = {
  display: "block",
  fontWeight: 600,
  marginBottom: 6,
};

const inputStyle = {
  width: "100%",
  padding: "10px 14px",
  border: "1px solid #ddd",
  borderRadius: 8,
  outline: "none",
};