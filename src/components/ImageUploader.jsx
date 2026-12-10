"use client";

import React, { useState, useRef } from "react";

const MAX_SIZE = 5 * 1024 * 1024;

const isPdfFile = (url, mime) =>
  mime === "application/pdf" ||
  url?.toLowerCase?.().includes(".pdf") ||
  url?.includes("application/pdf");

async function uploadFile(file, requireAuth = true) {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("requireAuth", String(requireAuth));

  const headers = {};

  if (requireAuth) {
    try {
      const userInfo = JSON.parse(sessionStorage.getItem("userInfo") || "null");
      if (userInfo?.token) {
        headers.Authorization = `Bearer ${userInfo.token}`;
      }
    } catch { }
  }

  const res = await fetch("/api/upload", {
    method: "POST",
    body: fd,
    headers,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) throw new Error(data.message || "Upload failed");

  return { url: data.url, mimeType: data.mimeType || file.type };
}

function Preview({ src, mime, height, onRemove }) {
  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      {isPdfFile(src, mime) ? (
        <iframe
          src={src}
          title="PDF Preview"
          style={{
            width: "100%",
            height,
            border: "1px solid #eee",
            borderRadius: 8,
          }}
        />
      ) : (
        <img
          src={src}
          alt="preview"
          style={{
            height,
            maxWidth: "100%",
            borderRadius: 8,
            border: "1px solid #eee",
            objectFit: "cover",
          }}
        />
      )}

      <button
        type="button"
        onClick={onRemove}
        style={{
          position: "absolute",
          top: 4,
          right: 4,
          background: "rgba(200,0,0,0.85)",
          color: "white",
          border: "none",
          borderRadius: "50%",
          width: 22,
          height: 22,
          cursor: "pointer",
          fontSize: 12,
          fontWeight: "bold",
        }}
      >
        ×
      </button>
    </div>
  );
}

/**
 * Single mode (default):
 *   value = string, onChange(url, mimeType)
 *
 * Multiple mode (multiple={true}):
 *   value = string[], onChange(urlsArray)
 *
 * showUrlInput = true  -> URL text field dikhega
 * showUrlInput = false -> sirf upload button dikhega
 */
export default function ImageUploader({
  value,
  onChange,
  placeholder = "https://...",
  label = "File",
  height = 120,
  mimeType: mimeTypeProp,
  type = "image", // "image" | "pdf" | "file" | ["image", "pdf"]
  multiple = false,
  maxFiles = 10,
  requireAuth = true,
  showUrlInput = true,
  maxSize = MAX_SIZE,
  allowedMimes, // e.g. ["image/jpeg", "image/png"]
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [localMime, setLocalMime] = useState("");
  const fileRef = useRef();

  const types = [].concat(type);
  const allowImage = types.includes("image") || types.includes("file");
  const allowPdf = types.includes("pdf") || types.includes("file");
  const accept = allowedMimes?.length
    ? allowedMimes.join(",")
    : [allowImage && "image/*", allowPdf && "application/pdf"]
      .filter(Boolean)
      .join(",");

  const urls = multiple ? (Array.isArray(value) ? value : []) : [];
  const mime = mimeTypeProp || localMime;

  const formatSize = (bytes) =>
    bytes >= 1024 * 1024
      ? `${Math.round(bytes / (1024 * 1024))}MB`
      : `${Math.round(bytes / 1024)}KB`;

  const validate = (file) => {
    const isImage = file.type.startsWith("image/");
    const isPdf = file.type === "application/pdf";

    if (!isImage && !isPdf) return "Only image or PDF files are allowed.";
    if (isImage && !allowImage) return "Image uploads are not allowed here.";
    if (isPdf && !allowPdf) return "PDF uploads are not allowed here.";
    if (allowedMimes?.length && !allowedMimes.includes(file.type)) {
      return `Only ${allowedMimes
        .map((m) => m.split("/")[1].toUpperCase())
        .join("/")} files are allowed.`;
    }
    if (file.size > maxSize) return `File must be under ${formatSize(maxSize)}.`;
    return null;
  };

  const handleFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;

    const selected = multiple ? files : files.slice(0, 1);

    if (multiple && urls.length + selected.length > maxFiles) {
      setError(`You can upload a maximum of ${maxFiles} files.`);
      return;
    }

    setUploading(true);
    setError("");

    const results = await Promise.allSettled(
      selected.map(async (file) => {
        const err = validate(file);
        if (err) throw new Error(`${file.name}: ${err}`);
        return uploadFile(file, requireAuth);
      }),
    );

    const uploaded = results
      .filter((r) => r.status === "fulfilled")
      .map((r) => r.value);

    const errors = results
      .filter((r) => r.status === "rejected")
      .map((r) => r.reason?.message || "Upload failed");

    if (errors.length) setError(errors.join(" | "));

    if (uploaded.length) {
      if (multiple) {
        onChange([...urls, ...uploaded.map((u) => u.url)]);
      } else {
        setLocalMime(uploaded[0].mimeType);
        onChange(uploaded[0].url, uploaded[0].mimeType);
      }
    }

    setUploading(false);
  };

  const handleUrlChange = (e) => {
    setLocalMime("");
    onChange(e.target.value, "");
  };

  const handleRemove = () => {
    setLocalMime("");
    onChange("", "");
  };

  const handleRemoveAt = (index) => {
    onChange(urls.filter((_, i) => i !== index));
  };

  return (
    <div style={{ marginBottom: 6 }}>
      {label && (
        <label
          style={{
            fontWeight: 600,
            fontSize: "0.9rem",
            display: "block",
            marginBottom: 6,
          }}
        >
          {label}
        </label>
      )}

      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        {!multiple && showUrlInput && (
          <input
            type="text"
            value={value || ""}
            onChange={handleUrlChange}
            placeholder={placeholder}
            style={{
              flex: 1,
              padding: "10px 14px",
              borderRadius: 8,
              border: "1px solid #ddd",
              fontSize: "0.93rem",
              outline: "none",
            }}
          />
        )}

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          style={{
            padding: "10px 14px",
            borderRadius: 8,
            border: "1.5px dashed #aaa",
            background: uploading ? "#f0f0f0" : "#fff",
            cursor: uploading ? "not-allowed" : "pointer",
            fontWeight: 700,
            whiteSpace: "nowrap",
          }}
        >
          {uploading
            ? "⏳ Uploading..."
            : multiple
              ? "📁 Upload Images"
              : "📁 Upload from PC"}
        </button>

        <input
          ref={fileRef}
          type="file"
          accept={accept}
          multiple={multiple}
          style={{ display: "none" }}
          onChange={handleFiles}
        />
      </div>

      {error && (
        <p style={{ color: "red", fontSize: "0.82rem", marginTop: 4 }}>
          {error}
        </p>
      )}

      {/* Single preview */}
      {!multiple && value && (
        <div style={{ marginTop: 10 }}>
          <Preview
            src={value}
            mime={mime}
            height={height}
            onRemove={handleRemove}
          />
        </div>
      )}

      {/* Multiple previews */}
      {multiple && urls.length > 0 && (
        <div
          style={{ marginTop: 10, display: "flex", flexWrap: "wrap", gap: 10 }}
        >
          {urls.map((url, i) => (
            <Preview
              key={`${url}-${i}`}
              src={url}
              height={height}
              onRemove={() => handleRemoveAt(i)}
            />
          ))}
        </div>
      )}
    </div>
  );
}