const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// 微信小程序登录
router.post('/login', authController.login);

// 用户注册
router.post('/register', authController.register);

// 获取当前用户信息
router.get('/me', authController.getCurrentUser);

// 更新用户信息
router.put('/me', authController.updateCurrentUser);

// 注销登录
router.post('/logout', authController.logout);

module.exports = router;