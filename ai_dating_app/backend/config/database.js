/**
 * 内存数据库模拟模块
 * 用于演示和测试，不依赖本地SQLite编译
 */

class MemoryDatabase {
  constructor() {
    this.tables = {
      users: [],
      user_photos: [],
      tag_categories: [],
      predefined_tags: [],
      user_tags: [],
      ai_generated_tags: [],
      matches: [],
      interactions: [],
      chat_messages: [],
      recommendation_cache: []
    };
    
    this.nextIds = {};
    for (const table in this.tables) {
      this.nextIds[table] = 1;
    }
    
    console.log('📝 使用内存数据库（演示模式）');
  }
  
  connect() {
    return this;
  }
  
  getDB() {
    return this;
  }
  
  initialize() {
    console.log('✅ 内存数据库初始化');
    
    // 初始化默认数据
    this._initializeDefaultData();
    
    return this;
  }
  
  _initializeDefaultData() {
    // 标签类别
    this.tables.tag_categories = [
      { id: 1, name: 'personality', description: '性格特质', weight: 0.4 },
      { id: 2, name: 'interests', description: '兴趣爱好', weight: 0.3 },
      { id: 3, name: 'values', description: '价值观', weight: 0.2 },
      { id: 4, name: 'lifestyle', description: '生活方式', weight: 0.1 }
    ];
    this.nextIds.tag_categories = 5;
    
    // 预定义标签
    this.tables.predefined_tags = [
      // 性格特质
      { id: 1, category_id: 1, name: '外向', description: '喜欢社交，善于表达' },
      { id: 2, category_id: 1, name: '内向', description: '喜欢独处，思考深入' },
      { id: 3, category_id: 1, name: '理性', description: '逻辑思维强，注重事实' },
      { id: 4, category_id: 1, name: '感性', description: '情感丰富，注重感受' },
      { id: 5, category_id: 1, name: '乐观', description: '积极向上，看到事物好的一面' },
      { id: 6, category_id: 1, name: '稳重', description: '沉着冷静，做事稳妥' },
      // 兴趣爱好
      { id: 7, category_id: 2, name: '运动', description: '喜欢各种体育运动' },
      { id: 8, category_id: 2, name: '音乐', description: '喜欢听音乐或演奏乐器' },
      { id: 9, category_id: 2, name: '旅行', description: '喜欢探索新地方' },
      { id: 10, category_id: 2, name: '阅读', description: '喜欢读书和学习' },
      { id: 11, category_id: 2, name: '美食', description: '喜欢尝试各种美食' },
      { id: 12, category_id: 2, name: '电影', description: '喜欢看电影和影视作品' },
      { id: 13, category_id: 2, name: '游戏', description: '喜欢玩电子游戏' },
      { id: 14, category_id: 2, name: '摄影', description: '喜欢拍照和摄影' },
      // 价值观
      { id: 15, category_id: 3, name: '家庭重要', description: '家庭是生活中最重要的一部分' },
      { id: 16, category_id: 3, name: '事业优先', description: '职业发展和成就是重点' },
      { id: 17, category_id: 3, name: '平衡生活', description: '追求工作和生活的平衡' },
      { id: 18, category_id: 3, name: '自由独立', description: '重视个人自由和独立' },
      { id: 19, category_id: 3, name: '传统保守', description: '尊重传统价值观' },
      { id: 20, category_id: 3, name: '开放创新', description: '乐于接受新事物和变化' },
      // 生活方式
      { id: 21, category_id: 4, name: '早睡早起', description: '规律的作息时间' },
      { id: 22, category_id: 4, name: '夜猫子', description: '晚上更活跃' },
      { id: 23, category_id: 4, name: '健康饮食', description: '注重饮食健康和营养' },
      { id: 24, category_id: 4, name: '美食家', description: '享受各种美食' },
      { id: 25, category_id: 4, name: '宅在家', description: '喜欢在家休闲' },
      { id: 26, category_id: 4, name: '户外活动', description: '喜欢户外运动和活动' }
    ];
    this.nextIds.predefined_tags = 27;
    
    // 测试用户
    const now = new Date().toISOString();
    this.tables.users = [
      {
        id: 1,
        wechat_openid: 'test_user_1',
        nickname: '小明',
        avatar: '',
        gender: 'male',
        age: 28,
        city: '北京',
        job: '软件工程师',
        education: '本科',
        height: 175,
        weight: 70,
        description: '喜欢编程、旅行和美食的软件工程师，性格外向理性，注重事业发展和生活平衡。',
        preferences_json: JSON.stringify({
          age_range: { min: 22, max: 30 },
          gender: 'female',
          location: '北京'
        }),
        created_at: now,
        updated_at: now
      },
      {
        id: 2,
        wechat_openid: 'test_user_2',
        nickname: '小美',
        avatar: '',
        gender: 'female',
        age: 26,
        city: '上海',
        job: '设计师',
        education: '硕士',
        height: 165,
        weight: 52,
        description: '热爱艺术和旅行的设计师，性格感性乐观，喜欢摄影和美食，重视家庭和生活品质。',
        preferences_json: JSON.stringify({
          age_range: { min: 25, max: 35 },
          gender: 'male',
          location: '上海'
        }),
        created_at: now,
        updated_at: now
      },
      {
        id: 3,
        wechat_openid: 'test_user_3',
        nickname: '张三',
        avatar: '',
        gender: 'male',
        age: 30,
        city: '深圳',
        job: '产品经理',
        education: '硕士',
        height: 180,
        weight: 75,
        description: '产品经理，喜欢阅读和运动，性格稳重理性，注重事业发展和个人成长。',
        preferences_json: JSON.stringify({
          age_range: { min: 24, max: 32 },
          gender: 'female',
          location: '深圳'
        }),
        created_at: now,
        updated_at: now
      },
      {
        id: 4,
        wechat_openid: 'test_user_4',
        nickname: '李四',
        avatar: '',
        gender: 'female',
        age: 27,
        city: '广州',
        job: '教师',
        education: '本科',
        height: 162,
        weight: 50,
        description: '教师，喜欢音乐和阅读，性格温柔感性，重视家庭和教育事业。',
        preferences_json: JSON.stringify({
          age_range: { min: 26, max: 35 },
          gender: 'male',
          location: '广州'
        }),
        created_at: now,
        updated_at: now
      }
    ];
    this.nextIds.users = 5;
    
    // 为用户添加标签
    this.tables.user_tags = [
      // 小明
      { id: 1, user_id: 1, tag_id: 1, source: 'ai', confidence: 0.9, created_at: now }, // 外向
      { id: 2, user_id: 1, tag_id: 3, source: 'ai', confidence: 0.8, created_at: now }, // 理性
      { id: 3, user_id: 1, tag_id: 7, source: 'ai', confidence: 0.7, created_at: now }, // 运动
      { id: 4, user_id: 1, tag_id: 9, source: 'ai', confidence: 0.9, created_at: now }, // 旅行
      { id: 5, user_id: 1, tag_id: 11, source: 'ai', confidence: 0.8, created_at: now }, // 美食
      { id: 6, user_id: 1, tag_id: 16, source: 'ai', confidence: 0.7, created_at: now }, // 事业优先
      { id: 7, user_id: 1, tag_id: 17, source: 'ai', confidence: 0.8, created_at: now }, // 平衡生活
      // 小美
      { id: 8, user_id: 2, tag_id: 4, source: 'ai', confidence: 0.9, created_at: now }, // 感性
      { id: 9, user_id: 2, tag_id: 5, source: 'ai', confidence: 0.8, created_at: now }, // 乐观
      { id: 10, user_id: 2, tag_id: 8, source: 'ai', confidence: 0.9, created_at: now }, // 音乐
      { id: 11, user_id: 2, tag_id: 9, source: 'ai', confidence: 0.8, created_at: now }, // 旅行
      { id: 12, user_id: 2, tag_id: 11, source: 'ai', confidence: 0.7, created_at: now }, // 美食
      { id: 13, user_id: 2, tag_id: 14, source: 'ai', confidence: 0.8, created_at: now }, // 摄影
      { id: 14, user_id: 2, tag_id: 15, source: 'ai', confidence: 0.9, created_at: now }, // 家庭重要
      { id: 15, user_id: 2, tag_id: 23, source: 'ai', confidence: 0.7, created_at: now }, // 健康饮食
    ];
    this.nextIds.user_tags = 16;
    
    console.log(`✅ 已创建 ${this.tables.users.length} 个测试用户`);
    console.log(`✅ 已创建 ${this.tables.predefined_tags.length} 个预定义标签`);
  }
  
  // 模拟 SQL 查询方法
  prepare(sql) {
    return {
      run: (...params) => this._run(sql, params),
      get: (...params) => this._get(sql, params),
      all: (...params) => this._all(sql, params)
    };
  }
  
  _run(sql, params) {
    // 解析简单的 INSERT 语句
    if (sql.includes('INSERT INTO')) {
      const tableMatch = sql.match(/INSERT INTO\s+(\w+)/i);
      if (tableMatch) {
        const table = tableMatch[1];
        if (this.tables[table]) {
          const id = this.nextIds[table]++;
          const row = { id, ...this._paramsToObject(sql, params) };
          this.tables[table].push(row);
          return { lastInsertRowid: id, changes: 1 };
        }
      }
    }
    
    // 解析简单的 UPDATE 语句
    if (sql.includes('UPDATE')) {
      const tableMatch = sql.match(/UPDATE\s+(\w+)/i);
      if (tableMatch) {
        const table = tableMatch[1];
        if (this.tables[table]) {
          // 简化实现：不实际更新
          return { changes: 1 };
        }
      }
    }
    
    return { lastInsertRowid: 0, changes: 0 };
  }
  
  _get(sql, params) {
    // 解析简单的 SELECT 语句
    if (sql.includes('SELECT')) {
      const tableMatch = sql.match(/FROM\s+(\w+)/i);
      if (tableMatch) {
        const table = tableMatch[1];
        if (this.tables[table]) {
          // 返回第一个匹配项
          return this.tables[table][0] || null;
        }
      }
    }
    
    // 处理 COUNT(*)
    if (sql.includes('COUNT(*)')) {
      const tableMatch = sql.match(/FROM\s+(\w+)/i);
      if (tableMatch) {
        const table = tableMatch[1];
        if (this.tables[table]) {
          return { total: this.tables[table].length };
        }
      }
    }
    
    return null;
  }
  
  _all(sql, params) {
    // 解析简单的 SELECT 语句
    if (sql.includes('SELECT')) {
      const tableMatch = sql.match(/FROM\s+(\w+)/i);
      if (tableMatch) {
        const table = tableMatch[1];
        if (this.tables[table]) {
          // 返回所有数据
          return this.tables[table].slice();
        }
      }
    }
    
    return [];
  }
  
  _paramsToObject(sql, params) {
    // 简单实现：假设参数顺序与列顺序匹配
    const columnsMatch = sql.match(/\(([^)]+)\)/);
    if (!columnsMatch) return {};
    
    const columns = columnsMatch[1].split(',').map(col => col.trim());
    const obj = {};
    
    columns.forEach((col, index) => {
      if (params[index] !== undefined) {
        obj[col] = params[index];
      }
    });
    
    return obj;
  }
  
  exec(sql) {
    // 执行 SQL（简化）
    console.log('执行 SQL:', sql.substring(0, 100) + '...');
    return this;
  }
  
  pragma(command) {
    // 忽略 PRAGMA 命令
    return this;
  }
  
  transaction(fn) {
    // 简化的事务
    try {
      fn();
      return this;
    } catch (error) {
      throw error;
    }
  }
  
  close() {
    console.log('✅ 内存数据库连接已关闭');
  }
  
  backup() {
    console.log('📦 内存数据库备份完成');
    return 'memory_backup.json';
  }
}

// 创建单例实例
const database = new MemoryDatabase();

module.exports = database;