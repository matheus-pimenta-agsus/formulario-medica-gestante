import { createClient } from '@supabase/supabase-js'

// Substitua os textos abaixo pelas chaves do seu Supabase:
const supabaseUrl = 'https://fxbsapywcyxcnkfmuoqq.supabase.co'
const supabaseAnonKey = 'sb_publishable_B3KDCf01YXOfgMFTLWfXkg_QpCKg_PP'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)