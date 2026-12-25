"use client";

import * as React from "react";
import { RequireSession } from "./RequireSession";
import { Navbar } from "./Navbar";
import { Sidebar } from "./Sidebar";

export function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireSession>
      <div className="h-full bg-background">
        {/* Desktop Sidebar (hidden on mobile) */}
        <Sidebar />

        {/* Main content area */}
        <div className="lg:pl-[96px] flex flex-col min-h-screen">
          <Navbar />
          <main className="flex-1 py-8">
            <div className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
              {children}
            </div>
          </main>
        </div>
      </div>
    </RequireSession>
  );
}
