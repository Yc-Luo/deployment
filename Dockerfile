# 第一阶段：构建环境
FROM python:3.11-alpine AS builder

# 设置工作目录
WORKDIR /app

# 安装构建依赖
RUN apk add --no-cache gcc musl-dev libpq-dev

# 复制requirements.txt
COPY requirements.txt .

# 创建虚拟环境并安装依赖
RUN python -m venv /venv
RUN /venv/bin/pip install --upgrade pip
RUN /venv/bin/pip install -r requirements.txt

# 第二阶段：运行环境
FROM python:3.11-alpine

# 设置工作目录
WORKDIR /app

# 安装运行依赖
RUN apk add --no-cache libpq

# 复制虚拟环境
COPY --from=builder /venv /venv

# 复制应用代码
COPY app/ ./app/

# 设置环境变量
ENV PATH="/venv/bin:$PATH"
ENV PYTHONPATH="."

# 暴露端口
EXPOSE 8000

# 启动应用
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
