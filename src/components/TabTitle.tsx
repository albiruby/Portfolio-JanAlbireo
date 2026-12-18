"use client";

import { useEffect } from "react";

const AWAY = "Still here when you get back";

/** Changes the tab title while the visitor is in another tab. */
export function TabTitle() {
  useEffect(() => {
    let saved = "";
    const onChange = () => {
      if (document.hidden) {
        saved = document.title;
        document.title = AWAY;
      } else if (document.title === AWAY) document.title = saved;
    };
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);
  return null;
}
