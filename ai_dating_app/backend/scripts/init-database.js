#!/usr/bin/env node

/**
 * 初始化数据库脚本
 * 用法: node scripts/init-database.js
 */

const database = require('../config/database');
const User = require('../models/User');
const Tag = require('../models/Tag');

async function initializeDatabase() {
  console.log('🚀 开始初始化AI相亲小程序数据库...\n');
  
  try {
    // 初始化数据库结构
    database.initialize();
    
    console.log('✅ 数据库结构初始化完成');
    
    // 创建测试用户（可选）
    if (process.argv.includes('--seed')) {
      await seedTestData();
    }
    
    console.log('\n🎉 数据库初始化完成！');
    console.log('📊 数据库文件位置:', require('path').resolve(__dirname, '../../data/ai_dating.db'));
    console.log('\n接下来可以启动服务器:');
    console.log('  cd backend && npm start');
    
  } catch (error) {
    console.error('❌ 数据库初始化失败:', error);
    process.exit(1);
  }
}

async function seedTestData() {
  console.log('\n🌱 开始生成测试数据...');
  
  try {
    // 创建一些测试用户
    const testUsers = [
      {
        wechat_openid: 'test_user_1',
        nickname: '小明',
        avatar: 'https://randomuser.me/api/portraits/men/1.jpg',
        gender: 'male',
        age: 28,
        city: '北京',
        job: '软件工程师',
        education: '硕士',
        height: 175,
        weight: 70,
        description: '喜欢编程、旅行和美食的IT男，希望找到有共同爱好的另一半。'
      },
      {
        wechat_openid: 'test_user_2',
        nickname: '小美',
        avatar: 'https://randomuser.me/api/portraits/women/2.jpg',
        gender: 'female',
        age: 26,
        city: '上海',
        job: '设计师',
        education: '本科',
        height: 165,
        weight: 50,
        description: '热爱生活、喜欢艺术和旅行的设计师，期待遇见有趣的灵魂。'
      },
      {
        wechat_openid: 'test_user_3',
        nickname: '张三',
        avatar: 'https://randomuser.me/api/portraits/men/3.jpg',
        gender: 'male',
        age: 30,
        city: '深圳',
        job: '产品经理',
        education: '硕士',
        height: 180,
        weight: 75,
        description: '对科技和创业充满热情，喜欢户外运动和阅读。'
      },
      {
        wechat_openid: 'test_user_4',
        nickname: '李四',
        avatar: 'https://randomuser.me/api/portraits/women/4.jpg',
        gender: 'female',
        age: 27,
        city: '广州',
        job: '教师',
        education: '本科',
        height: 162,
        weight: 52,
        description: '温柔耐心的教师，喜欢音乐、电影和烹饪。'
      }
    ];
    
    // 创建用户
    const createdUsers = [];
    for (const userData of testUsers) {
      const user = User.create(userData);
      createdUsers.push(user);
      console.log(`  创建用户: ${user.nickname} (ID: ${user.id})`);
    }
    
    // 为测试用户分配标签
    console.log('\n  为用户分配标签...');
    
    const allTags = Tag.getPredefinedTags();
    
    createdUsers.forEach((user, index) => {
      // 每个用户分配3-6个随机标签
      const tagCount = Math.floor(Math.random() * 4) + 3;
      const selectedTags = [];
      const usedIndices = new Set();
      
      while (selectedTags.length < tagCount) {
        const randomIndex = Math.floor(Math.random() * allTags.length);
        if (!usedIndices.has(randomIndex)) {
          usedIndices.add(randomIndex);
          selectedTags.push({
            tag_id: allTags[randomIndex].id,
            source: 'ai',
            confidence: 0.7 + Math.random() * 0.3
          });
        }
      }
      
      Tag.addUserTagsBatch(user.id, selectedTags);
      console.log(`    用户 ${user.nickname}: ${tagCount} 个标签`);
    });
    
    console.log('\n✅ 测试数据生成完成');
    console.log('\n📋 测试用户登录信息:');
    console.log('  小明 - wechat_openid: test_user_1');
    console.log('  小美 - wechat_openid: test_user_2');
    console.log('  张三 - wechat_openid: test_user_3');
    console.log('  李四 - wechat_openid: test_user_4');
    
  } catch (error) {
    console.error('❌ 生成测试数据失败:', error);
  }
}

// 运行初始化
if (require.main === module) {
  initializeDatabase();
}

module.exports = { initializeDatabase, seedTestData };