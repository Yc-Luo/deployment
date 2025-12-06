// 全局工具函数

// 获取URL参数
function getUrlParam(name) {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get(name);
}

// 获取URL参数对象
function getUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const result = {};
    for (const [key, value] of params.entries()) {
        result[key] = value;
    }
    return result;
}

// 设置URL参数
function setUrlParam(name, value) {
    const url = new URL(window.location.href);
    url.searchParams.set(name, value);
    window.history.pushState({}, '', url);
}

// 删除URL参数
function removeUrlParam(name) {
    const url = new URL(window.location.href);
    url.searchParams.delete(name);
    window.history.pushState({}, '', url);
}

// 防抖函数
function debounce(func, wait, immediate = false) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            timeout = null;
            if (!immediate) func(...args);
        };
        const callNow = immediate && !timeout;
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
        if (callNow) func(...args);
    };
}

// 节流函数
function throttle(func, limit) {
    let inThrottle;
    return function(...args) {
        if (!inThrottle) {
            func.apply(this, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

// 格式化日期时间
function formatDateTime(date, format = 'YYYY-MM-DD HH:mm:ss') {
    if (!(date instanceof Date)) {
        date = new Date(date);
    }
    
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    
    return format
        .replace('YYYY', year)
        .replace('MM', month)
        .replace('DD', day)
        .replace('HH', hours)
        .replace('mm', minutes)
        .replace('ss', seconds);
}

// 格式化文件大小
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// 生成唯一ID
function generateId(prefix = '') {
    return `${prefix}${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

// 深拷贝对象
function deepClone(obj) {
    if (obj === null || typeof obj !== 'object') return obj;
    if (obj instanceof Date) return new Date(obj.getTime());
    if (obj instanceof Array) return obj.map(item => deepClone(item));
    if (typeof obj === 'object') {
        const clonedObj = {};
        for (const key in obj) {
            if (obj.hasOwnProperty(key)) {
                clonedObj[key] = deepClone(obj[key]);
            }
        }
        return clonedObj;
    }
}

// 验证邮箱格式
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// 验证手机号格式
function isValidPhone(phone) {
    const phoneRegex = /^1[3-9]\d{9}$/;
    return phoneRegex.test(phone);
}

// 显示Toast提示
function showToast(message, type = 'info', duration = 3000) {
    // 如果api实例存在，使用api的showSuccess或showError方法
    if (typeof api !== 'undefined') {
        if (type === 'success') {
            api.showSuccess(message);
        } else if (type === 'error') {
            api.showError(message);
        } else {
            // 自定义Toast
            createCustomToast(message, type, duration);
        }
        return;
    }
    
    // 否则创建自定义Toast
    createCustomToast(message, type, duration);
}

// 创建自定义Toast
function createCustomToast(message, type = 'info', duration = 3000) {
    const toastEl = document.createElement('div');
    
    // 设置样式
    const typeStyles = {
        success: {
            bg: '#d1fae5',
            color: '#065f46',
            borderLeft: '#059669'
        },
        error: {
            bg: '#fee2e2',
            color: '#dc2626',
            borderLeft: '#dc2626'
        },
        warning: {
            bg: '#fef3c7',
            color: '#92400e',
            borderLeft: '#d97706'
        },
        info: {
            bg: '#dbeafe',
            color: '#1e40af',
            borderLeft: '#2563eb'
        }
    };
    
    const styles = typeStyles[type] || typeStyles.info;
    
    toastEl.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background-color: ${styles.bg};
        color: ${styles.color};
        padding: 12px 16px;
        border-radius: 8px;
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
        z-index: 9999;
        max-width: 300px;
        font-size: 14px;
        border-left: 4px solid ${styles.borderLeft};
        animation: slideIn 0.3s ease-out;
    `;
    
    // 设置内容
    toastEl.textContent = message;
    
    // 添加到页面
    document.body.appendChild(toastEl);
    
    // 添加动画样式
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideIn {
            from {
                transform: translateX(100%);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }
        @keyframes slideOut {
            from {
                transform: translateX(0);
                opacity: 1;
            }
            to {
                transform: translateX(100%);
                opacity: 0;
            }
        }
    `;
    document.head.appendChild(style);
    
    // 自动移除
    setTimeout(() => {
        toastEl.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => {
            if (toastEl.parentNode) {
                toastEl.parentNode.removeChild(toastEl);
            }
            if (style.parentNode) {
                style.parentNode.removeChild(style);
            }
        }, 300);
    }, duration);
}

// 确认对话框
function confirmDialog(message, confirmText = '确认', cancelText = '取消') {
    return new Promise((resolve) => {
        // 创建对话框容器
        const dialogEl = document.createElement('div');
        dialogEl.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0, 0, 0, 0.5);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 9999;
        `;
        
        // 创建对话框内容
        const contentEl = document.createElement('div');
        contentEl.style.cssText = `
            background-color: white;
            border-radius: 12px;
            padding: 24px;
            box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
            max-width: 400px;
            width: 90%;
        `;
        
        // 创建消息内容
        const messageEl = document.createElement('div');
        messageEl.style.cssText = `
            font-size: 16px;
            color: #374151;
            margin-bottom: 24px;
            line-height: 1.5;
        `;
        messageEl.textContent = message;
        
        // 创建按钮容器
        const buttonsEl = document.createElement('div');
        buttonsEl.style.cssText = `
            display: flex;
            justify-content: flex-end;
            gap: 12px;
        `;
        
        // 创建取消按钮
        const cancelBtn = document.createElement('button');
        cancelBtn.textContent = cancelText;
        cancelBtn.style.cssText = `
            padding: 8px 16px;
            border: 1px solid #d1d5db;
            background-color: white;
            color: #374151;
            border-radius: 6px;
            font-size: 14px;
            font-weight: 500;
            cursor: pointer;
            transition: all 0.2s;
        `;
        cancelBtn.addEventListener('mouseenter', () => {
            cancelBtn.style.backgroundColor = '#f3f4f6';
        });
        cancelBtn.addEventListener('mouseleave', () => {
            cancelBtn.style.backgroundColor = 'white';
        });
        cancelBtn.addEventListener('click', () => {
            document.body.removeChild(dialogEl);
            resolve(false);
        });
        
        // 创建确认按钮
        const confirmBtn = document.createElement('button');
        confirmBtn.textContent = confirmText;
        confirmBtn.style.cssText = `
            padding: 8px 16px;
            border: 1px solid #2563eb;
            background-color: #2563eb;
            color: white;
            border-radius: 6px;
            font-size: 14px;
            font-weight: 500;
            cursor: pointer;
            transition: all 0.2s;
        `;
        confirmBtn.addEventListener('mouseenter', () => {
            confirmBtn.style.backgroundColor = '#1d4ed8';
        });
        confirmBtn.addEventListener('mouseleave', () => {
            confirmBtn.style.backgroundColor = '#2563eb';
        });
        confirmBtn.addEventListener('click', () => {
            document.body.removeChild(dialogEl);
            resolve(true);
        });
        
        // 组装对话框
        buttonsEl.appendChild(cancelBtn);
        buttonsEl.appendChild(confirmBtn);
        contentEl.appendChild(messageEl);
        contentEl.appendChild(buttonsEl);
        dialogEl.appendChild(contentEl);
        
        // 添加到页面
        document.body.appendChild(dialogEl);
        
        // 点击外部关闭对话框
        dialogEl.addEventListener('click', (e) => {
            if (e.target === dialogEl) {
                document.body.removeChild(dialogEl);
                resolve(false);
            }
        });
        
        // 按ESC键关闭对话框
        const handleEsc = (e) => {
            if (e.key === 'Escape') {
                document.body.removeChild(dialogEl);
                resolve(false);
                document.removeEventListener('keydown', handleEsc);
            }
        };
        document.addEventListener('keydown', handleEsc);
    });
}

// 动态加载脚本
function loadScript(url, callback) {
    const script = document.createElement('script');
    script.src = url;
    script.onload = callback;
    script.onerror = (error) => {
        console.error('Failed to load script:', url, error);
        if (callback) callback(error);
    };
    document.head.appendChild(script);
}

// 动态加载样式
function loadStyle(url, callback) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = url;
    link.onload = callback;
    link.onerror = (error) => {
        console.error('Failed to load style:', url, error);
        if (callback) callback(error);
    };
    document.head.appendChild(link);
}

// 自动调整textarea高度
function autoResize(textarea) {
    textarea.style.height = 'auto';
    textarea.style.height = textarea.scrollHeight + 'px';
}

// 计算文本宽度
function getTextWidth(text, font) {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    context.font = font || window.getComputedStyle(document.body).font;
    return context.measureText(text).width;
}

// 格式化持续时间（秒）
function formatDuration(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;
    
    if (hours > 0) {
        return `${hours}小时${minutes}分钟${remainingSeconds}秒`;
    } else if (minutes > 0) {
        return `${minutes}分钟${remainingSeconds}秒`;
    } else {
        return `${remainingSeconds}秒`;
    }
}
