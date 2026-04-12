#!/usr/bin/env python
"""
初始化数据库脚本
"""

import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.database import init_db, reset_db
from app.config import settings


def main():
    """主函数"""
    print("=" * 50)
    print("AI相亲小程序 - 数据库初始化")
    print("=" * 50)
    
    try:
        # 初始化数据库
        init_db()
        
        print("\n✅ 数据库初始化完成！")
        print(f"📊 数据库位置: {settings.database_url}")
        
        print("\n🎯 测试用户信息:")
        print("   小明 - wechat_openid: test_user_1")
        print("   小美 - wechat_openid: test_user_2")
        print("   张三 - wechat_openid: test_user_3")
        print("   李四 - wechat_openid: test_user_4")
        
        print("\n🚀 启动服务命令:")
        print("   cd backend")
        print("   python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload")
        
    except Exception as e:
        print(f"\n❌ 数据库初始化失败: {e}")
        sys.exit(1)


if __name__ == "__main__":
    main()