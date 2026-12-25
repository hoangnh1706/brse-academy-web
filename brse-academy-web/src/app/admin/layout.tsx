import * as React from "react";
import { RequireSession } from "@/components/shared/RequireSession";

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RequireSession>{children}</RequireSession>;
}
