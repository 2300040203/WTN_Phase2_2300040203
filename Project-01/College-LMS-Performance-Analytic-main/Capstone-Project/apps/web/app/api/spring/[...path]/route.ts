import { NextRequest, NextResponse } from "next/server";

const gatewayUrl = process.env.NEXT_PUBLIC_SPRING_GATEWAY_URL?.replace(/\/$/, "") || "http://localhost:8080";

async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname.replace(/^\/api\/spring/, "");
  const query = request.nextUrl.search;
  const authorization = request.headers.get("authorization");
  const body = request.method === "GET" || request.method === "HEAD"
    ? undefined
    : await request.text();

  const response = await fetch(`${gatewayUrl}${path}${query}`, {
    method: request.method,
    headers: {
      ...(authorization ? { Authorization: authorization } : {}),
      "Content-Type": "application/json"
    },
    body
  });

  const text = await response.text();
  return new NextResponse(text || null, {
    status: response.status,
    headers: { "Content-Type": response.headers.get("content-type") || "application/json" }
  });
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const DELETE = proxy;
export const PATCH = proxy;
export const OPTIONS = proxy;
