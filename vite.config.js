// While developing, the same back end that runs online answers on /api, against the MongoDB on this computer (.env.local).
import { defineConfig, loadEnv } from 'vite'; import { createHash } from 'node:crypto'; import { readdirSync, readFileSync, statSync } from 'node:fs'; import { join } from 'node:path';
// Every file of public/ with a mark of its contents (see src/pub.js); vercel.json lets browsers keep whatever is asked for with its mark.
const marks = (dir = 'public', at = '') => Object.assign({}, ...readdirSync(dir).map(n => { const f = join(dir, n), k = at + n; return statSync(f).isDirectory() ? marks(f, k + '/') : { [k]: createHash('sha1').update(readFileSync(f)).digest('base64url').slice(0, 6) }; }));
export default defineConfig(({ mode, command }) => {
  const M = command === 'build' ? marks() : {};
  Object.assign(process.env, loadEnv(mode, process.cwd(), ['MONGODB_', 'OWNER_', 'SECRET', 'DB_']));
  const api = s => { let h; s.middlewares.use(async (req, res, next) => { if (!req.url.startsWith('/api/')) return next(); h ??= (await import('./server/api.js')).handle; h(req, res); }); };
  return { build: { rolldownOptions: { input: ['index.html', 'owner.html'] } }, define: { __MARKS__: JSON.stringify(M) }, plugins: [{ name: 'marks', transformIndexHtml: { order: 'pre', handler: h => h.replace(/(href|src|srcset)="\/([^"?]+)"/g, (a, k, f) => M[f] ? `${k}="/${f}?v=${M[f]}"` : a) } }, { name: 'api', configureServer: api, configurePreviewServer: api }], optimizeDeps: { include: ['three/addons/utils/BufferGeometryUtils.js'] }, server: { watch: { ignored: ['**/blender/**', '**/reel/**', '**/photos/**', '**/story/**'] } } };
});
