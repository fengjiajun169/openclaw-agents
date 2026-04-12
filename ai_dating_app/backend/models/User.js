const database = require('../config/database');

class User {
  constructor() {
    this.db = database.getDB();
  }
  
  // 创建用户
  create(userData) {
    const {
      wechat_openid,
      nickname,
      avatar = '',
      gender = 'other',
      age = 25,
      city = '',
      job = '',
      education = '',
      height = 0,
      weight = 0,
      description = '',
      preferences = {}
    } = userData;
    
    const stmt = this.db.prepare(`
      INSERT INTO users (
        wechat_openid, nickname, avatar, gender, age, city, job, 
        education, height, weight, description, preferences_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const info = stmt.run(
      wechat_openid,
      nickname,
      avatar,
      gender,
      age,
      city,
      job,
      education,
      height,
      weight,
      description,
      JSON.stringify(preferences)
    );
    
    return this.findById(info.lastInsertRowid);
  }
  
  // 根据ID查找用户
  findById(id) {
    const stmt = this.db.prepare('SELECT * FROM users WHERE id = ?');
    const user = stmt.get(id);
    
    if (user && user.preferences_json) {
      try {
        user.preferences = JSON.parse(user.preferences_json);
      } catch (e) {
        user.preferences = {};
      }
      delete user.preferences_json;
    }
    
    return user;
  }
  
  // 根据微信OpenID查找用户
  findByOpenId(openid) {
    const stmt = this.db.prepare('SELECT * FROM users WHERE wechat_openid = ?');
    const user = stmt.get(openid);
    
    if (user && user.preferences_json) {
      try {
        user.preferences = JSON.parse(user.preferences_json);
      } catch (e) {
        user.preferences = {};
      }
      delete user.preferences_json;
    }
    
    return user;
  }
  
  // 更新用户信息
  update(id, updateData) {
    const fields = [];
    const values = [];
    
    // 构建动态更新语句
    const allowedFields = [
      'nickname', 'avatar', 'gender', 'age', 'city', 'job',
      'education', 'height', 'weight', 'description', 'preferences'
    ];
    
    allowedFields.forEach(field => {
      if (updateData[field] !== undefined) {
        if (field === 'preferences') {
          fields.push('preferences_json = ?');
          values.push(JSON.stringify(updateData[field]));
        } else {
          fields.push(`${field} = ?`);
          values.push(updateData[field]);
        }
      }
    });
    
    if (fields.length === 0) {
      return this.findById(id);
    }
    
    // 添加更新时间戳
    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);
    
    const sql = `UPDATE users SET ${fields.join(', ')} WHERE id = ?`;
    const stmt = this.db.prepare(sql);
    stmt.run(...values);
    
    return this.findById(id);
  }
  
  // 删除用户（软删除标记）
  delete(id) {
    // 实际应用中应该软删除
    const stmt = this.db.prepare('DELETE FROM users WHERE id = ?');
    return stmt.run(id);
  }
  
  // 获取用户列表（分页）
  findAll(page = 1, limit = 20, filters = {}) {
    const offset = (page - 1) * limit;
    const conditions = [];
    const params = [];
    
    // 构建过滤条件
    if (filters.gender) {
      conditions.push('gender = ?');
      params.push(filters.gender);
    }
    
    if (filters.city) {
      conditions.push('city LIKE ?');
      params.push(`%${filters.city}%`);
    }
    
    if (filters.minAge) {
      conditions.push('age >= ?');
      params.push(filters.minAge);
    }
    
    if (filters.maxAge) {
      conditions.push('age <= ?');
      params.push(filters.maxAge);
    }
    
    // 构建查询
    let whereClause = '';
    if (conditions.length > 0) {
      whereClause = 'WHERE ' + conditions.join(' AND ');
    }
    
    // 查询数据
    const dataStmt = this.db.prepare(`
      SELECT id, nickname, avatar, gender, age, city, job, created_at
      FROM users
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `);
    
    // 查询总数
    const countStmt = this.db.prepare(`
      SELECT COUNT(*) as total FROM users ${whereClause}
    `);
    
    const dataParams = [...params, limit, offset];
    const countParams = [...params];
    
    const users = dataStmt.all(...dataParams);
    const countResult = countStmt.get(...countParams);
    
    // 处理JSON字段
    const processedUsers = users.map(user => ({
      ...user,
      preferences: {}
    }));
    
    return {
      users: processedUsers,
      total: countResult.total,
      page,
      limit,
      totalPages: Math.ceil(countResult.total / limit)
    };
  }
  
  // 搜索用户
  search(query, page = 1, limit = 20) {
    const offset = (page - 1) * limit;
    
    const stmt = this.db.prepare(`
      SELECT id, nickname, avatar, gender, age, city, job, description
      FROM users
      WHERE nickname LIKE ? OR city LIKE ? OR job LIKE ? OR description LIKE ?
      ORDER BY 
        CASE 
          WHEN nickname LIKE ? THEN 1
          WHEN city LIKE ? THEN 2
          WHEN job LIKE ? THEN 3
          ELSE 4
        END
      LIMIT ? OFFSET ?
    `);
    
    const searchTerm = `%${query}%`;
    const users = stmt.all(
      searchTerm, searchTerm, searchTerm, searchTerm,
      searchTerm, searchTerm, searchTerm,
      limit, offset
    );
    
    // 查询总数
    const countStmt = this.db.prepare(`
      SELECT COUNT(*) as total 
      FROM users
      WHERE nickname LIKE ? OR city LIKE ? OR job LIKE ? OR description LIKE ?
    `);
    
    const countResult = countStmt.get(searchTerm, searchTerm, searchTerm, searchTerm);
    
    return {
      users,
      total: countResult.total,
      page,
      limit,
      totalPages: Math.ceil(countResult.total / limit)
    };
  }
  
  // 获取用户的完整信息（包括标签）
  getUserWithTags(userId) {
    const user = this.findById(userId);
    if (!user) return null;
    
    // 获取用户标签
    const tagStmt = this.db.prepare(`
      SELECT 
        pt.id, pt.name, pt.description, 
        tc.name as category,
        ut.confidence, ut.source,
        ut.created_at
      FROM user_tags ut
      JOIN predefined_tags pt ON ut.tag_id = pt.id
      JOIN tag_categories tc ON pt.category_id = tc.id
      WHERE ut.user_id = ?
      ORDER BY tc.weight DESC, ut.confidence DESC
    `);
    
    user.tags = tagStmt.all(userId);
    
    // 获取AI生成的详细标签
    const aiTagStmt = this.db.prepare(`
      SELECT category, tag_data 
      FROM ai_generated_tags 
      WHERE user_id = ?
      ORDER BY generated_at DESC
    `);
    
    const aiTags = aiTagStmt.all(userId);
    user.ai_tags = {};
    
    aiTags.forEach(tag => {
      try {
        user.ai_tags[tag.category] = JSON.parse(tag.tag_data);
      } catch (e) {
        user.ai_tags[tag.category] = {};
      }
    });
    
    // 获取用户照片
    const photoStmt = this.db.prepare(`
      SELECT photo_url, is_avatar, sort_order
      FROM user_photos
      WHERE user_id = ?
      ORDER BY is_avatar DESC, sort_order ASC
    `);
    
    user.photos = photoStmt.all(userId);
    
    return user;
  }
  
  // 添加用户照片
  addPhoto(userId, photoUrl, isAvatar = false) {
    const stmt = this.db.prepare(`
      INSERT INTO user_photos (user_id, photo_url, is_avatar)
      VALUES (?, ?, ?)
    `);
    
    return stmt.run(userId, photoUrl, isAvatar ? 1 : 0);
  }
  
  // 设置用户头像
  setAvatar(userId, photoUrl) {
    // 先重置所有头像标记
    const resetStmt = this.db.prepare(`
      UPDATE user_photos SET is_avatar = 0 WHERE user_id = ?
    `);
    resetStmt.run(userId);
    
    // 查找或创建新头像记录
    const findStmt = this.db.prepare(`
      SELECT id FROM user_photos WHERE user_id = ? AND photo_url = ?
    `);
    
    const existing = findStmt.get(userId, photoUrl);
    
    if (existing) {
      // 更新现有照片为头像
      const updateStmt = this.db.prepare(`
        UPDATE user_photos SET is_avatar = 1 WHERE id = ?
      `);
      updateStmt.run(existing.id);
    } else {
      // 添加新照片并设为头像
      this.addPhoto(userId, photoUrl, true);
    }
    
    // 更新用户表的avatar字段
    const updateUserStmt = this.db.prepare(`
      UPDATE users SET avatar = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `);
    
    return updateUserStmt.run(photoUrl, userId);
  }
}

module.exports = new User();