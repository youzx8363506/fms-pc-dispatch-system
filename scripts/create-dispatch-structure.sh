#!/bin/bash
# 派工组件优化 - 目录结构创建脚本
# 创建时间: 2025-08-28
# 用途: 为派工组件重构创建必要的目录结构

echo "🚀 开始创建派工组件优化目录结构..."

# 获取项目根目录
BASE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC_DIR="$BASE_DIR/src"

echo "📂 项目根目录: $BASE_DIR"

# 创建组件目录
echo "创建组件目录..."
mkdir -p "$SRC_DIR/views/mes/dispatch/personnelDispatch/components/WorkHourDispatch"
echo "  ✅ $SRC_DIR/views/mes/dispatch/personnelDispatch/components/WorkHourDispatch"

# 创建业务逻辑目录
echo "创建业务逻辑目录..."
mkdir -p "$SRC_DIR/composables/dispatch"
echo "  ✅ $SRC_DIR/composables/dispatch"

# 创建工具函数目录
echo "创建工具函数目录..."
mkdir -p "$SRC_DIR/utils/dispatch"
echo "  ✅ $SRC_DIR/utils/dispatch"

# 创建样式文件目录
echo "创建样式文件目录..."
mkdir -p "$SRC_DIR/styles/dispatch"
echo "  ✅ $SRC_DIR/styles/dispatch"

echo ""
echo "🎉 目录结构创建完成！"
echo ""
echo "📁 创建的目录结构："
echo "src/"
echo "├── views/mes/dispatch/personnelDispatch/components/"
echo "│   └── WorkHourDispatch/                     # 工时派工组件目录"
echo "├── composables/dispatch/                     # 业务逻辑Hook目录"
echo "├── utils/dispatch/                           # 工具函数目录"
echo "└── styles/dispatch/                          # 样式文件目录"
echo ""
echo "📝 下一步计划："
echo "1. 在 WorkHourDispatch/ 目录下创建子组件文件"
echo "2. 在 composables/dispatch/ 目录下创建业务逻辑Hook"
echo "3. 在 utils/dispatch/ 目录下创建工具函数"
echo "4. 在 styles/dispatch/ 目录下创建样式文件"