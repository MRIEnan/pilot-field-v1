// While developing, the same back end that runs online answers on /api, against the MongoDB on this computer (.env.local).
import { defineConfig, loadEnv } from 'vite';
export default defineConfig(({ mode }) => {
  Object.assign(process.env, loadEnv(mode, process.cwd(), ['MONGODB_', 'OWNER_', 'SECRET', 'DB_']));
  const api = s => { let h; s.middlewares.use(async (req, res, next) => { if (!req.url.startsWith('/api/')) return next(); h ??= (await import('./server/api.js')).handle; h(req, res); }); };
  return { plugins: [{ name: 'api', configureServer: api, configurePreviewServer: api }], optimizeDeps: { include: ['three/addons/utils/BufferGeometryUtils.js'] }, server: { watch: { ignored: ['**/blender/**', '**/reel/**', '**/photos/**', '**/story/**'] } } };
});
