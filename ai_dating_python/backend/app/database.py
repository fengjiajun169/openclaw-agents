"""
数据库模块 - SQLAlchemy配置
"""

import os
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session
from sqlalchemy.pool import StaticPool
from contextlib import contextmanager

from app.config import settings

# 确保数据目录存在
os.makedirs(os.path.dirname(settings.database_url.replace("sqlite:///", "")), exist_ok=True)

# 创建数据库引擎
if settings.database_url.startswith("sqlite"):
    # SQLite配置
    engine = create_engine(
        settings.database_url,
        connect_args={"check_same_thread": False} if settings.database_url != "sqlite:///:memory:" else {},
        poolclass=StaticPool if settings.database_url == "sqlite:///:memory:" else None,
        echo=settings.debug  # 调试模式下显示SQL
    )
else:
    # 其他数据库
    engine = create_engine(settings.database_url, echo=settings.debug)

# 创建会话工厂
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# 声明基类
Base = declarative_base()


def get_db() -> Session:
    """获取数据库会话"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@contextmanager
def get_db_context():
    """数据库会话上下文管理器"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    """初始化数据库（创建表）"""
    from app.models import (
        User, UserPhoto, TagCategory, PredefinedTag, 
        UserTag, AIGeneratedTag, Match, Interaction, 
        ChatMessage, RecommendationCache
    )
    
    print("🔄 正在初始化数据库...")
    
    # 创建所有表
    Base.metadata.create_all(bind=engine)
    
    print("✅ 数据库表创建完成")
    
    # 插入初始数据
    from app.utils.init_data import init_default_data
    init_default_data()
    
    print("✅ 初始数据插入完成")


def reset_db():
    """重置数据库（开发用）"""
    print("⚠️  正在重置数据库...")
    
    # 删除所有表
    Base.metadata.drop_all(bind=engine)
    
    # 重新创建表
    init_db()
    
    print("✅ 数据库重置完成")


# 导出
__all__ = ["Base", "get_db", "get_db_context", "init_db", "reset_db", "SessionLocal"]