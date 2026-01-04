# 🎯 破冰108招 - AI驅動的多人桌遊PWA

> 笑著破冰、玩著認識、輕鬆連結

一款結合AI自動生成卡牌、線下社交互動與情緒探索的多人桌遊應用。支援2-10名玩家同時遊戲，提供四種不同的互動模式。

## ✨ 特色功能

- 🤖 **AI智能生成** - 根據玩家個性關鍵詞動態生成108張專屬卡牌
- 📱 **PWA應用** - 支援離線使用，完美適配手機尺寸（最小支援iPhone SE）
- 👥 **多人社交** - 支援2-10人同時遊戲，分享連結即可快速加入
- 🎯 **實體互動** - 線下面對面遊戲，促進真實社交連結
- 🔒 **安全可靠** - 完善的權限管理和隱私保護
- 🆓 **完全免費** - 所有功能完全免費使用

## 🎮 遊戲模式

| 模式 | 圖示 | 說明 | 適用人數 |
|------|------|------|----------|
| 朋友模式 | 😄 | 搞笑合作破冰，適合聚會 | 2-10人 |
| 情侶模式 | ❤️ | 深化情感，測試默契 | 2人專用 |
| 曖昧模式 | 💕 | 安全升溫，循序漸進 | 2-4人 |
| 成人模式 | 🔥 | 18+限定，探索私密 | 2-6人 |

## 🛠️ 技術架構

### 前端
- **Framework**: Next.js 14 (App Router)
- **UI**: Tailwind CSS + 響應式設計
- **PWA**: next-pwa
- **TypeScript**: 完整類型支援
- **動畫**: Framer Motion (可選)

### 後端 & 資料庫
- **資料庫**: Supabase (PostgreSQL)
- **認證**: Supabase Auth + JWT
- **即時功能**: Supabase Realtime
- **檔案儲存**: Supabase Storage

### AI & API
- **AI生成**: OpenAI API
- **Email**: Nodemailer

### 部署
- **前端部署**: Vercel (免費方案)
- **資料庫**: Supabase (免費方案)
- **CDN**: Vercel Edge Network

## � 快速部署（5分鐘）

### 線上部署
完全免費，無需信用卡：

1. **部署到 Vercel**: [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/你的用戶名/icebreaker-108)
2. **設定 Supabase**: 參考 [QUICK_DEPLOY.md](./QUICK_DEPLOY.md)
3. **完成！** 🎉

> 📖 詳細步驟請參考 [快速部署指南](./QUICK_DEPLOY.md)

---

## 📋 本地開發

### 1. 克隆專案
```bash
git clone https://github.com/yourusername/icebreaker-108.git
cd icebreaker-108
```

### 2. 安裝依賴
```bash
npm install
```

### 3. 環境配置

複製環境變數範例：
```bash
cp .env.example .env.local
```

編輯 `.env.local` 並填入以下配置：

#### Supabase 配置
1. 前往 [Supabase](https://supabase.com) 建立免費專案
2. 在專案設定中取得：
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`

#### OpenAI 配置 (可選)
1. 前往 [OpenAI](https://platform.openai.com) 取得 API Key
2. 設定 `OPENAI_API_KEY`

### 4. 資料庫設定

在 Supabase 中執行以下 SQL 建立資料表：

```sql
-- 使用者表
CREATE TABLE users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  username VARCHAR(20) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  is_verified BOOLEAN DEFAULT FALSE,
  verification_code VARCHAR(4),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 遊戲房間表
CREATE TABLE rooms (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  mode VARCHAR(20) NOT NULL,
  host_id UUID REFERENCES users(id),
  max_players INTEGER DEFAULT 6,
  status VARCHAR(20) DEFAULT 'waiting',
  share_token VARCHAR(100) UNIQUE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 玩家表
CREATE TABLE players (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  room_id VARCHAR(50) REFERENCES rooms(id),
  user_id UUID REFERENCES users(id),
  name VARCHAR(50) NOT NULL,
  keywords TEXT[],
  is_ready BOOLEAN DEFAULT FALSE,
  score INTEGER DEFAULT 0,
  joined_at TIMESTAMP DEFAULT NOW()
);

-- 卡牌表
CREATE TABLE cards (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  room_id VARCHAR(50) REFERENCES rooms(id),
  type VARCHAR(20) NOT NULL, -- 'action', 'invite', 'narrative', 'penalty'
  content TEXT NOT NULL,
  level INTEGER DEFAULT 1,
  created_at TIMESTAMP DEFAULT NOW()
);
```

### 5. 啟動開發服務器
```bash
npm run dev
```

開啟 [http://localhost:3000](http://localhost:3000) 查看應用。

## 🚀 部署到 Vercel

### 1. 推送到 GitHub
```bash
git add .
git commit -m "Initial commit"
git push origin main
```

### 2. 連接 Vercel
1. 前往 [Vercel](https://vercel.com)
2. 匯入 GitHub 儲存庫
3. 設定環境變數（從 `.env.local` 複製）

### 3. 部署
Vercel 會自動部署，幾分鐘後即可使用。

## 📱 PWA 安裝

在支援的瀏覽器中：
1. 開啟網站
2. 點擊「安裝到桌面」提示
3. 或在選單中選擇「加入主螢幕」

## 🎯 遊戲規則

### 基本流程
1. **建立房間** - 房主選擇遊戲模式並設定房間
2. **邀請玩家** - 分享連結讓朋友加入
3. **輸入關鍵詞** - 每位玩家輸入3個個性關鍵詞
4. **AI生成卡牌** - 根據所有玩家關鍵詞生成108張卡牌
5. **開始遊戲** - 現場面對面進行互動

### 卡牌類型
- **動作卡 (35%)** - 搞笑或爆笑行為，現場完成
- **邀請動作卡 (25%)** - 指定他人完成任務
- **敘事卡 (40%)** - 分享經歷或感受，口頭說出

### 計分規則
- 👍 完成任務 +1分
- 👎 未完成任務 -1分
- 合作任務失敗全員 -1分
- 遊戲結束分數最低者執行懲罰卡

## 🤝 貢獻

歡迎提交 Issue 和 Pull Request！

### 開發流程
1. Fork 專案
2. 建立功能分支 (`git checkout -b feature/amazing-feature`)
3. 提交更改 (`git commit -m 'Add some amazing feature'`)
4. 推送到分支 (`git push origin feature/amazing-feature`)
5. 開啟 Pull Request

## 📄 授權

MIT License - 詳見 [LICENSE](LICENSE) 文件

## 🙏 致謝

- [Next.js](https://nextjs.org/) - React 框架
- [Tailwind CSS](https://tailwindcss.com/) - CSS 框架
- [Supabase](https://supabase.com/) - 後端服務
- [Vercel](https://vercel.com/) - 部署平台
- [OpenAI](https://openai.com/) - AI 服務

---

**破冰108招** - 讓社交更有趣 🎯
