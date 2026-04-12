const User = require('../models/User');
const Tag = require('../models/Tag');
const fs = require('fs');
const path = require('path');

// 确保上传目录存在
const ensureUploadDir = () => {
  const uploadDir = process.env.UPLOAD_DIR || './uploads';
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  return uploadDir;
};

const profileController = {
  // 提交个人资料
  async submitProfile(req, res) {
    try {
      const userId = req.userId;
      const profileData = req.body;
      
      // 更新用户资料
      const updatedUser = User.update(userId, profileData);
      
      // 如果是第一次提交完整资料，生成AI标签
      if (profileData.description && profileData.description.length > 10) {
        // 这里应该调用AI服务生成标签
        // 为了演示，我们分配一些随机标签
        
        // 获取所有标签
        const allTags = Tag.getPredefinedTags();
        
        // 随机选择3-8个标签
        const tagCount = Math.floor(Math.random() * 6) + 3;
        const selectedTags = [];
        const usedIndices = new Set();
        
        while (selectedTags.length < tagCount) {
          const randomIndex = Math.floor(Math.random() * allTags.length);
          if (!usedIndices.has(randomIndex)) {
            usedIndices.add(randomIndex);
            selectedTags.push({
              tag_id: allTags[randomIndex].id,
              source: 'ai',
              confidence: 0.7 + Math.random() * 0.3 // 0.7-1.0
            });
          }
        }
        
        // 添加标签
        Tag.addUserTagsBatch(userId, selectedTags);
        
        // 生成模拟的AI标签数据
        const aiTags = {
          personality: {
            mbti: ['ISTJ', 'ISFJ', 'INFJ', 'INTJ'][Math.floor(Math.random() * 4)],
            big_five: {
              openness: Math.random(),
              conscientiousness: Math.random(),
              extraversion: Math.random(),
              agreeableness: Math.random(),
              neuroticism: Math.random()
            }
          },
          interests: ['运动', '音乐', '旅行'].slice(0, Math.floor(Math.random() * 3) + 1),
          values: ['家庭重要', '事业优先'][Math.floor(Math.random() * 2)],
          lifestyle: {
            schedule: Math.random() > 0.5 ? '早睡早起' : '夜猫子',
            diet: Math.random() > 0.5 ? '健康饮食' : '美食家'
          }
        };
        
        // 保存AI生成的标签
        Tag.saveAIGeneratedTags(userId, aiTags, '1.0');
      }
      
      // 获取完整的用户信息
      const fullUser = User.getUserWithTags(userId);
      
      res.json({
        success: true,
        message: '资料提交成功',
        user: fullUser
      });
    } catch (error) {
      console.error('Submit profile error:', error);
      res.status(500).json({
        success: false,
        message: '提交资料失败',
        error: error.message
      });
    }
  },
  
  // 获取我的资料
  async getMyProfile(req, res) {
    try {
      const userId = req.userId;
      const user = User.getUserWithTags(userId);
      
      if (!user) {
        return res.status(404).json({
          success: false,
          message: '用户不存在'
        });
      }
      
      res.json({
        success: true,
        profile: user
      });
    } catch (error) {
      console.error('Get profile error:', error);
      res.status(500).json({
        success: false,
        message: '获取资料失败',
        error: error.message
      });
    }
  },
  
  // 更新资料
  async updateProfile(req, res) {
    try {
      const userId = req.userId;
      const updateData = req.body;
      
      const updatedUser = User.update(userId, updateData);
      
      res.json({
        success: true,
        message: '资料更新成功',
        profile: updatedUser
      });
    } catch (error) {
      console.error('Update profile error:', error);
      res.status(500).json({
        success: false,
        message: '更新资料失败',
        error: error.message
      });
    }
  },
  
  // 上传照片
  async uploadPhoto(req, res) {
    try {
      const userId = req.userId;
      
      if (!req.files || !req.files.photo) {
        return res.status(400).json({
          success: false,
          message: '请选择要上传的照片'
        });
      }
      
      const photo = req.files.photo;
      const uploadDir = ensureUploadDir();
      
      // 生成唯一文件名
      const fileExt = path.extname(photo.name) || '.jpg';
      const fileName = `user_${userId}_${Date.now()}${fileExt}`;
      const filePath = path.join(uploadDir, fileName);
      
      // 移动文件
      await photo.mv(filePath);
      
      // 保存到数据库
      const photoUrl = `/uploads/${fileName}`;
      User.addPhoto(userId, photoUrl);
      
      res.json({
        success: true,
        message: '照片上传成功',
        photo_url: photoUrl
      });
    } catch (error) {
      console.error('Upload photo error:', error);
      res.status(500).json({
        success: false,
        message: '照片上传失败',
        error: error.message
      });
    }
  },
  
  // 设置头像
  async setAvatar(req, res) {
    try {
      const userId = req.userId;
      const { photo_url } = req.body;
      
      if (!photo_url) {
        return res.status(400).json({
          success: false,
          message: '请提供照片URL'
        });
      }
      
      User.setAvatar(userId, photo_url);
      
      res.json({
        success: true,
        message: '头像设置成功',
        avatar_url: photo_url
      });
    } catch (error) {
      console.error('Set avatar error:', error);
      res.status(500).json({
        success: false,
        message: '设置头像失败',
        error: error.message
      });
    }
  }
};

module.exports = profileController;