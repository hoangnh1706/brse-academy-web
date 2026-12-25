/**
 * Ambient module declarations for ThreeUI sibling shims.
 *
 * LandingPages.tsx (from the kage-landing-page bundle) imports these modules
 * using Vite-style ?raw and explicit .js extensions.  In the Next.js build
 * they are resolved to stub .ts files via webpack aliases; these declarations
 * tell TypeScript the shapes so that it type-checks without errors.
 */

// --- Vite ?raw HTML imports ---
declare module "*inner-green-3d.html?raw" {
  const source: string;
  export default source;
}
declare module "*axonis-arbor.html?raw" {
  const source: string;
  export default source;
}
declare module "*axonis-vortex.html?raw" {
  const source: string;
  export default source;
}
declare module "*axonis-tide.html?raw" {
  const source: string;
  export default source;
}
declare module "*axonis-dune.html?raw" {
  const source: string;
  export default source;
}

// --- .js extension imports (resolved to .ts stubs via webpack alias) ---
declare module "*tidecrestDocument.js" {
  export function buildTidecrestDocument(variant: string, options?: unknown): string;
}
declare module "*meridianDocument.js" {
  export function buildMeridianDocument(variant: string, options?: unknown): string;
}
declare module "*asciiFieldDocuments.js" {
  export function buildAsciiFieldDocument(variant: string, options?: unknown): string;
}
declare module "*betawiseGlobeDocument.js" {
  export function buildBetawiseGlobeDocument(variant: string, options?: unknown): string;
}
