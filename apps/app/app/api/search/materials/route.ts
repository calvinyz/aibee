import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import { eq, and, or, ilike, sql } from "drizzle-orm";
import { userMaterials } from '@/lib/db/schema';
import { db } from '@/lib/db';

// GET /api/search/materials - Search user materials
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') || '';
    const type = searchParams.get('type'); // Optional filter by material type

    // Search user materials (created_by OR used_by = current user)
    let dbQuery = db
      .select({
        id: userMaterials.id,
        type: sql<string>`'material'`.as('type'),
        title: userMaterials.title,
        description: userMaterials.description,
        lastUpdated: userMaterials.updatedAt,
        metadata: userMaterials.metadata,
        materialType: userMaterials.type,
        url: userMaterials.url,
      })
      .from(userMaterials)
      .where(
        and(
          or(
            eq(userMaterials.createdBy, session.user.id),
            eq(userMaterials.usedBy, session.user.id)
          ),
          // Add type filter if specified
          type ? eq(userMaterials.type, type) : undefined
        )
      );

    const results = await dbQuery;

    // Filter by search query if provided
    const filteredResults = query
      ? results.filter(
          (material) =>
            material.title.toLowerCase().includes(query.toLowerCase()) ||
            (material.description &&
             material.description.toLowerCase().includes(query.toLowerCase()))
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
          url: r.url,
          materialType: r.materialType,
        }
      }))
    });
  } catch (error) {
    console.error('Error searching materials:', error);
    return NextResponse.json(
      { error: 'Failed to search materials' },
      { status: 500 }
    );
  }
}