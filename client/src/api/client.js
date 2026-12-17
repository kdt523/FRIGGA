export class ApiError extends Error {
  constructor(status, message, fields = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

let onUnauthenticated = () => {};

/** Registers what to do when a session expires while the app is open. */
export function setUnauthenticatedHandler(handler) {
  onUnauthenticated = handler;
}

async function request(path, { method = 'GET', body, signal } = {}) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      signal,
      headers: body && { 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.');
  }

  if (response.status === 204) return null;
  // A proxy or gateway can answer with HTML or nothing, so do not assume JSON.
  const data = await response.json().catch(() => null);
  if (response.ok && data) return data;

  if (response.status === 401 && !path.startsWith('/auth/')) onUnauthenticated();
  throw new ApiError(
    response.status,
    data?.error?.message ?? 'The server is not responding correctly. Try again shortly.',
    data?.error?.fields,
  );
}

export const api = {
  get: (path, options) => request(path, options),
  post: (path, body) => request(path, { method: 'POST', body }),
  patch: (path, body) => request(path, { method: 'PATCH', body }),
  delete: (path) => request(path, { method: 'DELETE' }),
};
