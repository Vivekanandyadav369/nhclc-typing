import { APP_BASE_URL } from './config.js';

// fetch that gives up after `ms` milliseconds so buttons never stay stuck.
export async function fetchWithTimeout(url, options = {}, ms = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}
export async function fetchJson(url) {
  const resolvedUrl = new URL(url, APP_BASE_URL).toString();
  const response = await fetchWithTimeout(resolvedUrl, {}, 15000);
  if (!response.ok) {
    throw new Error(`Failed to load ${resolvedUrl}`);
  }
  return response.json();
}
