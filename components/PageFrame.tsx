"use client";

import { Header } from "./Header";
import { Footer } from "./Footer";
import { RegistrationCursor } from "./ascii/RegistrationCursor";

export function PageFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen w-full overflow-x-clip bg-paper font-sans text-ink selection:bg-accent selection:text-accent-ink">
      <Header />
      <main>{children}</main>
      <Footer />
      <RegistrationCursor />
    </div>
  );
}
