import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

export type UserRole = 'platform_admin' | 'affiliate' | 'chapter_leader' | 'member';

export interface UserRoleInfo {
  id: string;
  role: UserRole;
  org_id: string | null;
  chapter_id: string | null;
  created_at: string | null;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  roles: UserRoleInfo[];
  isPlatformAdmin: boolean;
  isAffiliate: boolean;
  refreshRoles: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  roles: [],
  isPlatformAdmin: false,
  isAffiliate: false,
  refreshRoles: async () => {},
  signOut: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [roles, setRoles] = useState<UserRoleInfo[]>([]);

  const fetchRoles = useCallback(async (userId: string) => {
    try {
      const { data } = await supabase
        .from('user_roles')
        .select('id, role, org_id, chapter_id, created_at')
        .eq('user_id', userId);

      if (data) {
        setRoles(data as UserRoleInfo[]);
      }
    } catch {
      // Silently fail - roles will be empty
      setRoles([]);
    }
  }, []);

  const refreshRoles = useCallback(async () => {
    if (user) {
      await fetchRoles(user.id);
    }
  }, [user, fetchRoles]);

  useEffect(() => {
    // Get session on mount
    supabase.auth.getSession().then(({ data: { session } }) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (currentUser) {
        fetchRoles(currentUser.id);
      }
      setLoading(false);
    });

    // Listen for changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (currentUser) {
        fetchRoles(currentUser.id);
      } else {
        setRoles([]);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [fetchRoles]);

  const signOut = async () => {
    await supabase.auth.signOut();
    setRoles([]);
  };

  const isPlatformAdmin = roles.some(r => r.role === 'platform_admin');
  const isAffiliate = roles.some(r => r.role === 'affiliate');

  return (
    <AuthContext.Provider value={{ user, loading, roles, isPlatformAdmin, isAffiliate, refreshRoles, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);