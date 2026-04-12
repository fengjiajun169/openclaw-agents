"""
应用配置模块
"""

from typing import List, Optional
from pydantic_settings import BaseSettings
from pydantic import validator


class Settings(BaseSettings):
    """应用配置"""
    
    # 应用配置
    app_name: str = "AI相亲小程序"
    app_version: str = "1.0.0"
    debug: bool = True
    environment: str = "development"
    
    # 服务器配置
    host: str = "0.0.0.0"
    port: int = 8000
    domain: str = "http://localhost:8000"
    
    # 数据库配置
    database_url: str = "sqlite:///../data/ai_dating.db"
    
    # JWT配置
    jwt_secret_key: str = "your-super-secret-jwt-key-change-in-production"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 10080  # 7天
    
    # CORS配置
    cors_origins: List[str] = ["http://localhost:3000", "http://localhost:8080"]
    
    # AI服务配置
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "llama2"
    use_local_ai: bool = True
    ai_service_timeout: int = 30
    
    # OpenAI配置（备用）
    openai_api_key: Optional[str] = None
    openai_model: str = "gpt-3.5-turbo"
    
    # 文件上传配置
    max_upload_size: int = 10 * 1024 * 1024  # 10MB
    allowed_extensions: List[str] = ["jpg", "jpeg", "png", "gif"]
    upload_dir: str = "../uploads"
    
    # 匹配算法配置
    matching_min_score: float = 0.3
    matching_batch_size: int = 20
    recommendation_cache_ttl: int = 3600  # 1小时
    
    # 日志配置
    log_level: str = "INFO"
    log_file: str = "../logs/app.log"
    
    class Config:
        env_file = ".env"
        case_sensitive = False
    
    @validator("cors_origins", pre=True)
    def parse_cors_origins(cls, v):
        if isinstance(v, str):
            return [item.strip() for item in v.strip("[]").split(",")]
        return v
    
    @validator("allowed_extensions", pre=True)
    def parse_allowed_extensions(cls, v):
        if isinstance(v, str):
            return [item.strip() for item in v.split(",")]
        return v


# 全局配置实例
settings = Settings()