# 🤖 AI Assistant Telegram Bot

An intelligent personal productivity assistant that operates within Telegram, powered by OpenAI and Supabase.

## Features

- **Conversational Intelligence** — Automatically extracts tasks, events, and deadlines from conversations
- **Daily Morning Briefing** — Automatic daily summary of your schedule, tasks, and reminders
- **Voice Message Processing** — Transcribes and processes voice commands
- **Task & Schedule Management** — Create, track, and complete tasks with natural language
- **Smart Reminders** — Event-based reminders with snooze/dismiss functionality
- **Special Dates** — Track birthdays, anniversaries, and holidays
- **Service Integrations** — Connect with Google Calendar, Notion, Gmail, and more (via OpenClaw)
- **Privacy First** — GDPR-compliant with export and delete functionality

## Tech Stack

- **Runtime**: Node.js 20+ / TypeScript
- **Bot Framework**: Telegraf
- **AI**: OpenAI GPT-4o-mini + Whisper
- **Database**: Supabase (PostgreSQL)
- **Deployment**: Railway
- **Dashboard**: Vercel (Next.js) — coming soon

## Quick Start

### Prerequisites

- Node.js 20+
- A Telegram Bot Token (from [@BotFather](https://t.me/BotFather))
- A Supabase project
- An OpenAI API key

### 1. Clone and Install

```bash
git clone <your-repo>
cd AI-Assistant
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` with your keys:

```env
TELEGRAM_BOT_TOKEN=your_bot_token
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_key
OPENAI_API_KEY=your_openai_key
ENCRYPTION_KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
```

### 3. Set Up Database

Copy the contents of `supabase/migrations/001_initial_schema.sql` and run it in your Supabase SQL Editor.

### 4. Run Locally

```bash
npm run dev
```

The bot will start in polling mode. Send `/start` to your bot in Telegram!

### 5. Deploy to Railway

1. Push to GitHub
2. Connect repo to Railway
3. Set environment variables in Railway dashboard
4. Set `TELEGRAM_MODE=webhook` and `WEBHOOK_DOMAIN=https://your-app.railway.app`

## Commands

| Command | Description |
|---------|-------------|
| `/start` | Initialize bot and onboarding |
| `/help` | Show all commands |
| `/settings` | Timezone, briefing time, notifications |
| `/tasks` | List active tasks |
| `/addtask <desc>` | Add a new task |
| `/done <id>` | Mark task complete |
| `/schedule` | View upcoming events |
| `/remind <what> <when>` | Create a reminder |
| `/adddate <occasion> <date>` | Add special date |
| `/dates` | List special dates |
| `/briefing` | Get daily briefing now |
| `/connect` | Browse integrations |
| `/integrations` | Manage connected services |
| `/revoke` | Remove bot from chat |
| `/export` | Export all your data |
| `/deletedata` | Delete all data |
| `/privacy` | View privacy policy |

## Project Structure

```
src/
├── index.ts              # Entry point
├── bot/
│   ├── index.ts          # Bot setup
│   ├── commands/         # Command handlers
│   ├── handlers/         # Message, voice, callback handlers
│   └── middleware/        # Auth middleware
├── services/
│   ├── ai.ts             # OpenAI integration
│   ├── analysis.ts       # Message analysis pipeline
│   ├── briefing.ts       # Daily briefing service
│   ├── reminder.ts       # Reminder engine
│   └── integration.ts    # Service registry
├── database/             # Supabase CRUD modules
├── cron/                 # Scheduled jobs
├── utils/                # Logger, encryption, timezone, formatting
└── types/                # TypeScript definitions
```

## License

MIT
