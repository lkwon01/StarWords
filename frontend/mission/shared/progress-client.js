export function createProgressClient({ apiBaseUrl, getUser, fetchImpl = fetch }) {
  async function request(method) {
    if (!apiBaseUrl) throw new Error("not-configured");
    const url = new URL(`${apiBaseUrl.replace(/\/$/, "")}/progress`);
    if (url.protocol !== "https:") throw new Error("invalid-config");
    const user = await getUser();
    if (!user || user.expired || !user.access_token || !user.profile?.sub) {
      throw new Error("sign-in-required");
    }
    const result = await fetchImpl(url.href, {
      method,
      headers: { Authorization: `Bearer ${user.access_token}`, "Content-Type": "application/json" },
      cache: "no-store",
      ...(method === "POST" ? { body: JSON.stringify({ lessonId: "mission-1", completed: true }) } : {})
    });
    if (result.status === 401 || result.status === 403) throw new Error("sign-in-required");
    if (!result.ok) throw new Error("unavailable");
    const progress = await result.json();
    if (progress.lessonId !== "mission-1" || typeof progress.completed !== "boolean") {
      throw new Error("invalid-response");
    }
    // Ignore a response if the account changed while the request was in flight.
    const current = await getUser();
    if (!current || current.expired || current.profile?.sub !== user.profile.sub) {
      throw new Error("account-changed");
    }
    return progress;
  }
  return { load: () => request("GET"), complete: () => request("POST") };
}
