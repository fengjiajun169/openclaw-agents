"""
用户服务
"""

from typing import Dict, Any, Optional, List
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_, not_
import logging

from app.models import User, UserPhoto, UserTag, PredefinedTag, TagCategory
from app.schemas.user import UserCreate, UserUpdate
from app.utils.security import get_password_hash, verify_password, create_access_token

logger = logging.getLogger(__name__)


class UserService:
    """用户服务"""
    
    def __init__(self, db: Session):
        self.db = db
    
    def authenticate_user(self, wechat_openid: str) -> Optional[Dict[str, Any]]:
        """认证用户（微信登录）"""
        logger.info(f"用户认证: {wechat_openid}")
        
        # 查找用户
        user = self.db.query(User).filter(User.wechat_openid == wechat_openid).first()
        
        if user:
            # 更新最后登录时间
            # user.last_login = datetime.now()
            # self.db.commit()
            
            # 生成token
            access_token = create_access_token(data={"sub": str(user.id)})
            
            return {
                "access_token": access_token,
                "token_type": "bearer",
                "user": self._user_to_dict(user)
            }
        
        return None
    
    def create_user(self, user_data: Dict[str, Any]) -> Dict[str, Any]:
        """创建新用户"""
        logger.info(f"创建用户: {user_data.get('nickname')}")
        
        # 检查用户是否已存在
        existing_user = self.db.query(User).filter(
            User.wechat_openid == user_data.get("wechat_openid")
        ).first()
        
        if existing_user:
            return self._user_to_dict(existing_user)
        
        # 创建用户
        new_user = User(
            wechat_openid=user_data.get("wechat_openid"),
            nickname=user_data.get("nickname", "微信用户"),
            avatar=user_data.get("avatar", ""),
            gender=user_data.get("gender", "other"),
            age=user_data.get("age"),
            city=user_data.get("city", ""),
            job=user_data.get("job", ""),
            education=user_data.get("education", ""),
            height=user_data.get("height"),
            weight=user_data.get("weight"),
            description=user_data.get("description", ""),
            preferences_json=user_data.get("preferences", {})
        )
        
        self.db.add(new_user)
        self.db.commit()
        self.db.refresh(new_user)
        
        logger.info(f"用户创建成功: {new_user.id}")
        
        # 生成token
        access_token = create_access_token(data={"sub": str(new_user.id)})
        
        return {
            "access_token": access_token,
            "token_type": "bearer",
            "user": self._user_to_dict(new_user)
        }
    
    def get_user(self, user_id: int) -> Optional[Dict[str, Any]]:
        """获取用户信息"""
        user = self.db.query(User).filter(User.id == user_id).first()
        if user:
            return self._user_to_dict(user)
        return None
    
    def get_user_with_tags(self, user_id: int) -> Optional[Dict[str, Any]]:
        """获取用户信息（包含标签）"""
        user = self.db.query(User).filter(User.id == user_id).first()
        if not user:
            return None
        
        user_dict = self._user_to_dict(user)
        
        # 获取用户标签
        user_tags = self.db.query(UserTag).filter(UserTag.user_id == user_id).all()
        tags_list = []
        
        for user_tag in user_tags:
            tag = self.db.query(PredefinedTag).filter(PredefinedTag.id == user_tag.tag_id).first()
            if tag:
                category = self.db.query(TagCategory).filter(TagCategory.id == tag.category_id).first()
                tags_list.append({
                    "id": tag.id,
                    "name": tag.name,
                    "description": tag.description,
                    "category": category.name if category else "未知",
                    "confidence": user_tag.confidence,
                    "source": user_tag.source
                })
        
        user_dict["tags"] = tags_list
        
        # 获取用户照片
        photos = self.db.query(UserPhoto).filter(UserPhoto.user_id == user_id).all()
        user_dict["photos"] = [
            {
                "id": photo.id,
                "photo_url": photo.photo_url,
                "is_avatar": photo.is_avatar,
                "sort_order": photo.sort_order
            }
            for photo in photos
        ]
        
        return user_dict
    
    def update_user(self, user_id: int, update_data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """更新用户信息"""
        user = self.db.query(User).filter(User.id == user_id).first()
        if not user:
            return None
        
        # 更新字段
        for key, value in update_data.items():
            if hasattr(user, key) and value is not None:
                if key == "preferences":
                    setattr(user, "preferences_json", value)
                else:
                    setattr(user, key, value)
        
        self.db.commit()
        self.db.refresh(user)
        
        return self._user_to_dict(user)
    
    def add_user_photo(self, user_id: int, photo_url: str, is_avatar: bool = False) -> Dict[str, Any]:
        """添加用户照片"""
        # 如果是头像，先重置其他头像
        if is_avatar:
            self.db.query(UserPhoto).filter(
                UserPhoto.user_id == user_id,
                UserPhoto.is_avatar == True
            ).update({"is_avatar": False})
            
            # 更新用户头像字段
            user = self.db.query(User).filter(User.id == user_id).first()
            if user:
                user.avatar = photo_url
        
        # 添加新照片
        new_photo = UserPhoto(
            user_id=user_id,
            photo_url=photo_url,
            is_avatar=is_avatar
        )
        
        self.db.add(new_photo)
        self.db.commit()
        self.db.refresh(new_photo)
        
        return {
            "id": new_photo.id,
            "user_id": new_photo.user_id,
            "photo_url": new_photo.photo_url,
            "is_avatar": new_photo.is_avatar,
            "sort_order": new_photo.sort_order
        }
    
    def get_recommended_users(self, current_user_id: int, limit: int = 20) -> List[Dict[str, Any]]:
        """获取推荐用户"""
        current_user = self.get_user_with_tags(current_user_id)
        if not current_user:
            return []
        
        # 获取当前用户的偏好
        preferences = current_user.get("preferences", {})
        gender_pref = preferences.get("gender")
        min_age = preferences.get("age_range", {}).get("min", 18)
        max_age = preferences.get("age_range", {}).get("max", 100)
        location_pref = preferences.get("location")
        
        # 构建查询
        query = self.db.query(User).filter(
            User.id != current_user_id,
            User.age >= min_age,
            User.age <= max_age
        )
        
        # 性别偏好
        if gender_pref and gender_pref != "any":
            query = query.filter(User.gender == gender_pref)
        
        # 地点偏好（简化：城市匹配）
        if location_pref:
            query = query.filter(User.city.like(f"%{location_pref}%"))
        
        # 排除已经交互过的用户（简化：跳过前10个）
        users = query.order_by(User.created_at.desc()).limit(limit).all()
        
        # 转换为字典
        recommended_users = []
        for user in users:
            user_dict = self._user_to_dict(user)
            
            # 获取用户标签（简化）
            user_tags = self.db.query(UserTag).filter(UserTag.user_id == user.id).limit(5).all()
            tags_list = []
            
            for user_tag in user_tags:
                tag = self.db.query(PredefinedTag).filter(PredefinedTag.id == user_tag.tag_id).first()
                if tag:
                    tags_list.append(tag.name)
            
            user_dict["tags"] = tags_list
            recommended_users.append(user_dict)
        
        return recommended_users
    
    def search_users(self, query: str, page: int = 1, limit: int = 20) -> Dict[str, Any]:
        """搜索用户"""
        offset = (page - 1) * limit
        
        # 构建搜索查询
        search_query = f"%{query}%"
        db_query = self.db.query(User).filter(
            or_(
                User.nickname.ilike(search_query),
                User.city.ilike(search_query),
                User.job.ilike(search_query),
                User.description.ilike(search_query)
            )
        )
        
        # 获取总数
        total = db_query.count()
        
        # 获取分页数据
        users = db_query.order_by(User.created_at.desc()).offset(offset).limit(limit).all()
        
        # 转换为字典列表
        users_list = [self._user_to_dict(user) for user in users]
        
        return {
            "users": users_list,
            "total": total,
            "page": page,
            "limit": limit,
            "total_pages": (total + limit - 1) // limit
        }
    
    def _user_to_dict(self, user: User) -> Dict[str, Any]:
        """将User对象转换为字典"""
        return {
            "id": user.id,
            "wechat_openid": user.wechat_openid,
            "nickname": user.nickname,
            "avatar": user.avatar,
            "gender": user.gender,
            "age": user.age,
            "city": user.city,
            "job": user.job,
            "education": user.education,
            "height": user.height,
            "weight": user.weight,
            "description": user.description,
            "preferences": user.preferences_json or {},
            "created_at": user.created_at.isoformat() if user.created_at else None,
            "updated_at": user.updated_at.isoformat() if user.updated_at else None
        }