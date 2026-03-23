import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import { BlockCache } from '@/lib/cache/block-cache';
import {
  getEssentialBlocks,
  getBlocksByPremiumLevel,
  getAccessibleBlocks,
  db,
} from '@/lib/db';
import { sql } from 'drizzle-orm';

// GET /api/blocks - Fetch blocks
// Query params:
//   ?type=essential - Fetch essential blocks (blockly and custom modules)
//   ?type=accessible - Fetch accessible blocks for user
//   ?type=stats - Fetch block statistics
//   ?premiumLevel=0 - Fetch blocks by premium level
//   For accessible: ?itemType=...&module=...&limit=...&offset=...
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const premiumLevel = searchParams.get('premiumLevel');

    // Fetch essential blocks
    if (type === 'essential') {
      const cachedBlocks = await BlockCache.getEssentialBlocks();
      if (cachedBlocks) {
        console.log('Returning cached essential blocks');
        return NextResponse.json({ blocks: cachedBlocks });
      }

      console.log('Fetching essential blocks from database');
      const blocks = await getEssentialBlocks();

      if (blocks.length > 0) {
        await BlockCache.setEssentialBlocks(blocks);
      }

      return NextResponse.json({ blocks });
    }

    // Fetch accessible blocks for user
    if (type === 'accessible') {
      const itemType = searchParams.get('itemType') || undefined;
      const module = searchParams.get('module') || undefined;
      const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : undefined;
      const offset = searchParams.get('offset') ? parseInt(searchParams.get('offset')!, 10) : undefined;

      const userPremiumLevel = 0;

      const result = await getAccessibleBlocks(userPremiumLevel, {
        itemType,
        module,
        limit,
        offset,
      });

      if (result.error) {
        return NextResponse.json({ error: result.error }, { status: 500 });
      }

      return NextResponse.json(result);
    }

    // Fetch block statistics
    if (type === 'stats') {
      const session = await getServerSession(authOptions);
      if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const result = await db.execute(sql`
        SELECT
          module,
          version,
          COUNT(*) as count,
          MAX(updated_at) as updated_at
        FROM blocks
        WHERE module IS NOT NULL
        GROUP BY module, version
        ORDER BY module, version
      `);

      const stats = (result.rows as { module: string; version: string | null; count: string; updated_at: string | null }[]).map((row) => ({
        module: row.module,
        version: row.version || '',
        count: parseInt(row.count, 10),
        updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : '',
      }));

      return NextResponse.json({ stats });
    }

    // Fetch blocks by premium level
    if (premiumLevel !== null) {
      const level = parseInt(premiumLevel || '0', 10);

      const blocks = await getBlocksByPremiumLevel(level);
      return NextResponse.json({ blocks });
    }

    // Default: return empty array
    return NextResponse.json({ blocks: [] });
  } catch (error) {
    console.error('Error fetching blocks:', error);
    return NextResponse.json(
      { error: 'Failed to fetch blocks' },
      { status: 500 }
    );
  }
}
