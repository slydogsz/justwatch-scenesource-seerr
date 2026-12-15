(function (root) {
  "use strict";

  // Seerr sign-in. Seerr answers with a session cookie that the browser keeps,
  // so the password is sent once and never stored by the extension.

  async function request(baseUrl, path, body) {
    let response;
    try {
      response = await fetch(new URL(`api/v1/${path}`, baseUrl), {
        method: body ? "POST" : "GET",
        credentials: "include",
        headers: body ? { "Content-Type": "application/json" } : {},
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(10000),
      });
    } catch {
      throw new Error("Could not reach Seerr. Check the address, port and certificate.");
    }
    const data = await response.json().catch(() => null);
    if (response.ok && data) return data;
    const detail = data?.message || data?.error || "";
    let message = detail || `Seerr did not answer as expected (HTTP ${response.status}).`;
    if (/csrf/i.test(detail)) message = "This server has CSRF protection on. Sign in on the Seerr page instead.";
    else if (response.status === 403 && body) message = "Sign-in refused. Check the user name and password.";
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  // Match patterns cannot carry a port in Firefox, so permission is per host.
  function originPattern(baseUrl) {
    const url = new URL(baseUrl);
    return `${url.protocol}//${url.hostname}/*`;
  }

  root.SeerrApi = {
    originPattern,
    currentUser: (baseUrl) => request(baseUrl, "auth/me"),
    signIn: (baseUrl, method, user, password) => request(
      baseUrl,
      `auth/${method}`,
      method === "local" ? { email: user, password } : { username: user, password }
    ),
    signOut: (baseUrl) => request(baseUrl, "auth/logout", {}),
  };
})(globalThis);
