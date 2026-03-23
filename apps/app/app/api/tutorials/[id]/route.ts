import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import {
  getTutorialById,
  getTutorialWithAttachments,
  updateTutorial,
  updateTutorialWithAttachments,
  deleteTutorial,
  isTutorialOwner,
  type NewTutorial,
  type TutorialFormState,
} from '@/lib/db/operations/tutorial';

// GET /api/tutorials/[id] - Fetch single tutorial
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const { id: tutorialId } = await params;
    const { searchParams } = new URL(request.url);
    const includeAttachments = searchParams.get('includeAttachments') === 'true';

    // Use the appropriate function based on whether attachments are requested
    const tutorial = includeAttachments
      ? await getTutorialWithAttachments(tutorialId)
      : await getTutorialById(tutorialId);

    if (!tutorial) {
      return NextResponse.json({ error: 'Tutorial not found' }, { status: 404 });
    }

    // Check if tutorial is public or user has access (created or used by user)
    const hasAccess = tutorial.isPublic ||
      tutorial.createdBy === session?.user?.id ||
      tutorial.usedBy === session?.user?.id;

    if (!hasAccess) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    return NextResponse.json({ tutorial });
  } catch (error) {
    console.error('Error fetching tutorial:', error);
    return NextResponse.json(
      { error: 'Failed to fetch tutorial' },
      { status: 500 }
    );
  }
}

// PATCH /api/tutorials/[id] - Update tutorial
export async function PATCH(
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

    // Check if this is a new-style update with attachments
    if (body.attachments && Array.isArray(body.attachments)) {
      const tutorialData: TutorialFormState = body;

      // Validate minimum attachment requirement
      if (tutorialData.attachments.length === 0) {
        return NextResponse.json(
          { error: 'Tutorial must have at least 1 attachment' },
          { status: 400 }
        );
      }

      const updatedTutorial = await updateTutorialWithAttachments(
        tutorialId,
        tutorialData,
        session.user.id
      );

      return NextResponse.json({ tutorial: updatedTutorial });
    } else {
      // Legacy tutorial update (backward compatibility)
      const updates: Partial<Omit<NewTutorial, 'createdBy' | 'updatedBy'>> = body;

      const updatedTutorial = await updateTutorial(tutorialId, {
        ...updates,
        updatedBy: session.user.id,
      });

      if (!updatedTutorial) {
        return NextResponse.json({ error: 'Tutorial not found' }, { status: 404 });
      }

      return NextResponse.json({ tutorial: updatedTutorial });
    }
  } catch (error) {
    console.error('Error updating tutorial:', error);

    // Handle validation errors specifically
    if (error instanceof Error && error.message.includes('must have at least 1 attachment')) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to update tutorial' },
      { status: 500 }
    );
  }
}

// DELETE /api/tutorials/[id] - Delete tutorial
export async function DELETE(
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

    const deleted = await deleteTutorial(tutorialId);

    if (!deleted) {
      return NextResponse.json({ error: 'Tutorial not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting tutorial:', error);
    return NextResponse.json(
      { error: 'Failed to delete tutorial' },
      { status: 500 }
    );
  }
}
