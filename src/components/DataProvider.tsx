'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { User } from '@supabase/supabase-js';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { ensureUserSeeded } from '@/lib/seed';
import type {
  Account,
  Category,
  CustomGroup,
  Subcategory,
  Transaction,
} from '@/lib/types';

interface DataContextValue {
  user: User | null;
  configured: boolean;
  loading: boolean;
  accounts: Account[];
  categories: Category[];
  subcategories: Subcategory[];
  transactions: Transaction[];
  customGroups: CustomGroup[];
  accountBalances: Record<string, number>;
  refreshAll: () => Promise<void>;
  signOut: () => Promise<void>;
  geminiKeyOverride: string;
  setGeminiKeyOverride: (key: string) => void;
}

const DataContext = createContext<DataContextValue>({
  user: null,
  configured: true,
  loading: true,
  accounts: [],
  categories: [],
  subcategories: [],
  transactions: [],
  customGroups: [],
  accountBalances: {},
  refreshAll: async () => {},
  signOut: async () => {},
  geminiKeyOverride: '',
  setGeminiKeyOverride: () => {},
});

export function DataProvider({ children }: { children: React.ReactNode }) {
  const configured = isSupabaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [customGroups, setCustomGroups] = useState<CustomGroup[]>([]);
  const [geminiKeyOverride, setGeminiKeyOverrideState] = useState('');

  useEffect(() => {
    const savedKey = localStorage.getItem('balance_gemini_key_override') || '';
    setGeminiKeyOverrideState(savedKey);
  }, []);

  const setGeminiKeyOverride = useCallback((key: string) => {
    const trimmed = key.trim();
    setGeminiKeyOverrideState(trimmed);
    if (trimmed) localStorage.setItem('balance_gemini_key_override', trimmed);
    else localStorage.removeItem('balance_gemini_key_override');
  }, []);

  const loadData = useCallback(async (currentUser: User) => {
    const supabase = createClient();
    await ensureUserSeeded(currentUser.id);

    const [accRes, catRes, subRes, txRes, grpRes] = await Promise.all([
      supabase
        .from('accounts')
        .select('*')
        .eq('user_id', currentUser.id)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true }),
      supabase
        .from('categories')
        .select('*')
        .eq('user_id', currentUser.id)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true }),
      supabase
        .from('subcategories')
        .select('*')
        .eq('user_id', currentUser.id)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true }),
      supabase
        .from('transactions')
        .select('*')
        .eq('user_id', currentUser.id)
        .order('occurred_at', { ascending: false })
        .limit(5000),
      supabase
        .from('custom_groups')
        .select('*')
        .eq('user_id', currentUser.id)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true }),
    ]);

    setAccounts((accRes.data as Account[]) ?? []);
    setCategories((catRes.data as Category[]) ?? []);
    setSubcategories((subRes.data as Subcategory[]) ?? []);
    setTransactions((txRes.data as Transaction[]) ?? []);
    setCustomGroups((grpRes.data as CustomGroup[]) ?? []);
  }, []);

  const refreshAll = useCallback(async () => {
    if (!configured || !user) return;
    await loadData(user);
  }, [configured, loadData, user]);

  useEffect(() => {
    if (!configured) {
      setLoading(false);
      return;
    }

    const supabase = createClient();

    supabase.auth.getUser().then(async ({ data }) => {
      const u = data.user ?? null;
      setUser(u);
      if (u) {
        try {
          await loadData(u);
        } catch (err) {
          console.error('Failed to load user data:', err);
        }
      }
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const u = session?.user ?? null;
      setUser(u);
      if (u) {
        try {
          await loadData(u);
        } catch (err) {
          console.error('Auth change load failed:', err);
        }
      } else {
        setAccounts([]);
        setCategories([]);
        setSubcategories([]);
        setTransactions([]);
        setCustomGroups([]);
      }
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [configured, loadData]);

  const signOut = useCallback(async () => {
    if (!configured) return;
    const supabase = createClient();
    await supabase.auth.signOut();
  }, [configured]);

  const accountBalances = useMemo(() => {
    const map: Record<string, number> = {};
    for (const acc of accounts) {
      map[acc.id] = Number(acc.initial_balance || 0);
    }
    for (const tx of transactions) {
      const amt = Number(tx.amount || 0);
      if (tx.type === 'income') {
        map[tx.account_id] = (map[tx.account_id] ?? 0) + amt;
      } else if (tx.type === 'expense') {
        map[tx.account_id] = (map[tx.account_id] ?? 0) - amt;
      } else if (tx.type === 'transfer') {
        map[tx.account_id] = (map[tx.account_id] ?? 0) - amt;
        if (tx.to_account_id) {
          map[tx.to_account_id] = (map[tx.to_account_id] ?? 0) + amt;
        }
      }
    }
    return map;
  }, [accounts, transactions]);

  return (
    <DataContext.Provider
      value={{
        user,
        configured,
        loading,
        accounts,
        categories,
        subcategories,
        transactions,
        customGroups,
        accountBalances,
        refreshAll,
        signOut,
        geminiKeyOverride,
        setGeminiKeyOverride,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  return useContext(DataContext);
}
