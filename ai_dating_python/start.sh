#!/bin/bash

# AI相亲小程序启动脚本
# 技术栈: Python + FastAPI + SQLAlchemy + LangChain + Ollama

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 输出函数
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 检查是否在项目根目录
check_directory() {
    if [ ! -d "backend" ] || [ ! -f "backend/requirements.txt" ]; then
        log_error "请在项目根目录运行此脚本"
        exit 1
    fi
}

# 检查Python环境
check_python() {
    if ! command -v python3 &> /dev/null; then
        log_error "Python3未安装，请先安装Python3"
        exit 1
    fi
    
    PYTHON_VERSION=$(python3 --version | cut -d' ' -f2)
    log_info "Python版本: $PYTHON_VERSION"
}

# 检查Ollama（可选）
check_ollama() {
    if command -v ollama &> /dev/null; then
        log_info "Ollama已安装"
        
        # 检查是否已下载模型
        if ollama list | grep -q "llama2"; then
            log_success "Ollama模型: llama2 可用"
        else
            log_warning "Ollama模型未下载，将使用简化AI功能"
            log_info "要下载模型，运行: ollama pull llama2"
        fi
    else
        log_warning "Ollama未安装，将使用简化AI功能"
        log_info "要安装Ollama，请访问: https://ollama.ai/"
    fi
}

# 安装依赖
install_dependencies() {
    log_info "安装Python依赖..."
    
    cd backend
    
    # 检查虚拟环境
    if [ ! -d "venv" ]; then
        log_info "创建Python虚拟环境..."
        python3 -m venv venv
    fi
    
    # 激活虚拟环境
    source venv/bin/activate
    
    # 安装依赖
    pip install --upgrade pip
    pip install -r requirements.txt
    
    cd ..
    
    log_success "依赖安装完成"
}

# 初始化数据库
init_database() {
    log_info "初始化数据库..."
    
    cd backend
    source venv/bin/activate
    
    # 运行初始化脚本
    python scripts/init_database.py
    
    cd ..
    
    log_success "数据库初始化完成"
}

# 启动后端服务
start_backend() {
    log_info "启动后端服务..."
    
    cd backend
    source venv/bin/activate
    
    # 启动服务
    log_info "FastAPI服务启动中..."
    log_info "API地址: http://localhost:8000"
    log_info "文档地址: http://localhost:8000/docs"
    log_info "健康检查: http://localhost:8000/health"
    
    uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
    
    cd ..
}

# 显示帮助
show_help() {
    echo "AI相亲小程序管理脚本"
    echo ""
    echo "用法: $0 [命令]"
    echo ""
    echo "命令:"
    echo "  install     安装依赖和初始化"
    echo "  init-db     初始化数据库"
    echo "  start       启动服务（默认）"
    echo "  check       检查环境"
    echo "  help        显示帮助信息"
    echo ""
    echo "示例:"
    echo "  $0            # 启动服务"
    echo "  $0 install    # 安装依赖"
    echo "  $0 check      # 检查环境"
}

# 检查环境
check_environment() {
    log_info "检查环境..."
    check_directory
    check_python
    check_ollama
    log_success "环境检查完成"
}

# 主函数
main() {
    check_directory
    
    COMMAND=${1:-"start"}
    
    case $COMMAND in
        "install")
            check_python
            install_dependencies
            init_database
            ;;
        "init-db")
            init_database
            ;;
        "start")
            check_environment
            start_backend
            ;;
        "check")
            check_environment
            ;;
        "help"|"-h"|"--help")
            show_help
            ;;
        *)
            log_error "未知命令: $COMMAND"
            show_help
            exit 1
            ;;
    esac
}

# 运行主函数
main "$@"