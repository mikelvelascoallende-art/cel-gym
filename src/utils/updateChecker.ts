import {
  APP_VERSION,
  GITHUB_REPO,
  LATEST_RELEASE_API_URL,
  RELEASES_PAGE_URL,
} from './appVersion.ts';

export interface ReleaseMetadata {
  version: string;
  tagName: string;
  title: string;
  releaseUrl: string;
  apkUrl: string;
  apkName: string | null;
  apkSizeBytes: number | null;
  publishedAt: string | null;
  notes: string;
}

export type UpdateCheckStatus =
  | 'idle'
  | 'checking'
  | 'update_available'
  | 'up_to_date'
  | 'offline'
  | 'error';

export interface UpdateCheckState {
  status: UpdateCheckStatus;
  currentVersion: string;
  latest: ReleaseMetadata | null;
  checkedAt: string | null;
  errorMessage?: string | null;
}

const CACHE_KEY = 'celgym_update_cache_v1';
const DISMISSED_KEY = 'celgym_dismissed_update_v1';
const AUTO_CHECK_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const FETCH_TIMEOUT_MS = 8000;

interface CachedUpdatePayload {
  checkedAt: string;
  latest: ReleaseMetadata;
}

/**
 * Compares two semantic version strings (e.g. "v1.3.0" vs "1.2.2").
 * Returns 1 if a > b, -1 if a < b, 0 if equal.
 */
export function compareSemver(a: string, b: string): number {
  const normalize = (v: string): [number, number, number] => {
    const clean = v.trim().replace(/^v/i, '').split(/[-+]/)[0] ?? '0.0.0';
    const parts = clean.split('.').map((n) => {
      const parsed = Number.parseInt(n, 10);
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    });
    return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
  };

  const pa = normalize(a);
  const pb = normalize(b);
  for (let i = 0; i < 3; i++) {
    if (pa[i] > pb[i]) return 1;
    if (pa[i] < pb[i]) return -1;
  }
  return 0;
}

export function formatApkSize(bytes: number | null): string | null {
  if (!bytes || bytes <= 0) return null;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function isAllowedReleaseUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'github.com' &&
      parsed.pathname.startsWith(`/${GITHUB_REPO}/releases/`)
    );
  } catch {
    return false;
  }
}

export function parseGithubReleasePayload(raw: unknown): ReleaseMetadata | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const tagName = typeof obj.tag_name === 'string' ? obj.tag_name.trim() : '';
  if (!tagName) return null;

  const version = tagName.replace(/^v/i, '').split(/[-+]/)[0] || tagName;
  const releaseUrl =
    typeof obj.html_url === 'string' && isAllowedReleaseUrl(obj.html_url)
      ? obj.html_url
      : RELEASES_PAGE_URL;

  const assets = Array.isArray(obj.assets) ? obj.assets : [];
  const apkAsset = assets.find((item) => {
    if (!item || typeof item !== 'object') return false;
    const name = (item as Record<string, unknown>).name;
    const url = (item as Record<string, unknown>).browser_download_url;
    return (
      typeof name === 'string' &&
      name.toLowerCase().endsWith('.apk') &&
      typeof url === 'string' &&
      isAllowedReleaseUrl(url)
    );
  }) as Record<string, unknown> | undefined;

  const apkUrl =
    apkAsset && typeof apkAsset.browser_download_url === 'string'
      ? apkAsset.browser_download_url
      : releaseUrl;

  const apkName = apkAsset && typeof apkAsset.name === 'string' ? apkAsset.name : null;
  const apkSizeBytes =
    apkAsset && typeof apkAsset.size === 'number' ? apkAsset.size : null;

  const title =
    typeof obj.name === 'string' && obj.name.trim()
      ? obj.name.trim()
      : `Cel-gym ${tagName}`;
  const publishedAt =
    typeof obj.published_at === 'string' ? obj.published_at : null;
  const notes = typeof obj.body === 'string' ? obj.body.trim() : '';

  return {
    version,
    tagName,
    title,
    releaseUrl,
    apkUrl,
    apkName,
    apkSizeBytes,
    publishedAt,
    notes,
  };
}

export function loadCachedUpdateCheck(): CachedUpdatePayload | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedUpdatePayload;
    if (!parsed?.checkedAt || !parsed?.latest?.version) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveCachedUpdateCheck(payload: CachedUpdatePayload): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export function getDismissedUpdateVersion(): string | null {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage.getItem(DISMISSED_KEY);
  } catch {
    return null;
  }
}

export function dismissUpdateVersion(version: string): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(DISMISSED_KEY, version);
  } catch {
    // Ignore storage errors
  }
}

export function evaluateUpdateState(
  latest: ReleaseMetadata,
  checkedAt: string,
  currentVersion = APP_VERSION,
): UpdateCheckState {
  const isNewer = compareSemver(latest.version, currentVersion) > 0;
  return {
    status: isNewer ? 'update_available' : 'up_to_date',
    currentVersion,
    latest,
    checkedAt,
    errorMessage: null,
  };
}

export async function checkForAppUpdate(options?: {
  force?: boolean;
  currentVersion?: string;
}): Promise<UpdateCheckState> {
  const currentVersion = options?.currentVersion ?? APP_VERSION;
  const force = options?.force ?? false;

  const cached = loadCachedUpdateCheck();
  if (!force && cached) {
    const ageMs = Date.now() - new Date(cached.checkedAt).getTime();
    if (Number.isFinite(ageMs) && ageMs >= 0 && ageMs < AUTO_CHECK_TTL_MS) {
      return evaluateUpdateState(cached.latest, cached.checkedAt, currentVersion);
    }
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      status: 'offline',
      currentVersion,
      latest: cached?.latest ?? null,
      checkedAt: cached?.checkedAt ?? null,
      errorMessage: 'Sin conexión a internet.',
    };
  }

  const controller = new AbortController();
  const timeoutId = globalThis.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(LATEST_RELEASE_API_URL, {
      method: 'GET',
      headers: {
        Accept: 'application/vnd.github+json',
      },
      cache: 'no-store',
      signal: controller.signal,
    });

    if (!res.ok) {
      return {
        status: 'error',
        currentVersion,
        latest: cached?.latest ?? null,
        checkedAt: cached?.checkedAt ?? null,
        errorMessage:
          res.status === 403
            ? 'Límite temporal de consultas alcanzado. Inténtalo más tarde.'
            : `No se pudo comprobar (${res.status}).`,
      };
    }

    const json = (await res.json()) as unknown;
    const latest = parseGithubReleasePayload(json);
    if (!latest) {
      return {
        status: 'error',
        currentVersion,
        latest: cached?.latest ?? null,
        checkedAt: cached?.checkedAt ?? null,
        errorMessage: 'Respuesta de versión no válida.',
      };
    }

    const checkedAt = new Date().toISOString();
    saveCachedUpdateCheck({ checkedAt, latest });
    return evaluateUpdateState(latest, checkedAt, currentVersion);
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      status: 'error',
      currentVersion,
      latest: cached?.latest ?? null,
      checkedAt: cached?.checkedAt ?? null,
      errorMessage: isAbort
        ? 'Tiempo de espera agotado al comprobar actualizaciones.'
        : 'No se pudo conectar con GitHub Releases.',
    };
  } finally {
    globalThis.clearTimeout(timeoutId);
  }
}
