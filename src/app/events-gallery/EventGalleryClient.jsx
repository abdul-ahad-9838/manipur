"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";

export default function EventGalleryClient({ events = [] }) {
    const [activeEvent, setActiveEvent] = useState(null);
    const [index, setIndex] = useState(0);
    const touchStartX = useRef(null);

    const photos = activeEvent?.photos || [];
    const total = photos.length;

    const openEvent = (ev) => {
        setActiveEvent(ev);
        setIndex(0);
    };

    const closeModal = useCallback(() => setActiveEvent(null), []);

    const prev = useCallback(
        () => setIndex((i) => (total ? (i - 1 + total) % total : 0)),
        [total],
    );

    const next = useCallback(
        () => setIndex((i) => (total ? (i + 1) % total : 0)),
        [total],
    );

    useEffect(() => {
        if (!activeEvent) return;

        const onKeyDown = (e) => {
            if (e.key === "Escape") closeModal();
            else if (e.key === "ArrowLeft") prev();
            else if (e.key === "ArrowRight") next();
        };

        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [activeEvent, closeModal, prev, next]);

    useEffect(() => {
        if (!activeEvent) return;
        const original = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = original;
        };
    }, [activeEvent]);

    const onTouchStart = (e) => {
        touchStartX.current = e.touches[0].clientX;
    };

    const onTouchEnd = (e) => {
        if (touchStartX.current === null) return;
        const diff = e.changedTouches[0].clientX - touchStartX.current;
        if (Math.abs(diff) > 50) (diff > 0 ? prev : next)();
        touchStartX.current = null;
    };

    return (
        <>
            <div className="pin-masonry">
                {events.map((ev) => {
                    const title = ev.title?.trim() || "Untitled Event";
                    const desc = ev.desc?.trim() || "";
                    const count = ev.photos.length;

                    return (
                        <article
                            key={ev._id}
                            className="pin-card"
                            onClick={() => openEvent(ev)}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    openEvent(ev);
                                }
                            }}
                            style={{ cursor: "pointer" }}
                        >
                            <div className="pin-media-wrap">
                                {ev.coverImage ? (
                                    <img
                                        src={ev.coverImage}
                                        alt={title}
                                        className="pin-img"
                                        loading="lazy"
                                    />
                                ) : (
                                    <div className="pin-img-placeholder">
                                        <span>📅</span>
                                    </div>
                                )}

                                <div className="pin-overlay">
                                    <div className="pin-overlay-content">
                                        <span style={styles.countBadge}>
                                            {count} {count === 1 ? "Photo" : "Photos"}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {(title || desc) && (
                                <div className="pin-body">
                                    {title && <h2 className="pin-title">{title}</h2>}
                                    {desc && <p className="pin-desc">{desc}</p>}
                                </div>
                            )}
                        </article>
                    );
                })}
            </div>

            {activeEvent && total > 0 && (
                <div
                    onClick={closeModal}
                    style={styles.backdrop}
                    role="dialog"
                    aria-modal="true"
                    aria-label={activeEvent.title || "Event gallery"}
                >
                    <div onClick={(e) => e.stopPropagation()} style={styles.viewer}>
                        <div style={styles.topBar}>
                            <div style={styles.titleGroup}>
                                <h2 style={styles.title}>
                                    {activeEvent.title || "Event Gallery"}
                                </h2>
                                <span style={styles.counter}>
                                    {index + 1} / {total}
                                </span>
                            </div>

                            <button
                                type="button"
                                onClick={closeModal}
                                aria-label="Close gallery"
                                style={styles.closeBtn}
                            >
                                ✕
                            </button>
                        </div>

                        <div
                            style={styles.stage}
                            onTouchStart={onTouchStart}
                            onTouchEnd={onTouchEnd}
                        >
                            {total > 1 && (
                                <button
                                    type="button"
                                    onClick={prev}
                                    aria-label="Previous photo"
                                    style={{ ...styles.arrow, left: 8 }}
                                >
                                    ‹
                                </button>
                            )}

                            <img
                                key={photos[index]._id}
                                src={photos[index].image}
                                alt={`${activeEvent.title || "Event"} photo ${index + 1}`}
                                style={styles.mainImg}
                            />

                            {total > 1 && (
                                <button
                                    type="button"
                                    onClick={next}
                                    aria-label="Next photo"
                                    style={{ ...styles.arrow, right: 8 }}
                                >
                                    ›
                                </button>
                            )}
                        </div>

                        {total > 1 && (
                            <div style={styles.thumbs}>
                                {photos.map((p, i) => {
                                    const isActive = i === index;
                                    return (
                                        <button
                                            key={p._id}
                                            type="button"
                                            onClick={() => setIndex(i)}
                                            aria-label={`View photo ${i + 1}`}
                                            style={{
                                                ...styles.thumbBtn,
                                                opacity: isActive ? 1 : 0.45,
                                                borderColor: isActive ? "#f97316" : "transparent",
                                                transform: isActive ? "scale(1.06)" : "scale(1)",
                                            }}
                                        >
                                            <img
                                                src={p.image}
                                                alt={`Thumbnail ${i + 1}`}
                                                style={styles.thumbImg}
                                            />
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </>
    );
}

const styles = {
    countBadge: {
        display: "inline-block",
        background: "rgba(15, 23, 42, 0.78)",
        color: "#ffffff",
        padding: "6px 14px",
        borderRadius: 999,
        fontSize: "0.9rem",
        fontWeight: 700,
        border: "1px solid rgba(255, 255, 255, 0.24)",
    },
    backdrop: {
        position: "fixed",
        inset: 0,
        background: "rgba(6, 9, 16, 0.94)",
        backdropFilter: "blur(10px)",
        zIndex: 999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px 20px",
    },
    viewer: {
        width: "100%",
        maxWidth: 1180,
        height: "100%",
        maxHeight: "94vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        gap: 14,
    },
    topBar: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 12,
        padding: "0 4px",
    },
    titleGroup: {
        display: "flex",
        alignItems: "baseline",
        gap: 12,
        flexWrap: "wrap",
    },
    title: {
        margin: 0,
        fontSize: "clamp(1.1rem, 2.2vw, 1.45rem)",
        fontWeight: 700,
        color: "#ffffff",
    },
    counter: {
        fontSize: "0.85rem",
        fontWeight: 600,
        color: "#9ca3af",
    },
    closeBtn: {
        width: 38,
        height: 38,
        borderRadius: "50%",
        border: "1px solid rgba(255, 255, 255, 0.18)",
        background: "rgba(255, 255, 255, 0.06)",
        color: "#ffffff",
        fontSize: 16,
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
    },
    stage: {
        position: "relative",
        flex: 1,
        minHeight: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "0 56px",
    },
    mainImg: {
        maxWidth: "100%",
        maxHeight: "100%",
        objectFit: "contain",
        borderRadius: 10,
        boxShadow: "0 20px 60px rgba(0, 0, 0, 0.65)",
        display: "block",
        userSelect: "none",
    },
    arrow: {
        position: "absolute",
        top: "50%",
        transform: "translateY(-50%)",
        width: 44,
        height: 44,
        borderRadius: "50%",
        border: "1px solid rgba(255, 255, 255, 0.18)",
        background: "rgba(255, 255, 255, 0.08)",
        color: "#ffffff",
        fontSize: 26,
        lineHeight: 1,
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 2,
    },
    thumbs: {
        display: "flex",
        gap: 10,
        overflowX: "auto",
        padding: "6px 4px",
        justifyContent: "center",
    },
    thumbBtn: {
        padding: 0,
        width: 72,
        height: 50,
        borderRadius: 8,
        overflow: "hidden",
        border: "2px solid transparent",
        background: "transparent",
        cursor: "pointer",
        flexShrink: 0,
        transition: "opacity 0.18s ease, transform 0.18s ease, border-color 0.18s ease",
    },
    thumbImg: {
        width: "100%",
        height: "100%",
        objectFit: "cover",
        display: "block",
    },
};