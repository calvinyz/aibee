import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import {
  getKernel,
  restartKernel,
  shutdownKernel,
} from '@/lib/jupyter';

// GET /api/jupyter/kernel - Get or create an idle kernel for current user
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const kernelId = await getKernel();
    return NextResponse.json({ kernelId });
  } catch (error) {
    console.error('Error getting kernel for user:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to get kernel',
      },
      { status: 500 }
    );
  }
}

// POST /api/jupyter/kernel - Restart a kernel
// Body: { kernelId: string, action: 'restart' | 'shutdown' }
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { kernelId, action } = body;

    if (!kernelId || !action) {
      return NextResponse.json(
        { error: 'Missing kernelId or action' },
        { status: 400 }
      );
    }

    if (action === 'restart') {
      await restartKernel(kernelId);
      return NextResponse.json({ success: true });
    }

    if (action === 'shutdown') {
      await shutdownKernel(kernelId);
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Error performing kernel action:', error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : 'Failed to perform action',
      },
      { status: 500 }
    );
  }
}
