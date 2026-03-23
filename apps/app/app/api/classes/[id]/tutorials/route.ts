import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import {
  isClassMember,
  isClassCreator,
  getClassTutorials,
  updateClassTutorials,
} from '@/lib/db';

// GET /api/classes/[id]/tutorials - Get tutorials for a class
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

    // Get tutorials for the class
    const tutorials = await getClassTutorials(classId);

    return NextResponse.json({ tutorials });
  } catch (error) {
    console.error('Error fetching class tutorials:', error);
    return NextResponse.json(
      { error: 'Failed to fetch class tutorials' },
      { status: 500 }
    );
  }
}

// PUT /api/classes/[id]/tutorials - Update tutorials for a class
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

    // Validate request body
    if (!body.tutorials || !Array.isArray(body.tutorials)) {
      return NextResponse.json(
        { error: 'Invalid request body. Expected tutorials array.' },
        { status: 400 }
      );
    }

    // Validate tutorial items
    for (const tutorial of body.tutorials) {
      if (!tutorial.tutorialId || typeof tutorial.displayOrder !== 'number') {
        return NextResponse.json(
          { error: 'Invalid tutorial item. Expected tutorialId and displayOrder.' },
          { status: 400 }
        );
      }
    }

    // Update class tutorials
    await updateClassTutorials(classId, body.tutorials);

    // Get updated tutorials to return
    const updatedTutorials = await getClassTutorials(classId);

    return NextResponse.json({ tutorials: updatedTutorials });
  } catch (error) {
    console.error('Error updating class tutorials:', error);
    return NextResponse.json(
      { error: 'Failed to update class tutorials' },
      { status: 500 }
    );
  }
}