import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import {
  updateMaterialOrder,
  isTutorialOwner,
} from '@/lib/db';

// PUT /api/tutorials/[id]/materials/order - Reorder materials in tutorial
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: tutorialId } = await params;

    // Check if user owns the tutorial
    const isOwner = await isTutorialOwner(tutorialId, session.user.id);
    if (!isOwner) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();

    // Validate required fields
    if (!body.materialOrders || !Array.isArray(body.materialOrders)) {
      return NextResponse.json(
        { error: 'materialOrders array is required' },
        { status: 400 }
      );
    }

    // Validate each order item
    for (const order of body.materialOrders) {
      if (!order.materialId || typeof order.displayOrder !== 'number') {
        return NextResponse.json(
          { error: 'Each order item must have materialId and displayOrder' },
          { status: 400 }
        );
      }
    }

    const success = await updateMaterialOrder(tutorialId, body.materialOrders);

    if (!success) {
      return NextResponse.json(
        { error: 'Failed to update material order' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating material order:', error);
    return NextResponse.json(
      { error: 'Failed to update material order' },
      { status: 500 }
    );
  }
}