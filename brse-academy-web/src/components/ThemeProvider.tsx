"use client";

import { LocaleProvider } from "@/i18n/locale";
import * as React from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";

export function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider {...props}>
      <LocaleProvider>{children}</LocaleProvider>
    </NextThemesProvider>
  );
}
