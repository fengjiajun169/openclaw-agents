const User = require('../models/User');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

// 生成JWT token
const generateToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET || 'your-super-secret-jwt-key',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// 验证token中间件（在其他控制器中使用）
const verifyToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET || 'your-super-secret-jwt-key');
  } catch (error) {
    return null;
  }
};

const authController = {
  // 微信小程序登录（模拟）
  async login(req, res) {
    try {
      const { code, userInfo } = req.body;
      
      // 在实际应用中，这里应该调用微信API换取openid
      // 为了演示，我们生成一个模拟的openid
      const mockOpenId = `mock_openid_${crypto.randomBytes(8).toString('hex')}`;
      
      // 检查用户是否已存在
      let user = User.findByOpenId(mockOpenId);
      
      if (!user) {
        // 新用户，创建账户
        user = User.create({
          wechat_openid: mockOpenId,
          nickname: userInfo?.nickName || '微信用户',
          avatar: userInfo?.avatarUrl || '',
          gender: userInfo?.gender === 1 ? 'male' : userInfo?.gender === 2 ? 'female' : 'other',
          age: 25, // 默认年龄
          city: userInfo?.city || '',
          job: '',
          education: '',
          description: '',
          preferences: {
            age_range: { min: 20, max: 35 },
            gender: userInfo?.gender === 1 ? 'female' : 'male',
            location: ''
          }
        });
      }
      
      // 生成JWT token
      const token = generateToken(user.id);
      
      res.json({
        success: true,
        token,
        user: {
          id: user.id,
          nickname: user.nickname,
          avatar: user.avatar,
          gender: user.gender,
          age: user.age,
          city: user.city,
          has_profile: !!user.description // 是否已填写完整资料
        }
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({
        success: false,
        message: '登录失败',
        error: error.message
      });
    }
  },
  
  // 用户注册（传统方式，备用）
  async register(req, res) {
    try {
      const { nickname, avatar, gender, age, city, password } = req.body;
      
      // 检查必要参数
      if (!nickname || !password) {
        return res.status(400).json({
          success: false,
          message: '昵称和密码不能为空'
        });
      }
      
      // 检查用户是否已存在（基于昵称）
      // 这里简化处理，实际应该检查唯一性
      
      // 创建用户（非微信用户）
      const mockOpenId = `email_${crypto.randomBytes(8).toString('hex')}`;
      const user = User.create({
        wechat_openid: mockOpenId,
        nickname,
        avatar: avatar || '',
        gender: gender || 'other',
        age: age || 25,
        city: city || '',
        job: '',
        education: '',
        description: '',
        preferences: {
          age_range: { min: 20, max: 35 },
          gender: gender === 'male' ? 'female' : 'male',
          location: ''
        }
      });
      
      // 生成token
      const token = generateToken(user.id);
      
      res.json({
        success: true,
        token,
        user: {
          id: user.id,
          nickname: user.nickname,
          avatar: user.avatar,
          gender: user.gender,
          age: user.age,
          city: user.city,
          has_profile: false
        }
      });
    } catch (error) {
      console.error('Register error:', error);
      res.status(500).json({
        success: false,
        message: '注册失败',
        error: error.message
      });
    }
  },
  
  // 获取当前用户信息
  async getCurrentUser(req, res) {
    try {
      // 从请求头获取token
      const token = req.headers.authorization?.replace('Bearer ', '');
      
      if (!token) {
        return res.status(401).json({
          success: false,
          message: '未提供认证token'
        });
      }
      
      // 验证token
      const decoded = verifyToken(token);
      if (!decoded) {
        return res.status(401).json({
          success: false,
          message: 'token无效或已过期'
        });
      }
      
      // 获取用户信息
      const user = User.getUserWithTags(decoded.userId);
      
      if (!user) {
        return res.status(404).json({
          success: false,
          message: '用户不存在'
        });
      }
      
      // 返回用户信息（隐藏敏感字段）
      const { preferences_json, ...userData } = user;
      
      res.json({
        success: true,
        user: userData
      });
    } catch (error) {
      console.error('Get current user error:', error);
      res.status(500).json({
        success: false,
        message: '获取用户信息失败',
        error: error.message
      });
    }
  },
  
  // 更新当前用户信息
  async updateCurrentUser(req, res) {
    try {
      // 从请求头获取token
      const token = req.headers.authorization?.replace('Bearer ', '');
      
      if (!token) {
        return res.status(401).json({
          success: false,
          message: '未提供认证token'
        });
      }
      
      // 验证token
      const decoded = verifyToken(token);
      if (!decoded) {
        return res.status(401).json({
          success: false,
          message: 'token无效或已过期'
        });
      }
      
      // 更新用户信息
      const updatedUser = User.update(decoded.userId, req.body);
      
      res.json({
        success: true,
        message: '用户信息更新成功',
        user: updatedUser
      });
    } catch (error) {
      console.error('Update current user error:', error);
      res.status(500).json({
        success: false,
        message: '更新用户信息失败',
        error: error.message
      });
    }
  },
  
  // 注销登录
  async logout(req, res) {
    try {
      // 在实际应用中，可能需要将token加入黑名单
      // 这里简单返回成功
      res.json({
        success: true,
        message: '注销成功'
      });
    } catch (error) {
      console.error('Logout error:', error);
      res.status(500).json({
        success: false,
        message: '注销失败',
        error: error.message
      });
    }
  }
};

// 导出验证中间件供其他路由使用
authController.verifyToken = (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: '请先登录'
      });
    }
    
    const decoded = verifyToken(token);
    if (!decoded) {
      return res.status(401).json({
        success: false,
        message: '登录已过期，请重新登录'
      });
    }
    
    // 将用户ID添加到请求对象
    req.userId = decoded.userId;
    next();
  } catch (error) {
    console.error('Token verification error:', error);
    res.status(401).json({
      success: false,
      message: '认证失败',
      error: error.message
    });
  }
};

module.exports = authController;