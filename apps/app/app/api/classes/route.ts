import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import {
  createAppClass,
  getUserClasses,
  addClassMember,
  updateClassTutorials,
  type NewAppClass,
} from '@/lib/db';

// GET /api/classes - Fetch classes based on user role
// Query params:
//   ?type=student|teacher|created (default: student)
//   ?limit=50&offset=0 - Pagination
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'student';
    const limit = parseInt(searchParams.get('limit') || '50', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);

    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let classes;

    if (type === 'created') {
      // Get classes created by the user (they are automatically teachers)
      const { getClassesByUser } = await import('@/lib/db');
      classes = await getClassesByUser(session.user.id);
    } else if (type === 'teacher') {
      // Get classes where user is a teacher
      classes = await getUserClasses(session.user.id, 'teacher');
    } else {
      // Default: get classes where user is a student
      classes = await getUserClasses(session.user.id, 'student');
    }

    // Apply pagination
    const paginatedClasses = classes.slice(offset, offset + limit);

    return NextResponse.json({ classes: paginatedClasses });
  } catch (error) {
    console.error('Error fetching classes:', error);
    return NextResponse.json(
      { error: 'Failed to fetch classes' },
      { status: 500 }
    );
  }
}

// POST /api/classes - Create new class
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();

    // Validate required fields
    if (!body.title || !body.title.trim()) {
      return NextResponse.json(
        { error: 'Class title is required' },
        { status: 400 }
      );
    }

    const classData: Omit<NewAppClass, 'classCode'> = {
      title: body.title.trim(),
      description: body.description?.trim() || null,
      createdBy: session.user.id,
    };

    // Create the class (this will auto-generate a class code)
    const newClass = await createAppClass(classData);

    // Add the creator as a teacher
    await addClassMember({
      classId: newClass.id,
      userId: session.user.id,
      role: 'teacher',
    });

    // Add tutorials if provided (with error handling)
    if (body.tutorials && Array.isArray(body.tutorials) && body.tutorials.length > 0) {
      try {
        const tutorials = body.tutorials.map((tutorial: any, index: number) => ({
          tutorialId: tutorial.id,
          displayOrder: index,
        }));
        await updateClassTutorials(newClass.id, tutorials);
      } catch (tutorialError) {
        console.warn('Failed to add tutorials to class, but class was created successfully:', tutorialError);
        // Don't fail the entire class creation if tutorial association fails
      }
    }

    return NextResponse.json({ class: newClass }, { status: 201 });
  } catch (error) {
    console.error('Error creating class:', error);
    return NextResponse.json(
      { error: 'Failed to create class' },
      { status: 500 }
    );
  }
}