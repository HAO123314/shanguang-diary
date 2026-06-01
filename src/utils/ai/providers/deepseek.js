export async function generateBadgeWithDeepSeek(input) {
  const response = await fetch("/api/generate-badge", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok || !payload?.ok) {
    const error = new Error(payload?.error?.message || "AI request failed.");
    error.code = payload?.error?.code || "ai_request_failed";
    error.fallback = payload?.fallback;
    throw error;
  }

  return payload.output;
}
