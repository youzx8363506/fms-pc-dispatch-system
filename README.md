# FMS制造执行系统前端工程

## 📋 项目介绍

FMS (Flexible Manufacturing System) 制造执行系统前端，基于Vue.js + Element UI构建的现代化制造执行系统前端界面。

## 🛠 技术栈

- **框架**: Vue 2.6.12
- **UI组件库**: Element UI 2.15.6
- **状态管理**: Vuex
- **路由**: Vue Router
- **HTTP客户端**: Axios
- **构建工具**: Vue CLI 4.4.6
- **包管理器**: npm

## 🚀 快速开始

### 环境要求
- Node.js >= 14.x
- npm >= 6.x

### 安装依赖
```bash
npm install
# 或使用淘宝镜像加速
npm install --registry=https://registry.npmmirror.com
```

### 开发环境运行
```bash
npm run dev
```
访问: http://localhost:8080

### 生产构建
```bash
npm run build
```

## 📁 项目结构

```
src/
├── api/                    # API接口定义
│   ├── mes/               # MES业务接口
│   │   ├── dispatch/      # 派工管理
│   │   └── personnelDispatch.js  # 人员派工接口
├── components/            # 公共组件
│   └── PersonnelTaskIntegrated/  # 人员任务集成组件
├── views/                 # 页面组件
│   └── mes/              # MES业务页面
├── router/               # 路由配置
├── store/                # Vuex状态管理
├── utils/                # 工具函数
└── assets/               # 静态资源
```

## 🔧 核心功能

### 人员派工管理
- ✅ 批量派工时间验证（支持2小时回溯）
- ✅ 工作报工管理（单个/批量）
- ✅ 派工状态实时跟踪
- ✅ 工票管理与流转

### 生产任务管理
- ✅ 任务甘特图展示
- ✅ 人员任务分配
- ✅ 生产进度跟踪

## 🐛 最近修复

### 工作报工功能修复 (2025-09-18)
- 修复了"TypeError: workReport is not a function"错误
- 完善了工作报工API接口集成
- 优化了报工对话框宽度和响应式布局

### 批量报工功能修复 (2025-09-18)
- 修复了"enhancedBatchWorkReport is not defined"错误
- 实现了增强版批量报工接口调用
- 完善了批量报工数据格式和错误处理

### 派工时间验证优化 (2025-09-18)
- 支持2小时内回溯派工
- 优化了时间验证规则和错误提示
- 增强了用户体验

## 🔧 开发规范

### 代码风格
- 使用ESLint进行代码检查
- 遵循Vue.js官方风格指南
- 组件命名采用PascalCase
- 文件命名采用kebab-case

### API调用规范
- 所有API调用统一放在`src/api/`目录下
- 使用统一的request拦截器处理请求/响应
- 错误处理统一在拦截器中进行

### 组件开发规范
- 组件职责单一，复用性强
- 使用props进行父子组件通信
- 事件命名采用kebab-case

## 📝 更新日志

### v1.2.0 (2025-09-18)
- [修复] 工作报工功能API集成问题
- [修复] 批量报工功能缺失问题
- [优化] 派工时间验证规则
- [优化] 报工对话框界面宽度

### v1.1.0 (2025-09-17)
- [新增] 批量派工功能
- [优化] 人员任务集成界面
- [修复] 派工数据同步问题

## 🤝 贡献指南

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情

## 👥 维护者

- [@youzx8363506](https://github.com/youzx8363506) - 项目维护者

## 📞 技术支持

如遇到问题，请：
1. 查看文档和常见问题
2. 提交Issue描述问题
3. 联系项目维护者
