import { NextResponse } from "next/server";

export async function GET() {
  const status = {
    ok: true,
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  };

  console.log("Health check:", status);

  return NextResponse.json(status);
}
