import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import { CategoryCache } from '@/lib/cache/block-cache';
import {
  getAllCategories,
  getVisibleCategories,
  getCategoriesByCustom,
  getTopLevelCategories,
  getSubcategories,
  searchCategories,
  createCategory,
  updateCategory,
  type Category,
  type NewCategory,
  type CategoryFilter,
} from '@/lib/db';

// GET /api/categories - Fetch categories
// Query params:
//   ?type=visible - Fetch visible categories (default)
//   ?type=all - Fetch all categories (admin only)
//   ?type=top - Fetch top-level categories
//   ?type=custom&custom=... - Fetch categories by custom field
//   ?type=subcategories&parentName=... - Fetch subcategories
//   ?type=hierarchy - Fetch category hierarchy
//   ?type=search - Search categories with filters
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'visible';

    const session = await getServerSession(authOptions);

    // Fetch all categories (admin only)
    if (type === 'all') {
      if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
      // TODO: Add admin check once roles are implemented

      const categories = await getAllCategories();
      return NextResponse.json({ categories });
    }

    // Fetch visible categories
    if (type === 'visible') {
      const cachedCategories = await CategoryCache.getVisibleCategories();
      if (cachedCategories) {
        console.log('Returning cached visible categories');
        return NextResponse.json({ categories: cachedCategories });
      }

      console.log('Fetching visible categories from database');
      const categories = await getVisibleCategories();

      if (categories.length > 0) {
        await CategoryCache.setVisibleCategories(categories);
      }

      return NextResponse.json({ categories });
    }

    // Fetch top-level categories
    if (type === 'top') {
      const categories = await getTopLevelCategories();
      return NextResponse.json({ categories });
    }

    // Fetch categories by custom field
    if (type === 'custom') {
      const custom = searchParams.get('custom');
      if (!custom) {
        return NextResponse.json(
          { error: 'Missing custom parameter' },
          { status: 400 }
        );
      }

      const categories = await getCategoriesByCustom(custom);
      return NextResponse.json({ categories });
    }

    // Fetch subcategories
    if (type === 'subcategories') {
      const parentName = searchParams.get('parentName');
      if (!parentName) {
        return NextResponse.json(
          { error: 'Missing parentName parameter' },
          { status: 400 }
        );
      }

      const categories = await getSubcategories(parentName);
      return NextResponse.json({ categories });
    }

    // Fetch category hierarchy
    if (type === 'hierarchy') {
      const allCategories = await getVisibleCategories();
      const hierarchy: Array<Category & { subcategories?: Category[] }> = [];

      const topLevel = allCategories.filter(cat => !cat.name.startsWith('  '));

      topLevel.forEach(parent => {
        const parentWithSubs = { ...parent, subcategories: [] as Category[] };

        const parentIndex = allCategories.findIndex(cat => cat.id === parent.id);
        let i = parentIndex + 1;

        while (i < allCategories.length && allCategories[i].name.startsWith('  ')) {
          parentWithSubs.subcategories.push(allCategories[i]);
          i++;
        }

        hierarchy.push(parentWithSubs);
      });

      return NextResponse.json({ categories: hierarchy });
    }

    // Search categories
    if (type === 'search') {
      const filter: CategoryFilter = {};
      const name = searchParams.get('name');
      const custom = searchParams.get('custom');
      const isVisible = searchParams.get('isVisible');

      if (name) filter.name = name;
      if (custom) filter.custom = custom;
      if (isVisible !== null) filter.isVisible = isVisible === 'true';

      const result = await searchCategories(filter);
      if (result.error) {
        return NextResponse.json({ error: result.error }, { status: 500 });
      }

      return NextResponse.json(result);
    }

    // Default: fetch visible categories
    const cachedCategories = await CategoryCache.getVisibleCategories();
    if (cachedCategories) {
      return NextResponse.json({ categories: cachedCategories });
    }

    const categories = await getVisibleCategories();
    if (categories.length > 0) {
      await CategoryCache.setVisibleCategories(categories);
    }

    return NextResponse.json({ categories });
  } catch (error) {
    console.error('Error fetching categories:', error);
    return NextResponse.json(
      { error: 'Failed to fetch categories' },
      { status: 500 }
    );
  }
}

// POST /api/categories - Create new category (admin only)
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    // TODO: Add admin check once roles are implemented

    const body = await request.json();
    const categoryData: NewCategory = body;

    const result = await createCategory(categoryData);
    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error('Error creating category:', error);
    return NextResponse.json(
      { error: 'Failed to create category' },
      { status: 500 }
    );
  }
}

// PATCH /api/categories - Reorder categories (admin only)
// Body: { categoryOrders: Array<{ id: string, displayOrder: number }> }
export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    // TODO: Add admin check once roles are implemented

    const body = await request.json();
    const { categoryOrders } = body;

    if (!categoryOrders || !Array.isArray(categoryOrders)) {
      return NextResponse.json(
        { error: 'Invalid categoryOrders' },
        { status: 400 }
      );
    }

    const updatePromises = categoryOrders.map(({ id, displayOrder }) =>
      updateCategory(id, { displayOrder })
    );

    await Promise.all(updatePromises);

    const categories = await getAllCategories();
    return NextResponse.json({ categories });
  } catch (error) {
    console.error('Error reordering categories:', error);
    return NextResponse.json(
      { error: 'Failed to reorder categories' },
      { status: 500 }
    );
  }
}
