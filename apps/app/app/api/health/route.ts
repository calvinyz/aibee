import { NextResponse } from 'next/server';

export async function GET() {
  try {
    // Basic health check - can be extended to check database, external services, etc.
    const healthCheck = {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'dev',
    };

    return NextResponse.json(healthCheck, { status: 200 });
  } catch (error) {
    // If there's any error, return unhealthy status
    return NextResponse.json(
      {
        status: 'error',
        timestamp: new Date().toISOString(),
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 503 }
    );
  }
}
