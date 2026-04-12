# SQLite数据库设计方案

## 一、SQLite替代MongoDB的技术调整

### 1.1 技术栈变更
```
原方案：MongoDB + Mongoose ODM
新方案：SQLite + better-sqlite3/knex.js + 关系型数据建模
```

### 1.2 优势与限制
**优势**：
- 零配置，单文件部署
- 适合中小型数据量
- 开发测试简便
- 成本低，无需额外服务

**限制**：
- 并发写入性能有限（写入锁）
- 不适合TB级大数据
- 缺乏内置集群支持
- 需要关系型数据建模思维转换

## 二、数据库表结构设计

### 2.1 核心表结构

```sql
-- 用户表
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    wechat_openid TEXT UNIQUE NOT NULL,
    nickname TEXT,
    avatar TEXT,
    gender TEXT CHECK(gender IN ('male', 'female', 'other')),
    age INTEGER,
    city TEXT,
    job TEXT,
    education TEXT,
    height REAL,
    weight REAL,
    description TEXT,
    preferences_json TEXT, -- JSON字符串存储复杂对象
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 用户照片表（一对多关系）
CREATE TABLE user_photos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    photo_url TEXT NOT NULL,
    is_avatar BOOLEAN DEFAULT 0,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 标签类别表
CREATE TABLE tag_categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    description TEXT,
    weight REAL DEFAULT 1.0
);

-- 预定义标签表
CREATE TABLE predefined_tags (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    compatibility_matrix TEXT, -- JSON存储兼容性矩阵
    FOREIGN KEY (category_id) REFERENCES tag_categories(id)
);

-- 用户标签关联表（多对多关系）
CREATE TABLE user_tags (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    tag_id INTEGER NOT NULL,
    source TEXT CHECK(source IN ('ai', 'manual')) DEFAULT 'ai',
    confidence REAL DEFAULT 1.0, -- AI生成的可信度
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, tag_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (tag_id) REFERENCES predefined_tags(id)
);

-- AI生成的详细标签数据
CREATE TABLE ai_generated_tags (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    category TEXT NOT NULL, -- 'personality', 'interests', 'values', 'lifestyle'
    tag_data TEXT NOT NULL, -- JSON格式的详细标签数据
    generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    model_version TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 匹配记录表
CREATE TABLE matches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user1_id INTEGER NOT NULL,
    user2_id INTEGER NOT NULL,
    match_score REAL NOT NULL,
    match_reasons TEXT, -- JSON数组存储匹配理由
    status TEXT CHECK(status IN ('pending', 'accepted', 'rejected', 'matched')) DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user1_id, user2_id),
    FOREIGN KEY (user1_id) REFERENCES users(id),
    FOREIGN KEY (user2_id) REFERENCES users(id),
    CHECK(user1_id < user2_id) -- 确保唯一性
);

-- 用户交互记录表
CREATE TABLE interactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    from_user_id INTEGER NOT NULL,
    to_user_id INTEGER NOT NULL,
    action TEXT CHECK(action IN ('view', 'like', 'super_like', 'skip', 'message')) NOT NULL,
    content TEXT, -- 消息内容（如果是message动作）
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (from_user_id) REFERENCES users(id),
    FOREIGN KEY (to_user_id) REFERENCES users(id)
);

-- 聊天消息表
CREATE TABLE chat_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender_id INTEGER NOT NULL,
    receiver_id INTEGER NOT NULL,
    message_type TEXT CHECK(message_type IN ('text', 'image', 'voice')) DEFAULT 'text',
    content TEXT NOT NULL,
    is_read BOOLEAN DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sender_id) REFERENCES users(id),
    FOREIGN KEY (receiver_id) REFERENCES users(id)
);

-- RAG知识库表
CREATE TABLE rag_knowledge (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    category TEXT, -- 'personality', 'psychology', 'case_study'
    embedding BLOB, -- 向量嵌入存储（可选用）
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 推荐缓存表
CREATE TABLE recommendation_cache (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    recommended_user_id INTEGER NOT NULL,
    score REAL NOT NULL,
    reasons TEXT,
    generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (recommended_user_id) REFERENCES users(id),
    UNIQUE(user_id, recommended_user_id)
);
```

### 2.2 索引设计
```sql
-- 用户表索引
CREATE INDEX idx_users_openid ON users(wechat_openid);
CREATE INDEX idx_users_city_age ON users(city, age);
CREATE INDEX idx_users_gender_age ON users(gender, age);

-- 标签相关索引
CREATE INDEX idx_user_tags_user ON user_tags(user_id);
CREATE INDEX idx_user_tags_tag ON user_tags(tag_id);

-- 匹配和交互索引
CREATE INDEX idx_matches_user1 ON matches(user1_id);
CREATE INDEX idx_matches_user2 ON matches(user2_id);
CREATE INDEX idx_matches_status ON matches(status);
CREATE INDEX idx_interactions_from ON interactions(from_user_id);
CREATE INDEX idx_interactions_to ON interactions(to_user_id);

-- 聊天索引
CREATE INDEX idx_chat_sender ON chat_messages(sender_id);
CREATE INDEX idx_chat_receiver ON chat_messages(receiver_id);
CREATE INDEX idx_chat_conversation ON chat_messages(sender_id, receiver_id, created_at);

-- 推荐缓存索引
CREATE INDEX idx_recommendation_user ON recommendation_cache(user_id);
CREATE INDEX idx_recommendation_expires ON recommendation_cache(expires_at);
```

## 三、Node.js后端代码修改

### 3.1 数据库配置和连接

```javascript
// config/database.js - SQLite配置
const Database = require('better-sqlite3');

class SQLiteDatabase {
  constructor() {
    this.db = null;
  }
  
  connect(dbPath = './data/ai_dating.db') {
    this.db = new Database(dbPath, {
      verbose: console.log, // 开发时启用SQL日志
      fileMustExist: false // 如果文件不存在则创建
    });
    
    // 启用外键约束
    this.db.pragma('foreign_keys = ON');
    
    // 启用WAL模式提高并发性能
    this.db.pragma('journal_mode = WAL');
    
    // 设置超时
    this.db.pragma('busy_timeout = 5000');
    
    console.log(`Connected to SQLite database: ${dbPath}`);
    return this.db;
  }
  
  // 初始化数据库表
  initialize() {
    const initSQL = `
      ${require('./schema.sql')}
    `;
    
    // 执行事务
    const transaction = this.db.transaction(() => {
      this.db.exec(initSQL);
    });
    
    try {
      transaction();
      console.log('Database initialized successfully');
    } catch (error) {
      console.error('Database initialization failed:', error);
      throw error;
    }
  }
  
  // 获取数据库实例
  getDB() {
    if (!this.db) {
      throw new Error('Database not connected');
    }
    return this.db;
  }
  
  // 关闭连接
  close() {
    if (this.db) {
      this.db.close();
      console.log('Database connection closed');
    }
  }
}

module.exports = new SQLiteDatabase();
```

### 3.2 数据模型定义（使用类而不是Mongoose Schema）

```javascript
// models/User.js - SQLite版本
class User {
  constructor(db) {
    this.db = db;
  }
  
  // 创建用户
  create(userData) {
    const stmt = this.db.prepare(`
      INSERT INTO users (
        wechat_openid, nickname, avatar, gender, age, city, job, 
        education, height, weight, description, preferences_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const info = stmt.run(
      userData.wechat_openid,
      userData.nickname,
      userData.avatar,
      userData.gender,
      userData.age,
      userData.city,
      userData.job,
      userData.education,
      userData.height,
      userData.weight,
      userData.description,
      JSON.stringify(userData.preferences || {})
    );
    
    return this.findById(info.lastInsertRowid);
  }
  
  // 查找用户
  findById(id) {
    const stmt = this.db.prepare('SELECT * FROM users WHERE id = ?');
    return stmt.get(id);
  }
  
  findByOpenId(openid) {
    const stmt = this.db.prepare('SELECT * FROM users WHERE wechat_openid = ?');
    return stmt.get(openid);
  }
  
  // 更新用户
  update(id, updateData) {
    const fields = [];
    const values = [];
    
    // 动态构建更新语句
    Object.keys(updateData).forEach(key => {
      if (key === 'preferences') {
        fields.push('preferences_json = ?');
        values.push(JSON.stringify(updateData[key]));
      } else if (key !== 'id') {
        fields.push(`${key} = ?`);
        values.push(updateData[key]);
      }
    });
    
    if (fields.length === 0) return this.findById(id);
    
    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);
    
    const sql = `UPDATE users SET ${fields.join(', ')} WHERE id = ?`;
    const stmt = this.db.prepare(sql);
    stmt.run(...values);
    
    return this.findById(id);
  }
  
  // 获取用户完整信息（包含标签）
  getUserWithTags(userId) {
    const user = this.findById(userId);
    if (!user) return null;
    
    // 解析JSON字段
    if (user.preferences_json) {
      user.preferences = JSON.parse(user.preferences_json);
      delete user.preferences_json;
    }
    
    // 获取用户标签
    const tagStmt = this.db.prepare(`
      SELECT pt.*, ut.confidence, ut.source
      FROM user_tags ut
      JOIN predefined_tags pt ON ut.tag_id = pt.id
      WHERE ut.user_id = ?
      ORDER BY pt.category_id, pt.name
    `);
    
    user.tags = tagStmt.all(userId);
    
    // 获取AI生成的详细标签
    const aiTagStmt = this.db.prepare(`
      SELECT category, tag_data 
      FROM ai_generated_tags 
      WHERE user_id = ?
      ORDER BY generated_at DESC
      LIMIT 1
    `);
    
    const aiTags = aiTagStmt.get(userId);
    if (aiTags) {
      user.ai_tags = JSON.parse(aiTags.tag_data);
    }
    
    return user;
  }
}

module.exports = User;
```

### 3.3 标签模型

```javascript
// models/Tag.js
class Tag {
  constructor(db) {
    this.db = db;
  }
  
  // 为用户添加标签
  addUserTag(userId, tagId, source = 'ai', confidence = 1.0) {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO user_tags (user_id, tag_id, source, confidence)
      VALUES (?, ?, ?, ?)
    `);
    
    return stmt.run(userId, tagId, source, confidence);
  }
  
  // 批量添加用户标签
  addUserTagsBatch(userId, tags) {
    const insertStmt = this.db.prepare(`
      INSERT OR REPLACE INTO user_tags (user_id, tag_id, source, confidence)
      VALUES (?, ?, ?, ?)
    `);
    
    const transaction = this.db.transaction((tags) => {
      for (const tag of tags) {
        insertStmt.run(userId, tag.tag_id, tag.source || 'ai', tag.confidence || 1.0);
      }
    });
    
    return transaction(tags);
  }
  
  // 保存AI生成的详细标签
  saveAIGeneratedTags(userId, tagsData, modelVersion = '1.0') {
    const stmt = this.db.prepare(`
      INSERT INTO ai_generated_tags (user_id, category, tag_data, model_version)
      VALUES (?, ?, ?, ?)
    `);
    
    // 按类别保存
    const transaction = this.db.transaction(() => {
      for (const [category, data] of Object.entries(tagsData)) {
        stmt.run(userId, category, JSON.stringify(data), modelVersion);
      }
    });
    
    return transaction();
  }
  
  // 获取用户的所有标签
  getUserTags(userId) {
    const stmt = this.db.prepare(`
      SELECT 
        pt.id, pt.name, pt.description, 
        tc.name as category,
        ut.confidence, ut.source,
        ut.created_at
      FROM user_tags ut
      JOIN predefined_tags pt ON ut.tag_id = pt.id
      JOIN tag_categories tc ON pt.category_id = tc.id
      WHERE ut.user_id = ?
      ORDER BY tc.id, pt.name
    `);
    
    return stmt.all(userId);
  }
  
  // 根据标签匹配用户
  findUsersByTags(tagIds, limit = 100) {
    const placeholders = tagIds.map(() => '?').join(',');
    const sql = `
      SELECT 
        u.id, u.nickname, u.avatar, u.age, u.city,
        COUNT(DISTINCT ut.tag_id) as matched_tags_count,
        GROUP_CONCAT(DISTINCT pt.name) as matched_tags
      FROM users u
      JOIN user_tags ut ON u.id = ut.user_id
      JOIN predefined_tags pt ON ut.tag_id = pt.id
      WHERE ut.tag_id IN (${placeholders})
      GROUP BY u.id
      ORDER BY matched_tags_count DESC
      LIMIT ?
    `;
    
    const stmt = this.db.prepare(sql);
    return stmt.all(...tagIds, limit);
  }
}
```

### 3.4 匹配模型

```javascript
// models/Match.js
class Match {
  constructor(db) {
    this.db = db;
  }
  
  // 创建或更新匹配记录
  upsertMatch(user1Id, user2Id, score, reasons = []) {
    // 确保 user1Id < user2Id 以保持一致性
    const [uid1, uid2] = user1Id < user2Id ? [user1Id, user2Id] : [user2Id, user1Id];
    
    const stmt = this.db.prepare(`
      INSERT INTO matches (user1_id, user2_id, match_score, match_reasons)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(user1_id, user2_id) 
      DO UPDATE SET 
        match_score = excluded.match_score,
        match_reasons = excluded.match_reasons,
        updated_at = CURRENT_TIMESTAMP
    `);
    
    return stmt.run(uid1, uid2, score, JSON.stringify(reasons));
  }
  
  // 获取用户的匹配列表
  getUserMatches(userId, status = 'pending', limit = 50, offset = 0) {
    const stmt = this.db.prepare(`
      SELECT 
        m.*,
        CASE 
          WHEN m.user1_id = ? THEN u2.*
          ELSE u1.*
        END as matched_user,
        CASE 
          WHEN m.user1_id = ? THEN 'user2'
          ELSE 'user1'
        END as user_position
      FROM matches m
      LEFT JOIN users u1 ON m.user1_id = u1.id
      LEFT JOIN users u2 ON m.user2_id = u2.id
      WHERE (m.user1_id = ? OR m.user2_id = ?)
        AND m.status = ?
      ORDER BY m.match_score DESC
      LIMIT ? OFFSET ?
    `);
    
    const rows = stmt.all(userId, userId, userId, userId, status, limit, offset);
    
    // 处理结果，提取匹配用户信息
    return rows.map(row => {
      const match = {
        id: row.id,
        score: row.match_score,
        status: row.status,
        created_at: row.created_at,
        reasons: JSON.parse(row.match_reasons || '[]')
      };
      
      // 提取匹配用户信息
      if (row.user_position === 'user1') {
        match.matched_user = {
          id: row.user1_id,
          nickname: row.nickname,
          avatar: row.avatar,
          age: row.age,
          city: row.city,
          job: row.job
        };
      } else {
        match.matched_user = {
          id: row.user2_id,
          nickname: row.nickname,
          avatar: row.avatar,
          age: row.age,
          city: row.city,
          job: row.job
        };
      }
      
      return match;
    });
  }
  
  // 记录用户交互
  recordInteraction(fromUserId, toUserId, action, content = null) {
    const stmt = this.db.prepare(`
      INSERT INTO interactions (from_user_id, to_user_id, action, content)
      VALUES (?, ?, ?, ?)
    `);
    
    return stmt.run(fromUserId, toUserId, action, content);
  }
  
  // 更新匹配状态
  updateMatchStatus(matchId, status) {
    const stmt = this.db.prepare(`
      UPDATE matches 
      SET status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    
    return stmt.run(status, matchId);
  }
}
```

## 四、服务层修改示例

### 4.1 匹配计算服务（SQLite版本）

```javascript
// services/matchingService.js - SQLite适配
const db = require('../config/database').getDB();

class MatchingService {
  constructor() {
    this.userModel = new (require('../models/User'))(db);
    this.tagModel = new (require('../models/Tag'))(db);
    this.matchModel = new (require('../models/Match'))(db);
  }
  
  // 计算两个用户的匹配度
  async calculateMatchScore(user1Id, user2Id) {
    // 1. 获取用户标签
    const user1Tags = await this.tagModel.getUserTags(user1Id);
    const user2Tags = await this.tagModel.getUserTags(user2Id);
    
    // 2. 计算基础匹配度（基于标签重合度）
    const tagScore = this.calculateTagScore(user1Tags, user2Tags);
    
    // 3. 获取AI生成的详细标签进行深度匹配
    const user1 = await this.userModel.getUserWithTags(user1Id);
    const user2 = await this.userModel.getUserWithTags(user2Id);
    
    const aiScore = this.calculateAITagScore(user1.ai_tags, user2.ai_tags);
    
    // 4. 考虑用户交互历史
    const interactionScore = await this.calculateInteractionScore(user1Id, user2Id);
    
    // 5. 综合得分
    const finalScore = tagScore * 0.4 + aiScore * 0.4 + interactionScore * 0.2;
    
    // 6. 生成匹配理由
    const reasons = this.generateMatchReasons(user1Tags, user2Tags, user1.ai_tags, user2.ai_tags);
    
    return {
      score: finalScore,
      reasons: reasons,
      breakdown: {
        tag_score: tagScore,
        ai_score: aiScore,
        interaction_score: interactionScore
      }
    };
  }
  
  // 计算标签匹配度
  calculateTagScore(tags1, tags2) {
    if (tags1.length === 0 || tags2.length === 0) return 0.5;
    
    const tagIds1 = new Set(tags1.map(t => t.id));
    const tagIds2 = new Set(tags2.map(t => t.id));
    
    // 计算Jaccard相似度
    const intersection = new Set([...tagIds1].filter(id => tagIds2.has(id)));
    const union = new Set([...tagIds1, ...tagIds2]);
    
    return intersection.size / union.size;
  }
  
  // 批量计算匹配度（优化版，使用SQLite窗口函数）
  async batchCalculateMatches(userId, candidateIds) {
    if (candidateIds.length === 0) return [];
    
    const placeholders = candidateIds.map(() => '?').join(',');
    
    // 使用SQLite窗口函数一次性计算
    const sql = `
      WITH user_tags AS (
        SELECT user_id, GROUP_CONCAT(tag_id) as tag_list
        FROM user_tags
        WHERE user_id IN (?, ${placeholders})
        GROUP BY user_id
      ),
      comparisons AS (
        SELECT 
          ? as user1_id,
          c.user_id as user2_id,
          -- 计算标签相似度
          CASE 
            WHEN ut1.tag_list IS NULL OR ut2.tag_list IS NULL THEN 0.5
            ELSE (
              -- 这里简化计算，实际需要更复杂的逻辑
              1.0 * (
                LENGTH(ut1.tag_list) - LENGTH(REPLACE(ut1.tag_list, ut2.tag_list, ''))
              ) / LENGTH(ut1.tag_list)
            )
          END as tag_similarity
        FROM users c
        LEFT JOIN user_tags ut1 ON ut1.user_id = ?
        LEFT JOIN user_tags ut2 ON ut2.user_id = c.user_id
        WHERE c.user_id IN (${placeholders})
      )
      SELECT 
        user2_id,
        tag_similarity as score,
        json_array('基于标签相似度匹配') as reasons
      FROM comparisons
      ORDER BY tag_similarity DESC
    `;
    
    const stmt = db.prepare(sql);
    const params = [userId, ...candidateIds, userId, userId, ...candidateIds];
    
    return stmt.all(...params);
  }
}
```

### 4.2 推荐服务优化

```javascript
// services/recommendationService.js
class RecommendationService {
  constructor() {
    this.db = require('../config/database').getDB();
  }
  
  // 获取推荐（带缓存）
  async getRecommendations(userId, limit = 10) {
    // 1. 检查缓存
    const cached = this.getCachedRecommendations(userId);
    if (cached && cached.length >= limit) {
      return cached.slice(0, limit);
    }
    
    // 2. 计算新推荐
    const recommendations = await this.calculateRecommendations(userId, limit * 2);
    
    // 3. 更新缓存
    await this.cacheRecommendations(userId, recommendations);
    
    return recommendations.slice(0, limit);
  }
  
  // 计算推荐
  async calculateRecommendations(userId, limit) {
    const user = await this.getUserWithPreferences(userId);
    
    // 构建查询条件
    const conditions = [];
    const params = [userId];
    
    // 年龄条件
    if (user.preferences?.age_range) {
      conditions.push('u.age BETWEEN ? AND ?');
      params.push(user.preferences.age_range.min, user.preferences.age_range.max);
    }
    
    // 性别条件
    if (user.preferences?.gender) {
      conditions.push('u.gender = ?');
      params.push(user.preferences.gender);
    }
    
    // 城市条件
    if (user.preferences?.location) {
      conditions.push('u.city LIKE ?');
      params.push(`%${user.preferences.location}%`);
    }
    
    // 构建SQL
    let whereClause = '';
    if (conditions.length > 0) {
      whereClause = 'WHERE ' + conditions.join(' AND ');
    }
    
    const sql = `
      SELECT 
        u.id, u.nickname, u.avatar, u.age, u.city, u.job,
        -- 排除已匹配或已拒绝的用户
        NOT EXISTS (
          SELECT 1 FROM matches m 
          WHERE (m.user1_id = ? AND m.user2_id = u.id OR m.user1_id = u.id AND m.user2_id = ?)
            AND m.status IN ('accepted', 'rejected', 'matched')
        ) as is_available,
        -- 计算匹配度（简化版）
        (
          SELECT COUNT(*) 
          FROM user_tags ut1
          JOIN user_tags ut2 ON ut1.tag_id = ut2.tag_id
          WHERE ut1.user_id = ? AND ut2.user_id = u.id
        ) * 1.0 / (
          SELECT COUNT(*) FROM user_tags WHERE user_id = ?
        ) as match_score
      FROM users u
      ${whereClause}
        AND u.id != ?
        AND u.gender != ? -- 通常排除同性（可根据偏好调整）
      ORDER BY match_score DESC, RANDOM()
      LIMIT ?
    `;
    
    params.push(userId, userId, userId, userId, userId, user.gender, limit);
    
    const stmt = this.db.prepare(sql);
    const results = stmt.all(...params);
    
    // 添加匹配理由
    return results.map(r => ({
      ...r,
      match_reasons: r.match_score > 0.3 ? ['有共同的兴趣标签'] : ['新人推荐']
    }));
  }
  
  // 缓存推荐结果
  async cacheRecommendations(userId, recommendations) {
    const deleteStmt = this.db.prepare('DELETE FROM recommendation_cache WHERE user_id = ?');
    deleteStmt.run(userId);
    
    const insertStmt = this.db.prepare(`
      INSERT INTO recommendation_cache (user_id, recommended_user_id, score, reasons, expires_at)
      VALUES (?, ?, ?, ?, datetime('now', '+1 hour'))
    `);
    
    const transaction = this.db.transaction(() => {
      for (const rec of recommendations) {
        insertStmt.run(
          userId,
          rec.id,
          rec.match_score || 0.5,
          JSON.stringify(rec.match_reasons || [])
        );
      }
    });
    
    transaction();
  }
}
```

## 五、数据库迁移脚本

### 5.1 从MongoDB迁移到SQLite（如果需要）

```javascript
// scripts/migrate-mongo-to-sqlite.js
const { MongoClient } = require('mongodb');
const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

class MongoDBToSQLiteMigrator {
  constructor(mongoUri, sqlitePath) {
    this.mongoUri = mongoUri;
    this.sqlitePath = sqlitePath;
    this.mongoClient = null;
    this.db = null;
  }
  
  async connect() {
    // 连接MongoDB
    this.mongoClient = new MongoClient(this.mongoUri);
    await this.mongoClient.connect();
    console.log('Connected to MongoDB');
    
    // 创建SQLite数据库
    const dbDir = path.dirname(this.sqlitePath);
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }
    
    this.db = new Database(this.sqlitePath);
    console.log(`SQLite database created: ${this.sqlitePath}`);
    
    // 初始化SQLite表结构
    await this.initializeSQLiteSchema();
  }
  
  async initializeSQLiteSchema() {
    // 读取前面定义的schema.sql文件
    const schemaPath = path.join(__dirname, '../config/schema.sql');
    const schemaSQL = fs.readFileSync(schemaPath, 'utf8');
    
    this.db.exec(schemaSQL);
    console.log('SQLite schema initialized');
  }
  
  async migrateUsers() {
    const mongoDb = this.mongoClient.db();
    const usersCollection = mongoDb.collection('users');
    const sqliteUsers = this.db.prepare(`
      INSERT INTO users (
        id, wechat_openid, nickname, avatar, gender, age, city, 
        job, education, height, weight, description, preferences_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const cursor = usersCollection.find();
    let count = 0;
    
    while (await cursor.hasNext()) {
      const user = await cursor.next();
      
      sqliteUsers.run(
        user._id.toString(),
        user.wechat_openid,
        user.nickname,
        user.avatar,
        user.gender,
        user.age,
        user.city,
        user.job,
        user.education,
        user.height,
        user.weight,
        user.description,
        JSON.stringify(user.preferences || {})
      );
      
      count++;
      if (count % 100 === 0) {
        console.log(`Migrated ${count} users...`);
      }
    }
    
    console.log(`Total users migrated: ${count}`);
  }
  
  async migrateTags() {
    // 迁移标签数据...
  }
  
  async migrateAll() {
    console.log('Starting migration...');
    
    await this.connect();
    await this.migrateUsers();
    await this.migrateTags();
    // ... 迁移其他集合
    
    console.log('Migration completed!');
    
    await this.close();
  }
  
  async close() {
    if (this.mongoClient) {
      await this.mongoClient.close();
    }
    if (this.db) {
      this.db.close();
    }
  }
}

// 使用示例
if (require.main === module) {
  const migrator = new MongoDBToSQLiteMigrator(
    'mongodb://localhost:27017/ai_dating',
    './data/migrated.db'
  );
  
  migrator.migrateAll().catch(console.error);
}
```

### 5.2 数据库备份脚本

```javascript
// scripts/backup.js
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);

class SQLiteBackup {
  constructor(dbPath, backupDir = './backups') {
    this.dbPath = path.resolve(dbPath);
    this.backupDir = path.resolve(backupDir);
  }
  
  async ensureBackupDir() {
    if (!fs.existsSync(this.backupDir)) {
      fs.mkdirSync(this.backupDir, { recursive: true });
    }
  }
  
  async backup() {
    await this.ensureBackupDir();
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFile = path.join(this.backupDir, `backup-${timestamp}.db`);
    
    // 使用SQLite的.backup命令
    try {
      await execPromise(`sqlite3 "${this.dbPath}" ".backup '${backupFile}'"`);
      console.log(`Backup created: ${backupFile}`);
      
      // 清理旧备份（保留最近7天）
      await this.cleanupOldBackups();
      
      return backupFile;
    } catch (error) {
      console.error('Backup failed:', error);
      throw error;
    }
  }
  
  async cleanupOldBackups(daysToKeep = 7) {
    const files = fs.readdirSync(this.backupDir)
      .filter(f => f.startsWith('backup-') && f.endsWith('.db'))
      .map(f => ({
        name: f,
        path: path.join(this.backupDir, f),
        time: fs.statSync(path.join(this.backupDir, f)).mtime.getTime()
      }))
      .sort((a, b) => b.time - a.time);
    
    const cutoffTime = Date.now() - (daysToKeep * 24 * 60 * 60 * 1000);
    
    for (const file of files) {
      if (file.time < cutoffTime) {
        fs.unlinkSync(file.path);
        console.log(`Deleted old backup: ${file.name}`);
      }
    }
  }
  
  async restore(backupFile) {
    if (!fs.existsSync(backupFile)) {
      throw new Error(`Backup file not found: ${backupFile}`);
    }
    
    // 先关闭现有连接（如果有）
    // 在实际应用中需要确保应用已停止或数据库连接已关闭
    
    // 复制备份文件到数据库位置
    fs.copyFileSync(backupFile, this.dbPath);
    console.log(`Database restored from: ${backupFile}`);
  }
}

module.exports = SQLiteBackup;
```

## 六、性能优化建议

### 6.1 SQLite性能调优

```javascript
// config/database-optimized.js
const Database = require('better-sqlite3');

function createOptimizedConnection(dbPath) {
  const db = new Database(dbPath, {
    // 性能优化选项
    readonly: false,
    fileMustExist: false,
    timeout: 5000,
    verbose: null // 生产环境关闭日志
  });
  
  // 性能优化PRAGMA设置
  db.pragma('journal_mode = WAL');          // 写前日志，提高并发
  db.pragma('synchronous = NORMAL');        // 平衡性能和数据安全
  db.pragma('cache_size = -2000');          // 2GB内存缓存（根据系统调整）
  db.pragma('foreign_keys = ON');           // 启用外键约束
  db.pragma('temp_store = MEMORY');         // 临时表存储在内存
  db.pragma('mmap_size = 30000000000');     // 30GB内存映射
  db.pragma('page_size = 4096');            // 页面大小
  
  // 自动清理WAL文件
  db.pragma('wal_autocheckpoint = 100');    // 每100页自动检查点
  
  // 设置忙时重试
  db.pragma('busy_timeout = 30000');
  
  return db;
}

// 连接池管理（针对高并发场景）
class SQLiteConnectionPool {
  constructor(dbPath, poolSize = 5) {
    this.dbPath = dbPath;
    this.poolSize = poolSize;
    this.pool = [];
    this.waiting = [];
    
    this.initializePool();
  }
  
  initializePool() {
    for (let i = 0; i < this.poolSize; i++) {
      this.pool.push(createOptimizedConnection(this.dbPath));
    }
  }
  
  getConnection() {
    return new Promise((resolve) => {
      if (this.pool.length > 0) {
        resolve(this.pool.pop());
      } else {
        this.waiting.push(resolve);
      }
    });
  }
  
  releaseConnection(conn) {
    if (this.waiting.length > 0) {
      const nextResolve = this.waiting.shift();
      nextResolve(conn);
    } else {
      this.pool.push(conn);
    }
  }
  
  // 使用示例
  async query(sql, params) {
    const conn = await this.getConnection();
    try {
      const stmt = conn.prepare(sql);
      return params ? stmt.all(...params) : stmt.all();
    } finally {
      this.releaseConnection(conn);
    }
  }
}
```

### 6.2 查询优化示例

```javascript
// 优化前
const getUsersSlow = (city, minAge, maxAge) => {
  const stmt = db.prepare('SELECT * FROM users');
  const allUsers = stmt.all();
  return allUsers.filter(u => 
    u.city === city && u.age >= minAge && u.age <= maxAge
  );
};

// 优化后
const getUsersFast = (city, minAge, maxAge) => {
  const stmt = db.prepare(`
    SELECT * FROM users 
    WHERE city = ? AND age BETWEEN ? AND ?
    INDEXED BY idx_users_city_age
  `);
  return stmt.all(city, minAge, maxAge);
};

// 使用EXPLAIN QUERY PLAN分析查询
const analyzeQuery = (sql, params = []) => {
  const explainStmt = db.prepare(`EXPLAIN QUERY PLAN ${sql}`);
  const plan = explainStmt.all(...params);
  console.log('Query Plan:');
  plan.forEach(row => console.log(row.detail));
  return plan;
};
```

## 七、部署和运维

### 7.1 Docker部署配置

```dockerfile
# Dockerfile
FROM node:18-alpine

# 安装SQLite和编译工具
RUN apk add --no-cache sqlite sqlite-dev python3 make g++

WORKDIR /app

# 复制package.json并安装依赖
COPY package*.json ./
RUN npm ci --only=production

# 复制应用代码
COPY . .

# 创建数据目录
RUN mkdir -p /data && chown node:node /data

# 切换用户
USER node

# 初始化数据库
RUN node scripts/init-database.js

# 暴露端口
EXPOSE 3000

# 启动命令
CMD ["node", "server.js"]
```

```yaml
# docker-compose.yml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    volumes:
      - ./data:/app/data  # 持久化SQLite数据库
      - ./logs:/app/logs
    environment:
      - NODE_ENV=production
      - DB_PATH=/app/data/ai_dating.db
      - LOG_LEVEL=info
    restart: unless-stopped
    
  # 如果需要Redis缓存（可选）
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis-data:/data
    restart: unless-stopped

volumes:
  redis-data:
```

### 7.2 监控和日志

```javascript
// utils/logger.js
const winston = require('winston');
const path = require('path');

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    // 错误日志
    new winston.transports.File({ 
      filename: path.join('logs', 'error.log'), 
      level: 'error' 
    }),
    // 所有日志
    new winston.transports.File({ 
      filename: path.join('logs', 'combined.log') 
    }),
    // SQL查询日志（单独文件）
    new winston.transports.File({ 
      filename: path.join('logs', 'sql.log'),
      level: 'debug'
    })
  ]
});

// SQLite查询监控
const monitorSQL = (db) => {
  const originalPrepare = db.prepare;
  
  db.prepare = function(sql) {
    const startTime = Date.now();
    const stmt = originalPrepare.call(this, sql);
    
    const originalRun = stmt.run;
    const originalAll = stmt.all;
    const originalGet = stmt.get;
    
    // 监控run方法
    stmt.run = function(...params) {
      const result = originalRun.apply(this, params);
      const duration = Date.now() - startTime;
      
      if (duration > 100) { // 记录慢查询
        logger.warn('Slow SQL query', {
          sql,
          params,
          duration,
          changes: result.changes
        });
      }
      
      logger.debug('SQL query executed', {
        sql,
        params,
        duration,
        changes: result.changes
      });
      
      return result;
    };
    
    // 类似地监控all和get方法...
    
    return stmt;
  };
};

module.exports = { logger, monitorSQL };
```

## 八、测试数据生成

```javascript
// scripts/generate-test-data.js
const Database = require('better-sqlite3');
const faker = require('faker');

class TestDataGenerator {
  constructor(dbPath) {
    this.db = new Database(dbPath);
    this.faker = faker;
  }
  
  generateUsers(count = 100) {
    const stmt = this.db.prepare(`
      INSERT INTO users (
        wechat_openid, nickname, avatar, gender, age, city, job, 
        education, height, weight, description
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const transaction = this.db.transaction(() => {
      for (let i = 0; i < count; i++) {
        const gender = Math.random() > 0.5 ? 'male' : 'female';
        const age = Math.floor(Math.random() * 30) + 20; // 20-50岁
        
        stmt.run(
          `test_openid_${i}`,
          this.faker.name.findName(),
          `https://randomuser.me/api/portraits/${gender === 'male' ? 'men' : 'women'}/${i % 100}.jpg`,
          gender,
          age,
          this.faker.address.city(),
          this.faker.name.jobTitle(),
          ['高中', '大专', '本科', '硕士', '博士'][Math.floor(Math.random() * 5)],
          150 + Math.random() * 40, // 身高
          40 + Math.random() * 40,  // 体重
          this.faker.lorem.paragraph()
        );
      }
    });
    
    transaction();
    console.log(`Generated ${count} test users`);
  }
  
  generateTagsForUsers() {
    // 预定义一些标签
    const predefinedTags = [
      { name: '外向', category: 'personality' },
      { name: '内向', category: 'personality' },
      { name: '理性', category: 'personality' },
      { name: '感性', category: 'personality' },
      { name: '运动', category: 'interest' },
      { name: '音乐', category: 'interest' },
      { name: '旅行', category: 'interest' },
      { name: '阅读', category: 'interest' },
      { name: '美食', category: 'interest' },
      { name: '家庭重要', category: 'value' },
      { name: '事业优先', category: 'value' },
      { name: '早睡早起', category: 'lifestyle' },
      { name: '夜猫子', category: 'lifestyle' }
    ];
    
    // 为每个用户随机分配3-8个标签
    const userCount = this.db.prepare('SELECT COUNT(*) as count FROM users').get().count;
    const tagCount = predefinedTags.length;
    
    const stmt = this.db.prepare(`
      INSERT INTO user_tags (user_id, tag_id, source, confidence)
      VALUES (?, ?, 'ai', ?)
    `);
    
    const transaction = this.db.transaction(() => {
      for (let userId = 1; userId <= userCount; userId++) {
        const tagCountForUser = Math.floor(Math.random() * 6) + 3; // 3-8个标签
        
        // 随机选择标签
        const selectedTags = new Set();
        while (selectedTags.size < tagCountForUser) {
          selectedTags.add(Math.floor(Math.random() * tagCount) + 1);
        }
        
        // 插入用户标签
        for (const tagId of selectedTags) {
          stmt.run(userId, tagId, 0.7 + Math.random() * 0.3); // 可信度0.7-1.0
        }
      }
    });
    
    transaction();
    console.log(`Generated tags for ${userCount} users`);
  }
}

// 使用示例
if (require.main === module) {
  const generator = new TestDataGenerator('./data/test.db');
  generator.generateUsers(200);
  generator.generateTagsForUsers();
}
```

## 九、注意事项和最佳实践

### 9.1 SQLite特定注意事项

1. **并发写入**：
   - SQLite使用写入锁，高并发写入可能成为瓶颈
   - 解决方案：使用WAL模式、批量写入、适当缓存

2. **连接管理**：
   - 避免频繁打开关闭连接
   - 使用连接池或单例模式

3. **数据类型**：
   - SQLite是动态类型，但建议明确类型声明
   - JSON数据存储为TEXT，使用JSON函数处理

4. **备份和恢复**：
   - 定期备份数据库文件
   - 使用`.backup`命令避免损坏

### 9.2 性能监控指标

```javascript
// utils/monitor.js
class SQLiteMonitor {
  constructor(db) {
    this.db = db;
  }
  
  getDatabaseStats() {
    return {
      // 数据库大小
      size: this.db.prepare('SELECT page_count * page_size as size FROM pragma_page_count(), pragma_page_size()').get(),
      
      // 表统计
      table_stats: this.db.prepare(`
        SELECT 
          name,
          (SELECT COUNT(*) FROM sqlite_master WHERE type = 'table') as table_count,
          (SELECT COUNT(*) FROM sqlite_master WHERE type = 'index') as index_count
        FROM sqlite_master 
        WHERE type = 'table'
      `).all(),
      
      // 性能统计
      performance: {
        cache_hit_rate: this.db.pragma('cache_stats'),
        wal_info: this.db.pragma('wal_checkpoint')
      }
    };
  }
  
  // 慢查询日志
  logSlowQueries(threshold = 100) {
    // 实现慢查询监控
  }
}
```

### 9.3 故障排查

常见问题及解决方案：

1. **数据库锁问题**：
   ```javascript
   // 增加超时时间
   db.pragma('busy_timeout = 30000');
   
   // 使用事务减少锁时间
   const transaction = db.transaction((operations) => {
     operations.forEach(op => op());
   });
   ```

2. **数据库损坏恢复**：
   ```bash
   # 检查数据库完整性
   sqlite3 database.db "PRAGMA integrity_check;"
   
   # 修复损坏（如果可能）
   sqlite3 database.db ".recover" | sqlite3 recovered.db
   ```

3. **内存不足**：
   ```javascript
   // 调整缓存大小
   db.pragma('cache_size = -10000'); // 10MB
   
   // 定期清理
   db.pragma('optimize');
   ```

---

这个SQLite数据库设计方案提供了完整的替换方案，包括：
1. 详细的表结构设计
2. Node.js代码适配
3. 性能优化建议
4. 迁移和部署方案
5. 监控和维护工具

你可以根据实际需求调整表结构和查询逻辑。如果需要进一步的优化或有特定的使用场景，我可以提供更详细的实现。