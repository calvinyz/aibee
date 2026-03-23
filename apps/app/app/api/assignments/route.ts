import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import {
  createUserAssignment,
  getUserAssignmentsByUser,
  getPublicUserAssignments,
  searchUserAssignments,
  getAssignmentsByDueDate,
  type NewUserAssignment,
} from '@/lib/db';

// GET /api/assignments - Fetch assignments
// Query params:
//   ?responseType=project|text - Filter by response type
//   ?limit=50&offset=0 - Pagination
//   ?search=... - Search assignments
//   ?public=true - Get public assignments only
//   ?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD - Filter by due date range
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const responseType = searchParams.get('responseType');
    const limit = parseInt(searchParams.get('limit') || '50', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);
    const search = searchParams.get('search');
    const publicOnly = searchParams.get('public') === 'true';
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    // Get public assignments only
    if (publicOnly) {
      const assignments = await getPublicUserAssignments(limit, offset);
      return NextResponse.json({ assignments });
    }

    // All other operations require authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Search assignments
    if (search) {
      const assignments = await searchUserAssignments(
        session.user.id,
        search,
        responseType || undefined
      );
      return NextResponse.json({ assignments });
    }

    // Filter by due date range
    if (startDate || endDate) {
      const start = startDate ? new Date(startDate) : undefined;
      const end = endDate ? new Date(endDate) : undefined;

      if ((startDate && isNaN(start!.getTime())) || (endDate && isNaN(end!.getTime()))) {
        return NextResponse.json(
          { error: 'Invalid date format. Use YYYY-MM-DD.' },
          { status: 400 }
        );
      }

      const assignments = await getAssignmentsByDueDate(session.user.id, start, end);
      return NextResponse.json({ assignments });
    }

    // Get user's assignments
    const assignments = await getUserAssignmentsByUser(
      session.user.id,
      responseType || undefined
    );
    return NextResponse.json({ assignments });
  } catch (error) {
    console.error('Error fetching assignments:', error);
    return NextResponse.json(
      { error: 'Failed to fetch assignments' },
      { status: 500 }
    );
  }
}

// POST /api/assignments - Create new assignment
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();

    // Validate required fields
    if (!body.title || !body.instructions || !body.responseType) {
      return NextResponse.json(
        { error: 'Title, instructions, and responseType are required' },
        { status: 400 }
      );
    }

    // Validate response type
    const validResponseTypes = ['project', 'text'];
    if (!validResponseTypes.includes(body.responseType)) {
      return NextResponse.json(
        { error: 'Invalid response type. Must be "project" or "text".' },
        { status: 400 }
      );
    }

    // Validate due date if provided
    let dueDate = null;
    if (body.dueDate) {
      dueDate = new Date(body.dueDate);
      if (isNaN(dueDate.getTime())) {
        return NextResponse.json(
          { error: 'Invalid due date format' },
          { status: 400 }
        );
      }
    }

    const assignmentData: Omit<NewUserAssignment, 'createdBy' | 'updatedBy'> = {
      title: body.title,
      description: body.description || null,
      instructions: body.instructions,
      responseType: body.responseType,
      dueDate,
      metadata: body.metadata || {},
      isPublic: Boolean(body.isPublic),
    };

    const newAssignment = await createUserAssignment({
      ...assignmentData,
      createdBy: session.user.id,
    });

    return NextResponse.json({ assignment: newAssignment }, { status: 201 });
  } catch (error) {
    console.error('Error creating assignment:', error);
    return NextResponse.json(
      { error: 'Failed to create assignment' },
      { status: 500 }
    );
  }
}