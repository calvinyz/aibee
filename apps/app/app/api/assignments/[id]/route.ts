import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import {
  getUserAssignmentById,
  updateUserAssignment,
  deleteUserAssignment,
  isUserAssignmentOwner,
  type NewUserAssignment,
} from '@/lib/db';

// GET /api/assignments/[id] - Fetch single assignment
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const { id: assignmentId } = await params;

    const assignment = await getUserAssignmentById(assignmentId, session?.user?.id);

    if (!assignment) {
      return NextResponse.json({ error: 'Assignment not found' }, { status: 404 });
    }

    return NextResponse.json({ assignment });
  } catch (error) {
    console.error('Error fetching assignment:', error);
    return NextResponse.json(
      { error: 'Failed to fetch assignment' },
      { status: 500 }
    );
  }
}

// PUT /api/assignments/[id] - Update assignment
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: assignmentId } = await params;

    // Check ownership
    const isOwner = await isUserAssignmentOwner(assignmentId, session.user.id);
    if (!isOwner) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();

    // Validate response type if provided
    if (body.responseType) {
      const validResponseTypes = ['project', 'text'];
      if (!validResponseTypes.includes(body.responseType)) {
        return NextResponse.json(
          { error: 'Invalid response type. Must be "project" or "text".' },
          { status: 400 }
        );
      }
    }

    // Validate due date if provided
    let dueDate = undefined;
    if (body.dueDate !== undefined) {
      if (body.dueDate === null) {
        dueDate = null;
      } else {
        dueDate = new Date(body.dueDate);
        if (isNaN(dueDate.getTime())) {
          return NextResponse.json(
            { error: 'Invalid due date format' },
            { status: 400 }
          );
        }
      }
    }

    const updates: Partial<Omit<NewUserAssignment, 'createdBy'>> = {};

    // Only include provided fields in updates
    if (body.title !== undefined) updates.title = body.title;
    if (body.description !== undefined) updates.description = body.description;
    if (body.instructions !== undefined) updates.instructions = body.instructions;
    if (body.responseType !== undefined) updates.responseType = body.responseType;
    if (dueDate !== undefined) updates.dueDate = dueDate;
    if (body.metadata !== undefined) updates.metadata = body.metadata;
    if (body.isPublic !== undefined) updates.isPublic = Boolean(body.isPublic);

    const updatedAssignment = await updateUserAssignment(assignmentId, {
      ...updates,
      updatedBy: session.user.id,
    });

    if (!updatedAssignment) {
      return NextResponse.json({ error: 'Assignment not found' }, { status: 404 });
    }

    return NextResponse.json({ assignment: updatedAssignment });
  } catch (error) {
    console.error('Error updating assignment:', error);
    return NextResponse.json(
      { error: 'Failed to update assignment' },
      { status: 500 }
    );
  }
}

// DELETE /api/assignments/[id] - Delete assignment
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: assignmentId } = await params;

    // Check ownership
    const isOwner = await isUserAssignmentOwner(assignmentId, session.user.id);
    if (!isOwner) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const deleted = await deleteUserAssignment(assignmentId);

    if (!deleted) {
      return NextResponse.json({ error: 'Assignment not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting assignment:', error);
    return NextResponse.json(
      { error: 'Failed to delete assignment' },
      { status: 500 }
    );
  }
}