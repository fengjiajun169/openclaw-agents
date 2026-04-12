const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

class SQLiteDatabase {
  constructor() {
    this.db = null;
    this.dbPath = path.join(__dirname, '../../data/ai_dating.db');
  }
  
  connect() {
    return new Promise((resolve, reject) => {
      try {
        // 确保数据目录存在
        const dataDir = path.dirname(this.dbPath);
        if (!fs.existsSync(dataDir)) {
          fs.mkdirSync(dataDir, { recursive: true });
        }
        
        console.log(`Connecting to SQLite database: ${this.dbPath}`);
        this.db = new sqlite3.Database(this.dbPath, (err) => {
          if (err) {
            console.error('❌ Failed to connect to database:', err);
            reject(err);
          } else {
            console.log(`✅ Connected to SQLite database: ${this.dbPath}`);
            
            // 性能优化设置
            this.db.serialize(() => {
              this.db.run('PRAGMA foreign_keys = ON');
              this.db.run('PRAGMA journal_mode = WAL');
              this.db.run('PRAGMA synchronous = NORMAL');
              this.db.run('PRAGMA cache_size = -10000'); // 10MB缓存
              this.db.run('PRAGMA temp_store = MEMORY');
              this.db.run('PRAGMA busy_timeout = 5000');
            });
            
            resolve(this.db);
          }
        });
      } catch (error) {
        console.error('❌ Failed to connect to database:', error);
        reject(error);
      }
    });
  }
  
  getDB() {
    if (!this.db) {
      return this.connect();
    }
    return Promise.resolve(this.db);
  }
  
  run(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.getDB().then(db => {
        db.run(sql, params, function(err) {
          if (err) {
            reject(err);
          } else {
            resolve({ lastID: this.lastID, changes: this.changes });
          }
        });
      }).catch(reject);
    });
  }
  
  get(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.getDB().then(db => {
        db.get(sql, params, (err, row) => {
          if (err) {
            reject(err);
          } else {
            resolve(row);
          }
        });
      }).catch(reject);
    });
  }
  
  all(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.getDB().then(db => {
        db.all(sql, params, (err, rows) => {
          if (err) {
            reject(err);
          } else {
            resolve(rows);
          }
        });
      }).catch(reject);
    });
  }
  
  exec(sql) {
    return new Promise((resolve, reject) => {
      this.getDB().then(db => {
        db.exec(sql, (err) => {
          if (err) {
            reject(err);
          } else {
            resolve();
          }
        });
      }).catch(reject);
    });
  }
  
  async initialize() {
    try {
      const db = await this.getDB();
      
      // 读取SQL schema文件并执行
      const schemaSQL = `
        -- 用户表
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          wechat_openid TEXT UNIQUE,
          nickname TEXT NOT NULL,
          avatar TEXT,
          gender TEXT CHECK(gender IN ('male', 'female', 'other')),
          age INTEGER CHECK(age >= 18 AND age <= 100),
          city TEXT,
          job TEXT,
          education TEXT,
          height REAL,
          weight REAL,
          description TEXT,
          preferences_json TEXT DEFAULT '{}',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        
        -- 用户照片表
        CREATE TABLE IF NOT EXISTS user_photos (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          photo_url TEXT NOT NULL,
          is_avatar BOOLEAN DEFAULT 0,
          sort_order INTEGER DEFAULT 0,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
        
        -- 标签类别表
        CREATE TABLE IF NOT EXISTS tag_categories (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT UNIQUE NOT NULL,
          description TEXT,
          weight REAL DEFAULT 1.0
        );
        
        -- 预定义标签表
        CREATE TABLE IF NOT EXISTS predefined_tags (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          category_id INTEGER NOT NULL,
          name TEXT NOT NULL,
          description TEXT,
          compatibility_matrix TEXT DEFAULT '{}',
          FOREIGN KEY (category_id) REFERENCES tag_categories(id),
          UNIQUE(category_id, name)
        );
        
        -- 用户标签关联表
        CREATE TABLE IF NOT EXISTS user_tags (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          tag_id INTEGER NOT NULL,
          source TEXT CHECK(source IN ('ai', 'manual')) DEFAULT 'ai',
          confidence REAL DEFAULT 1.0,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(user_id, tag_id),
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
          FOREIGN KEY (tag_id) REFERENCES predefined_tags(id)
        );
        
        -- AI生成的详细标签数据
        CREATE TABLE IF NOT EXISTS ai_generated_tags (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          category TEXT NOT NULL,
          tag_data TEXT NOT NULL,
          generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          model_version TEXT DEFAULT '1.0',
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
        
        -- 匹配记录表
        CREATE TABLE IF NOT EXISTS matches (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user1_id INTEGER NOT NULL,
          user2_id INTEGER NOT NULL,
          match_score REAL NOT NULL,
          match_reasons TEXT DEFAULT '[]',
          status TEXT CHECK(status IN ('pending', 'accepted', 'rejected', 'matched')) DEFAULT 'pending',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(user1_id, user2_id),
          FOREIGN KEY (user1_id) REFERENCES users(id),
          FOREIGN KEY (user2_id) REFERENCES users(id),
          CHECK(user1_id < user2_id)
        );
        
        -- 用户交互记录表
        CREATE TABLE IF NOT EXISTS interactions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          from_user_id INTEGER NOT NULL,
          to_user_id INTEGER NOT NULL,
          action TEXT CHECK(action IN ('view', 'like', 'super_like', 'skip', 'message')) NOT NULL,
          content TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (from_user_id) REFERENCES users(id),
          FOREIGN KEY (to_user_id) REFERENCES users(id)
        );
        
        -- 聊天消息表
        CREATE TABLE IF NOT EXISTS chat_messages (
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
        
        -- 推荐缓存表
        CREATE TABLE IF NOT EXISTS recommendation_cache (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          recommended_user_id INTEGER NOT NULL,
          score REAL NOT NULL,
          reasons TEXT DEFAULT '[]',
          generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          expires_at TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id),
          FOREIGN KEY (recommended_user_id) REFERENCES users(id),
          UNIQUE(user_id, recommended_user_id)
        );
      `;
      
      // 执行SQL
      await this.exec(schemaSQL);
      console.log('✅ Database schema initialized');
      
      // 插入默认数据
      await this.insertDefaultData();
      
      // 创建索引
      await this.createIndexes();
      
    } catch (error) {
      console.error('❌ Failed to initialize database schema:', error);
      throw error;
    }
  }
  
  async insertDefaultData() {
    try {
      // 插入默认标签类别
      await this.run(`
        INSERT OR IGNORE INTO tag_categories (name, description, weight) VALUES
          ('personality', '性格特质', 0.4),
          ('interests', '兴趣爱好', 0.3),
          ('values', '价值观', 0.2),
          ('lifestyle', '生活方式', 0.1)
      `);
      
      // 获取类别ID
      const categories = await this.all('SELECT id, name FROM tag_categories');
      const categoryMap = {};
      categories.forEach(cat => {
        categoryMap[cat.name] = cat.id;
      });
      
      // 插入预定义标签
      const predefinedTags = [
        // 性格特质
        ['personality', '外向', '喜欢社交，善于表达'],
        ['personality', '内向', '喜欢独处，思考深入'],
        ['personality', '理性', '逻辑思维强，注重事实'],
        ['personality', '感性', '情感丰富，注重感受'],
        ['personality', '乐观', '积极向上，看到事物好的一面'],
        ['personality', '稳重', '沉着冷静，做事稳妥'],
        // 兴趣爱好
        ['interests', '运动', '喜欢各种体育运动'],
        ['interests', '音乐', '喜欢听音乐或演奏乐器'],
        ['interests', '旅行', '喜欢探索新地方'],
        ['interests', '阅读', '喜欢读书和学习'],
        ['interests', '美食', '喜欢尝试各种美食'],
        ['interests', '电影', '喜欢看电影和影视作品'],
        ['interests', '游戏', '喜欢玩电子游戏'],
        ['interests', '摄影', '喜欢拍照和摄影'],
        // 价值观
        ['values', '家庭重要', '家庭是生活中最重要的一部分'],
        ['values', '事业优先', '职业发展和成就是重点'],
        ['values', '平衡生活', '追求工作和生活的平衡'],
        ['values', '自由独立', '重视个人自由和独立'],
        ['values', '传统保守', '尊重传统价值观'],
        ['values', '开放创新', '乐于接受新事物和变化'],
        // 生活方式
        ['lifestyle', '早睡早起', '规律的作息时间'],
        ['lifestyle', '夜猫子', '晚上更活跃'],
        ['lifestyle', '健康饮食', '注重饮食健康和营养'],
        ['lifestyle', '美食家', '享受各种美食'],
        ['lifestyle', '宅在家', '喜欢在家休闲'],
        ['lifestyle', '户外活动', '喜欢户外运动和活动']
      ];
      
      for (const [categoryName, tagName, description] of predefinedTags) {
        const categoryId = categoryMap[categoryName];
        if (categoryId) {
          await this.run(`
            INSERT OR IGNORE INTO predefined_tags (category_id, name, description) 
            VALUES (?, ?, ?)
          `, [categoryId, tagName, description]);
        }
      }
      
      console.log('✅ Default data inserted');
    } catch (error) {
      console.error('❌ Failed to insert default data:', error);
    }
  }
  
  async createIndexes() {
    const indexesSQL = `
      -- 用户表索引
      CREATE INDEX IF NOT EXISTS idx_users_openid ON users(wechat_openid);
      CREATE INDEX IF NOT EXISTS idx_users_city_age ON users(city, age);
      CREATE INDEX IF NOT EXISTS idx_users_gender_age ON users(gender, age);
      
      -- 标签相关索引
      CREATE INDEX IF NOT EXISTS idx_user_tags_user ON user_tags(user_id);
      CREATE INDEX IF NOT EXISTS idx_user_tags_tag ON user_tags(tag_id);
      
      -- 匹配和交互索引
      CREATE INDEX IF NOT EXISTS idx_matches_user1 ON matches(user1_id);
      CREATE INDEX IF NOT EXISTS idx_matches_user2 ON matches(user2_id);
      CREATE INDEX IF NOT EXISTS idx_matches_status ON matches(status);
      CREATE INDEX IF NOT EXISTS idx_interactions_from ON interactions(from_user_id);
      CREATE INDEX IF NOT EXISTS idx_interactions_to ON interactions(to_user_id);
      CREATE INDEX IF NOT EXISTS idx_interactions_action ON interactions(action, created_at);
      
      -- 聊天索引
      CREATE INDEX IF NOT EXISTS idx_chat_sender ON chat_messages(sender_id);
      CREATE INDEX IF NOT EXISTS idx_chat_receiver ON chat_messages(receiver_id);
      CREATE INDEX IF NOT EXISTS idx_chat_conversation ON chat_messages(sender_id, receiver_id, created_at);
      
      -- 推荐缓存索引
      CREATE INDEX IF NOT EXISTS idx_recommendation_user ON recommendation_cache(user_id);
      CREATE INDEX IF NOT EXISTS idx_recommendation_expires ON recommendation_cache(expires_at);
    `;
    
    try {
      await this.exec(indexesSQL);
      console.log('✅ Database indexes created');
    } catch (error) {
      console.error('❌ Failed to create indexes:', error);
    }
  }
  
  close() {
    return new Promise((resolve, reject) => {
      if (this.db) {
        // 执行检查点，确保WAL文件合并
        this.db.run('PRAGMA wal_checkpoint(TRUNCATE)', (err) => {
          if (err) {
            console.error('Checkpoint error:', err);
          }
          this.db.close((err) => {
            if (err) {
              reject(err);
            } else {
              console.log('✅ Database connection closed');
              resolve();
            }
          });
        });
      } else {
        resolve();
      }
    });
  }
  
  // 备份数据库
  async backup(backupPath = null) {
    const backupFile = backupPath || path.join(
      path.dirname(this.dbPath),
      'backups',
      `backup-${new Date().toISOString().replace(/[:.]/g, '-')}.db`
    );
    
    // 确保备份目录存在
    const backupDir = path.dirname(backupFile);
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }
    
    try {
      // 对于sqlite3，简单的文件复制即可
      await fs.promises.copyFile(this.dbPath, backupFile);
      console.log(`✅ Database backed up to: ${backupFile}`);
      return backupFile;
    } catch (error) {
      console.error('❌ Backup failed:', error);
      throw error;
    }
  }
}

// 创建单例实例
const database = new SQLiteDatabase();

module.exports = database;