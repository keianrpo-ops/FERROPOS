import { createBrowserClient } from '@supabase/ssr'

export const createClient = () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  
  if (!url || !key) {
    console.warn('Supabase credentials missing during build');
    // Return a dummy client or handle as needed during build
    return {} as any;
  }
  
  return createBrowserClient(url, key);
}
