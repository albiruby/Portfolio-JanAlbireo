"use client";

import { useCallback, useEffect, useRef, useState } from "react";

function reason(e: unknown) {
  const name = e instanceof Error ? e.name : "";
  if (name === "NotAllowedError") return "The camera is blocked for this site. You can allow it in the address bar.";
  if (name === "NotFoundError") return "No camera was found on this device.";
  return "The camera did not start. Another app may be using it.";
}

/** The visitor's camera, started only by a click and always off again when the page is left. */
export function useCamera() {
  const [status, setStatus] = useState<"off" | "asking" | "on">("off");
  const [note, setNote] = useState("");
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const request = useRef(0);

  const stop = useCallback(() => {
    request.current++;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    setVideo((old) => {
      if (old) old.srcObject = null;
      return null;
    });
    setStatus("off");
  }, []);
  useEffect(() => stop, [stop]);

  const start = useCallback(async () => {
    const turn = ++request.current;
    setNote("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setNote("This browser does not offer a camera here.");
      return;
    }
    setStatus("asking");
    try {
      const got = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user", frameRate: { ideal: 30 } },
      });
      // Stopped, or the page was left, while the browser was still asking.
      if (turn !== request.current) {
        got.getTracks().forEach((t) => t.stop());
        return;
      }
      got.getVideoTracks()[0].addEventListener("ended", stop);
      stream.current = got;
      const v = document.createElement("video");
      v.muted = true;
      v.playsInline = true;
      v.srcObject = got;
      v.play().catch(() => {});
      setVideo(v);
      setStatus("on");
    } catch (e) {
      if (turn !== request.current) return;
      setStatus("off");
      setNote(reason(e));
    }
  }, [stop]);

  return { status, note, video, start, stop };
}
