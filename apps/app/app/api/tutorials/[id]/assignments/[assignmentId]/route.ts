import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import {
  removeAssignmentFromTutorial,
  isTutorialOwner,
} from '@/lib/db';

// DELETE /api/tutorials/[id]/assignments/[assignmentId] - Remove assignment from tutorial
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; assignmentId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: tutorialId, assignmentId } = await params;

    // Check if user owns the tutorial
    const isOwner = await isTutorialOwner(tutorialId, session.user.id);
    if (!isOwner) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const removed = await removeAssignmentFromTutorial(tutorialId, assignmentId);

    if (!removed) {
      return NextResponse.json(
        { error: 'Assignment not found in tutorial' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error removing assignment from tutorial:', error);
    return NextResponse.json(
      { error: 'Failed to remove assignment from tutorial' },
      { status: 500 }
    );
  }
}