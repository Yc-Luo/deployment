#!/bin/bash

# 自动化部署脚本 for AI Interview Backend
# 支持环境配置、容器构建、服务启动、状态检查等完整部署生命周期

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 配置变量
DOCKER_COMPOSE_FILE="docker-compose.yml"
PROJECT_NAME="ai_interview_backend"
ENV_FILE=".env"

# 显示帮助信息
show_help() {
    echo -e "${BLUE}自动化部署脚本 for AI Interview Backend${NC}"
    echo -e "Usage: $0 [command]"
    echo -e "\nAvailable commands:"
    echo -e "  ${GREEN}init${NC}        初始化项目环境，创建必要的目录和配置文件"
    echo -e "  ${GREEN}build${NC}       构建Docker镜像（不启动服务）"
    echo -e "  ${GREEN}up${NC}          启动所有服务（如果镜像不存在则自动构建）"
    echo -e "  ${GREEN}down${NC}        停止所有服务"
    echo -e "  ${GREEN}restart${NC}     重启所有服务"
    echo -e "  ${GREEN}status${NC}      查看服务状态"
    echo -e "  ${GREEN}logs${NC}        查看服务日志"
    echo -e "  ${GREEN}clean${NC}       清理停止的容器和未使用的网络"
    echo -e "  ${GREEN}purge${NC}       完全清理所有容器、镜像、数据卷和网络（谨慎使用）"
    echo -e "  ${GREEN}help${NC}        显示此帮助信息"
    echo -e "\nExample: $0 up"
}

# 检查Docker和Docker Compose是否安装
check_dependencies() {
    echo -e "${BLUE}检查依赖...${NC}"
    
    # 检查Docker
    if ! command -v docker &> /dev/null; then
        echo -e "${RED}错误: Docker未安装，请先安装Docker${NC}"
        exit 1
    fi
    
    # 检查Docker Compose
    if ! command -v docker-compose &> /dev/null; then
        echo -e "${RED}错误: Docker Compose未安装，请先安装Docker Compose${NC}"
        exit 1
    fi
    
    # 检查Docker服务是否运行
    if ! docker info &> /dev/null; then
        echo -e "${RED}错误: Docker服务未运行，请先启动Docker服务${NC}"
        exit 1
    fi
    
    echo -e "${GREEN}依赖检查通过${NC}"
}

# 初始化项目环境
init_env() {
    echo -e "${BLUE}初始化项目环境...${NC}"
    
    # 创建必要的目录
    mkdir -p app/logs app/static pg_data redis_data
    
    # 检查并创建.env文件
    if [ ! -f "$ENV_FILE" ]; then
        echo -e "${YELLOW}创建.env配置文件...${NC}"
        cat > "$ENV_FILE" << EOL
# JWT配置
SECRET_KEY=MY_SUPER_SECRET_KEY_FOR_DEV_ONLY
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=10080

# 数据库配置
DATABASE_URL=postgresql+asyncpg://admin:Password123@db:5432/interview_agent_db

# Redis配置
REDIS_URL=redis://redis:6379/0

# 其他配置
DEBUG=True
EOL
        echo -e "${GREEN}.env配置文件创建成功${NC}"
    else
        echo -e "${YELLOW}.env配置文件已存在，跳过创建${NC}"
    fi
    
    # 给脚本添加执行权限
    chmod +x "$0"
    
    echo -e "${GREEN}项目环境初始化完成${NC}"
}

# 构建Docker镜像
build_images() {
    echo -e "${BLUE}构建Docker镜像...${NC}"
    docker-compose -f "$DOCKER_COMPOSE_FILE" build
    
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}Docker镜像构建成功${NC}"
    else
        echo -e "${RED}Docker镜像构建失败${NC}"
        exit 1
    fi
}

# 启动服务
start_services() {
    echo -e "${BLUE}启动所有服务...${NC}"
    docker-compose -f "$DOCKER_COMPOSE_FILE" up -d
    
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}服务启动成功${NC}"
        sleep 5
        check_health
    else
        echo -e "${RED}服务启动失败${NC}"
        exit 1
    fi
}

# 停止服务
stop_services() {
    echo -e "${BLUE}停止所有服务...${NC}"
    docker-compose -f "$DOCKER_COMPOSE_FILE" down
    
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}服务停止成功${NC}"
    else
        echo -e "${RED}服务停止失败${NC}"
        exit 1
    fi
}

# 重启服务
restart_services() {
    echo -e "${BLUE}重启所有服务...${NC}"
    docker-compose -f "$DOCKER_COMPOSE_FILE" down
    docker-compose -f "$DOCKER_COMPOSE_FILE" up -d
    
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}服务重启成功${NC}"
        sleep 5
        check_health
    else
        echo -e "${RED}服务重启失败${NC}"
        exit 1
    fi
}

# 查看服务状态
check_status() {
    echo -e "${BLUE}查看服务状态...${NC}"
    docker-compose -f "$DOCKER_COMPOSE_FILE" ps
}

# 查看服务日志
view_logs() {
    echo -e "${BLUE}查看服务日志...${NC}"
    docker-compose -f "$DOCKER_COMPOSE_FILE" logs -f
}

# 健康检查
check_health() {
    echo -e "${BLUE}执行健康检查...${NC}"
    
    # 检查容器是否运行
    running_containers=$(docker-compose -f "$DOCKER_COMPOSE_FILE" ps -q | wc -l)
    total_containers=$(docker-compose -f "$DOCKER_COMPOSE_FILE" config --services | wc -l)
    
    if [ "$running_containers" -eq "$total_containers" ]; then
        echo -e "${GREEN}所有容器运行正常${NC}"
    else
        echo -e "${YELLOW}部分容器未运行，详细状态请查看: $0 status${NC}"
    fi
    
    # 检查API是否可访问
    echo -e "${BLUE}检查API可用性...${NC}"
    sleep 3
    response=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8000/)
    
    if [ "$response" -eq "200" ]; then
        echo -e "${GREEN}API服务正常 (HTTP $response)${NC}"
        echo -e "${BLUE}API根路径: http://localhost:8000/${NC}"
        echo -e "${BLUE}Swagger文档: http://localhost:8000/docs${NC}"
        echo -e "${BLUE}ReDoc文档: http://localhost:8000/redoc${NC}"
    else
        echo -e "${YELLOW}API服务可能存在问题 (HTTP $response)${NC}"
        echo -e "${BLUE}请查看日志获取详细信息: $0 logs${NC}"
    fi
}

# 清理资源
clean_resources() {
    echo -e "${BLUE}清理停止的容器和未使用的网络...${NC}"
    docker-compose -f "$DOCKER_COMPOSE_FILE" down --remove-orphans
    docker network prune -f
    
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}资源清理成功${NC}"
    else
        echo -e "${RED}资源清理失败${NC}"
        exit 1
    fi
}

# 完全清理所有资源
purge_resources() {
    echo -e "${RED}警告: 此操作将完全清理所有容器、镜像、数据卷和网络，谨慎使用！${NC}"
    read -p "确定要继续吗？(y/N): " confirm
    
    if [ "$confirm" != "y" ] && [ "$confirm" != "Y" ]; then
        echo -e "${YELLOW}操作取消${NC}"
        exit 0
    fi
    
    echo -e "${BLUE}完全清理所有资源...${NC}"
    docker-compose -f "$DOCKER_COMPOSE_FILE" down -v --rmi all --remove-orphans
    docker network prune -f
    docker volume prune -f
    
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}资源完全清理成功${NC}"
    else
        echo -e "${RED}资源完全清理失败${NC}"
        exit 1
    fi
}

# 主函数
main() {
    # 检查依赖
    check_dependencies
    
    # 处理命令行参数
    case "$1" in
        init)
            init_env
            ;;
        build)
            build_images
            ;;
        up)
            start_services
            ;;
        down)
            stop_services
            ;;
        restart)
            restart_services
            ;;
        status)
            check_status
            ;;
        logs)
            view_logs
            ;;
        clean)
            clean_resources
            ;;
        purge)
            purge_resources
            ;;
        help | *)
            show_help
            ;;
    esac
}

# 执行主函数
main "$@"