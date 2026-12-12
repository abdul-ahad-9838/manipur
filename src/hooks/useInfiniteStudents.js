"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import API from "@/lib/api";
import toast from "react-hot-toast";

const LIMIT = 50;
const noFilters = { search: "", course: "" };

export default function useInfiniteStudents() {
  // students.length = filtered total; jo rows abhi fetch nahi hui wo khaali (holes) rehti hain
  const [students, setStudents] = useState([]);
  const [filters, setFilters] = useState(noFilters);
  const [meta, setMeta] = useState({ total: 0, allTotal: 0, courses: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const requestRef = useRef(0);
  const busyRef = useRef(false);

  const load = useCallback(
    async (skip, reset = false) => {
      if (busyRef.current && !reset) return; // ek time par ek hi request
      busyRef.current = true;
      const requestId = ++requestRef.current;

      if (reset) setStudents([]);
      setLoading(true);
      setError(false);

      try {
        const { data } = await API.get("/students", {
          params: { ...filters, skip, limit: LIMIT, _t: Date.now() },
          headers: { "Cache-Control": "no-cache", Pragma: "no-cache" },
        });
        if (requestId !== requestRef.current) return;

        const { students: batch, total, allTotal, courses } = data;

        setStudents((prev) => {
          const next = reset ? [] : prev.slice();
          next.length = batch.length ? total : Math.min(skip, total);
          batch.forEach((student, i) => {
            next[skip + i] = student;
          });
          return next;
        });
        setMeta({ total, allTotal, courses });
      } catch {
        if (requestId !== requestRef.current) return;
        setError(true);
        toast.error("Error fetching students.");
      } finally {
        if (requestId === requestRef.current) {
          busyRef.current = false;
          setLoading(false);
        }
      }
    },
    [filters],
  );

  // pehli baar aur har Apply par
  useEffect(() => {
    load(0, true);
  }, [load]);

  // screen par jo rows hain unme se koi missing ho to wahi se fetch karo
  const loadRange = useCallback(
    (start, end) => {
      if (error) return;
      for (let i = start; i < Math.min(end, students.length); i++) {
        if (!(i in students)) {
          load(i);
          return;
        }
      }
    },
    [students, error, load],
  );

  const applyFilters = (next) => {
    setStudents([]);
    setMeta((m) => ({ ...m, total: 0 }));
    setLoading(true);
    setFilters({ search: next.search.trim(), course: next.course });
  };

  const removeStudent = (id) => {
    // chal rahi request ka offset ab galat hoga, use ignore karo
    requestRef.current++;
    busyRef.current = false;
    setLoading(false);

    setStudents((prev) => {
      const next = prev.slice();
      const index = next.findIndex((s) => s?._id === id);
      if (index !== -1) next.splice(index, 1);
      return next;
    });
    setMeta((m) => ({ ...m, total: m.total - 1, allTotal: m.allTotal - 1 }));
  };

  return {
    ...meta,
    students,
    setStudents,
    loading,
    error,
    loadRange,
    applyFilters,
    removeStudent,
    reload: () => load(0, true),
    retry: () => (students.length ? setError(false) : load(0, true)),
  };
}
