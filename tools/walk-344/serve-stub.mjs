// Walk 344: no build, no copy. The built page is served read-only by a separate static server; its URL is DTE_URL.
export async function serveDist() {
  const url = process.env.DTE_URL;
  if (!url) throw new Error('DTE_URL not set (the static server of the prebuilt dist)');
  return { url, code: process.env.DTE_CODE || null, rebuilt: false, async close() {} };
}
