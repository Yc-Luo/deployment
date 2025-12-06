// 统一的认证工具类
const Auth = {
    // API基础URL
    API_BASE_URL: localStorage.getItem('api_base_url') || '',
    
    // 设置API基础URL
    setApiBaseUrl(url) {
        localStorage.setItem('api_base_url', url);
        this.API_BASE_URL = url;
    },
    
    // 获取API基础URL
    getApiBaseUrl() {
        return this.API_BASE_URL;
    },
    
    // 设置会话信息
    setSession(data) {
        localStorage.setItem('access_token', data.access_token);
        localStorage.setItem('refresh_token', data.refresh_token);
        localStorage.setItem('user_id', data.user_id);
        localStorage.setItem('username', data.username);
        localStorage.setItem('token_expires_at', data.expires_at);
    },
    
    // 获取访问令牌
    getToken() {
        return localStorage.getItem('access_token');
    },
    
    // 获取刷新令牌
    getRefreshToken() {
        return localStorage.getItem('refresh_token');
    },
    
    // 获取用户名
    getUsername() {
        return localStorage.getItem('username');
    },
    
    // 获取用户ID
    getUserId() {
        return localStorage.getItem('user_id');
    },
    
    // 检查令牌是否过期
    isTokenExpired() {
        const expiresAt = localStorage.getItem('token_expires_at');
        if (!expiresAt) return true;
        return new Date().getTime() > parseInt(expiresAt) * 1000;
    },
    
    // 检查是否已登录
    isLoggedIn() {
        return !!this.getToken() && !this.isTokenExpired();
    },
    
    // 刷新令牌
    async refreshToken() {
        try {
            const refreshToken = this.getRefreshToken();
            if (!refreshToken) {
                this.logout();
                return false;
            }
            
            const response = await fetch(`${this.API_BASE_URL}/api/auth/refresh`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    refresh_token: refreshToken
                })
            });
            
            if (!response.ok) {
                this.logout();
                return false;
            }
            
            const data = await response.json();
            this.setSession(data.data);
            return true;
        } catch (error) {
            console.error('刷新令牌失败:', error);
            this.logout();
            return false;
        }
    },
    
    // 登出
    logout() {
        localStorage.clear();
        if (window.location.protocol === 'blob:' || window.location.href.includes('scf.usercontent.goog')) {
            alert('已退出登录 (预览环境请手动刷新)');
            window.location.reload();
        } else {
            window.location.href = 'P-LOGIN.html';
        }
    },
    
    // 获取请求头
    getHeaders() {
        const token = this.getToken();
        return {
            'Content-Type': 'application/json',
            'Authorization': token ? `Bearer ${token}` : '',
            'X-CSRF-Token': this.getCsrfToken()
        };
    },
    
    // 生成CSRF令牌
    generateCsrfToken() {
        const token = Math.random().toString(36).substring(2) + Date.now().toString(36);
        localStorage.setItem('csrf_token', token);
        return token;
    },
    
    // 获取CSRF令牌
    getCsrfToken() {
        let token = localStorage.getItem('csrf_token');
        if (!token) {
            token = this.generateCsrfToken();
        }
        return token;
    },
    
    // 验证CSRF令牌
    validateCsrfToken(token) {
        const storedToken = localStorage.getItem('csrf_token');
        return token === storedToken;
    },
    
    // 要求认证
    requireAuth() {
        if (!this.isLoggedIn()) {
            if (window.location.protocol === 'blob:' || window.location.href.includes('scf.usercontent.goog')) {
                // 预览环境模拟登录
                const doMock = confirm("检测到未登录。是否模拟登录状态以便预览？");
                if(doMock) {
                    this.setSession({
                        access_token: 'mock_token',
                        refresh_token: 'mock_refresh_token',
                        user_id: 'mock_user',
                        username: 'PreviewUser',
                        expires_at: Math.floor(Date.now() / 1000) + 3600
                    });
                    window.location.reload();
                }
            } else {
                window.location.href = 'P-LOGIN.html';
            }
        }
    },
    
    // 清除认证信息
    clearAuth() {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user_id');
        localStorage.removeItem('username');
        localStorage.removeItem('token_expires_at');
    }
};
