import { getSupabaseClient } from '@/services/supabase';
import type { PublicInvoiceData } from '@/types/models';

export async function fetchPublicInvoiceByToken(
  token: string
): Promise<{ data: PublicInvoiceData | null; error: string | null }> {
  const client = getSupabaseClient();
  if (!client) {
    return { data: null, error: 'Chưa cấu hình kết nối Supabase.' };
  }
  const { data, error } = await client.rpc('get_public_invoice', {
    p_token: token,
  });
  if (error) {
    return { data: null, error: error.message };
  }
  if (!data) {
    return { data: null, error: 'Không tìm thấy hoá đơn hoặc liên kết đã hết hạn.' };
  }
  return { data: data as PublicInvoiceData, error: null };
}

export function buildPublicInvoiceShareUrl(publicToken?: string): string | null {
  if (!publicToken) return null;
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}/p/${publicToken}`;
  }
  const baseUrl = process.env.EXPO_PUBLIC_APP_URL ?? '';
  if (baseUrl.trim()) {
    return `${baseUrl.replace(/\/+$/, '')}/p/${publicToken}`;
  }
  return `/p/${publicToken}`;
}
