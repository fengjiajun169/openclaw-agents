const User = require('../models/User');
const Tag = require('../models/Tag');
const database = require('../config/database');

class MatchingService {
  constructor() {
    this.db = database.getDB();
  }
  
  // 获取推荐用户
  async getRecommendations(userId, limit = 20) {
    const user = User.getUserWithTags(userId);
    if (!user) {
      return [];
    }
    
    // 获取用户标签
    const userTags = Tag.getUserTags(userId);
    const tagIds = userTags.map(tag => tag.id);
    
    // 排除已经交互过的用户
    const excludedUsers = await this.getExcludedUsers(userId);
    
    // 如果有标签，基于标签匹配
    let recommendations = [];
    
    if (tagIds.length > 0) {
      recommendations = Tag.findUsersByTags(tagIds, limit * 2, userId);
      
      // 计算匹配度
      recommendations = recommendations.map(rec => {
        // 排除已交互用户
        if (excludedUsers.has(rec.id)) {
          return null;
        }
        
        // 计算匹配度
        const matchScore = this.calculateMatchScore(user, rec);
        
        return {
          ...rec,
          match_score: matchScore,
          match_reasons: this.generateMatchReasons(userTags, rec.matched_tags_names)
        };
      }).filter(rec => rec !== null);
    }
    
    // 如果推荐不足，补充随机用户
    if (recommendations.length < limit) {
      const additional = await this.getRandomUsers(userId, limit - recommendations.length, excludedUsers);
      recommendations.push(...additional);
    }
    
    // 按匹配度排序并限制数量
    recommendations.sort((a, b) => b.match_score - a.match_score);
    return recommendations.slice(0, limit);
  }
  
  // 计算匹配度
  calculateMatchScore(user1, user2) {
    let score = 0.5; // 基础分
    
    // 年龄匹配（年龄差越小越好）
    const ageDiff = Math.abs((user1.age || 25) - (user2.age || 25));
    const ageScore = Math.max(0, 1 - ageDiff / 20); // 20岁以内递减
    score += ageScore * 0.2;
    
    // 城市匹配
    if (user1.city && user2.city && user1.city === user2.city) {
      score += 0.3;
    }
    
    // 标签匹配
    if (user2.matched_tags_count) {
      const tagScore = Math.min(user2.matched_tags_count / 10, 0.4); // 最多0.4分
      score += tagScore;
    }
    
    // 确保在0-1之间
    return Math.min(Math.max(score, 0), 1);
  }
  
  // 生成匹配理由
  generateMatchReasons(userTags, matchedTags) {
    const reasons = [];
    
    if (matchedTags) {
      const tags = matchedTags.split(',');
      if (tags.length > 0) {
        reasons.push(`有共同的兴趣：${tags.slice(0, 3).join('、')}`);
      }
    }
    
    // 添加一些通用理由
    const genericReasons = [
      '你们可能有相似的价值观',
      '生活方式很匹配',
      '性格互补'
    ];
    
    if (reasons.length < 2) {
      reasons.push(genericReasons[Math.floor(Math.random() * genericReasons.length)]);
    }
    
    return reasons;
  }
  
  // 获取排除的用户（已经交互过的）
  async getExcludedUsers(userId) {
    const stmt = this.db.prepare(`
      SELECT DISTINCT to_user_id 
      FROM interactions 
      WHERE from_user_id = ? AND action IN ('like', 'super_like', 'skip')
      UNION
      SELECT DISTINCT from_user_id 
      FROM matches 
      WHERE (user1_id = ? OR user2_id = ?) AND status IN ('accepted', 'rejected', 'matched')
    `);
    
    const rows = stmt.all(userId, userId, userId);
    return new Set(rows.map(row => row.to_user_id || row.from_user_id));
  }
  
  // 获取随机用户
  async getRandomUsers(userId, limit, excludedUsers) {
    const excludedList = Array.from(excludedUsers);
    const placeholders = excludedList.map(() => '?').join(',');
    
    let sql = `
      SELECT id, nickname, avatar, age, city, gender
      FROM users
      WHERE id != ?
    `;
    
    const params = [userId];
    
    if (excludedList.length > 0) {
      sql += ` AND id NOT IN (${placeholders})`;
      params.push(...excludedList);
    }
    
    // 性别偏好（简化：异性匹配）
    sql += ` AND gender != (SELECT gender FROM users WHERE id = ?)`;
    params.push(userId);
    
    sql += ` ORDER BY RANDOM() LIMIT ?`;
    params.push(limit);
    
    const stmt = this.db.prepare(sql);
    const users = stmt.all(...params);
    
    return users.map(user => ({
      ...user,
      match_score: 0.3 + Math.random() * 0.2, // 0.3-0.5的随机分
      match_reasons: ['新人推荐，试试看吧']
    }));
  }
  
  // 记录交互
  recordInteraction(fromUserId, toUserId, action) {
    const stmt = this.db.prepare(`
      INSERT INTO interactions (from_user_id, to_user_id, action)
      VALUES (?, ?, ?)
    `);
    
    return stmt.run(fromUserId, toUserId, action);
  }
  
  // 检查是否匹配
  checkMatch(user1Id, user2Id) {
    // 检查是否互相喜欢
    const stmt = this.db.prepare(`
      SELECT 
        EXISTS(SELECT 1 FROM interactions WHERE from_user_id = ? AND to_user_id = ? AND action IN ('like', 'super_like')) as user1_likes_user2,
        EXISTS(SELECT 1 FROM interactions WHERE from_user_id = ? AND to_user_id = ? AND action IN ('like', 'super_like')) as user2_likes_user1
    `);
    
    const result = stmt.get(user1Id, user2Id, user2Id, user1Id);
    
    return result.user1_likes_user2 && result.user2_likes_user1;
  }
  
  // 创建匹配记录
  createMatch(user1Id, user2Id) {
    // 确保 user1Id < user2Id
    const [uid1, uid2] = user1Id < user2Id ? [user1Id, user2Id] : [user2Id, user1Id];
    
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO matches (user1_id, user2_id, match_score, status)
      VALUES (?, ?, ?, 'matched')
    `);
    
    // 计算匹配度
    const user1 = User.getUserWithTags(uid1);
    const user2 = User.getUserWithTags(uid2);
    const score = this.calculateMatchScore(user1, user2);
    
    return stmt.run(uid1, uid2, score);
  }
}

const matchingService = new MatchingService();

const matchingController = {
  // 获取推荐用户
  async getRecommendations(req, res) {
    try {
      const userId = req.userId;
      const limit = parseInt(req.query.limit) || 20;
      
      const recommendations = await matchingService.getRecommendations(userId, limit);
      
      res.json({
        success: true,
        recommendations,
        count: recommendations.length
      });
    } catch (error) {
      console.error('Get recommendations error:', error);
      res.status(500).json({
        success: false,
        message: '获取推荐失败',
        error: error.message
      });
    }
  },
  
  // 喜欢用户
  async likeUser(req, res) {
    try {
      const fromUserId = req.userId;
      const toUserId = parseInt(req.params.userId);
      
      if (!toUserId) {
        return res.status(400).json({
          success: false,
          message: '请指定用户ID'
        });
      }
      
      // 记录喜欢
      matchingService.recordInteraction(fromUserId, toUserId, 'like');
      
      // 检查是否匹配
      const isMatch = matchingService.checkMatch(fromUserId, toUserId);
      
      if (isMatch) {
        // 创建匹配记录
        matchingService.createMatch(fromUserId, toUserId);
        
        // 获取对方信息
        const matchedUser = User.findById(toUserId);
        
        res.json({
          success: true,
          message: '恭喜！你们互相喜欢，匹配成功！',
          is_match: true,
          matched_user: {
            id: matchedUser.id,
            nickname: matchedUser.nickname,
            avatar: matchedUser.avatar
          }
        });
      } else {
        res.json({
          success: true,
          message: '喜欢已发送',
          is_match: false
        });
      }
    } catch (error) {
      console.error('Like user error:', error);
      res.status(500).json({
        success: false,
        message: '操作失败',
        error: error.message
      });
    }
  },
  
  // 超级喜欢
  async superLikeUser(req, res) {
    try {
      const fromUserId = req.userId;
      const toUserId = parseInt(req.params.userId);
      
      if (!toUserId) {
        return res.status(400).json({
          success: false,
          message: '请指定用户ID'
        });
      }
      
      // 记录超级喜欢
      matchingService.recordInteraction(fromUserId, toUserId, 'super_like');
      
      res.json({
        success: true,
        message: '超级喜欢已发送'
      });
    } catch (error) {
      console.error('Super like user error:', error);
      res.status(500).json({
        success: false,
        message: '操作失败',
        error: error.message
      });
    }
  },
  
  // 跳过用户
  async skipUser(req, res) {
    try {
      const fromUserId = req.userId;
      const toUserId = parseInt(req.params.userId);
      
      if (!toUserId) {
        return res.status(400).json({
          success: false,
          message: '请指定用户ID'
        });
      }
      
      // 记录跳过
      matchingService.recordInteraction(fromUserId, toUserId, 'skip');
      
      res.json({
        success: true,
        message: '已跳过'
      });
    } catch (error) {
      console.error('Skip user error:', error);
      res.status(500).json({
        success: false,
        message: '操作失败',
        error: error.message
      });
    }
  },
  
  // 获取匹配列表
  async getMatches(req, res) {
    try {
      const userId = req.userId;
      
      const stmt = this.db.prepare(`
        SELECT 
          m.*,
          CASE 
            WHEN m.user1_id = ? THEN u2.id
            ELSE u1.id
          END as matched_user_id,
          CASE 
            WHEN m.user1_id = ? THEN u2.nickname
            ELSE u1.nickname
          END as matched_user_nickname,
          CASE 
            WHEN m.user1_id = ? THEN u2.avatar
            ELSE u1.avatar
          END as matched_user_avatar
        FROM matches m
        LEFT JOIN users u1 ON m.user1_id = u1.id
        LEFT JOIN users u2 ON m.user2_id = u2.id
        WHERE (m.user1_id = ? OR m.user2_id = ?) 
          AND m.status = 'matched'
        ORDER BY m.created_at DESC
      `);
      
      const matches = stmt.all(userId, userId, userId, userId, userId);
      
      // 格式化返回数据
      const formattedMatches = matches.map(match => ({
        id: match.id,
        match_score: match.match_score,
        created_at: match.created_at,
        matched_user: {
          id: match.matched_user_id,
          nickname: match.matched_user_nickname,
          avatar: match.matched_user_avatar
        }
      }));
      
      res.json({
        success: true,
        matches: formattedMatches,
        count: formattedMatches.length
      });
    } catch (error) {
      console.error('Get matches error:', error);
      res.status(500).json({
        success: false,
        message: '获取匹配列表失败',
        error: error.message
      });
    }
  },
  
  // 获取喜欢我的人
  async getLikedMe(req, res) {
    try {
      const userId = req.userId;
      
      const stmt = this.db.prepare(`
        SELECT 
          i.from_user_id,
          u.nickname,
          u.avatar,
          u.age,
          u.city,
          i.action,
          i.created_at
        FROM interactions i
        JOIN users u ON i.from_user_id = u.id
        WHERE i.to_user_id = ? AND i.action IN ('like', 'super_like')
          AND NOT EXISTS (
            SELECT 1 FROM interactions i2 
            WHERE i2.from_user_id = ? AND i2.to_user_id = i.from_user_id 
              AND i2.action IN ('like', 'super_like', 'skip')
          )
        ORDER BY i.created_at DESC
      `);
      
      const likes = stmt.all(userId, userId);
      
      res.json({
        success: true,
        likes,
        count: likes.length
      });
    } catch (error) {
      console.error('Get liked me error:', error);
      res.status(500).json({
        success: false,
        message: '获取喜欢我的人失败',
        error: error.message
      });
    }
  }
};

// 注入db实例
matchingController.db = database.getDB();

module.exports = matchingController;