import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import {
  updateAssignmentOrder,
  isTutorialOwner,
} from '@/lib/db';

// PUT /api/tutorials/[id]/assignments/order - Reorder assignments in tutorial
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
    if (!body.assignmentOrders || !Array.isArray(body.assignmentOrders)) {
      return NextResponse.json(
        { error: 'assignmentOrders array is required' },
        { status: 400 }
      );
    }

    // Validate each order item
    for (const order of body.assignmentOrders) {
      if (!order.assignmentId || typeof order.displayOrder !== 'number') {
        return NextResponse.json(
          { error: 'Each order item must have assignmentId and displayOrder' },
          { status: 400 }
        );
      }
    }

    const success = await updateAssignmentOrder(tutorialId, body.assignmentOrders);

    if (!success) {
      return NextResponse.json(
        { error: 'Failed to update assignment order' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating assignment order:', error);
    return NextResponse.json(
      { error: 'Failed to update assignment order' },
      { status: 500 }
    );
  }
}