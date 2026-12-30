export const springGatewayUrl =
  typeof window === "undefined"
    ? (process.env.NEXT_PUBLIC_SPRING_GATEWAY_URL?.replace(/\/$/, "") || "http://localhost:8080")
    : "/api/spring";

export async function springGatewayRequest(
  path: string,
  accessToken: string,
  options: RequestInit = {},
) {
  const response = await fetch(`${springGatewayUrl}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    let detail = "Spring Gateway request failed";
    try {
      const body = await response.json();
      detail = body.message || body.error || detail;
    } catch {
      // Keep the default status message when the response is not JSON.
    }
    throw new Error(detail);
  }

  if (response.status === 204) return null;
  return response.json();
}
