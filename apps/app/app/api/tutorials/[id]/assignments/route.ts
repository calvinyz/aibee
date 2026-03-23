import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import {
  getTutorialAssignments,
  addAssignmentToTutorial,
  isTutorialOwner,
  isUserAssignmentOwner,
} from '@/lib/db';

// GET /api/tutorials/[id]/assignments - Get assignments attached to tutorial
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const { id: tutorialId } = await params;

    // For public tutorials, anyone can view assignments
    // For private tutorials, only the owner can view assignments
    if (session?.user?.id) {
      const isOwner = await isTutorialOwner(tutorialId, session.user.id);
      if (!isOwner) {
        // Check if tutorial is public - this would require fetching the tutorial
        // For now, assume if user is not owner, they can't access assignments
        // This could be enhanced to check tutorial.isPublic
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
    } else {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const assignments = await getTutorialAssignments(tutorialId);
    return NextResponse.json({ assignments });
  } catch (error) {
    console.error('Error fetching tutorial assignments:', error);
    return NextResponse.json(
      { error: 'Failed to fetch tutorial assignments' },
      { status: 500 }
    );
  }
}

// POST /api/tutorials/[id]/assignments - Attach assignment to tutorial
export async function POST(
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
    const isTutorialOwnerResult = await isTutorialOwner(tutorialId, session.user.id);
    if (!isTutorialOwnerResult) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();

    // Validate required fields
    if (!body.assignmentId) {
      return NextResponse.json(
        { error: 'assignmentId is required' },
        { status: 400 }
      );
    }

    // Check if user owns the assignment or if the assignment is public
    const isAssignmentOwnerResult = await isUserAssignmentOwner(body.assignmentId, session.user.id);
    // TODO: Also allow public assignments - would need to check assignment.isPublic
    if (!isAssignmentOwnerResult) {
      return NextResponse.json(
        { error: 'You can only attach assignments you own or public assignments' },
        { status: 403 }
      );
    }

    const tutorialAssignment = await addAssignmentToTutorial(
      tutorialId,
      body.assignmentId,
      body.displayOrder
    );

    return NextResponse.json({ tutorialAssignment }, { status: 201 });
  } catch (error) {
    console.error('Error attaching assignment to tutorial:', error);
    return NextResponse.json(
      { error: 'Failed to attach assignment to tutorial' },
      { status: 500 }
    );
  }
}