/**
 * Resolves static asset URLs consistently across:
 * - Vite dev server (`BASE_URL = '/'`)
 * - Production / GitHub Pages under any subpath (`base: './'`, `BASE_URL = './'`)
 * - Node test runners like `tsx --test` (`import.meta.env` undefined)
 */
export function resolveAssetUrl(assetPath: string): string {
  const clean = assetPath.replace(/^\/+/, '');
  const meta = import.meta as unknown as { env?: { BASE_URL?: string } };
  const base =
    typeof meta.env?.BASE_URL === 'string' && meta.env.BASE_URL.length > 0
      ? meta.env.BASE_URL
      : './';
  const normalized = base.endsWith('/') ? base : `${base}/`;
  return `${normalized}${clean}`;
}
