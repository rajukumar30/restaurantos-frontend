"use client";

import {useCallback, useEffect, useRef, useState} from "react";
import {guestMenuIssue, type GuestMenuIssue} from "./guest-menu";

export function useGuestMenu<T>(url: string) {
  const [menu, setMenu] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [issue, setIssue] = useState<GuestMenuIssue | null>(null);
  const loader = useRef<() => void>(() => {});
  const refresh = useCallback(() => loader.current(), []);

  useEffect(() => {
    let disposed = false, queued = false;
    let controller: AbortController | undefined;

    async function load() {
      if (disposed) return;
      if (controller) {
        queued = true;
        return;
      }
      const current = new AbortController();
      controller = current;
      const timeout = window.setTimeout(() => current.abort(), 10_000);
      try {
        const response = await fetch(url, {cache: "no-store", signal: current.signal});
        if (disposed) return;
        if (!response.ok) {
          setIssue(guestMenuIssue(response.status));
          return;
        }
        const body = await response.json();
        if (disposed) return;
        if (!body?.success || !Array.isArray(body.data?.categories)) {
          setIssue(guestMenuIssue());
          return;
        }
        setMenu(body.data);
        setIssue(null);
      } catch {
        if (!disposed) setIssue(guestMenuIssue());
      } finally {
        window.clearTimeout(timeout);
        controller = undefined;
        if (!disposed) {
          setLoading(false);
          if (queued) {
            queued = false;
            void load();
          }
        }
      }
    }

    function onVisibility() {
      if (document.visibilityState === "visible") void load();
    }

    loader.current = () => void load();
    setLoading(true);
    void load();
    window.addEventListener("online", loader.current);
    document.addEventListener("visibilitychange", onVisibility);
    const unsubscribeOnline = loader.current;
    return () => {
      disposed = true;
      controller?.abort();
      window.removeEventListener("online", unsubscribeOnline);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [url]);

  return {menu, loading, issue, refresh};
}
