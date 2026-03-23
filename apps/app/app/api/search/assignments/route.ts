import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import { eq, and, or, sql } from "drizzle-orm";
import { userAssignments } from '@/lib/db/schema';
import { db } from '@/lib/db';

// GET /api/search/assignments - Search user assignments
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') || '';
    const responseType = searchParams.get('responseType'); // Optional filter

    // Search user assignments (created_by OR used_by = current user)
    let dbQuery = db
      .select({
        id: userAssignments.id,
        type: sql<string>`'assignment'`.as('type'),
        title: userAssignments.title,
        description: userAssignments.description,
        lastUpdated: userAssignments.updatedAt,
        instructions: userAssignments.instructions,
        responseType: userAssignments.responseType,
        dueDate: userAssignments.dueDate,
        metadata: userAssignments.metadata,
      })
      .from(userAssignments)
      .where(
        and(
          or(
            eq(userAssignments.createdBy, session.user.id),
            eq(userAssignments.usedBy, session.user.id)
          ),
          // Add responseType filter if specified
          responseType ? eq(userAssignments.responseType, responseType) : undefined
        )
      );

    const results = await dbQuery;

    // Filter by search query if provided
    const filteredResults = query
      ? results.filter(
          (assignment) =>
            assignment.title.toLowerCase().includes(query.toLowerCase()) ||
            (assignment.description &&
             assignment.description.toLowerCase().includes(query.toLowerCase())) ||
            (assignment.instructions &&
             assignment.instructions.toLowerCase().includes(query.toLowerCase()))
        )
      : results;

    return NextResponse.json({
      results: filteredResults.map(r => ({
        id: r.id,
        type: r.type,
        title: r.title,
        description: r.description,
        lastUpdated: r.lastUpdated.toISOString(),
        metadata: {
          instructions: r.instructions,
          responseType: r.responseType,
          dueDate: r.dueDate?.toISOString(),
        }
      }))
    });
  } catch (error) {
    console.error('Error searching assignments:', error);
    return NextResponse.json(
      { error: 'Failed to search assignments' },
      { status: 500 }
    );
  }
}