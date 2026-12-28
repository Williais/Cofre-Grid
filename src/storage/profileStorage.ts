import { supabase } from '../lib/supabase';
import { UserProfile } from '../types/profile';

interface ProfileRow {
  id: string;
  display_name: string;
  color: string;
}

function mapProfile(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    displayName: row.display_name,
    color: row.color || '#A3E635',
  };
}

export async function getProfiles(): Promise<UserProfile[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, display_name, color')
    .order('created_at', { ascending: true });

  if (error || !data) return [];
  return (data as ProfileRow[]).map(mapProfile);
}

export async function getCurrentProfile(): Promise<UserProfile | null> {
  const { data: authData } = await supabase.auth.getUser();
  const user = authData.user;
  if (!user) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('id, display_name, color')
    .eq('id', user.id)
    .single();

  if (!error && data) {
    return mapProfile(data as ProfileRow);
  }

  const emailPrefix = (user.email ?? 'Usuário').split('@')[0];
  const fallbackName = emailPrefix.charAt(0).toUpperCase() + emailPrefix.slice(1);

  return {
    id: user.id,
    displayName: fallbackName,
    color: '#A3E635',
  };
}

export function resolveContributorName(
  rawName: string | null | undefined,
  profiles: UserProfile[]
): { name: string; color: string } {
  if (!rawName) {
    return { name: 'Outros', color: '#8A8A98' };
  }

  const normalized = rawName.trim().toLowerCase();
  const exact = profiles.find((p) => p.displayName.toLowerCase() === normalized);
  if (exact) {
    return { name: exact.displayName, color: exact.color };
  }

  const partial = profiles.find((p) =>
    p.displayName.toLowerCase().startsWith(normalized)
  );
  if (partial) {
    return { name: partial.displayName, color: partial.color };
  }

  return { name: rawName, color: '#22D3EE' };
}
