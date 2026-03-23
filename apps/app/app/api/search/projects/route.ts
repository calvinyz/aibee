import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import { eq, and, or, sql } from "drizzle-orm";
import { project } from '@/lib/db/schema';
import { db } from '@/lib/db';

// GET /api/search/projects - Search user projects
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') || '';

    // Search user projects (created_by OR used_by = current user)
    const results = await db
      .select({
        id: project.id,
        type: sql<string>`'project'`.as('type'),
        title: project.title,
        description: project.description,
        lastUpdated: project.updatedAt,
        jsonData: project.jsonData,
        isPublic: project.isPublic,
      })
      .from(project)
      .where(
        or(
          eq(project.createdBy, session.user.id),
          eq(project.usedBy, session.user.id)
        )
      );

    // Filter by search query if provided
    const filteredResults = query
      ? results.filter(
          (proj) =>
            proj.title.toLowerCase().includes(query.toLowerCase()) ||
            (proj.description &&
             proj.description.toLowerCase().includes(query.toLowerCase()))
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
          jsonData: r.jsonData,
          isPublic: r.isPublic,
        }
      }))
    });
  } catch (error) {
    console.error('Error searching projects:', error);
    return NextResponse.json(
      { error: 'Failed to search projects' },
      { status: 500 }
    );
  }
}