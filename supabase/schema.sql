-- ========================================
-- 1️⃣ Rooms Table
-- ========================================
CREATE TABLE rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  host_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  mode text NOT NULL,           -- 'friend', 'couple', 'flirt', 'adult'
  status text NOT NULL DEFAULT 'waiting', -- 'waiting', 'in_game', 'ended'
  max_players int NOT NULL DEFAULT 8,
  share_token text NOT NULL UNIQUE,       -- 房間分享碼
  game_data jsonb                       -- 遊戲進行中資料（牌組、回合、當前玩家）
);

-- ========================================
-- 2️⃣ Players Table
-- ========================================
CREATE TABLE players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid REFERENCES rooms(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  is_host boolean NOT NULL DEFAULT false,
  is_ready boolean NOT NULL DEFAULT false,
  keywords text[],       -- 玩家提交的3個關鍵字
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ========================================
-- 3️⃣ Punishment Cards Table (Optional)
-- ========================================
CREATE TABLE punishment_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mode text NOT NULL,       -- 'friend', 'couple', 'flirt', 'adult'
  content text NOT NULL,
  is_adult_only boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ========================================
-- 4️⃣ 索引
-- ========================================
CREATE INDEX idx_players_room_id ON players(room_id);
CREATE INDEX idx_rooms_status ON rooms(status);
CREATE INDEX idx_rooms_share_token ON rooms(share_token);

-- ========================================
-- 5️⃣ Realtime 設定
-- ========================================
-- Full replication needed for JSONB updates
ALTER TABLE rooms REPLICA IDENTITY FULL;
ALTER TABLE players REPLICA IDENTITY FULL;

CREATE PUBLICATION supabase_realtime_rooms FOR TABLE rooms;
CREATE PUBLICATION supabase_realtime_players FOR TABLE players;

-- ========================================
-- 6️⃣ RLS Policies
-- ========================================

-- Rooms
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;

-- 所有人可讀房間（方便 join/[shareToken]）
CREATE POLICY "Public read rooms" ON rooms
  FOR SELECT USING (true);

-- 已登入用戶可創建房間
CREATE POLICY "Authenticated create rooms" ON rooms
  FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- 房主可更新房間（如 status/game_data）
CREATE POLICY "Host update rooms" ON rooms
  FOR UPDATE
  USING (auth.uid() = host_id)
  WITH CHECK (auth.uid() = host_id);

-- 房主可刪除房間
CREATE POLICY "Host delete rooms" ON rooms
  FOR DELETE
  USING (auth.uid() = host_id);

-- Players
ALTER TABLE players ENABLE ROW LEVEL SECURITY;

-- 玩家本人可更新自己資料（is_ready, keywords）
CREATE POLICY "Player can update self" ON players
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 玩家本人可讀自己資料
CREATE POLICY "Player can read self" ON players
  FOR SELECT
  USING (auth.uid() = user_id);

-- 房間所有人可讀房間內玩家（方便房主看所有玩家狀態）
CREATE POLICY "Host can read all players" ON players
  FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM rooms WHERE rooms.id = players.room_id AND rooms.host_id = auth.uid()
  ));

-- 允許讀取等待中的房間的玩家（方便加入頁面查看）
-- CREATE POLICY "Allow read players in waiting rooms" ON players
--   FOR SELECT
--   USING (EXISTS (
--     SELECT 1 FROM rooms WHERE rooms.id = players.room_id AND rooms.status = 'waiting'
--   ));

-- 允許房間內的玩家讀取該房間內的所有其他玩家
CREATE POLICY "Allow players in room to read all other players in that room" ON players
  FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM players AS p_self WHERE p_self.room_id = players.room_id AND p_self.user_id = auth.uid()
  ));

-- ========================================
-- 7️⃣ RPC Functions

-- 加入房間
CREATE OR REPLACE FUNCTION add_player_to_room(
  p_share_token text,
  p_player_name text,
  p_player_keywords text[]
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  target_room rooms;
  new_player_id uuid := gen_random_uuid();
  updated_player json;
BEGIN
  SELECT * INTO target_room FROM rooms WHERE share_token = p_share_token;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Room not found';
  END IF;

  IF target_room.status <> 'waiting' THEN
    RAISE EXCEPTION 'Game already started';
  END IF;

  IF (SELECT COUNT(*) FROM players WHERE room_id = target_room.id) >= target_room.max_players THEN
    RAISE EXCEPTION 'Room full';
  END IF;

  -- 將 user_id 設為 NULL，因為此 RPC 主要用於未登入用戶加入
  -- 但如果未來需要，可以新增驗證 auth.uid() 的邏輯
  INSERT INTO players(room_id, user_id, name, keywords, is_ready)
  VALUES (target_room.id, NULL, p_player_name, p_player_keywords, true)
  RETURNING row_to_json(players.*) INTO updated_player;

  RETURN json_build_object('new_player', updated_player, 'new_player_id', new_player_id);
END;
$$;

-- 新增主持人玩家到房間
CREATE OR REPLACE FUNCTION add_host_player_to_room(
  p_room_id uuid,
  p_user_id uuid, -- 可以是 auth.uid() 或是測試用戶 ID
  p_player_name text,
  p_keywords text[]
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER -- 以繞過 RLS 的方式執行，因為玩家插入可能需要特權
AS $$
DECLARE
  target_room rooms;
  new_player_id uuid := gen_random_uuid();
  updated_player json;
BEGIN
  SELECT * INTO target_room FROM rooms WHERE id = p_room_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Room not found';
  END IF;

  -- 驗證 p_user_id 是否為房間的 host_id
  IF p_user_id IS NOT NULL AND target_room.host_id <> p_user_id THEN
    RAISE EXCEPTION 'Provided user_id is not the host of this room';
  END IF;

  -- 檢查是否已有該 host_id 的玩家在房間內
  IF EXISTS (SELECT 1 FROM players WHERE room_id = p_room_id AND user_id = p_user_id AND is_host = true) THEN
    RAISE EXCEPTION 'Host player already exists in this room';
  END IF;

  -- 插入主持人玩家
  INSERT INTO players(id, room_id, user_id, name, is_host, is_ready, keywords)
  VALUES (new_player_id, p_room_id, p_user_id, p_player_name, true, true, p_keywords)
  RETURNING row_to_json(players.*) INTO updated_player;

  RETURN json_build_object('new_player', updated_player);
END;
$$;

-- 切換玩家 ready 狀態
CREATE OR REPLACE FUNCTION toggle_player_ready(p_player_id UUID, p_is_ready BOOLEAN)
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE players
  SET is_ready = p_is_ready
  WHERE id = p_player_id;
END;
$$;

-- 房主開始遊戲
CREATE OR REPLACE FUNCTION start_game(p_room_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  caller uuid := auth.uid();
  r rooms;
BEGIN
  SELECT * INTO r FROM rooms WHERE id = p_room_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Room not found';
  END IF;

  IF r.host_id <> caller THEN
    RAISE EXCEPTION 'Only host can start game';
  END IF;

  IF r.status <> 'waiting' THEN
    RAISE EXCEPTION 'Game already started';
  END IF;

  UPDATE rooms
  SET status = 'in_game',
      game_data = jsonb_build_object(
        'cards', '[]'::jsonb,
        'turn_order', (SELECT jsonb_agg(id) FROM players WHERE room_id = p_room_id),
        'current_turn_player_id', (SELECT id FROM players WHERE room_id = p_room_id ORDER BY created_at LIMIT 1)
      )
  WHERE id = p_room_id;
END;
$$;
