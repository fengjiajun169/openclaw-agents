const express = require('express');
const router = express.Router();
const profileController = require('../controllers/profileController');
const authController = require('../controllers/authController');

// 所有路由都需要认证
router.use(authController.verifyToken);

// 提交个人资料
router.post('/submit', profileController.submitProfile);

// 获取我的资料
router.get('/me', profileController.getMyProfile);

// 更新资料
router.put('/me', profileController.updateProfile);

// 上传照片
router.post('/photos', profileController.uploadPhoto);

// 设置头像
router.put('/avatar', profileController.setAvatar);

module.exports = router;