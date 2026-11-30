import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
const stamp = new Date();

function offlineWorker() {
  return {
    name: 'evolve-offline-worker',
    apply: 'build',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const files = Object.keys(bundle).filter((name) => /\.(?:js|css)$/.test(name));
        const source = readFileSync(new URL('./src/sw.js', import.meta.url), 'utf8')
          .replace('__CACHE_BUILD__', JSON.stringify(stamp.toISOString()))
          .replace('__BUILD_FILES__', JSON.stringify(files.map((name) => './' + name)));
        this.emitFile({ type: 'asset', fileName: 'sw.js', source });
      },
    },
  };
}

// شناسهٔ ساخت: هر بیلد نسخه و زمان خودش را دارد و در «دربارهٔ اِوالو» دیده می‌شود
export default defineConfig({
  base: './',
  plugins: [react(), offlineWorker()],
  define: {
    __BUILD__: JSON.stringify({
      version: pkg.version,
      time: stamp.toISOString(),
      id: stamp.toISOString().replace(/\D/g, '').slice(2, 12),
    }),
  },
  test: { environment: 'node', globals: false },
});
