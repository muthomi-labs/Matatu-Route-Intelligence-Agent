-- Stages (named matatu stops)
create table stages (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  aliases text[] default '{}',
  lat float,
  lng float,
  is_major_interchange boolean default false,
  created_at timestamptz default now()
);

-- Routes
create table routes (
  id uuid primary key default gen_random_uuid(),
  route_number text not null,
  name text,
  stage_ids uuid[] not null,
  stage_names text[] not null,
  base_fare_min integer not null,
  base_fare_max integer not null,
  peak_multiplier float default 1.4,
  rain_multiplier float default 1.6,
  operating_start time default '05:30',
  operating_end time default '22:00',
  frequency_peak_mins integer default 10,
  frequency_offpeak_mins integer default 20,
  confidence_score float default 0.5,
  corroboration_count integer default 0,
  last_confirmed_at timestamptz,
  created_at timestamptz default now()
);

-- Crowdsourced reports
create table reports (
  id uuid primary key default gen_random_uuid(),
  contributor_id text not null,
  raw_text text not null,
  channel text not null,
  parsed_origin text,
  parsed_destination text,
  parsed_route_numbers text[],
  parsed_stages text[],
  parsed_fare integer,
  parsed_confidence float,
  status text default 'pending',
  admin_note text,
  created_at timestamptz default now()
);

-- Contributors and trust scores
create table contributors (
  id text primary key,
  channel text default 'web',
  reports_submitted integer default 0,
  reports_verified integer default 0,
  reports_rejected integer default 0,
  trust_score float default 0.5,
  created_at timestamptz default now()
);

-- Route queries log
create table queries (
  id uuid primary key default gen_random_uuid(),
  session_id text,
  origin text not null,
  destination text not null,
  result jsonb,
  fare_shown_min integer,
  fare_shown_max integer,
  weather_was_raining boolean default false,
  was_peak_hour boolean default false,
  feedback_correct boolean,
  feedback_fare_actual integer,
  feedback_given_at timestamptz,
  created_at timestamptz default now()
);

-- Fare feedback (post-trip reports)
create table fare_feedback (
  id uuid primary key default gen_random_uuid(),
  query_id uuid references queries(id),
  route_number text not null,
  origin text not null,
  destination text not null,
  fare_paid integer not null,
  time_of_day time not null,
  was_raining boolean default false,
  was_peak boolean default false,
  contributor_id text,
  created_at timestamptz default now()
);

-- Indexes
create index routes_route_number_idx on routes(route_number);
create index reports_status_idx on reports(status);
create index fare_feedback_route_number_idx on fare_feedback(route_number);
create index fare_feedback_created_at_idx on fare_feedback(created_at);
