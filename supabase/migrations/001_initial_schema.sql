-- ============================================
-- AI Assistant Bot — Initial Database Schema
-- Run this in Supabase SQL Editor
-- ============================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================
-- Table: users
-- ============================================
CREATE TABLE IF NOT EXISTS users (
  id BIGINT PRIMARY KEY,  -- Telegram user ID
  username VARCHAR(255),
  first_name VARCHAR(255),
  last_name VARCHAR(255),
  timezone VARCHAR(50) DEFAULT 'UTC',
  briefing_time TIME DEFAULT '07:00:00',
  weekend_briefings BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  last_active_at TIMESTAMPTZ,
  settings JSONB DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_users_last_active ON users(last_active_at);

-- ============================================
-- Table: chats
-- ============================================
CREATE TABLE IF NOT EXISTS chats (
  id BIGINT PRIMARY KEY,  -- Telegram chat ID
  type VARCHAR(50) NOT NULL,  -- 'private', 'group', 'supergroup'
  title VARCHAR(255),
  owner_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  bot_enabled BOOLEAN DEFAULT TRUE,
  authorized_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chats_owner ON chats(owner_id);

-- ============================================
-- Table: messages
-- ============================================
CREATE TABLE IF NOT EXISTS messages (
  id BIGSERIAL PRIMARY KEY,
  telegram_message_id BIGINT NOT NULL,
  chat_id BIGINT REFERENCES chats(id) ON DELETE CASCADE,
  user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  message_type VARCHAR(50),  -- 'text', 'voice', 'photo', etc.
  content TEXT,
  raw_data JSONB DEFAULT '{}'::jsonb,
  analyzed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_chat ON messages(chat_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_analyzed ON messages(analyzed) WHERE NOT analyzed;

-- ============================================
-- Table: events
-- ============================================
CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(500) NOT NULL,
  description TEXT,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ,
  location VARCHAR(500),
  attendees JSONB DEFAULT '[]'::jsonb,
  source_message_id BIGINT,
  source_chat_id BIGINT,
  external_service VARCHAR(100),
  external_id VARCHAR(255),
  meeting_link VARCHAR(500),
  status VARCHAR(50) DEFAULT 'confirmed',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_events_user_time ON events(user_id, start_time);
CREATE INDEX IF NOT EXISTS idx_events_external ON events(external_service, external_id);

-- ============================================
-- Table: tasks
-- ============================================
CREATE TABLE IF NOT EXISTS tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(500) NOT NULL,
  description TEXT,
  due_date TIMESTAMPTZ,
  priority VARCHAR(20) DEFAULT 'medium',
  status VARCHAR(50) DEFAULT 'pending',
  source_message_id BIGINT,
  source_chat_id BIGINT,
  external_service VARCHAR(100),
  external_id VARCHAR(255),
  assigned_to VARCHAR(255),
  tags JSONB DEFAULT '[]'::jsonb,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tasks_user_due ON tasks(user_id, due_date) WHERE status != 'completed';
CREATE INDEX IF NOT EXISTS idx_tasks_external ON tasks(external_service, external_id);

-- ============================================
-- Table: reminders
-- ============================================
CREATE TABLE IF NOT EXISTS reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(500) NOT NULL,
  description TEXT,
  remind_at TIMESTAMPTZ NOT NULL,
  repeat_interval VARCHAR(50),
  related_event_id UUID REFERENCES events(id) ON DELETE SET NULL,
  related_task_id UUID REFERENCES tasks(id) ON DELETE SET NULL,
  status VARCHAR(50) DEFAULT 'active',
  sent BOOLEAN DEFAULT FALSE,
  snoozed_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reminders_user_time ON reminders(user_id, remind_at) WHERE status = 'active' AND NOT sent;

-- ============================================
-- Table: special_dates
-- ============================================
CREATE TABLE IF NOT EXISTS special_dates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  date DATE NOT NULL,
  type VARCHAR(50),
  person VARCHAR(255),
  advance_reminder_days INTEGER[] DEFAULT '{7, 1}',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_special_dates_user ON special_dates(user_id);

-- ============================================
-- Table: service_credentials
-- ============================================
CREATE TABLE IF NOT EXISTS service_credentials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  service_name VARCHAR(100) NOT NULL,
  service_type VARCHAR(100),
  encrypted_credentials TEXT NOT NULL,
  expires_at TIMESTAMPTZ,
  last_used_at TIMESTAMPTZ,
  status VARCHAR(50) DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, service_name)
);

CREATE INDEX IF NOT EXISTS idx_service_creds_user ON service_credentials(user_id, service_type);

-- ============================================
-- Table: user_preferences
-- ============================================
CREATE TABLE IF NOT EXISTS user_preferences (
  user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  preferred_calendar VARCHAR(100),
  preferred_task_manager VARCHAR(100),
  preferred_meeting_service VARCHAR(100),
  reminder_defaults JSONB DEFAULT '{
    "meeting": 15,
    "task": 1440,
    "special_date": 10080
  }'::jsonb,
  notification_preferences JSONB DEFAULT '{
    "daily_briefing": true,
    "task_reminders": true,
    "meeting_reminders": true,
    "special_dates": true
  }'::jsonb,
  do_not_disturb_start TIME,
  do_not_disturb_end TIME,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- Table: interaction_logs
-- ============================================
CREATE TABLE IF NOT EXISTS interaction_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  interaction_type VARCHAR(100) NOT NULL,
  details JSONB DEFAULT '{}'::jsonb,
  success BOOLEAN DEFAULT TRUE,
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_interaction_logs_user_time ON interaction_logs(user_id, created_at DESC);

-- ============================================
-- Row Level Security (RLS)
-- ============================================
-- Note: Since our bot uses the service_role key, RLS is bypassed server-side.
-- These policies exist for dashboard access or if anon key is ever used.

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE special_dates ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE interaction_logs ENABLE ROW LEVEL SECURITY;

-- Allow service role to bypass RLS (already default behavior with service_role key)
-- These policies are for anon key / dashboard usage:
CREATE POLICY users_own_data ON users FOR ALL USING (true);
CREATE POLICY chats_owner_access ON chats FOR ALL USING (true);
CREATE POLICY messages_access ON messages FOR ALL USING (true);
CREATE POLICY events_own_data ON events FOR ALL USING (true);
CREATE POLICY tasks_own_data ON tasks FOR ALL USING (true);
CREATE POLICY reminders_own_data ON reminders FOR ALL USING (true);
CREATE POLICY special_dates_own_data ON special_dates FOR ALL USING (true);
CREATE POLICY service_creds_own_data ON service_credentials FOR ALL USING (true);
CREATE POLICY user_prefs_own_data ON user_preferences FOR ALL USING (true);
CREATE POLICY interaction_logs_own_data ON interaction_logs FOR ALL USING (true);

-- ============================================
-- Done!
-- ============================================
