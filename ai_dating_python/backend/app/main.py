"""
FastAPI主应用
"""

from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.openapi.docs import get_swagger_ui_html
from fastapi.openapi.utils import get_openapi
import uvicorn
import os

from app.config import settings
from app.database import init_db, get_db
from app.api import api_router

# 创建FastAPI应用
app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    docs_url=None,  # 自定义文档
    redoc_url=None,
    openapi_url="/openapi.json"
)

# 配置CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 挂载静态文件
os.makedirs(settings.upload_dir, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.upload_dir), name="uploads")

# 包含API路由
app.include_router(api_router, prefix="/api")


@app.get("/", include_in_schema=False)
async def root():
    """根路径"""
    return {
        "app": settings.app_name,
        "version": settings.app_version,
        "environment": settings.environment,
        "docs": "/docs",
        "openapi": "/openapi.json",
        "health": "/health"
    }


@app.get("/health")
async def health_check():
    """健康检查"""
    return {
        "status": "healthy",
        "timestamp": "2026-04-10T01:02:00Z",  # 使用固定时间避免依赖
        "service": settings.app_name,
        "version": settings.app_version
    }


@app.get("/docs", include_in_schema=False)
async def custom_swagger_ui_html():
    """自定义Swagger UI"""
    return get_swagger_ui_html(
        openapi_url="/openapi.json",
        title=f"{settings.app_name} - API文档",
        swagger_ui_parameters={"defaultModelsExpandDepth": -1}
    )


@app.get("/openapi.json", include_in_schema=False)
async def get_openapi_endpoint():
    """OpenAPI JSON"""
    return get_openapi(
        title=app.title,
        version=app.version,
        routes=app.routes,
    )


@app.on_event("startup")
async def startup_event():
    """应用启动事件"""
    print(f"🚀 启动 {settings.app_name} v{settings.app_version}")
    print(f"📁 环境: {settings.environment}")
    print(f"🔗 数据库: {settings.database_url}")
    print(f"🌐 服务地址: http://{settings.host}:{settings.port}")
    print(f"📚 API文档: http://{settings.host}:{settings.port}/docs")
    print(f"🏥 健康检查: http://{settings.host}:{settings.port}/health")
    
    # 初始化数据库
    try:
        init_db()
        print("✅ 数据库初始化完成")
    except Exception as e:
        print(f"⚠️  数据库初始化失败: {e}")
        if settings.environment == "development":
            print("⚠️  开发环境继续运行...")


@app.on_event("shutdown")
async def shutdown_event():
    """应用关闭事件"""
    print("👋 应用正在关闭...")


if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.debug,
        log_level="info"
    )