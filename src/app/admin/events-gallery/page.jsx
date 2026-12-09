"use client";

import React, { useState, useEffect, useContext, Activity } from "react";
import { useRouter } from "next/navigation";
import { AuthContext } from "@/context/AuthContext";
import ImageUploader from "@/components/ImageUploader";
import toast from "react-hot-toast";

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL;

const emptyForm = {
  event: "",
  images: [],
  isActive: true,
};

function getAuthHeaders() {
  if (typeof window === "undefined") return {};

  try {
    const userInfo = JSON.parse(sessionStorage.getItem("userInfo"));
    return userInfo?.token
      ? { Authorization: `Bearer ${userInfo.token}` }
      : {};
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

  if (contentType?.includes("application/json")) {
    data = await res.json().catch(() => null);
  }

  if (!res.ok) {
    throw new Error(
      data?.message || `Request failed with status ${res.status}`,
    );
  }

  return data;
}

async function getEventsList() {
  try {
    return await apiFetch("/api/events", { method: "GET" });
  } catch (error) {
    console.error("Events list fetch failed:", error);
    return [];
  }
}

async function getGalleryItems(eventId = "") {
  try {
    const query = eventId ? `?eventId=${encodeURIComponent(eventId)}` : "";

    return await apiFetch(`/api/event-gallery/all${query}`, {
      method: "GET",
    });
  } catch (error) {
    console.error("Events gallery fetch failed:", error);
    return [];
  }
}

async function createGalleryItem(payload) {
  return apiFetch("/api/event-gallery", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

async function updateGalleryItem(id, payload) {
  return apiFetch(`/api/event-gallery/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

async function moveGalleryItemApi(id, direction) {
  return apiFetch(`/api/event-gallery/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ direction }),
  });
}

async function deleteGalleryItem(id) {
  return apiFetch(`/api/event-gallery/${id}`, {
    method: "DELETE",
  });
}

export default function AdminEventsGallery() {
  const { user, loading: authLoading } = useContext(AuthContext);
  const router = useRouter();

  const [eventsList, setEventsList] = useState([]);
  const [galleryItems, setGalleryItems] = useState([]);
  const [selectedFilterEvent, setSelectedFilterEvent] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [movingId, setMovingId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/admin/login");
    }
  }, [user, authLoading, router]);

  const loadData = async (filterEventId = selectedFilterEvent) => {
    const [eventsData, galleryData] = await Promise.all([
      getEventsList(),
      getGalleryItems(filterEventId),
    ]);

    setEventsList(Array.isArray(eventsData) ? eventsData : []);
    setGalleryItems(Array.isArray(galleryData) ? galleryData : []);
  };

  useEffect(() => {
    if (user) {
      loadData(selectedFilterEvent);
    }
  }, [user, selectedFilterEvent]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.event) return toast.error("Please select an event.");
    if (!form.images.length)
      return toast.error("Please upload at least one image.");

    setSaving(true);

    try {
      if (editId) {
        await updateGalleryItem(editId, {
          event: form.event,
          image: form.images[0],
          isActive: form.isActive,
        });
        toast.success("Gallery image updated successfully.");
      } else {
        // Sequential: form ke order me hi save honge
        for (const image of form.images) {
          await createGalleryItem({
            event: form.event,
            image,
            isActive: form.isActive,
          });
        }
        toast.success(`${form.images.length} image(s) added successfully.`);
      }

      setForm({ ...emptyForm, event: selectedFilterEvent || "" });
      setEditId(null);
      setShowForm(false);
      await loadData(selectedFilterEvent);
    } catch (err) {
      toast.error(err.message || "Error saving gallery image.");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (item) => {
    const eventId =
      typeof item.event === "object" && item.event !== null
        ? item.event._id
        : item.event || "";

    setForm({
      event: eventId,
      images: item.image ? [item.image] : [],
      isActive: item.isActive !== false,
    });

    setEditId(item._id);
    setShowForm(true);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // List me order badlo (sirf jab event filter select ho)
  const moveGalleryItem = async (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= galleryItems.length) return;

    const previous = galleryItems;
    const next = [...galleryItems];
    [next[index], next[target]] = [next[target], next[index]];

    setGalleryItems(next); // optimistic update
    setMovingId(previous[index]._id);

    try {
      await moveGalleryItemApi(
        previous[index]._id,
        direction === -1 ? "up" : "down",
      );
    } catch (err) {
      setGalleryItems(previous);
      toast.error(err.message || "Error updating order.");
    } finally {
      setMovingId(null);
    }
  };

  // Form me images ka order badlo (add karte waqt)
  const moveFormImage = (index, direction) => {
    setForm((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.images.length) return prev;

      const images = [...prev.images];
      [images[index], images[target]] = [images[target], images[index]];

      return { ...prev, images };
    });
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this gallery image?")) return;

    setDeletingId(id);

    try {
      await deleteGalleryItem(id);
      await loadData(selectedFilterEvent);

      toast.success("Gallery image deleted successfully.");
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Error deleting gallery image.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleCancel = () => {
    setForm({
      ...emptyForm,
      event: selectedFilterEvent || "",
    });

    setEditId(null);
    setShowForm(false);
  };

  const handleNewGallery = () => {
    setForm({
      ...emptyForm,
      event: selectedFilterEvent || "",
    });

    setEditId(null);
    setShowForm((prev) => !prev);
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
        {/* Header */}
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
            🖼️ Manage Events Gallery
          </h1>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <button onClick={handleNewGallery} className="btn btn-orange">
              {showForm ? "Cancel" : "+ New Gallery Photo"}
            </button>

            <button
              onClick={() => router.push("/admin/events")}
              className="btn btn-black"
            >
              📅 Manage Events
            </button>

            <button
              onClick={() => router.push("/admin/dashboard")}
              className="btn btn-black"
            >
              ← Dashboard
            </button>
          </div>
        </div>

        {/* Event Filter */}
        <div
          style={{
            background: "#fff",
            padding: "16px 20px",
            borderRadius: "12px",
            marginBottom: "24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              flexWrap: "wrap",
            }}
          >
            <label htmlFor="filterEvent" style={{ fontWeight: 700 }}>
              Filter by Event:
            </label>

            <select
              id="filterEvent"
              value={selectedFilterEvent}
              onChange={(e) => setSelectedFilterEvent(e.target.value)}
              style={{ ...inputStyle, width: "auto", minWidth: "250px" }}
            >
              <option value="">All Events</option>

              {eventsList.map((ev) => (
                <option key={ev._id} value={ev._id}>
                  {ev.title}
                </option>
              ))}
            </select>
          </div>

          {selectedFilterEvent && (
            <button
              type="button"
              onClick={() => setSelectedFilterEvent("")}
              className="btn btn-black"
            >
              Reset Filter
            </button>
          )}
        </div>

        {/* Add / Edit Form */}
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
              {editId ? "Edit Gallery Photo" : "New Gallery Photo"}
            </h2>

            {/* Event Selection */}
            <div style={{ ...fieldStyle, marginBottom: "20px" }}>
              <label style={labelStyle}>Select Event *</label>

              <select
                name="event"
                value={form.event}
                onChange={handleChange}
                required
                style={inputStyle}
              >
                <option value="">-- Choose an Event --</option>

                {eventsList.map((ev) => (
                  <option key={ev._id} value={ev._id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Image Upload */}
            <div style={{ marginBottom: "20px" }}>
              <ImageUploader
                label={editId ? "Gallery Image *" : "Gallery Images *"}
                value={editId ? form.images[0] || "" : form.images}
                multiple={!editId}
                height={110}
                onChange={(val) =>
                  setForm((prev) => ({
                    ...prev,
                    images: editId ? (val ? [val] : []) : val,
                  }))
                }
              />
            </div>

            {/* Image Order (sirf add mode me, 1 se zyada image par) */}
            {!editId && form.images.length > 1 && (
              <div style={{ marginBottom: "20px" }}>
                <label style={labelStyle}>Image Order</label>

                <div
                  style={{ display: "flex", flexDirection: "column", gap: 8 }}
                >
                  {form.images.map((img, index) => (
                    <div
                      key={`${img}-${index}`}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                        padding: 8,
                        border: "1px solid #eee",
                        borderRadius: 8,
                      }}
                    >
                      <strong style={{ width: 24 }}>{index + 1}</strong>

                      <img
                        src={img}
                        alt={`Image ${index + 1}`}
                        style={{
                          width: 64,
                          height: 48,
                          objectFit: "cover",
                          borderRadius: 6,
                        }}
                      />

                      <div
                        style={{
                          marginLeft: "auto",
                          display: "flex",
                          gap: 6,
                        }}
                      >
                        <button
                          type="button"
                          className="btn btn-black"
                          disabled={index === 0}
                          onClick={() => moveFormImage(index, -1)}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          className="btn btn-black"
                          disabled={index === form.images.length - 1}
                          onClick={() => moveFormImage(index, 1)}
                        >
                          ↓
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Active Status */}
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
                style={{
                  width: "18px",
                  height: "18px",
                  cursor: "pointer",
                }}
              />

              <label
                htmlFor="isActive"
                style={{
                  fontWeight: "600",
                  cursor: "pointer",
                }}
              >
                Active (show in gallery)
              </label>
            </div>

            {/* Buttons */}
            <div style={{ display: "flex", gap: "12px" }}>
              <button type="submit" disabled={saving} className="btn btn-orange">
                {saving ? "Saving..." : editId ? "Update Photo" : "Save Photo"}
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

        {/* Gallery List */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {!selectedFilterEvent && galleryItems.length > 0 && (
            <div style={{ color: "#666", fontSize: "0.85rem" }}>
              💡 To change the order of the image please select 1 of the events.
            </div>
          )}

          {galleryItems.length === 0 ? (
            <div
              style={{
                background: "#fff",
                padding: 30,
                borderRadius: 12,
                textAlign: "center",
                color: "#666",
              }}
            >
              No gallery items found.
            </div>
          ) : (
            galleryItems.map((item, index) => {
              const active = item.isActive !== false;

              const eventName =
                typeof item.event === "object" && item.event !== null
                  ? item.event.title
                  : "Unknown Event";

              return (
                <div
                  key={item._id}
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
                    {selectedFilterEvent && (
                      <strong style={{ width: 28, fontSize: "1.1rem" }}>
                        #{index + 1}
                      </strong>
                    )}

                    {item.image && (
                      <img
                        src={item.image}
                        alt={eventName}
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
                      <div style={{ marginBottom: 8 }}>
                        <span
                          style={{
                            background: "#eef2ff",
                            color: "#3730a3",
                            padding: "4px 10px",
                            borderRadius: "20px",
                            fontSize: "0.75rem",
                            fontWeight: "700",
                          }}
                        >
                          📅 {eventName}
                        </span>
                      </div>

                      <div style={{ marginTop: 6 }}>
                        <span
                          style={{
                            background: active ? "#d4edda" : "#fff3cd",
                            color: active ? "#155724" : "#856404",
                            padding: "4px 10px",
                            borderRadius: "20px",
                            fontSize: "0.75rem",
                            fontWeight: "700",
                          }}
                        >
                          {active ? "Active" : "Inactive"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                    {selectedFilterEvent && (
                      <>
                        <button
                          onClick={() => moveGalleryItem(index, -1)}
                          className="btn btn-black"
                          disabled={index === 0 || movingId !== null}
                          title="Move up"
                        >
                          ↑
                        </button>

                        <button
                          onClick={() => moveGalleryItem(index, 1)}
                          className="btn btn-black"
                          disabled={
                            index === galleryItems.length - 1 ||
                            movingId !== null
                          }
                          title="Move down"
                        >
                          ↓
                        </button>
                      </>
                    )}

                    <button
                      onClick={() => handleEdit(item)}
                      className="btn btn-orange"
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => handleDelete(item._id)}
                      className="btn btn-black"
                      disabled={deletingId === item._id}
                    >
                      {deletingId === item._id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

const fieldStyle = {
  flex: 1,
  minWidth: 200,
};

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