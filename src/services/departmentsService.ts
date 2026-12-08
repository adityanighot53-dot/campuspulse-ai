import type { Department } from '@/types';
import { supabase } from './supabaseClient';

export const departmentsService = {
  async listDepartments(): Promise<Department[]> {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('departments')
      .select('*')
      .eq('is_active', true)
      .order('name', { ascending: true });

    if (error) throw error;
    return (data ?? []) as Department[];
  },
};
