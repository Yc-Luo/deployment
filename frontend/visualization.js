// 数据可视化工具类
class Visualization {
    constructor() {
        this.charts = new Map();
    }
    
    // 初始化图表
    initChart(containerId, type, data, options = {}) {
        const container = document.getElementById(containerId);
        if (!container) {
            console.error(`Container ${containerId} not found`);
            return null;
        }
        
        // 销毁已存在的图表
        if (this.charts.has(containerId)) {
            this.charts.get(containerId).destroy();
        }
        
        // 创建新图表
        const ctx = container.getContext('2d');
        const chart = new Chart(ctx, {
            type: type,
            data: data,
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'top',
                    },
                    title: {
                        display: true,
                        text: options.title || ''
                    }
                },
                ...options
            }
        });
        
        this.charts.set(containerId, chart);
        return chart;
    }
    
    // 更新图表数据
    updateChart(containerId, data) {
        const chart = this.charts.get(containerId);
        if (chart) {
            chart.data = data;
            chart.update();
            return true;
        }
        return false;
    }
    
    // 销毁图表
    destroyChart(containerId) {
        const chart = this.charts.get(containerId);
        if (chart) {
            chart.destroy();
            this.charts.delete(containerId);
            return true;
        }
        return false;
    }
    
    // 销毁所有图表
    destroyAllCharts() {
        for (const [containerId, chart] of this.charts.entries()) {
            chart.destroy();
        }
        this.charts.clear();
    }
    
    // 生成访谈数据统计
    generateInterviewStats(interviews) {
        if (!Array.isArray(interviews) || interviews.length === 0) {
            return {
                total: 0,
                completed: 0,
                averageDuration: 0,
                byDate: {},
                byModule: {}
            };
        }
        
        const stats = {
            total: interviews.length,
            completed: interviews.filter(i => i.status === 'completed').length,
            averageDuration: 0,
            byDate: {},
            byModule: {}
        };
        
        let totalDuration = 0;
        
        interviews.forEach(interview => {
            // 计算总时长
            totalDuration += interview.duration || 0;
            
            // 按日期统计
            const date = new Date(interview.created_at).toISOString().split('T')[0];
            stats.byDate[date] = (stats.byDate[date] || 0) + 1;
            
            // 按模块统计
            if (interview.transcript && Array.isArray(interview.transcript)) {
                interview.transcript.forEach(msg => {
                    if (msg.module) {
                        stats.byModule[msg.module] = (stats.byModule[msg.module] || 0) + 1;
                    }
                });
            }
        });
        
        // 计算平均时长
        stats.averageDuration = Math.round(totalDuration / stats.total);
        
        return stats;
    }
    
    // 生成图表数据
    generateChartData(type, stats, options = {}) {
        switch (type) {
            case 'bar':
                return this.generateBarChartData(stats, options);
            case 'line':
                return this.generateLineChartData(stats, options);
            case 'pie':
                return this.generatePieChartData(stats, options);
            default:
                return null;
        }
    }
    
    // 生成柱状图数据
    generateBarChartData(stats, options = {}) {
        if (options.by === 'date') {
            const labels = Object.keys(stats.byDate).sort();
            const data = labels.map(date => stats.byDate[date]);
            
            return {
                labels: labels,
                datasets: [{
                    label: '访谈数量',
                    data: data,
                    backgroundColor: 'rgba(37, 99, 235, 0.5)',
                    borderColor: 'rgb(37, 99, 235)',
                    borderWidth: 1
                }]
            };
        } else if (options.by === 'module') {
            const labels = Object.keys(stats.byModule);
            const data = labels.map(module => stats.byModule[module]);
            
            return {
                labels: labels,
                datasets: [{
                    label: '问题数量',
                    data: data,
                    backgroundColor: 'rgba(16, 185, 129, 0.5)',
                    borderColor: 'rgb(16, 185, 129)',
                    borderWidth: 1
                }]
            };
        }
        return null;
    }
    
    // 生成折线图数据
    generateLineChartData(stats, options = {}) {
        if (options.by === 'date') {
            const labels = Object.keys(stats.byDate).sort();
            const data = labels.map(date => stats.byDate[date]);
            
            return {
                labels: labels,
                datasets: [{
                    label: '访谈数量',
                    data: data,
                    fill: false,
                    borderColor: 'rgb(37, 99, 235)',
                    tension: 0.1
                }]
            };
        }
        return null;
    }
    
    // 生成饼图数据
    generatePieChartData(stats, options = {}) {
        if (options.by === 'status') {
            const labels = ['已完成', '进行中', '等待中'];
            const data = [
                stats.completed,
                stats.total - stats.completed,
                0 // 等待中数量，需要根据实际数据调整
            ];
            
            return {
                labels: labels,
                datasets: [{
                    label: '访谈状态',
                    data: data,
                    backgroundColor: [
                        'rgba(16, 185, 129, 0.5)',
                        'rgba(37, 99, 235, 0.5)',
                        'rgba(245, 158, 11, 0.5)'
                    ],
                    borderColor: [
                        'rgb(16, 185, 129)',
                        'rgb(37, 99, 235)',
                        'rgb(245, 158, 11)'
                    ],
                    borderWidth: 1
                }]
            };
        } else if (options.by === 'module') {
            const labels = Object.keys(stats.byModule);
            const data = labels.map(module => stats.byModule[module]);
            const colors = this.generateColors(data.length);
            
            return {
                labels: labels,
                datasets: [{
                    label: '问题数量',
                    data: data,
                    backgroundColor: colors,
                    borderColor: colors.map(color => color.replace('0.5', '1')),
                    borderWidth: 1
                }]
            };
        }
        return null;
    }
    
    // 生成随机颜色数组
    generateColors(count) {
        const colors = [];
        for (let i = 0; i < count; i++) {
            const hue = (i * 137.508) % 360; // 使用黄金角分布
            colors.push(`rgba(${this.hslToRgb(hue, 70, 60)}, 0.5)`);
        }
        return colors;
    }
    
    // HSL转RGB
    hslToRgb(h, s, l) {
        h /= 360;
        s /= 100;
        l /= 100;
        let r, g, b;
        
        if (s === 0) {
            r = g = b = l;
        } else {
            const hue2rgb = (p, q, t) => {
                if (t < 0) t += 1;
                if (t > 1) t -= 1;
                if (t < 1/6) return p + (q - p) * 6 * t;
                if (t < 1/2) return q;
                if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
                return p;
            };
            
            const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
            const p = 2 * l - q;
            r = hue2rgb(p, q, h + 1/3);
            g = hue2rgb(p, q, h);
            b = hue2rgb(p, q, h - 1/3);
        }
        
        return `${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}`;
    }
    
    // 导出数据为CSV
    exportToCSV(data, filename = 'data.csv') {
        if (!Array.isArray(data) || data.length === 0) {
            console.error('No data to export');
            return;
        }
        
        // 获取所有字段名
        const headers = Object.keys(data[0]);
        
        // 创建CSV内容
        const csvContent = [
            headers.join(','),
            ...data.map(row => headers.map(header => {
                const value = row[header];
                // 处理包含逗号、引号和换行符的值
                if (typeof value === 'string' && (value.includes(',') || value.includes('"') || value.includes('\n'))) {
                    return `"${value.replace(/"/g, '""')}"`;
                }
                return value;
            }).join(','))
        ].join('\n');
        
        // 创建下载链接
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
    
    // 导出数据为Excel
    async exportToExcel(data, filename = 'data.xlsx') {
        if (!Array.isArray(data) || data.length === 0) {
            console.error('No data to export');
            return;
        }
        
        try {
            // 动态加载SheetJS库
            if (typeof XLSX === 'undefined') {
                await this.loadScript('https://cdn.jsdelivr.net/npm/xlsx/dist/xlsx.full.min.js');
            }
            
            // 创建工作簿
            const wb = XLSX.utils.book_new();
            const ws = XLSX.utils.json_to_sheet(data);
            
            // 添加工作表到工作簿
            XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
            
            // 导出文件
            XLSX.writeFile(wb, filename);
        } catch (error) {
            console.error('Export to Excel failed:', error);
            showToast('Excel导出失败', 'error');
        }
    }
    
    // 导出数据为PDF
    async exportToPDF(data, filename = 'data.pdf') {
        if (!Array.isArray(data) || data.length === 0) {
            console.error('No data to export');
            return;
        }
        
        try {
            // 动态加载jsPDF库
            if (typeof jsPDF === 'undefined') {
                await this.loadScript('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js');
                await this.loadScript('https://cdn.jsdelivr.net/npm/jspdf-autotable@3.5.29/dist/jspdf.plugin.autotable.min.js');
            }
            
            // 创建PDF文档
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF();
            
            // 添加标题
            doc.setFontSize(18);
            doc.text('访谈数据报告', 14, 22);
            
            // 添加表格
            doc.autoTable({
                head: [Object.keys(data[0])],
                body: data.map(row => Object.values(row)),
                startY: 30,
                theme: 'striped',
                headStyles: {
                    fillColor: [37, 99, 235],
                    textColor: 255,
                    fontStyle: 'bold'
                },
                alternateRowStyles: {
                    fillColor: [248, 250, 252]
                }
            });
            
            // 保存PDF
            doc.save(filename);
        } catch (error) {
            console.error('Export to PDF failed:', error);
            showToast('PDF导出失败', 'error');
        }
    }
    
    // 动态加载脚本
    loadScript(url) {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = url;
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }
    
    // 格式化数据用于导出
    formatDataForExport(interviews) {
        return interviews.map(interview => ({
            '访谈ID': interview.id,
            '提交时间': new Date(interview.created_at).toLocaleString('zh-CN'),
            '持续时间(秒)': interview.duration || 0,
            '状态': interview.status === 'completed' ? '已完成' : '进行中',
            '回答数量': interview.transcript ? interview.transcript.filter(msg => msg.role === 'user').length : 0
        }));
    }
}

// 创建可视化实例
const visualization = new Visualization();
