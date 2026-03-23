import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import { JUPYTER_CONFIG } from '@/lib/jupyter';

// GET /api/jupyter/websocket - Get WebSocket connection info for a kernel
// Query params: ?kernelId=...
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const kernelId = searchParams.get('kernelId');

    if (!kernelId) {
      return NextResponse.json(
        { error: 'Missing kernelId' },
        { status: 400 }
      );
    }

    // Generate a session ID for this user
    const sessionId = `${session.user.id}-${Date.now()}`;

    // Construct WebSocket URL
    // Construct WebSocket URL based on environment
    let wsUrl: string;

    // Check for explicit WebSocket host (AWS production)
    const wsHost = process.env.NEXT_PUBLIC_WS_HOST;

    if (wsHost) {
      // Production: Use explicit WebSocket host (routes through ALB)
      // Determine protocol: localhost uses ws, everything else uses wss
      const wsProtocol = wsHost.startsWith('localhost') ? 'ws' : 'wss';
      // AWS ALB routing: /jupyter/kernels/{id}/channels
      wsUrl = `${wsProtocol}://${wsHost}/jupyter/kernels/${kernelId}/channels`;
    } else {
      // Local development: Derive from Jupyter server URL (backward compatible)
      const wsProtocol = JUPYTER_CONFIG.baseUrl!.startsWith('https') ? 'wss' : 'ws';
      const baseUrl = JUPYTER_CONFIG.baseUrl!.replace(/^https?:\/\//, '');
      // Direct Jupyter connection: /api/kernels/{id}/channels
      wsUrl = `${wsProtocol}://${baseUrl}/api/kernels/${kernelId}/channels`;

      console.log('[WebSocket] Using local development mode:', wsUrl);
    }

    return NextResponse.json({
      wsUrl,
      token: JUPYTER_CONFIG.token,
      sessionId,
    });
  } catch (error) {
    console.error('Error getting WebSocket info:', error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Failed to get WebSocket info',
      },
      { status: 500 }
    );
  }
}
