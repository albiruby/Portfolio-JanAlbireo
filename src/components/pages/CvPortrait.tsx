"use client";

import { Portrait } from "../Portrait";

/** The halftone portrait as the photo on the sheet. Screen only: the PDF stays plain text. */
export function CvPortrait() {
  return <Portrait mode="dots" dotColor="#14352c" hotColor="#b3720a" className="cv-screen hidden aspect-[180/277] w-[150px] shrink-0 sm:block" />;
}
