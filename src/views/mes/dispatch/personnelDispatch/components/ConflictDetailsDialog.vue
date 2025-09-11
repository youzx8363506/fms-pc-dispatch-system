<template>
  <el-dialog
    title="派工时间冲突详情"
    :visible.sync="visible"
    width="700px"
    @close="handleClose"
  >
    <!-- 冲突统计 -->
    <div class="conflict-summary-section">
      <el-alert
        :title="`检测到 ${conflicts.length} 个时间冲突`"
        type="warning"
        :closable="false"
        show-icon
      >
        <div class="conflict-time-range">
          <span>您选择的时间：</span>
          <el-tag type="info">
            {{ parseTime(selectedTime.startTime, '{y}-{m}-{d} {h}:{i}') }} - 
            {{ parseTime(selectedTime.endTime, '{h}:{i}') }}
          </el-tag>
        </div>
      </el-alert>
    </div>

    <!-- 冲突列表 -->
    <div class="conflict-list-section">
      <h4>
        <i class="el-icon-warning" style="color: #f56c6c"></i>
        冲突明细
      </h4>
      
      <el-timeline>
        <el-timeline-item
          v-for="(conflict, index) in conflicts"
          :key="conflict.dispatchId || index"
          :timestamp="formatTimeRange(conflict)"
          placement="top"
          :color="getConflictColor(conflict)"
        >
          <el-card shadow="hover" class="conflict-card">
            <div class="conflict-header">
              <span class="conflict-index">冲突 {{ index + 1 }}</span>
              <el-tag 
                :type="getSeverityType(conflict)" 
                size="small"
              >
                {{ getConflictTypeText(conflict) }}
              </el-tag>
            </div>
            
            <div class="conflict-body">
              <el-row :gutter="10">
                <el-col :span="12">
                  <div class="info-row">
                    <label>派工单号：</label>
                    <span>{{ conflict.dispatchCode || '未知' }}</span>
                  </div>
                </el-col>
                <el-col :span="12">
                  <div class="info-row">
                    <label>人员：</label>
                    <span>{{ conflict.personnelName || '未知' }}</span>
                  </div>
                </el-col>
                <el-col :span="12">
                  <div class="info-row">
                    <label>任务：</label>
                    <span>{{ conflict.taskName || '未知' }}</span>
                  </div>
                </el-col>
                <el-col :span="12">
                  <div class="info-row">
                    <label>设备：</label>
                    <span>{{ conflict.machineryName || '手工作业' }}</span>
                  </div>
                </el-col>
              </el-row>
              
              <!-- 重叠信息 -->
              <div class="overlap-info" v-if="conflict.overlapDetails">
                <el-divider></el-divider>
                <div class="overlap-detail">
                  <i class="el-icon-time"></i>
                  <span>重叠时长：</span>
                  <el-tag type="danger" size="small">
                    {{ conflict.overlapDetails.overlapDuration || 0 }} 分钟
                  </el-tag>
                  <span class="overlap-type">
                    ({{ conflict.overlapDetails.overlapType || '时间冲突' }})
                  </span>
                </div>
              </div>
            </div>
          </el-card>
        </el-timeline-item>
      </el-timeline>
    </div>
    
    <!-- 时间建议 -->
    <div class="suggestions-section" v-if="suggestions && suggestions.length > 0">
      <h4>
        <i class="el-icon-time" style="color: #409eff"></i>
        推荐可用时间段
      </h4>
      
      <div class="suggestion-list">
        <div
          v-for="(slot, index) in suggestions.slice(0, 5)"
          :key="index"
          class="suggestion-item"
          @click="selectTimeSuggestion(slot)"
        >
          <div class="time-info">
            <i class="el-icon-clock"></i>
            <span class="time-range">
              {{ parseTime(slot.startTime, '{m}-{d} {h}:{i}') }} - 
              {{ parseTime(slot.endTime, '{h}:{i}') }}
            </span>
          </div>
          <div class="slot-meta">
            <el-tag type="success" size="mini">可用</el-tag>
            <span class="duration">时长: {{ slot.duration }}小时</span>
          </div>
          <el-button type="text" size="small" icon="el-icon-check">
            选择
          </el-button>
        </div>
      </div>
    </div>
    
    <!-- 操作按钮 -->
    <div slot="footer" class="dialog-footer">
      <el-button @click="handleClose">关闭</el-button>
      <el-button 
        type="warning" 
        @click="handleForceSubmit"
        v-if="allowForceSubmit"
      >
        忽略冲突继续
      </el-button>
      <el-button 
        type="primary" 
        @click="handleAdjustTime"
        v-if="suggestions && suggestions.length > 0"
      >
        调整时间
      </el-button>
    </div>
  </el-dialog>
</template>

<script>
export default {
  name: 'ConflictDetailsDialog',
  
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    conflicts: {
      type: Array,
      default: () => []
    },
    suggestions: {
      type: Array,
      default: () => []
    },
    selectedTime: {
      type: Object,
      default: () => ({
        startTime: '',
        endTime: ''
      })
    },
    allowForceSubmit: {
      type: Boolean,
      default: false
    }
  },
  
  data() {
    return {
      selectedSuggestion: null
    }
  },
  
  methods: {
    // 关闭弹窗
    handleClose() {
      this.$emit('close')
    },
    
    // 强制提交
    handleForceSubmit() {
      this.$confirm('确定要忽略时间冲突强制提交吗？这可能会导致人员或设备超负荷工作。', '警告', {
        confirmButtonText: '强制提交',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        this.$emit('force-submit')
        this.handleClose()
      })
    },
    
    // 调整时间
    handleAdjustTime() {
      if (this.selectedSuggestion) {
        this.$emit('select-time', this.selectedSuggestion)
        this.handleClose()
      } else if (this.suggestions.length > 0) {
        // 默认选择第一个建议
        this.$emit('select-time', this.suggestions[0])
        this.handleClose()
      }
    },
    
    // 选择时间建议
    selectTimeSuggestion(slot) {
      this.selectedSuggestion = slot
      this.$emit('select-time', slot)
      this.handleClose()
    },
    
    // 格式化时间范围
    formatTimeRange(conflict) {
      if (!conflict.planStartTime || !conflict.planEndTime) return '未知时间'
      return `${this.parseTime(conflict.planStartTime, '{y}-{m}-{d} {h}:{i}')} - ${this.parseTime(conflict.planEndTime, '{h}:{i}')}`
    },
    
    // 获取冲突颜色
    getConflictColor(conflict) {
      const severity = this.getConflictSeverity(conflict)
      const colorMap = {
        high: '#f56c6c',
        medium: '#e6a23c',
        low: '#909399'
      }
      return colorMap[severity] || '#909399'
    },
    
    // 获取冲突严重程度
    getConflictSeverity(conflict) {
      if (!conflict.overlapDetails) return 'low'
      
      const overlapDuration = conflict.overlapDetails.overlapDuration || 0
      
      if (overlapDuration >= 120) {
        return 'high'
      } else if (overlapDuration >= 30) {
        return 'medium'
      } else {
        return 'low'
      }
    },
    
    // 获取严重程度标签类型
    getSeverityType(conflict) {
      const severity = this.getConflictSeverity(conflict)
      const typeMap = {
        high: 'danger',
        medium: 'warning',
        low: 'info'
      }
      return typeMap[severity] || 'info'
    },
    
    // 获取冲突类型文本
    getConflictTypeText(conflict) {
      if (conflict.conflictType === 'FULL') {
        return '完全冲突'
      } else if (conflict.conflictType === 'PERSONNEL_TASK') {
        return '人员任务冲突'
      } else if (conflict.conflictType === 'PERSONNEL_EQUIPMENT') {
        return '人员设备冲突'
      } else if (conflict.conflictType === 'PERSONNEL') {
        return '人员时间冲突'
      }
      return '时间冲突'
    }
  }
}
</script>

<style lang="scss" scoped>
.conflict-summary-section {
  margin-bottom: 20px;
  
  .conflict-time-range {
    margin-top: 10px;
    
    span {
      margin-right: 10px;
      color: #606266;
    }
  }
}

.conflict-list-section {
  margin-bottom: 20px;
  max-height: 400px;
  overflow-y: auto;
  
  h4 {
    margin-bottom: 15px;
    font-size: 16px;
    color: #303133;
    
    i {
      margin-right: 8px;
    }
  }
}

.conflict-card {
  margin-bottom: 10px;
  
  .conflict-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 10px;
    padding-bottom: 8px;
    border-bottom: 1px solid #ebeef5;
    
    .conflict-index {
      font-weight: bold;
      color: #303133;
    }
  }
  
  .conflict-body {
    .info-row {
      margin-bottom: 8px;
      
      label {
        display: inline-block;
        width: 80px;
        color: #909399;
        font-size: 13px;
      }
      
      span {
        color: #606266;
        font-size: 13px;
      }
    }
    
    .overlap-info {
      margin-top: 10px;
      
      .overlap-detail {
        display: flex;
        align-items: center;
        gap: 8px;
        color: #606266;
        font-size: 13px;
        
        i {
          color: #f56c6c;
        }
        
        .overlap-type {
          color: #909399;
          font-size: 12px;
        }
      }
    }
  }
}

.suggestions-section {
  border-top: 1px solid #e4e7ed;
  padding-top: 20px;
  
  h4 {
    margin-bottom: 15px;
    font-size: 16px;
    color: #303133;
    
    i {
      margin-right: 8px;
    }
  }
  
  .suggestion-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
    max-height: 200px;
    overflow-y: auto;
  }
  
  .suggestion-item {
    padding: 10px 12px;
    border: 1px solid #e4e7ed;
    border-radius: 4px;
    cursor: pointer;
    transition: all 0.3s;
    display: flex;
    align-items: center;
    justify-content: space-between;
    
    &:hover {
      background-color: #f5f7fa;
      border-color: #409eff;
    }
    
    .time-info {
      display: flex;
      align-items: center;
      gap: 8px;
      flex: 1;
      
      i {
        color: #409eff;
      }
      
      .time-range {
        font-weight: 500;
        color: #303133;
      }
    }
    
    .slot-meta {
      display: flex;
      align-items: center;
      gap: 10px;
      
      .duration {
        color: #909399;
        font-size: 12px;
      }
    }
  }
}

.dialog-footer {
  text-align: right;
}
</style>