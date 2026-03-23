import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import {
  removeClassMember,
  isClassTeacher,
  isClassMember,
} from '@/lib/db';

// DELETE /api/classes/[id]/members/[userId] - Remove member from class
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; userId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: classId, userId } = await params;

    // Check permissions: user must be a teacher or removing themselves
    const isTeacher = await isClassTeacher(classId, session.user.id);
    const isRemovingSelf = session.user.id === userId;

    if (!isTeacher && !isRemovingSelf) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Check if the target user is actually a member
    const isMember = await isClassMember(classId, userId);
    if (!isMember) {
      return NextResponse.json(
        { error: 'User is not a member of this class' },
        { status: 404 }
      );
    }

    const removed = await removeClassMember(classId, userId);

    if (!removed) {
      return NextResponse.json(
        { error: 'Failed to remove member' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error removing class member:', error);
    return NextResponse.json(
      { error: 'Failed to remove class member' },
      { status: 500 }
    );
  }
}