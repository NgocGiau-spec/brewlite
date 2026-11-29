"use client";

import { Suspense, type ReactNode } from "react";
import { Footer } from "./footer";
import { Header } from "./header";
import { BackLink, BackToTop } from "./page-tools";

export function SiteFrame({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skip-link" href="#main">
        Bỏ qua điều hướng
      </a>
      <div className="site-shell" style={{ display: "flex", flexDirection: "column", minHeight: "100svh" }}>
        <Suspense fallback={null}>
          <Header />
        </Suspense>
        <main id="main" style={{ flex: "1 0 auto", minWidth: 0 }}>
          <Suspense fallback={null}>
            <BackLink />
          </Suspense>
          {children}
        </main>
        <Footer />
      </div>
      <BackToTop />
    </>
  );
}
