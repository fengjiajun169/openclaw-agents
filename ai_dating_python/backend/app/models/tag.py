"""
标签相关模型
"""

from sqlalchemy import Column, Integer, String, Float, Text, DateTime, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database import Base


class TagCategory(Base):
    """标签类别表"""
    __tablename__ = "tag_categories"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(50), unique=True, nullable=False)
    description = Column(Text)
    weight = Column(Float, default=1.0)
    
    # 关系
    tags = relationship("PredefinedTag", back_populates="category", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<TagCategory(id={self.id}, name={self.name})>"


class PredefinedTag(Base):
    """预定义标签表"""
    __tablename__ = "predefined_tags"
    
    id = Column(Integer, primary_key=True, index=True)
    category_id = Column(Integer, ForeignKey("tag_categories.id"), nullable=False)
    name = Column(String(50), nullable=False)
    description = Column(Text)
    compatibility_matrix = Column(Text, default="{}")  # JSON字符串
    
    # 关系
    category = relationship("TagCategory", back_populates="tags")
    user_tags = relationship("UserTag", back_populates="tag", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<PredefinedTag(id={self.id}, name={self.name})>"


class UserTag(Base):
    """用户标签关联表"""
    __tablename__ = "user_tags"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    tag_id = Column(Integer, ForeignKey("predefined_tags.id"), nullable=False)
    source = Column(String(20), default="ai")  # ai, manual
    confidence = Column(Float, default=1.0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # 唯一约束
    __table_args__ = (('unique_user_tag', 'user_id', 'tag_id'),)
    
    # 关系
    user = relationship("User", back_populates="tags")
    tag = relationship("PredefinedTag", back_populates="user_tags")
    
    def __repr__(self):
        return f"<UserTag(user_id={self.user_id}, tag_id={self.tag_id})>"


class AIGeneratedTag(Base):
    """AI生成的详细标签数据表"""
    __tablename__ = "ai_generated_tags"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    category = Column(String(50), nullable=False)  # personality, interests, values, lifestyle
    tag_data = Column(Text, nullable=False)  # JSON字符串
    model_version = Column(String(50), default="1.0")
    generated_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # 关系
    user = relationship("User", back_populates="ai_tags")
    
    def __repr__(self):
        return f"<AIGeneratedTag(user_id={self.user_id}, category={self.category})>"