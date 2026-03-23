import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import {
  removeMaterialFromTutorial,
  isTutorialOwner,
} from '@/lib/db';

// DELETE /api/tutorials/[id]/materials/[materialId] - Remove material from tutorial
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; materialId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: tutorialId, materialId } = await params;

    // Check if user owns the tutorial
    const isOwner = await isTutorialOwner(tutorialId, session.user.id);
    if (!isOwner) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const removed = await removeMaterialFromTutorial(tutorialId, materialId);

    if (!removed) {
      return NextResponse.json(
        { error: 'Material not found in tutorial' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error removing material from tutorial:', error);
    return NextResponse.json(
      { error: 'Failed to remove material from tutorial' },
      { status: 500 }
    );
  }
}