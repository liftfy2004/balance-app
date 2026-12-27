import { createClient } from './supabase/client';
import { ALL_DEFAULT_CATEGORIES } from './default-categories';

export async function ensureUserSeeded(userId: string): Promise<boolean> {
  const supabase = createClient();

  const { count: accountCount } = await supabase
    .from('accounts')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId);

  if ((accountCount ?? 0) === 0) {
    await supabase.from('accounts').insert([
      {
        user_id: userId,
        name: 'บัญชีหลัก (ส่วนตัว)',
        type: 'bank',
        initial_balance: 0,
        color: '#10b981',
        icon: '🏦',
        sort_order: 0,
      },
      {
        user_id: userId,
        name: 'เงินสด',
        type: 'cash',
        initial_balance: 0,
        color: '#f59e0b',
        icon: '💵',
        sort_order: 1,
      },
    ]);
  }

  const { count: catCount } = await supabase
    .from('categories')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId);

  if ((catCount ?? 0) === 0) {
    await seedDefaultCategoriesForUser(userId);
    return true;
  }
  return false;
}

export async function seedDefaultCategoriesForUser(userId: string) {
  const supabase = createClient();

  let expOrder = 0;
  let incOrder = 0;

  const categoryRows = ALL_DEFAULT_CATEGORIES.map((c) => ({
    user_id: userId,
    name: c.name,
    type: c.type,
    icon: c.icon,
    color: c.color,
    sort_order: c.type === 'expense' ? expOrder++ : incOrder++,
  }));

  const { data: insertedCats, error } = await supabase
    .from('categories')
    .insert(categoryRows)
    .select('id, name, type');

  if (error || !insertedCats) {
    throw error ?? new Error('Failed to seed categories');
  }

  const subRows: {
    user_id: string;
    category_id: string;
    name: string;
    sort_order: number;
  }[] = [];

  for (const seed of ALL_DEFAULT_CATEGORIES) {
    const match = insertedCats.find(
      (c) => c.name === seed.name && c.type === seed.type
    );
    if (!match) continue;
    seed.subcategories.forEach((subName, idx) => {
      subRows.push({
        user_id: userId,
        category_id: match.id,
        name: subName,
        sort_order: idx,
      });
    });
  }

  if (subRows.length > 0) {
    await supabase.from('subcategories').insert(subRows);
  }
}
