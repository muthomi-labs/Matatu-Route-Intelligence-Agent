import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key'
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder-service-key'

export function createBrowserClient() {
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  })
}

export function createServerClient() {
  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  })
}

export type Stage = {
  id: string
  name: string
  aliases: string[]
  lat: number | null
  lng: number | null
  is_major_interchange: boolean
}

export type Route = {
  id: string
  route_number: string
  name: string | null
  stage_ids: string[]
  stage_names: string[]
  base_fare_min: number
  base_fare_max: number
  peak_multiplier: number
  rain_multiplier: number
  operating_start: string
  operating_end: string
  frequency_peak_mins: number
  frequency_offpeak_mins: number
  confidence_score: number
  corroboration_count: number
  last_confirmed_at: string | null
}

export type Report = {
  id: string
  contributor_id: string
  raw_text: string
  channel: string
  parsed_origin: string | null
  parsed_destination: string | null
  parsed_route_numbers: string[] | null
  parsed_stages: string[] | null
  parsed_fare: number | null
  parsed_confidence: number | null
  status: string
  admin_note: string | null
  created_at: string
}
