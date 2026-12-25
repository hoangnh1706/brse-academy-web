// Stub shim — NocturneScene. KageLandingPage does not use Nocturne.
import type { CSSProperties } from "react";

export const NOCTURNE_TITLES: Record<string, string> = {};
export const NOCTURNE_VARIANTS: readonly string[] = [];

export type NocturneVariant = string;

export function buildNocturneDocument(
  _variant: string,
  _customization?: unknown,
): string {
  return "";
}
