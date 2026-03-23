import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import {
  getAppClassById,
  updateAppClass,
  deleteAppClass,
  isClassCreator,
  isClassMember,
  getClassTutorials,
  getPostsByClass,
  getClassMembers,
  getSubmissionsByClass,
  getGradesByClass,
  type NewAppClass,
} from '@/lib/db';

// GET /api/classes/[id] - Get class details with tutorials and posts
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: classId } = await params;

    // Check if user is a member of the class
    const isMember = await isClassMember(classId, session.user.id);
    if (!isMember) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Get class details
    const classData = await getAppClassById(classId);
    if (!classData) {
      return NextResponse.json({ error: 'Class not found' }, { status: 404 });
    }

    // Get tutorials for this class
    const tutorials = await getClassTutorials(classId);

    // Get recent posts
    const posts = await getPostsByClass(classId, 10, 0);

    // Get class members
    const members = await getClassMembers(classId);

    // Get submissions for this class
    const submissions = await getSubmissionsByClass(classId);

    // Get grades for this class
    const grades = await getGradesByClass(classId);

    // Combine submissions with their grades
    const submissionsWithGrades = submissions.map(submission => {
      const grade = grades.find(g => g.submissionId === submission.id);
      return {
        ...submission,
        grade: grade ? {
          grade: grade.grade,
          comment: grade.comment,
          gradedBy: grade.gradedBy,
          gradedAt: grade.gradedAt,
        } : null,
      };
    });

    return NextResponse.json({
      class: classData,
      tutorials,
      posts,
      members,
      submissions: submissionsWithGrades,
    });
  } catch (error) {
    console.error('Error fetching class details:', error);
    return NextResponse.json(
      { error: 'Failed to fetch class details' },
      { status: 500 }
    );
  }
}

// PUT /api/classes/[id] - Update class details
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: classId } = await params;

    // Check if user is the creator of the class
    const isCreator = await isClassCreator(classId, session.user.id);
    if (!isCreator) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();

    const updates: Partial<Omit<NewAppClass, 'classCode' | 'createdBy'>> = {};

    // Only include provided fields in updates
    if (body.title !== undefined) {
      if (!body.title.trim()) {
        return NextResponse.json(
          { error: 'Class title cannot be empty' },
          { status: 400 }
        );
      }
      updates.title = body.title.trim();
    }

    if (body.description !== undefined) {
      updates.description = body.description?.trim() || null;
    }

    const updatedClass = await updateAppClass(classId, updates);

    if (!updatedClass) {
      return NextResponse.json({ error: 'Class not found' }, { status: 404 });
    }

    return NextResponse.json({ class: updatedClass });
  } catch (error) {
    console.error('Error updating class:', error);
    return NextResponse.json(
      { error: 'Failed to update class' },
      { status: 500 }
    );
  }
}

// DELETE /api/classes/[id] - Delete class
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: classId } = await params;

    // Check if user is the creator of the class
    const isCreator = await isClassCreator(classId, session.user.id);
    if (!isCreator) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const deleted = await deleteAppClass(classId);

    if (!deleted) {
      return NextResponse.json({ error: 'Class not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting class:', error);
    return NextResponse.json(
      { error: 'Failed to delete class' },
      { status: 500 }
    );
  }
}