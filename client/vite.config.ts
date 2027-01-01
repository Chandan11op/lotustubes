import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const VIRTUAL_ID = 'virtual:industry-frames';
const RESOLVED_VIRTUAL_ID = '\0' + VIRTUAL_ID;

const NATURAL_COLLATOR = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: 'base',
});

const IMAGE_EXT_RE = /\.(jpg|jpeg|png|webp|avif)$/i;

function industryFramesManifestPlugin(): Plugin {
  const folderNames = [
    'industry1',
    'industry2',
    'industry3',
    'industry4',
    'industry5',
    'industry6',
  ];

  const buildManifest = () => {
    const publicBase = path.resolve(__dirname, 'public', 'industrial videos');
    const manifest: Record<string, string[]> = {};

    for (const folder of folderNames) {
      const dir = path.join(publicBase, folder);
      if (!fs.existsSync(dir)) {
        manifest[folder] = [];
        continue;
      }

      const files = fs
        .readdirSync(dir, { withFileTypes: true })
        .filter((d) => d.isFile() && IMAGE_EXT_RE.test(d.name))
        .map((d) => d.name)
        .sort((a, b) => NATURAL_COLLATOR.compare(a, b));

      manifest[folder] = files.map((file) =>
        encodeURI(`/industrial videos/${folder}/${file}`)
      );
    }

    return manifest;
  };

  return {
    name: 'lotus-industry-frames-manifest',
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_VIRTUAL_ID;
      return null;
    },
    load(id) {
      if (id !== RESOLVED_VIRTUAL_ID) return null;
      const manifest = buildManifest();
      return `export const INDUSTRY_FRAMES_MANIFEST = ${JSON.stringify(manifest)};`;
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), industryFramesManifestPlugin()],
  server: {
    watch: {
      ignored: ['**/Assets/**'],
    },
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});
