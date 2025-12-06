// 统一的API请求封装
class API {
    constructor() {
        this.baseURL = Auth.getApiBaseUrl();
    }
    
    // 设置基础URL
    setBaseURL(url) {
        this.baseURL = url;
    }
    
    // 获取完整URL
    getFullURL(endpoint) {
        if (endpoint.startsWith('http://') || endpoint.startsWith('https://')) {
            return endpoint;
        }
        
        // 确保路径以/开头
        if (!endpoint.startsWith('/')) {
            endpoint = `/${endpoint}`;
        }

        // 统一添加/api前缀
        if (!endpoint.startsWith('/api')) {
            endpoint = `/api${endpoint}`;
        }        
       
        return `${this.baseURL}${endpoint}`;
    }
    
    // 显示加载状态
    showLoading() {
        let loadingEl = document.getElementById('global-loading');
        if (!loadingEl) {
            loadingEl = document.createElement('div');
            loadingEl.id = 'global-loading';
            loadingEl.style.cssText = `
                position: fixed;
                bottom: 20px;
                left: 50%;
                transform: translateX(-50%);
                background-color: rgba(37, 99, 235, 0.9);
                color: white;
                padding: 10px 20px;
                border-radius: 25px;
                display: flex;
                align-items: center;
                gap: 8px;
                z-index: 9999;
                font-size: 14px;
                box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3);
            `;
            loadingEl.innerHTML = `
                <div style="width: 16px; height: 16px; border: 2px solid rgba(255, 255, 255, 0.5); border-top: 2px solid white; border-radius: 50%; animation: spin 1s linear infinite;"></div>
                <div>加载中...</div>
                <style>
                    @keyframes spin {
                        0% { transform: rotate(0deg); }
                        100% { transform: rotate(360deg); }
                    }
                </style>
            `;
            document.body.appendChild(loadingEl);
        }
        loadingEl.style.display = 'flex';
    }
    
    // 隐藏加载状态
    hideLoading() {
        const loadingEl = document.getElementById('global-loading');
        if (loadingEl) {
            loadingEl.style.display = 'none';
        }
    }
    
    // 显示错误提示
    showError(message) {
        let errorEl = document.getElementById('global-error');
        if (!errorEl) {
            errorEl = document.createElement('div');
            errorEl.id = 'global-error';
            errorEl.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                background-color: #fee2e2;
                color: #dc2626;
                padding: 12px 16px;
                border-radius: 8px;
                box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
                z-index: 9999;
                max-width: 300px;
                font-size: 14px;
                border-left: 4px solid #dc2626;
            `;
            document.body.appendChild(errorEl);
        }
        errorEl.textContent = message;
        errorEl.style.display = 'block';
        
        // 3秒后自动隐藏
        setTimeout(() => {
            errorEl.style.display = 'none';
        }, 3000);
    }
    
    // 显示成功提示
    showSuccess(message) {
        let successEl = document.getElementById('global-success');
        if (!successEl) {
            successEl = document.createElement('div');
            successEl.id = 'global-success';
            successEl.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                background-color: #d1fae5;
                color: #065f46;
                padding: 12px 16px;
                border-radius: 8px;
                box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
                z-index: 9999;
                max-width: 300px;
                font-size: 14px;
                border-left: 4px solid #059669;
            `;
            document.body.appendChild(successEl);
        }
        successEl.textContent = message;
        successEl.style.display = 'block';
        
        // 3秒后自动隐藏
        setTimeout(() => {
            successEl.style.display = 'none';
        }, 3000);
    }
    
    // 处理响应
    async handleResponse(response, endpoint, options) {
        let data;
        try {
            data = await response.json();
        } catch (e) {
            data = { detail: '无效的响应格式' };
        }
        
        if (!response.ok) {
            // 处理401未授权
            if (response.status === 401) {
                // 尝试刷新令牌
                const refreshed = await Auth.refreshToken();
                if (refreshed) {
                    // 令牌刷新成功，重新请求
                    return this.request(endpoint, options);
                }
            }
            
            // 处理其他错误
            throw new Error(data.detail || data.message || `请求失败: ${response.status}`);
        }
        
        // 处理响应数据，确保返回data字段中的内容
        return data.data || data;
    }
    
    // 统一的请求方法
    async request(endpoint, options = {}) {
        // 检查当前页面是否为P-GUEST_INTERVIEW.html
        const isGuestInterviewPage = window.location.pathname.includes('P-GUEST_INTERVIEW.html');
        
        const { 
            method = 'GET', 
            body = null, 
            headers = {}, 
            showLoading = !isGuestInterviewPage // 嘉宾访谈页面默认不显示加载状态
        } = options;
        
        // 显示加载状态
        if (showLoading) {
            this.showLoading();
        }
        
        try {
            // 合并请求头
            const mergedHeaders = {
                ...Auth.getHeaders(),
                ...headers
            };
            
            // 构建请求配置
            const config = {
                method: method,
                headers: mergedHeaders
            };
            
            // 添加请求体
            if (body) {
                config.body = JSON.stringify(body);
            }
            
            // 发送请求
            const response = await fetch(this.getFullURL(endpoint), config);
            
            // 处理响应
            const data = await this.handleResponse(response, endpoint, options);
            
            return data;
        } catch (error) {
            // 显示错误提示
            this.showError(error.message);
            throw error;
        } finally {
            // 隐藏加载状态
            if (showLoading) {
                this.hideLoading();
            }
        }
    }
    
    // GET请求
    async get(endpoint, options = {}) {
        return this.request(endpoint, {
            method: 'GET',
            ...options
        });
    }
    
    // POST请求
    async post(endpoint, body, options = {}) {
        return this.request(endpoint, {
            method: 'POST',
            body: body,
            ...options
        });
    }
    
    // PUT请求
    async put(endpoint, body, options = {}) {
        return this.request(endpoint, {
            method: 'PUT',
            body: body,
            ...options
        });
    }
    
    // DELETE请求
    async delete(endpoint, options = {}) {
        return this.request(endpoint, {
            method: 'DELETE',
            ...options
        });
    }
    
    // PATCH请求
    async patch(endpoint, body, options = {}) {
        return this.request(endpoint, {
            method: 'PATCH',
            body: body,
            ...options
        });
    }
}

// 创建API实例
const api = new API();
