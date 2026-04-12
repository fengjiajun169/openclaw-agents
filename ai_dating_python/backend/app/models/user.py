"""
用户相关模型
"""

from sqlalchemy import Column, Integer, String, Float, Text, Boolean, DateTime, JSON
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database import Base


class User(Base):
    """用户表"""
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    wechat_openid = Column(String(100), unique=True, index=True, nullable=False)
    nickname = Column(String(50), nullable=False)
    avatar = Column(String(500), default="")
    gender = Column(String(10), default="other")  # male, female, other
    age = Column(Integer)
    city = Column(String(50))
    job = Column(String(100))
    education = Column(String(50))
    height = Column(Float)
    weight = Column(Float)
    description = Column(Text, default="")
    preferences_json = Column(JSON, default={})
    
    # 时间戳
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    
    # 关系
    photos = relationship("UserPhoto", back_populates="user", cascade="all, delete-orphan")
    tags = relationship("UserTag", back_populates="user", cascade="all, delete-orphan")
    ai_tags = relationship("AIGeneratedTag", back_populates="user", cascade="all, delete-orphan")
    matches_as_user1 = relationship("Match", foreign_keys="Match.user1_id", back_populates="user1")
    matches_as_user2 = relationship("Match", foreign_keys="Match.user2_id", back_populates="user2")
    interactions_sent = relationship("Interaction", foreign_keys="Interaction.from_user_id", back_populates="from_user")
    interactions_received = relationship("Interaction", foreign_keys="Interaction.to_user_id", back_populates="to_user")
    messages_sent = relationship("ChatMessage", foreign_keys="ChatMessage.sender_id", back_populates="sender")
    messages_received = relationship("ChatMessage", foreign_keys="ChatMessage.receiver_id", back_populates="receiver")
    
    def __repr__(self):
        return f"<User(id={self.id}, nickname={self.nickname})>"
    
    @property
    def preferences(self):
        """获取偏好设置"""
        return self.preferences_json or {}
    
    @preferences.setter
    def preferences(self, value):
        """设置偏好设置"""
        self.preferences_json = value


class UserPhoto(Base):
    """用户照片表"""
    __tablename__ = "user_photos"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False)
    photo_url = Column(String(500), nullable=False)
    is_avatar = Column(Boolean, default=False)
    sort_order = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # 关系
    user = relationship("User", back_populates="photos")
    
    def __repr__(self):
        return f"<UserPhoto(id={self.id}, user_id={self.user_id})>"