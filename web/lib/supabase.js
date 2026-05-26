import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.warn('[Supabase] Missing SUPABASE_URL or SUPABASE_ANON_KEY. Running in offline mode.');
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseKey || 'placeholder-key'
);

// ===== 数据库初始化SQL (在Supabase SQL Editor中执行) =====
export const INIT_SQL = `
-- 用户表
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  chrome_id VARCHAR(255) UNIQUE NOT NULL,
  is_paid BOOLEAN DEFAULT false,
  paid_type VARCHAR(20), -- 'single' or 'monthly'
  paid_until TIMESTAMPTZ,
  daily_count INTEGER DEFAULT 0,
  daily_date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 订单表
CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  amount DECIMAL(10,2) NOT NULL,
  type VARCHAR(20) NOT NULL, -- 'single' or 'monthly'
  status VARCHAR(20) DEFAULT 'pending', -- 'pending', 'paid', 'cancelled'
  xunhu_order_id VARCHAR(255),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 查询记录表
CREATE TABLE IF NOT EXISTS queries (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  platform VARCHAR(50),
  url TEXT,
  data JSONB,
  analysis TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 竞品数据表
CREATE TABLE IF NOT EXISTS competitors (
  id SERIAL PRIMARY KEY,
  platform VARCHAR(50) NOT NULL,
  username VARCHAR(255) NOT NULL,
  followers INTEGER DEFAULT 0,
  category VARCHAR(100),
  avg_engagement DECIMAL(5,2),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 索引
CREATE INDEX IF NOT EXISTS idx_users_chrome_id ON users(chrome_id);
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_queries_user_id ON queries(user_id);
CREATE INDEX IF NOT EXISTS idx_competitors_platform ON competitors(platform);
`;
