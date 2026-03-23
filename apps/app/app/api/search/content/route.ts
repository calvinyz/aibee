import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import { eq, and, or } from "drizzle-orm";
import { userMaterials, project, userAssignments } from '@/lib/db/schema';
import { db } from '@/lib/db';

interface SearchResult {
  id: string;
  type: 'material' | 'project' | 'assignment';
  title: string;
  description?: string | null;
  lastUpdated: string;
  metadata: Record<string, any>;
}

// GET /api/search/content - Unified search across all content types
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') || '';
    const type = searchParams.get('type') || 'all'; // all, material, project, assignment

    const results: SearchResult[] = [];

    // Search materials
    if (type === 'all' || type === 'material') {
      const materialResults = await db
        .select({
          id: userMaterials.id,
          title: userMaterials.title,
          description: userMaterials.description,
          lastUpdated: userMaterials.updatedAt,
          materialType: userMaterials.type,
          url: userMaterials.url,
        })
        .from(userMaterials)
        .where(
          or(
            eq(userMaterials.createdBy, session.user.id),
            eq(userMaterials.usedBy, session.user.id)
          )
        );

      const filteredMaterials = query
        ? materialResults.filter(
            (material) =>
              material.title.toLowerCase().includes(query.toLowerCase()) ||
              (material.description &&
               material.description.toLowerCase().includes(query.toLowerCase()))
          )
        : materialResults;

      results.push(
        ...filteredMaterials.map(m => ({
          id: m.id,
          type: 'material' as const,
          title: m.title,
          description: m.description,
          lastUpdated: m.lastUpdated.toISOString(),
          metadata: {
            url: m.url,
            materialType: m.materialType,
          },
        }))
      );
    }

    // Search projects
    if (type === 'all' || type === 'project') {
      const projectResults = await db
        .select({
          id: project.id,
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

      const filteredProjects = query
        ? projectResults.filter(
            (proj) =>
              proj.title.toLowerCase().includes(query.toLowerCase()) ||
              (proj.description &&
               proj.description.toLowerCase().includes(query.toLowerCase()))
          )
        : projectResults;

      results.push(
        ...filteredProjects.map(p => ({
          id: p.id,
          type: 'project' as const,
          title: p.title,
          description: p.description,
          lastUpdated: p.lastUpdated.toISOString(),
          metadata: {
            jsonData: p.jsonData,
            isPublic: p.isPublic,
          },
        }))
      );
    }

    // Search assignments
    if (type === 'all' || type === 'assignment') {
      const assignmentResults = await db
        .select({
          id: userAssignments.id,
          title: userAssignments.title,
          description: userAssignments.description,
          lastUpdated: userAssignments.updatedAt,
          instructions: userAssignments.instructions,
          responseType: userAssignments.responseType,
          dueDate: userAssignments.dueDate,
        })
        .from(userAssignments)
        .where(
          or(
            eq(userAssignments.createdBy, session.user.id),
            eq(userAssignments.usedBy, session.user.id)
          )
        );

      const filteredAssignments = query
        ? assignmentResults.filter(
            (assignment) =>
              assignment.title.toLowerCase().includes(query.toLowerCase()) ||
              (assignment.description &&
               assignment.description.toLowerCase().includes(query.toLowerCase())) ||
              (assignment.instructions &&
               assignment.instructions.toLowerCase().includes(query.toLowerCase()))
          )
        : assignmentResults;

      results.push(
        ...filteredAssignments.map(a => ({
          id: a.id,
          type: 'assignment' as const,
          title: a.title,
          description: a.description,
          lastUpdated: a.lastUpdated.toISOString(),
          metadata: {
            instructions: a.instructions,
            responseType: a.responseType,
            dueDate: a.dueDate?.toISOString(),
          },
        }))
      );
    }

    // Sort results by lastUpdated (most recent first)
    results.sort((a, b) => new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime());

    return NextResponse.json({
      results,
      total: results.length,
      query,
      type,
    });
  } catch (error) {
    console.error('Error searching content:', error);
    return NextResponse.json(
      { error: 'Failed to search content' },
      { status: 500 }
    );
  }
}