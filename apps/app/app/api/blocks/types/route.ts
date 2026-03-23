import { NextRequest, NextResponse } from 'next/server';
import { BlockCache } from '@/lib/cache/block-cache';
import { findBlocksByTypes } from '@/lib/db';

// POST /api/blocks/types - Fetch blocks by types
// Body: { types: string[] }
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { types } = body;

    if (!types || !Array.isArray(types) || types.length === 0) {
      return NextResponse.json({ blocks: [] });
    }

    // Check cache first
    const cachedBlocks = await BlockCache.getBlocksByTypes(types);
    if (cachedBlocks) {
      console.log(`Returning cached blocks for types: ${types.length} types`);
      return NextResponse.json({ blocks: cachedBlocks });
    }

    // Fetch from database if not cached
    console.log(`Fetching blocks from database for types: ${types.length} types`);
    const blocks = await findBlocksByTypes(types);

    // Store in cache
    if (blocks.length > 0) {
      await BlockCache.setBlocksByTypes(types, blocks);
    }

    return NextResponse.json({ blocks });
  } catch (error) {
    console.error('Error fetching blocks by types:', error);
    return NextResponse.json(
      { error: 'Failed to fetch blocks' },
      { status: 500 }
    );
  }
}
