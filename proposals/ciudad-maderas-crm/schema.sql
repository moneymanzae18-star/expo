-- Ciudad Maderas CRM starter schema (vendor-neutral SQL-ish draft)

CREATE TABLE departments (
  id UUID PRIMARY KEY,
  key TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL
);

CREATE TABLE roles (
  id UUID PRIMARY KEY,
  key TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  department_id UUID REFERENCES departments(id)
);

CREATE TABLE users (
  id UUID PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  role_id UUID NOT NULL REFERENCES roles(id),
  territory_code TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE leads (
  id UUID PRIMARY KEY,
  full_name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  source TEXT,
  campaign TEXT,
  territory_code TEXT,
  consent_whatsapp BOOLEAN DEFAULT FALSE,
  consent_email BOOLEAN DEFAULT FALSE,
  consent_call BOOLEAN DEFAULT FALSE,
  score NUMERIC(5,2),
  owner_user_id UUID REFERENCES users(id),
  status TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE opportunities (
  id UUID PRIMARY KEY,
  lead_id UUID NOT NULL REFERENCES leads(id),
  advisor_user_id UUID REFERENCES users(id),
  stage TEXT NOT NULL,
  estimated_value NUMERIC(14,2),
  probability NUMERIC(5,2),
  next_action TEXT,
  next_action_due_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE handoff_tasks (
  id UUID PRIMARY KEY,
  opportunity_id UUID REFERENCES opportunities(id),
  from_department_id UUID REFERENCES departments(id),
  to_department_id UUID REFERENCES departments(id),
  title TEXT NOT NULL,
  details TEXT,
  sla_due_at TIMESTAMP,
  status TEXT NOT NULL,
  created_by UUID REFERENCES users(id),
  assignee_user_id UUID REFERENCES users(id),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE contract_cases (
  id UUID PRIMARY KEY,
  opportunity_id UUID NOT NULL REFERENCES opportunities(id),
  legal_owner_user_id UUID REFERENCES users(id),
  post_sale_owner_user_id UUID REFERENCES users(id),
  status TEXT NOT NULL,
  milestone_code TEXT,
  payment_status TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE conversations (
  id UUID PRIMARY KEY,
  channel TEXT NOT NULL,
  external_thread_id TEXT,
  lead_id UUID REFERENCES leads(id),
  opportunity_id UUID REFERENCES opportunities(id),
  assigned_user_id UUID REFERENCES users(id),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE messages (
  id UUID PRIMARY KEY,
  conversation_id UUID NOT NULL REFERENCES conversations(id),
  sender_type TEXT NOT NULL,
  sender_user_id UUID REFERENCES users(id),
  body TEXT NOT NULL,
  sent_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE calls (
  id UUID PRIMARY KEY,
  lead_id UUID REFERENCES leads(id),
  opportunity_id UUID REFERENCES opportunities(id),
  advisor_user_id UUID REFERENCES users(id),
  provider_call_id TEXT,
  started_at TIMESTAMP,
  ended_at TIMESTAMP,
  recording_url TEXT,
  transcript TEXT,
  ai_summary TEXT,
  ai_coaching_score NUMERIC(5,2)
);

CREATE TABLE ai_agent_actions (
  id UUID PRIMARY KEY,
  agent_name TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id UUID,
  action_type TEXT NOT NULL,
  input_payload JSON,
  output_payload JSON,
  requires_human_approval BOOLEAN NOT NULL DEFAULT TRUE,
  approved_by UUID REFERENCES users(id),
  status TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
