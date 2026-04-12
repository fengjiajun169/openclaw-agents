"""
初始化数据工具
"""

from sqlalchemy.orm import Session
from datetime import datetime
import json

from app.models import (
    User, UserPhoto, TagCategory, PredefinedTag, 
    UserTag, AIGeneratedTag
)


def init_default_data(db: Session):
    """初始化默认数据"""
    print("🌱 正在初始化默认数据...")
    
    # 1. 创建标签类别
    categories = [
        {"name": "personality", "description": "性格特质", "weight": 0.4},
        {"name": "interests", "description": "兴趣爱好", "weight": 0.3},
        {"name": "values", "description": "价值观", "weight": 0.2},
        {"name": "lifestyle", "description": "生活方式", "weight": 0.1}
    ]
    
    category_map = {}
    for cat_data in categories:
        category = TagCategory(**cat_data)
        db.add(category)
        db.flush()  # 获取ID
        category_map[cat_data["name"]] = category.id
    
    db.commit()
    print("✅ 标签类别创建完成")
    
    # 2. 创建预定义标签
    predefined_tags = [
        # 性格特质
        {"category_id": category_map["personality"], "name": "外向", "description": "喜欢社交，善于表达"},
        {"category_id": category_map["personality"], "name": "内向", "description": "喜欢独处，思考深入"},
        {"category_id": category_map["personality"], "name": "理性", "description": "逻辑思维强，注重事实"},
        {"category_id": category_map["personality"], "name": "感性", "description": "情感丰富，注重感受"},
        {"category_id": category_map["personality"], "name": "乐观", "description": "积极向上，看到事物好的一面"},
        {"category_id": category_map["personality"], "name": "稳重", "description": "沉着冷静，做事稳妥"},
        # 兴趣爱好
        {"category_id": category_map["interests"], "name": "运动", "description": "喜欢各种体育运动"},
        {"category_id": category_map["interests"], "name": "音乐", "description": "喜欢听音乐或演奏乐器"},
        {"category_id": category_map["interests"], "name": "旅行", "description": "喜欢探索新地方"},
        {"category_id": category_map["interests"], "name": "阅读", "description": "喜欢读书和学习"},
        {"category_id": category_map["interests"], "name": "美食", "description": "喜欢尝试各种美食"},
        {"category_id": category_map["interests"], "name": "电影", "description": "喜欢看电影和影视作品"},
        {"category_id": category_map["interests"], "name": "游戏", "description": "喜欢玩电子游戏"},
        {"category_id": category_map["interests"], "name": "摄影", "description": "喜欢拍照和摄影"},
        # 价值观
        {"category_id": category_map["values"], "name": "家庭重要", "description": "家庭是生活中最重要的一部分"},
        {"category_id": category_map["values"], "name": "事业优先", "description": "职业发展和成就是重点"},
        {"category_id": category_map["values"], "name": "平衡生活", "description": "追求工作和生活的平衡"},
        {"category_id": category_map["values"], "name": "自由独立", "description": "重视个人自由和独立"},
        {"category_id": category_map["values"], "name": "传统保守", "description": "尊重传统价值观"},
        {"category_id": category_map["values"], "name": "开放创新", "description": "乐于接受新事物和变化"},
        # 生活方式
        {"category_id": category_map["lifestyle"], "name": "早睡早起", "description": "规律的作息时间"},
        {"category_id": category_map["lifestyle"], "name": "夜猫子", "description": "晚上更活跃"},
        {"category_id": category_map["lifestyle"], "name": "健康饮食", "description": "注重饮食健康和营养"},
        {"category_id": category_map["lifestyle"], "name": "美食家", "description": "享受各种美食"},
        {"category_id": category_map["lifestyle"], "name": "宅在家", "description": "喜欢在家休闲"},
        {"category_id": category_map["lifestyle"], "name": "户外活动", "description": "喜欢户外运动和活动"}
    ]
    
    tag_map = {}
    for tag_data in predefined_tags:
        tag = PredefinedTag(**tag_data)
        db.add(tag)
        db.flush()  # 获取ID
        tag_map[tag_data["name"]] = tag.id
    
    db.commit()
    print("✅ 预定义标签创建完成")
    
    # 3. 创建测试用户
    test_users = [
        {
            "wechat_openid": "test_user_1",
            "nickname": "小明",
            "avatar": "",
            "gender": "male",
            "age": 28,
            "city": "北京",
            "job": "软件工程师",
            "education": "本科",
            "height": 175.0,
            "weight": 70.0,
            "description": "喜欢编程、旅行和美食的软件工程师，性格外向理性，注重事业发展和生活平衡。",
            "preferences_json": json.dumps({
                "age_range": {"min": 22, "max": 30},
                "gender": "female",
                "location": "北京"
            })
        },
        {
            "wechat_openid": "test_user_2",
            "nickname": "小美",
            "avatar": "",
            "gender": "female",
            "age": 26,
            "city": "上海",
            "job": "设计师",
            "education": "硕士",
            "height": 165.0,
            "weight": 52.0,
            "description": "热爱艺术和旅行的设计师，性格感性乐观，喜欢摄影和美食，重视家庭和生活品质。",
            "preferences_json": json.dumps({
                "age_range": {"min": 25, "max": 35},
                "gender": "male",
                "location": "上海"
            })
        },
        {
            "wechat_openid": "test_user_3",
            "nickname": "张三",
            "avatar": "",
            "gender": "male",
            "age": 30,
            "city": "深圳",
            "job": "产品经理",
            "education": "硕士",
            "height": 180.0,
            "weight": 75.0,
            "description": "产品经理，喜欢阅读和运动，性格稳重理性，注重事业发展和个人成长。",
            "preferences_json": json.dumps({
                "age_range": {"min": 24, "max": 32},
                "gender": "female",
                "location": "深圳"
            })
        },
        {
            "wechat_openid": "test_user_4",
            "nickname": "李四",
            "avatar": "",
            "gender": "female",
            "age": 27,
            "city": "广州",
            "job": "教师",
            "education": "本科",
            "height": 162.0,
            "weight": 50.0,
            "description": "教师，喜欢音乐和阅读，性格温柔感性，重视家庭和教育事业。",
            "preferences_json": json.dumps({
                "age_range": {"min": 26, "max": 35},
                "gender": "male",
                "location": "广州"
            })
        }
    ]
    
    user_map = {}
    for user_data in test_users:
        user = User(**user_data)
        db.add(user)
        db.flush()  # 获取ID
        user_map[user_data["nickname"]] = user.id
    
    db.commit()
    print(f"✅ {len(test_users)} 个测试用户创建完成")
    
    # 4. 为用户分配标签
    user_tag_assignments = {
        "小明": ["外向", "理性", "运动", "旅行", "美食", "事业优先", "平衡生活"],
        "小美": ["感性", "乐观", "音乐", "旅行", "美食", "摄影", "家庭重要", "健康饮食"],
        "张三": ["稳重", "理性", "运动", "阅读", "事业优先", "个人成长"],
        "李四": ["感性", "温柔", "音乐", "阅读", "家庭重要", "早睡早起"]
    }
    
    for user_name, tags in user_tag_assignments.items():
        user_id = user_map.get(user_name)
        if user_id:
            for tag_name in tags:
                tag_id = tag_map.get(tag_name)
                if tag_id:
                    user_tag = UserTag(
                        user_id=user_id,
                        tag_id=tag_id,
                        source="ai",
                        confidence=0.8
                    )
                    db.add(user_tag)
    
    db.commit()
    print("✅ 用户标签分配完成")
    
    # 5. 创建AI生成的标签数据
    ai_tags_data = {
        "小明": {
            "personality": {"tags": ["外向", "理性"], "confidence": 0.9, "reasoning": "描述中体现外向和理性特质"},
            "interests": {"tags": ["运动", "旅行", "美食"], "confidence": 0.8, "reasoning": "明确提到相关兴趣"},
            "values": {"tags": ["事业优先", "平衡生活"], "confidence": 0.7, "reasoning": "注重事业发展但也追求生活平衡"},
            "lifestyle": {"tags": ["规律生活"], "confidence": 0.6, "reasoning": "IT工作者通常有规律作息"}
        },
        "小美": {
            "personality": {"tags": ["感性", "乐观"], "confidence": 0.9, "reasoning": "描述体现感性和乐观性格"},
            "interests": {"tags": ["音乐", "旅行", "美食", "摄影"], "confidence": 0.85, "reasoning": "明确提到相关艺术和旅行兴趣"},
            "values": {"tags": ["家庭重要"], "confidence": 0.8, "reasoning": "重视家庭和生活品质"},
            "lifestyle": {"tags": ["健康饮食"], "confidence": 0.7, "reasoning": "注重生活品质和健康"}
        }
    }
    
    for user_name, categories in ai_tags_data.items():
        user_id = user_map.get(user_name)
        if user_id:
            for category, tag_data in categories.items():
                ai_tag = AIGeneratedTag(
                    user_id=user_id,
                    category=category,
                    tag_data=json.dumps(tag_data)
                )
                db.add(ai_tag)
    
    db.commit()
    print("✅ AI生成标签数据创建完成")
    
    print(f"\n🎉 默认数据初始化完成！")
    print(f"📊 已创建: {len(test_users)} 个测试用户")
    print(f"📊 已创建: {len(predefined_tags)} 个预定义标签")
    
    return True