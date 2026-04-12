const express = require('express');
const router = express.Router();
const matchingController = require('../controllers/matchingController');
const authController = require('../controllers/authController');

// 所有路由都需要认证
router.use(authController.verifyToken);

// 获取推荐用户
router.get('/recommend', matchingController.getRecommendations);

// 喜欢用户
router.post('/like/:userId', matchingController.likeUser);

// 超级喜欢
router.post('/super-like/:userId', matchingController.superLikeUser);

// 跳过用户
router.post('/skip/:userId', matchingController.skipUser);

// 获取匹配列表
router.get('/matches', matchingController.getMatches);

// 获取喜欢我的人
router.get('/liked-me', matchingController.getLikedMe);

module.exports = router;