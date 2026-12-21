
import React, { useEffect, useRef, useState } from "react";
import "@/styles/CustomDatePicker.css"

const CustomDatePicker = ({ value, onChange, disabled }) => {
    const calendarRef = useRef(null);
    const [isOpen, setIsOpen] = useState(false);
    const [currentDate, setCurrentDate] = useState(() => {
        if (value) {
            const [dd, mm, yyyy] = value.split("-");
            return new Date(Number(yyyy), Number(mm) - 1, 1);
        }
        return new Date();
    });

    const months = [
        "January", "February", "March", "April",
        "May", "June", "July", "August",
        "September", "October", "November", "December"
    ];

    const days = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const firstDay = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth(),
        1
    ).getDay();

    const totalDays = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth() + 1,
        0
    ).getDate();

    const changeMonth = (amount) => {
        setCurrentDate(
            new Date(
                currentDate.getFullYear(),
                currentDate.getMonth() + amount,
                1
            )
        );
    };

    const selectDate = (day) => {
        const date = new Date(
            currentDate.getFullYear(),
            currentDate.getMonth(),
            day
        );

        if (date > today) return;

        const formatted = [
            String(day).padStart(2, "0"),
            String(currentDate.getMonth() + 1).padStart(2, "0"),
            currentDate.getFullYear()
        ].join("-");

        onChange(formatted);
        setIsOpen(false);
    };

    const handleInput = (e) => {
        let val = e.target.value.replace(/\D/g, "").slice(0, 8);

        if (val.length > 4) {
            val = `${val.slice(0, 2)}-${val.slice(2, 4)}-${val.slice(4)}`;
        } else if (val.length > 2) {
            val = `${val.slice(0, 2)}-${val.slice(2)}`;
        }

        onChange(val);
    };

    const validDate = (val) => {
        if (!/^\d{2}-\d{2}-\d{4}$/.test(val)) return false;

        const [dd, mm, yyyy] = val.split("-").map(Number);
        const date = new Date(yyyy, mm - 1, dd);

        return (
            date.getDate() === dd &&
            date.getMonth() === mm - 1 &&
            date.getFullYear() === yyyy &&
            date <= today
        );
    };

    const handleBlur = () => {
        if (value && !validDate(value)) {
            onChange("");
        }
    };

    const selectedParts = value?.split("-").map(Number);

    useEffect(() => {
        const handleOutsideClick = (event) => {
            if (
                calendarRef.current &&
                !calendarRef.current.contains(event.target)
            ) {
                setIsOpen(false);
            }
        };

        document.addEventListener("mousedown", handleOutsideClick);
        document.addEventListener("touchstart", handleOutsideClick);

        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
            document.removeEventListener("touchstart", handleOutsideClick);
        };
    }, []);

    return (
        <div className="custom-date-picker" ref={calendarRef}>
            <div className="date-input-wrapper">
                <input
                    type="text"
                    value={value || ""}
                    placeholder="DD-MM-YYYY"
                    onChange={handleInput}
                    onBlur={handleBlur}
                    disabled={disabled}
                    maxLength={10}
                    autoComplete="bday"
                    required
                    className="date-input"
                />

                <button
                    type="button"
                    className="calendar-toggle"
                    onClick={() => setIsOpen(!isOpen)}
                    disabled={disabled}
                >
                    📅
                </button>
            </div>

            {isOpen && (
                <div className="calendar-popup">
                    <div className="calendar-header">
                        <button type="button" onClick={() => changeMonth(-1)}>
                            ❮
                        </button>

                        <div className="calendar-heading">
                            <select
                                value={currentDate.getMonth()}
                                onChange={(e) =>
                                    setCurrentDate(
                                        new Date(
                                            currentDate.getFullYear(),
                                            Number(e.target.value),
                                            1
                                        )
                                    )
                                }
                            >
                                {months.map((month, i) => (
                                    <option key={month} value={i}>{month}</option>
                                ))}
                            </select>

                            <select
                                value={currentDate.getFullYear()}
                                onChange={(e) =>
                                    setCurrentDate(
                                        new Date(
                                            Number(e.target.value),
                                            currentDate.getMonth(),
                                            1
                                        )
                                    )
                                }
                            >
                                {Array.from(
                                    { length: 120 },
                                    (_, i) => today.getFullYear() - i
                                ).map(year => (
                                    <option key={year} value={year}>{year}</option>
                                ))}
                            </select>
                        </div>

                        <button
                            type="button"
                            onClick={() => changeMonth(1)}
                            disabled={
                                currentDate.getFullYear() === today.getFullYear() &&
                                currentDate.getMonth() === today.getMonth()
                            }
                        >
                            ❯
                        </button>
                    </div>

                    <div className="calendar-grid">
                        {days.map(day => (
                            <div key={day} className="calendar-day-name">
                                {day}
                            </div>
                        ))}

                        {Array.from({ length: firstDay }).map((_, i) => (
                            <div key={`empty-${i}`} />
                        ))}

                        {Array.from({ length: totalDays }, (_, i) => i + 1).map(day => {
                            const date = new Date(
                                currentDate.getFullYear(),
                                currentDate.getMonth(),
                                day
                            );

                            const isFuture = date > today;

                            const isSelected =
                                selectedParts?.length === 3 &&
                                selectedParts[0] === day &&
                                selectedParts[1] === currentDate.getMonth() + 1 &&
                                selectedParts[2] === currentDate.getFullYear();

                            return (
                                <button
                                    key={day}
                                    type="button"
                                    disabled={isFuture}
                                    className={`calendar-date ${isSelected ? "selected" : ""}`}
                                    onClick={() => selectDate(day)}
                                >
                                    {day}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
};

export default CustomDatePicker;
