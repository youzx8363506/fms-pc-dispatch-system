<template>
  <div class="task-info-compact">
    <span class="info-item">
      <b>任务:</b> {{ (taskInfo && taskInfo.taskCode) || '-' }}
    </span>
    <el-divider direction="vertical"/>
    <span class="info-item">
      <b>{{ (taskInfo && taskInfo.taskName) || '-' }}</b> [{{ (taskInfo && taskInfo.quantity) || 0 }}]{{ (taskInfo && taskInfo.unitOfMeasure) || 'PCS' }}
    </span>
    <el-divider direction="vertical"/>
    <span class="info-item">
      <b>工单:</b> {{ (taskInfo && taskInfo.workorderCode) || '-' }}
    </span>
    <el-divider direction="vertical"/>
    <span class="info-item">
      <b>产品:</b> {{ (taskInfo && taskInfo.itemCode) || '-' }}
    </span>
    <el-divider direction="vertical"/>
    <span class="info-item">
      <b>工位:</b> {{ (taskInfo && taskInfo.workstationName) || '-' }}
    </span>
    <el-divider direction="vertical"/>
    <span class="info-item">
      <b>标准工时:</b> {{ taskStandardTimeDisplay }}
    </span>
  </div>
</template>

<script>
/**
 * Phase 2 Task 2: 组件架构重构 - 任务信息头部组件
 * 
 * 功能说明:
 * - 显示任务基本信息
 * - 标准工时信息展示
 * - 响应式布局支持
 * 
 * 作者: Claude Code Assistant
 * 创建时间: 2025-08-27
 * 版本: v2.0
 */
export default {
  name: 'TaskInfoHeader',
  
  props: {
    // 任务信息对象
    taskInfo: {
      type: Object,
      default: () => ({})
    },
    
    // 标准工时显示文本
    taskStandardTimeDisplay: {
      type: String,
      default: '未设定'
    }
  },
  
  computed: {
    /**
     * 任务完整性验证
     */
    isTaskComplete() {
      return !!(this.taskInfo?.taskCode && 
                this.taskInfo?.taskName && 
                this.taskInfo?.workorderCode)
    }
  }
}
</script>

<style lang="scss" scoped>
// 紧凑型任务信息栏
.task-info-compact {
  display: flex;
  align-items: center;
  height: 28px;
  padding: 0 10px;
  background: #fafbfc;
  border-bottom: 1px solid #e4e7ed;
  font-size: 12px;
  margin-bottom: 2px;
  
  .info-item {
    margin: 0 3px;
    white-space: nowrap;
    
    b {
      color: #606266;
      font-weight: normal;
      margin-right: 2px;
    }
  }
  
  ::v-deep .el-divider--vertical {
    height: 16px;
    margin: 0 5px;
    background-color: #dcdfe6;
  }
}

// 响应式设计
@media (max-width: 1200px) {
  .task-info-compact {
    font-size: 11px;
    height: 26px;
  }
}

@media (max-width: 768px) {
  .task-info-compact {
    flex-wrap: wrap;
    height: auto;
    padding: 8px 12px;
    
    .info-item {
      margin: 2px 5px;
    }
  }
}
</style>