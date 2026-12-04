// Only read-only market providers are imported from the Telegram runtime.
export const fetch = (input: RequestInfo | URL, init?: RequestInit) =>
  globalThis.fetch(input,{...init,signal:AbortSignal.timeout(5000)});
