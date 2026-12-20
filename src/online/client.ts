import type { SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
export const onlineEnabled = Boolean(url && key)
let client: SupabaseClient | undefined

export async function getClient() {
  if (!url || !key) throw new Error('Chưa cấu hình Supabase.')
  const { createClient } = await import('@supabase/supabase-js')
  return client ??= createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}

export function getClientId() {
  const storageKey = 'monopoly_client_id_v1'
  const previous = localStorage.getItem(storageKey)
  if (previous) return previous
  const id = Array.from(crypto.getRandomValues(new Uint8Array(16)),
    byte => byte.toString(16).padStart(2, '0')).join('')
  localStorage.setItem(storageKey, id)
  return id
}
