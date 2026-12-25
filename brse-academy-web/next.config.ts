import type { NextConfig } from 'next';
import path from 'path';

const SHADERS = path.resolve(__dirname, 'src/shaders');

const nextConfig: NextConfig = {
  async redirects() {
    return ['/kaiwa', '/kaiwa/index.html'].map(source=>({source,destination:'/study/kaiwa',permanent:false}));
  },
  transpilePackages: ['lucide-react'],
  turbopack: {
    root: path.resolve(__dirname),
  },
  webpack(config) {
    // Handle Vite-style `?raw` HTML imports — return the file content as a JS string export.
    config.module.rules.push({
      resourceQuery: /raw/,
      type: 'asset/source',
    });

    // Resolve *.html?raw imports to the .ts stub shims (which re-export an empty string).
    // Also resolve tidecrestDocument.js → .ts, etc.
    config.resolve.alias = {
      ...config.resolve.alias,
      // html?raw stubs — these are never actually hit because resourceQuery above
      // will intercept the ?raw ones; the non-?raw .html.ts files handle ts-resolution.
      [path.join(SHADERS, 'sylva-living-world/sources/inner-green-3d.html')]:
        path.join(SHADERS, 'sylva-living-world/sources/inner-green-3d.html.ts'),
      [path.join(SHADERS, 'axonis-field/axonis-arbor.html')]:
        path.join(SHADERS, 'axonis-field/axonis-arbor.html.ts'),
      [path.join(SHADERS, 'axonis-field/axonis-vortex.html')]:
        path.join(SHADERS, 'axonis-field/axonis-vortex.html.ts'),
      [path.join(SHADERS, 'axonis-field/axonis-tide.html')]:
        path.join(SHADERS, 'axonis-field/axonis-tide.html.ts'),
      [path.join(SHADERS, 'axonis-field/axonis-dune.html')]:
        path.join(SHADERS, 'axonis-field/axonis-dune.html.ts'),
      // .js extension → .ts shim files
      [path.join(SHADERS, 'tidecrest-hero/tidecrestDocument.js')]:
        path.join(SHADERS, 'tidecrest-hero/tidecrestDocument.ts'),
      [path.join(SHADERS, 'meridian-landing-page/meridianDocument.js')]:
        path.join(SHADERS, 'meridian-landing-page/meridianDocument.ts'),
      [path.join(SHADERS, 'ascii-field/asciiFieldDocuments.js')]:
        path.join(SHADERS, 'ascii-field/asciiFieldDocuments.ts'),
      [path.join(SHADERS, 'betawise-globe/betawiseGlobeDocument.js')]:
        path.join(SHADERS, 'betawise-globe/betawiseGlobeDocument.ts'),
    };

    return config;
  },
};

export default nextConfig;
