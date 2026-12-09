
import React from "react";
import "@/styles/EventGallery.css";
import Event from "@/models/Event";
import EventsGallery from "@/models/EventsGallery";
import EventGalleryClient from "./EventGalleryClient";
import dbConnect from "@/lib/mongodb";

export const dynamic = "force-dynamic";

async function getEventsWithPhotos() {
    try {
        await dbConnect();
        const events = await Event.find({ isActive: { $ne: false } })
            .sort({ eventDate: -1, createdAt: -1 })
            .lean();

        if (!events.length) return [];

        const photos = await EventsGallery.find({
            event: { $in: events.map((e) => e._id) },
            isActive: { $ne: false },
        })
            .sort({ order: 1, createdAt: 1 })
            .lean();


        const photosByEvent = {};

        for (const p of photos) {
            const key = String(p.event);

            (photosByEvent[key] ||= []).push({
                _id: String(p._id),
                image: p.image,
            });
        }

        return events
            .map((ev) => {
                const evPhotos = photosByEvent[String(ev._id)] || [];

                return {
                    _id: String(ev._id),
                    title: ev.title || "",
                    desc: ev.desc || "",
                    eventDate: ev.eventDate
                        ? ev.eventDate.toISOString()
                        : null,
                    coverImage: ev.coverImage || evPhotos[0]?.image || "",
                    photos: evPhotos,
                };
            })
            .filter((ev) => ev.photos.length > 0);

    } catch (error) {
        console.error("Failed to load events gallery:", error);
        return [];
    }
}

export default async function EventsGalleryPage() {
    const events = await getEventsWithPhotos();

    return (
        <section className="events-gallery-page layout-margin">

            {/* Events Gallery Hero Banner */}
            <div className="event-gallery-hero">
                <div className="container">
                    <span className="section-badge">MIU EVENTS</span>

                    <h1 className="event-gallery-hero-title">
                        Events
                    </h1>

                    <p className="event-gallery-hero-sub">
                        Explore memorable moments, campus celebrations,
                        academic events, and special occasions at
                        Manipur International University.
                    </p>
                </div>
            </div>

            <div className="container event-container">
                {events.length === 0 ? (
                    <div className="gallery-empty">
                        <p>No event galleries are available yet.</p>
                    </div>
                ) : (
                    <EventGalleryClient events={events} />
                )}
            </div>

        </section>
    );
}
