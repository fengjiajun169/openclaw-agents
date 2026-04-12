#!/bin/bash

# AI相亲小程序启动脚本
# 用法: ./start.sh [backend|ai|all]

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
    if [ ! -d "backend" ] || [ ! -d "frontend" ]; then
        log_error "请在项目根目录运行此脚本"
        exit 1
    fi
}

# 启动后端服务
start_backend() {
    log_info "启动后端服务..."
    
    cd backend
    
    # 检查node_modules
    if [ ! -d "node_modules" ]; then
        log_warning "node_modules不存在，正在安装依赖..."
        npm install
    fi
    
    # 检查数据库
    if [ ! -f "../data/ai_dating.db" ]; then
        log_warning "数据库不存在，正在初始化..."
        npm run init-db -- --seed
    fi
    
    # 启动服务
    log_info "启动Node.js服务器..."
    npm start &
    
    BACKEND_PID=$!
    echo $BACKEND_PID > ../backend.pid
    
    cd ..
    
    sleep 3
    if ps -p $BACKEND_PID > /dev/null; then
        log_success "后端服务启动成功 (PID: $BACKEND_PID)"
        log_info "API地址: http://localhost:3000"
        log_info "健康检查: http://localhost:3000/health"
    else
        log_error "后端服务启动失败"
        return 1
    fi
}

# 启动AI服务
start_ai_service() {
    log_info "启动AI服务..."
    
    cd ai_service
    
    # 检查Python环境
    if ! command -v python3 &> /dev/null; then
        log_error "Python3未安装，请先安装Python3"
        return 1
    fi
    
    # 检查依赖
    if [ ! -f "requirements.txt" ]; then
        log_warning "AI服务目录不完整"
        return 1
    fi
    
    # 检查虚拟环境
    if [ ! -d "venv" ]; then
        log_warning "创建Python虚拟环境..."
        python3 -m venv venv
    fi
    
    # 激活虚拟环境并安装依赖
    log_info "安装Python依赖..."
    source venv/bin/activate
    pip install -r requirements.txt > /dev/null 2>&1
    
    # 启动AI服务
    log_info "启动AI服务..."
    python main.py &
    
    AI_PID=$!
    echo $AI_PID > ../ai_service.pid
    
    cd ..
    
    sleep 3
    if ps -p $AI_PID > /dev/null; then
        log_success "AI服务启动成功 (PID: $AI_PID)"
        log_info "AI服务地址: http://localhost:8000"
    else
        log_warning "AI服务启动失败，将继续使用模拟AI功能"
    fi
}

# 停止服务
stop_services() {
    log_info "停止所有服务..."
    
    if [ -f "backend.pid" ]; then
        BACKEND_PID=$(cat backend.pid)
        if ps -p $BACKEND_PID > /dev/null; then
            kill $BACKEND_PID
            log_info "后端服务已停止 (PID: $BACKEND_PID)"
        fi
        rm -f backend.pid
    fi
    
    if [ -f "ai_service.pid" ]; then
        AI_PID=$(cat ai_service.pid)
        if ps -p $AI_PID > /dev/null; then
            kill $AI_PID
            log_info "AI服务已停止 (PID: $AI_PID)"
        fi
        rm -f ai_service.pid
    fi
    
    log_success "所有服务已停止"
}

# 检查服务状态
check_status() {
    log_info "服务状态检查:"
    
    if [ -f "backend.pid" ]; then
        BACKEND_PID=$(cat backend.pid)
        if ps -p $BACKEND_PID > /dev/null; then
            log_success "✓ 后端服务运行中 (PID: $BACKEND_PID)"
        else
            log_error "✗ 后端服务未运行"
        fi
    else
        log_warning "○ 后端服务未启动"
    fi
    
    if [ -f "ai_service.pid" ]; then
        AI_PID=$(cat ai_service.pid)
        if ps -p $AI_PID > /dev/null; then
            log_success "✓ AI服务运行中 (PID: $AI_PID)"
        else
            log_error "✗ AI服务未运行"
        fi
    else
        log_warning "○ AI服务未启动"
    fi
    
    # 测试后端API
    if command -v curl &> /dev/null; then
        if curl -s http://localhost:3000/health > /dev/null 2>&1; then
            log_success "✓ 后端API可访问"
        else
            log_error "✗ 后端API不可访问"
        fi
    fi
}

# 显示帮助
show_help() {
    echo "AI相亲小程序管理脚本"
    echo ""
    echo "用法: $0 [命令]"
    echo ""
    echo "命令:"
    echo "  backend     启动后端服务"
    echo "  ai          启动AI服务"
    echo "  all         启动所有服务（默认）"
    echo "  stop        停止所有服务"
    echo "  status      查看服务状态"
    echo "  restart     重启所有服务"
    echo "  help        显示帮助信息"
    echo ""
    echo "示例:"
    echo "  $0            # 启动所有服务"
    echo "  $0 backend    # 只启动后端服务"
    echo "  $0 stop       # 停止所有服务"
}

# 主函数
main() {
    check_directory
    
    COMMAND=${1:-"all"}
    
    case $COMMAND in
        "backend")
            start_backend
            ;;
        "ai")
            start_ai_service
            ;;
        "all")
            start_backend
            start_ai_service
            ;;
        "stop")
            stop_services
            ;;
        "status")
            check_status
            ;;
        "restart")
            stop_services
            sleep 2
            start_backend
            start_ai_service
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

# 捕获Ctrl+C
trap 'log_info "正在关闭服务..."; stop_services; exit 0' INT

# 运行主函数
main "$@"