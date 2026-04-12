const database = require('../config/database');

class Tag {
  constructor() {
    this.db = database.getDB();
  }
  
  // 获取所有标签类别
  getAllCategories() {
    const stmt = this.db.prepare('SELECT * FROM tag_categories ORDER BY weight DESC');
    return stmt.all();
  }
  
  // 获取预定义标签
  getPredefinedTags(categoryId = null) {
    let sql = `
      SELECT 
        pt.id, pt.name, pt.description, pt.compatibility_matrix,
        tc.name as category_name, tc.weight as category_weight
      FROM predefined_tags pt
      JOIN tag_categories tc ON pt.category_id = tc.id
    `;
    
    const params = [];
    
    if (categoryId) {
      sql += ' WHERE pt.category_id = ?';
      params.push(categoryId);
    }
    
    sql += ' ORDER BY tc.weight DESC, pt.name ASC';
    
    const stmt = this.db.prepare(sql);
    const tags = stmt.all(...params);
    
    // 解析兼容性矩阵
    return tags.map(tag => ({
      ...tag,
      compatibility_matrix: this.parseCompatibilityMatrix(tag.compatibility_matrix)
    }));
  }
  
  // 解析兼容性矩阵
  parseCompatibilityMatrix(matrixJson) {
    try {
      return JSON.parse(matrixJson || '{}');
    } catch (e) {
      return {};
    }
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
        insertStmt.run(
          userId,
          tag.tag_id,
          tag.source || 'ai',
          tag.confidence || 1.0
        );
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
    
    const transaction = this.db.transaction(() => {
      for (const [category, data] of Object.entries(tagsData)) {
        stmt.run(
          userId,
          category,
          JSON.stringify(data),
          modelVersion
        );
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
      ORDER BY tc.weight DESC, ut.confidence DESC
    `);
    
    return stmt.all(userId);
  }
  
  // 获取用户的AI生成标签
  getUserAITags(userId) {
    const stmt = this.db.prepare(`
      SELECT category, tag_data, generated_at, model_version
      FROM ai_generated_tags 
      WHERE user_id = ?
      ORDER BY generated_at DESC
    `);
    
    const aiTags = stmt.all(userId);
    
    // 按类别分组最新标签
    const result = {};
    aiTags.forEach(tag => {
      if (!result[tag.category]) {
        try {
          result[tag.category] = JSON.parse(tag.tag_data);
          result[tag.category].generated_at = tag.generated_at;
          result[tag.category].model_version = tag.model_version;
        } catch (e) {
          result[tag.category] = { generated_at: tag.generated_at };
        }
      }
    });
    
    return result;
  }
  
  // 移除用户标签
  removeUserTag(userId, tagId) {
    const stmt = this.db.prepare(`
      DELETE FROM user_tags WHERE user_id = ? AND tag_id = ?
    `);
    
    return stmt.run(userId, tagId);
  }
  
  // 清空用户标签
  clearUserTags(userId) {
    const stmt = this.db.prepare('DELETE FROM user_tags WHERE user_id = ?');
    return stmt.run(userId);
  }
  
  // 根据标签匹配用户
  findUsersByTags(tagIds, limit = 100, excludeUserId = null) {
    if (!tagIds || tagIds.length === 0) {
      return [];
    }
    
    const placeholders = tagIds.map(() => '?').join(',');
    const params = [...tagIds];
    
    let excludeClause = '';
    if (excludeUserId) {
      excludeClause = 'AND u.id != ?';
      params.push(excludeUserId);
    }
    
    params.push(limit);
    
    const sql = `
      SELECT 
        u.id, u.nickname, u.avatar, u.age, u.city, u.gender,
        COUNT(DISTINCT ut.tag_id) as matched_tags_count,
        GROUP_CONCAT(DISTINCT pt.name) as matched_tags_names
      FROM users u
      JOIN user_tags ut ON u.id = ut.user_id
      JOIN predefined_tags pt ON ut.tag_id = pt.id
      WHERE ut.tag_id IN (${placeholders})
        ${excludeClause}
      GROUP BY u.id
      ORDER BY matched_tags_count DESC, u.created_at DESC
      LIMIT ?
    `;
    
    const stmt = this.db.prepare(sql);
    return stmt.all(...params);
  }
  
  // 计算标签相似度
  calculateTagSimilarity(user1Tags, user2Tags) {
    if (user1Tags.length === 0 || user2Tags.length === 0) {
      return 0.5; // 默认相似度
    }
    
    const tagIds1 = new Set(user1Tags.map(t => t.id));
    const tagIds2 = new Set(user2Tags.map(t => t.id));
    
    // 计算Jaccard相似度
    const intersection = new Set([...tagIds1].filter(id => tagIds2.has(id)));
    const union = new Set([...tagIds1, ...tagIds2]);
    
    return intersection.size / union.size;
  }
  
  // 获取标签匹配度矩阵
  getCompatibilityMatrix() {
    const tags = this.getPredefinedTags();
    const matrix = {};
    
    // 构建默认兼容性矩阵
    tags.forEach(tag1 => {
      matrix[tag1.id] = matrix[tag1.id] || {};
      tags.forEach(tag2 => {
        if (tag1.id === tag2.id) {
          matrix[tag1.id][tag2.id] = 1.0; // 相同标签完全匹配
        } else if (tag1.category_name === tag2.category_name) {
          // 同一类别的标签有基础匹配度
          matrix[tag1.id][tag2.id] = 0.7;
        } else {
          matrix[tag1.id][tag2.id] = 0.3; // 不同类别基础匹配度
        }
      });
    });
    
    return matrix;
  }
  
  // 基于兼容性矩阵计算匹配度
  calculateCompatibilityScore(user1Tags, user2Tags) {
    const matrix = this.getCompatibilityMatrix();
    
    let totalScore = 0;
    let totalPairs = 0;
    
    user1Tags.forEach(tag1 => {
      user2Tags.forEach(tag2 => {
        const compatibility = matrix[tag1.id]?.[tag2.id] || 0.5;
        const weight = (tag1.confidence + tag2.confidence) / 2;
        
        totalScore += compatibility * weight;
        totalPairs++;
      });
    });
    
    return totalPairs > 0 ? totalScore / totalPairs : 0.5;
  }
  
  // 获取热门标签
  getPopularTags(limit = 20) {
    const stmt = this.db.prepare(`
      SELECT 
        pt.id, pt.name, pt.description,
        tc.name as category,
        COUNT(ut.user_id) as user_count
      FROM user_tags ut
      JOIN predefined_tags pt ON ut.tag_id = pt.id
      JOIN tag_categories tc ON pt.category_id = tc.id
      GROUP BY pt.id
      ORDER BY user_count DESC
      LIMIT ?
    `);
    
    return stmt.all(limit);
  }
  
  // 搜索标签
  searchTags(query, limit = 20) {
    const stmt = this.db.prepare(`
      SELECT 
        pt.id, pt.name, pt.description,
        tc.name as category
      FROM predefined_tags pt
      JOIN tag_categories tc ON pt.category_id = tc.id
      WHERE pt.name LIKE ? OR pt.description LIKE ?
      ORDER BY tc.weight DESC, pt.name ASC
      LIMIT ?
    `);
    
    const searchTerm = `%${query}%`;
    return stmt.all(searchTerm, searchTerm, limit);
  }
}

module.exports = new Tag();