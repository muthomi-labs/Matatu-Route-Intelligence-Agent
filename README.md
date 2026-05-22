# Matatu Route Intelligence Agent

Navigate Nairobi's informal matatu network with crowdsourced routes, dynamic fare calculation, and a Gemini-powered routing agent.

## Tech Stack

- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS
- **Backend**: Next.js API routes
- **Database**: Supabase (PostgreSQL)
- **AI**: Google Gemini 1.5 Pro
- **Maps**: Leaflet + OpenStreetMap
- **SMS**: Africa's Talking
- **Weather**: Open-Meteo
- **Auth**: Supabase Anonymous Auth

## Setup

### 1. Clone and install

```bash
cd matatu-route-intelligence
npm install
```

### 2. Supabase

1. Create a project at [supabase.com](https://supabase.com)
2. Enable **Anonymous sign-ins** under Authentication → Providers
3. Run migrations in order from `supabase/migrations/` in the SQL editor:
   - `001_schema.sql`
   - `002_seed_stages.sql`
   - `003_seed_routes.sql`
   - `004_link_stage_ids.sql`

### 3. Environment variables

Copy `.env.example` to `.env.local` and fill in:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
GEMINI_API_KEY=
AT_API_KEY=
AT_USERNAME=
AT_SHORTCODE=
ADMIN_PASSWORD=
```

- **GEMINI_API_KEY**: Required for NLP parsing and AI routing. Without it, the app uses a deterministic fallback router.
- **Africa's Talking**: Required for SMS webhook replies.
- **ADMIN_PASSWORD**: Protects `/admin` dashboard.

### 4. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 5. Deploy to Vercel

1. Push to GitHub
2. Import project in Vercel
3. Add all environment variables
4. Set SMS webhook URL: `https://your-domain.vercel.app/api/sms/incoming`

## SMS Commands

| Command | Example |
|---------|---------|
| Route query | `ROUTE Kawangware TO Ruai` |
| Report route | `REPORT Route 111 CBD to Ruai fare 90 bob` |
| Fare feedback | `FARE 111 90KES` |

## Project Structure

```
app/
  page.tsx              # Homepage (SSR route results)
  contribute/page.tsx   # Crowdsource reports
  admin/page.tsx        # Admin dashboard
  api/                  # API routes
lib/
  agent.ts              # Gemini routing agent
  fareEngine.ts         # Dynamic fare calculator
  parser.ts             # NLP report parser
  fallbackRouter.ts     # DB-based fallback routing
components/             # UI components
supabase/migrations/    # Database schema + seeds
```

## License

MIT
