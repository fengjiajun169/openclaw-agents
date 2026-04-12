/**
 * 小程序配置文件
 * 根据实际环境修改配置
 */

// 开发环境配置
const devConfig = {
  // API基础地址
  apiBase: 'http://localhost:3000/api',
  
  // 上传文件地址
  uploadUrl: 'http://localhost:3000/uploads',
  
  // WebSocket地址（聊天功能）
  wsUrl: 'ws://localhost:3000',
  
  // 调试模式
  debug: true,
  
  // 版本信息
  version: '1.0.0-dev'
};

// 生产环境配置
const prodConfig = {
  apiBase: 'https://api.yourdomain.com/api',
  uploadUrl: 'https://api.yourdomain.com/uploads',
  wsUrl: 'wss://api.yourdomain.com',
  debug: false,
  version: '1.0.0'
};

// 根据编译环境选择配置
const config = process.env.NODE_ENV === 'production' ? prodConfig : devConfig;

// 导出配置
module.exports = {
  // 基础配置
  apiBase: config.apiBase,
  uploadUrl: config.uploadUrl,
  wsUrl: config.wsUrl,
  debug: config.debug,
  version: config.version,
  
  // API接口路径
  api: {
    // 认证
    login: '/auth/login',
    register: '/auth/register',
    getUserInfo: '/auth/me',
    
    // 个人资料
    submitProfile: '/profile/submit',
    getProfile: '/profile/me',
    uploadPhoto: '/profile/photos',
    setAvatar: '/profile/avatar',
    
    // 匹配推荐
    getRecommendations: '/matching/recommend',
    likeUser: '/matching/like',
    skipUser: '/matching/skip',
    superLikeUser: '/matching/super-like',
    getMatches: '/matching/matches',
    getLikedMe: '/matching/liked-me',
    
    // 标签
    getTags: '/tags/predefined',
    generateTags: '/tags/generate',
    
    // 聊天
    getConversations: '/chat/conversations',
    getMessages: '/chat/messages',
    sendMessage: '/chat/message',
    markRead: '/chat/mark-read'
  },
  
  // 页面路径
  pages: {
    index: '/pages/index/index',
    profile: '/pages/profile/profile',
    discovery: '/pages/discovery/discovery',
    chat: '/pages/chat/chat',
    chatDetail: '/pages/chat/detail/detail',
    me: '/pages/me/me',
    settings: '/pages/me/settings/settings',
    matches: '/pages/me/matches/matches'
  },
  
  // 应用信息
  appInfo: {
    name: 'AI相亲',
    slogan: '智能匹配，遇见对的人',
    description: '基于AI技术的智能相亲平台，通过大数据分析和机器学习为你推荐最合适的另一半。'
  },
  
  // 功能开关
  features: {
    aiTagGeneration: true,      // AI标签生成
    superLike: true,            // 超级喜欢
    chat: true,                 // 聊天功能
    voiceMessage: false,        // 语音消息（待开发）
    videoCall: false            // 视频通话（待开发）
  },
  
  // 限制配置
  limits: {
    maxPhotos: 9,               // 最大照片数
    minDescription: 20,         // 最小自我介绍字数
    maxDescription: 500,        // 最大自我介绍字数
    dailyLikes: 100,            // 每日喜欢次数限制
    dailySuperLikes: 5          // 每日超级喜欢次数限制
  },
  
  // 样式配置
  style: {
    primaryColor: '#FF4D94',    // 主色调（粉色）
    secondaryColor: '#4A90E2',  // 辅助色（蓝色）
    successColor: '#52C41A',    // 成功色（绿色）
    warningColor: '#FAAD14',    // 警告色（橙色）
    errorColor: '#FF4D4F',      // 错误色（红色）
    textColor: '#333333',       // 主要文字色
    secondaryTextColor: '#666666', // 次要文字色
    backgroundColor: '#F5F5F5', // 背景色
    cardBackgroundColor: '#FFFFFF', // 卡片背景色
    borderColor: '#E8E8E8'      // 边框色
  },
  
  // 匹配算法配置
  matching: {
    minScore: 0.3,              // 最小匹配度
    batchSize: 20,              // 每次加载数量
    cacheTime: 3600,            // 缓存时间（秒）
    refreshInterval: 300        // 刷新间隔（秒）
  }
};