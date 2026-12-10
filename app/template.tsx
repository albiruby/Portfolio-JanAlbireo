import { PressWipe } from "@/components/ascii/PressWipe";

// A template remounts on every navigation, which is what lets the wipe replay per page.
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <PressWipe />
    </>
  );
}
