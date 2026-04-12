// app.js - 小程序入口文件
const config = require('./config.js');

App({
  // 全局数据
  globalData: {
    userInfo: null,           // 用户信息
    token: null,              // 登录凭证
    systemInfo: null,         // 系统信息
    hasUserInfo: false,       // 是否已获取用户信息
    location: null,           // 地理位置
    networkType: 'unknown'    // 网络类型
  },

  // 生命周期 - 小程序初始化
  onLaunch(options) {
    console.log('🎉 AI相亲小程序启动', config.version);
    
    // 获取系统信息
    this.getSystemInfo();
    
    // 检查登录状态
    this.checkLoginStatus();
    
    // 监听网络状态
    this.listenNetwork();
    
    // 获取地理位置（需要用户授权）
    this.getLocation();
    
    // 显示启动信息
    if (config.debug) {
      console.log('🔧 调试模式已启用');
      console.log('📡 API地址:', config.apiBase);
    }
  },

  // 生命周期 - 小程序显示
  onShow(options) {
    console.log('📱 小程序显示', options);
    
    // 检查更新
    this.checkUpdate();
    
    // 更新用户状态
    if (this.globalData.token) {
      this.getUserInfo();
    }
  },

  // 生命周期 - 小程序隐藏
  onHide() {
    console.log('🔒 小程序隐藏');
  },

  // 生命周期 - 小程序错误
  onError(msg) {
    console.error('❌ 小程序错误:', msg);
    
    // 错误上报
    this.reportError(msg);
  },

  // 获取系统信息
  getSystemInfo() {
    try {
      const systemInfo = wx.getSystemInfoSync();
      this.globalData.systemInfo = systemInfo;
      console.log('📱 系统信息:', systemInfo);
    } catch (error) {
      console.error('获取系统信息失败:', error);
    }
  },

  // 检查登录状态
  checkLoginStatus() {
    try {
      const token = wx.getStorageSync('token');
      const userInfo = wx.getStorageSync('userInfo');
      
      if (token && userInfo) {
        this.globalData.token = token;
        this.globalData.userInfo = userInfo;
        this.globalData.hasUserInfo = true;
        console.log('✅ 已登录:', userInfo.nickname);
      } else {
        console.log('⚠️ 未登录，需要引导登录');
      }
    } catch (error) {
      console.error('检查登录状态失败:', error);
    }
  },

  // 微信登录
  wxLogin() {
    return new Promise((resolve, reject) => {
      wx.login({
        success: (res) => {
          if (res.code) {
            console.log('微信登录成功，code:', res.code);
            resolve(res.code);
          } else {
            console.error('微信登录失败:', res);
            reject(new Error('微信登录失败'));
          }
        },
        fail: (error) => {
          console.error('微信登录异常:', error);
          reject(error);
        }
      });
    });
  },

  // 获取用户信息
  getUserInfo() {
    return new Promise((resolve, reject) => {
      if (this.globalData.hasUserInfo && this.globalData.userInfo) {
        resolve(this.globalData.userInfo);
        return;
      }

      wx.getUserProfile({
        desc: '用于完善会员资料',
        success: (res) => {
          const userInfo = res.userInfo;
          this.globalData.userInfo = userInfo;
          this.globalData.hasUserInfo = true;
          
          // 保存到本地存储
          wx.setStorageSync('userInfo', userInfo);
          
          console.log('✅ 获取用户信息成功:', userInfo);
          resolve(userInfo);
        },
        fail: (error) => {
          console.error('获取用户信息失败:', error);
          reject(error);
        }
      });
    });
  },

  // API请求封装
  request(url, method = 'GET', data = null, headers = {}) {
    return new Promise((resolve, reject) => {
      // 添加认证token
      const requestHeaders = {
        'Content-Type': 'application/json',
        ...headers
      };
      
      if (this.globalData.token) {
        requestHeaders['Authorization'] = `Bearer ${this.globalData.token}`;
      }
      
      // 构建完整URL
      const fullUrl = url.startsWith('http') ? url : `${config.apiBase}${url}`;
      
      console.log(`📡 ${method} ${fullUrl}`, data || '');
      
      wx.request({
        url: fullUrl,
        method: method,
        data: data,
        header: requestHeaders,
        success: (res) => {
          const { statusCode, data } = res;
          
          if (statusCode >= 200 && statusCode < 300) {
            if (data.success !== false) {
              resolve(data);
            } else {
              console.error('API业务错误:', data);
              reject(new Error(data.message || '请求失败'));
            }
          } else if (statusCode === 401) {
            // token过期，清除登录状态
            this.clearLoginStatus();
            reject(new Error('登录已过期，请重新登录'));
          } else {
            console.error('API请求失败:', res);
            reject(new Error(`请求失败: ${statusCode}`));
          }
        },
        fail: (error) => {
          console.error('网络请求失败:', error);
          reject(new Error('网络请求失败，请检查网络连接'));
        },
        complete: () => {
          // 请求完成回调
        }
      });
    });
  },

  // 上传文件
  uploadFile(url, filePath, formData = {}, name = 'file') {
    return new Promise((resolve, reject) => {
      const fullUrl = url.startsWith('http') ? url : `${config.apiBase}${url}`;
      
      wx.uploadFile({
        url: fullUrl,
        filePath: filePath,
        name: name,
        formData: formData,
        header: {
          'Authorization': this.globalData.token ? `Bearer ${this.globalData.token}` : ''
        },
        success: (res) => {
          if (res.statusCode === 200) {
            try {
              const data = JSON.parse(res.data);
              resolve(data);
            } catch (e) {
              resolve(res.data);
            }
          } else {
            reject(new Error(`上传失败: ${res.statusCode}`));
          }
        },
        fail: (error) => {
          reject(error);
        }
      });
    });
  },

  // 设置登录状态
  setLoginStatus(token, userInfo) {
    this.globalData.token = token;
    this.globalData.userInfo = userInfo;
    this.globalData.hasUserInfo = true;
    
    // 保存到本地存储
    wx.setStorageSync('token', token);
    wx.setStorageSync('userInfo', userInfo);
    
    console.log('✅ 登录状态已设置');
  },

  // 清除登录状态
  clearLoginStatus() {
    this.globalData.token = null;
    this.globalData.userInfo = null;
    this.globalData.hasUserInfo = false;
    
    // 清除本地存储
    wx.removeStorageSync('token');
    wx.removeStorageSync('userInfo');
    
    console.log('✅ 登录状态已清除');
  },

  // 退出登录
  logout() {
    this.clearLoginStatus();
    
    // 跳转到首页
    wx.reLaunch({
      url: config.pages.index
    });
  },

  // 监听网络状态
  listenNetwork() {
    wx.onNetworkStatusChange((res) => {
      this.globalData.networkType = res.networkType;
      console.log('📶 网络状态变化:', res);
      
      if (!res.isConnected) {
        wx.showToast({
          title: '网络已断开',
          icon: 'none'
        });
      }
    });
    
    // 获取当前网络状态
    wx.getNetworkType({
      success: (res) => {
        this.globalData.networkType = res.networkType;
      }
    });
  },

  // 获取地理位置
  getLocation() {
    wx.getLocation({
      type: 'wgs84',
      success: (res) => {
        this.globalData.location = {
          latitude: res.latitude,
          longitude: res.longitude
        };
        console.log('📍 地理位置:', this.globalData.location);
      },
      fail: (error) => {
        console.warn('获取地理位置失败（需要用户授权）:', error);
      }
    });
  },

  // 检查更新
  checkUpdate() {
    if (wx.canIUse('getUpdateManager')) {
      const updateManager = wx.getUpdateManager();
      
      updateManager.onCheckForUpdate((res) => {
        if (res.hasUpdate) {
          console.log('🔄 发现新版本');
        }
      });
      
      updateManager.onUpdateReady(() => {
        wx.showModal({
          title: '更新提示',
          content: '新版本已经准备好，是否重启应用？',
          success: (res) => {
            if (res.confirm) {
              updateManager.applyUpdate();
            }
          }
        });
      });
      
      updateManager.onUpdateFailed(() => {
        wx.showToast({
          title: '更新失败',
          icon: 'none'
        });
      });
    }
  },

  // 错误上报
  reportError(error) {
    if (!config.debug) {
      // 生产环境上报错误
      console.log('📤 错误上报:', error);
    }
  },

  // 显示加载提示
  showLoading(title = '加载中...') {
    wx.showLoading({
      title: title,
      mask: true
    });
  },

  // 隐藏加载提示
  hideLoading() {
    wx.hideLoading();
  },

  // 显示成功提示
  showSuccess(title, duration = 1500) {
    wx.showToast({
      title: title,
      icon: 'success',
      duration: duration
    });
  },

  // 显示错误提示
  showError(title, duration = 2000) {
    wx.showToast({
      title: title,
      icon: 'none',
      duration: duration
    });
  },

  // 显示确认对话框
  showConfirm(title, content) {
    return new Promise((resolve) => {
      wx.showModal({
        title: title,
        content: content,
        success: (res) => {
          resolve(res.confirm);
        }
      });
    });
  },

  // 复制到剪贴板
  copyToClipboard(text, successMsg = '复制成功') {
    wx.setClipboardData({
      data: text,
      success: () => {
        if (successMsg) {
          this.showSuccess(successMsg);
        }
      }
    });
  },

  // 跳转到页面
  navigateTo(url, params = {}) {
    if (params && Object.keys(params).length > 0) {
      const queryString = Object.keys(params)
        .map(key => `${key}=${encodeURIComponent(params[key])}`)
        .join('&');
      url += (url.includes('?') ? '&' : '?') + queryString;
    }
    
    wx.navigateTo({
      url: url
    });
  },

  // 格式化时间
  formatTime(date, format = 'YYYY-MM-DD HH:mm') {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hour = String(d.getHours()).padStart(2, '0');
    const minute = String(d.getMinutes()).padStart(2, '0');
    const second = String(d.getSeconds()).padStart(2, '0');
    
    return format
      .replace('YYYY', year)
      .replace('MM', month)
      .replace('DD', day)
      .replace('HH', hour)
      .replace('mm', minute)
      .replace('ss', second);
  },

  // 计算年龄
  calculateAge(birthday) {
    const birthDate = new Date(birthday);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    
    return age;
  },

  // 生成匹配度颜色
  getMatchColor(score) {
    if (score >= 0.8) return config.style.successColor;
    if (score >= 0.6) return config.style.primaryColor;
    if (score >= 0.4) return config.style.warningColor;
    return config.style.secondaryColor;
  }
});