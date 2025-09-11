<template>
  <div class="personnel-selector">
    <!-- 错误状态显示 -->
    <div v-if="showErrorState" class="error-state">
      <el-alert
        title="数据加载失败"
        :description="errorMessage || '请稍后重试或检查网络连接'"
        type="warning"
        show-icon
        :closable="false"
        style="margin-bottom: 15px;"
      >
        <template slot="default">
          <el-button 
            size="mini" 
            type="primary" 
            @click="retryLoadData"
            :loading="dataLoading"
          >
            重试加载
          </el-button>
        </template>
      </el-alert>
    </div>
    
    <!-- 空数据状态 -->
    <div v-if="showEmptyState" class="empty-state">
      <el-empty
        description="暂无可用人员数据"
        :image-size="120"
      >
        <el-button type="primary" @click="retryLoadData">刷新数据</el-button>
      </el-empty>
    </div>

    <!-- 班组选择组件 -->
    <div v-if="showTeamSelector" class="team-selector-wrapper">
      <div class="selector-header">
        <h4 class="selector-title">
          <i class="el-icon-s-custom"></i>
          班组选择
        </h4>
        <div class="selector-stats">
          <el-tag size="small" type="info">
            显示 {{ displayCount }}/{{ totalCount }} 人
          </el-tag>
          <el-tag v-if="selectedCount > 0" size="small" type="primary">
            已选 {{ selectedCount }} 人
          </el-tag>
        </div>
      </div>
      
      <div class="team-selection">
        <el-select
          v-model="internalSelectedTeam"
          placeholder="请选择班组"
          @change="handleTeamChange"
          style="width: 200px;"
          size="small"
        >
          <el-option
            v-for="team in availableTeams"
            :key="team.teamId"
            :label="team.teamName"
            :value="team.teamId"
          >
            <span>{{ team.teamName }}</span>
            <span class="team-member-count">({{ team.memberCount || 0 }}人)</span>
          </el-option>
        </el-select>
        
        <!-- 工时统计信息 -->
        <div v-if="showWorkHourStats" class="work-hour-stats">
          <span class="stats-item">
            <i class="el-icon-time"></i>
            可用工时: {{ totalAvailableHours }}
          </span>
          <span class="stats-item">
            <i class="el-icon-check"></i>
            已派工时: {{ totalDispatchedHours }}
          </span>
          <span class="stats-item">
            <i class="el-icon-data-analysis"></i>
            利用率: {{ utilizationRate }}
          </span>
        </div>
      </div>
    </div>

    <!-- 单个派工提示信息 -->
    <div v-if="selectedCount > 0" class="selection-hint">
      <el-alert
        :title="'已选择 ' + selectedCount + ' 名人员'"
        :description="getSelectionDescription(selectedCount)"
        :type="selectedCount === 1 ? 'info' : 'warning'"
        :closable="false"
        show-icon
        style="margin-bottom: 15px"
      >
        <template v-if="selectedCount > 1">
          <el-button 
            size="mini" 
            type="primary" 
            @click="switchToBatchMode"
            style="margin-top: 5px"
          >
            切换到批量设置
          </el-button>
        </template>
      </el-alert>
    </div>

    <!-- 智能快捷派工工具栏 -->
    <div v-if="showQuickToolbar" class="quick-toolbar">
      <div class="toolbar-header">
        <h4 class="toolbar-title">
          <i class="el-icon-s-operation"></i>
          快捷设置
        </h4>
        <div class="toolbar-actions">
          <el-button-group size="mini">
            <el-button @click="selectAllVisible" icon="el-icon-check">全选</el-button>
            <el-button @click="clearSelection" icon="el-icon-close">清空</el-button>
            <el-button @click="selectScheduled" icon="el-icon-user">
              选有排班
            </el-button>
          </el-button-group>
        </div>
      </div>
      
      <!-- 超紧凑单行布局 -->
      <div class="ultra-compact-toolbar">
        <span class="toolbar-label">批量应用:</span>
        
        <!-- 时间区间 -->
        <div class="compact-time">
          <el-time-picker
            v-model="quickStartTime"
            size="mini"
            placeholder="开始"
            format="HH:mm:ss"
            value-format="HH:mm:ss"
            class="time-mini"
          />
          <span class="time-sep">-</span>
          <el-time-picker
            v-model="quickEndTime"
            size="mini"
            placeholder="结束"
            format="HH:mm:ss"
            value-format="HH:mm:ss"
            class="time-mini"
          />
          <el-button-group size="mini" class="time-quick">
            <el-button @click="setQuickTime('now')" class="btn-xs">现在</el-button>
            <el-button @click="setQuickTime('nextHour')" class="btn-xs">下时</el-button>
          </el-button-group>
        </div>
        
        <!-- 数量设置 -->
        <div class="compact-quantity">
          <span class="control-label">数量</span>
          <el-input-number
            v-model="quickBatchQuantity"
            :min="0"
            size="mini"
            :controls="false"
            class="quantity-mini"
            @change="handleQuickQuantityChange"
          />
          <el-radio-group v-model="quickDistributionMode" size="mini" class="mode-mini">
            <el-radio-button label="each">每人</el-radio-button>
            <el-radio-button label="total">总数</el-radio-button>
          </el-radio-group>
        </div>
        
        <!-- 设备选择 -->
        <div class="compact-equipment">
          <span class="control-label">设备</span>
          <el-select
            v-model="quickEquipmentId"
            placeholder="设备"
            size="mini"
            class="equipment-mini"
            clearable
          >
            <el-option
              v-for="equipment in equipmentList"
              :key="equipment.machineryId"
              :label="equipment.machineryName"
              :value="equipment.machineryId"
            />
          </el-select>
        </div>
        
        <!-- 范围选择 -->
        <el-radio-group v-model="quickApplyMode" size="mini" class="scope-mini">
          <el-radio-button label="selected" :disabled="selectedCount === 0">
            选中{{ selectedCount }}
          </el-radio-button>
          <el-radio-button label="all">全部{{ displayCount }}</el-radio-button>
        </el-radio-group>
        
        <!-- 应用按钮 -->
        <el-button
          type="primary"
          size="mini"
          :disabled="!canApplyQuickSettings"
          @click="applyQuickBatchSettings"
          class="apply-mini"
        >
          应用
        </el-button>
      </div>
    </div>
  </div>
</template>

<script>
/**
 * 人员选择器组件
 * 从WorkHourDispatchDialog.vue优化拆分而来，整合班组选择、状态显示和快捷工具栏
 * @author Claude Code Assistant
 * @date 2025-09-01
 */

// 导入工具函数
import { applyBatchDispatchSettings } from '../utils/dispatchUtils'

export default {
  name: 'PersonnelSelector',
  
  props: {
    // 可用班组列表
    availableTeams: {
      type: Array,
      default: () => []
    },
    
    // 选中的班组ID
    selectedTeam: {
      type: [Number, String],
      default: null
    },
    
    // 显示的人员数量
    displayCount: {
      type: Number,
      default: 0
    },
    
    // 总人员数量
    totalCount: {
      type: Number,
      default: 0
    },
    
    // 已选人员数量
    selectedCount: {
      type: Number,
      default: 0
    },
    
    // 总可用工时
    totalAvailableHours: {
      type: String,
      default: '00:00:00'
    },
    
    // 已派工时
    totalDispatchedHours: {
      type: String,
      default: '00:00:00'
    },
    
    // 利用率
    utilizationRate: {
      type: String,
      default: '0%'
    },
    
    // 设备列表
    equipmentList: {
      type: Array,
      default: () => []
    },
    
    // 人员列表 (用于快捷操作)
    personnelList: {
      type: Array,
      default: () => []
    },
    
    // 是否显示错误状态
    showErrorState: {
      type: Boolean,
      default: false
    },
    
    // 是否显示空数据状态
    showEmptyState: {
      type: Boolean,
      default: false
    },
    
    // 错误信息
    errorMessage: {
      type: String,
      default: ''
    },
    
    // 是否数据加载中
    dataLoading: {
      type: Boolean,
      default: false
    },
    
    // 是否显示工时统计
    showWorkHourStats: {
      type: Boolean,
      default: true
    }
  },
  
  data() {
    return {
      // 内部选中的班组 (避免直接修改prop)
      internalSelectedTeam: this.selectedTeam,
      
      // 快捷设置数据
      quickStartTime: '',
      quickEndTime: '',
      quickBatchQuantity: 0,
      quickEquipmentId: null,
      quickApplyMode: 'selected', // selected | all
      quickDistributionMode: 'each' // each | total
    }
  },
  
  computed: {
    /**
     * 是否显示班组选择器
     */
    showTeamSelector() {
      return !this.showErrorState && 
             !this.showEmptyState && 
             this.availableTeams.length > 1
    },
    
    /**
     * 是否显示快捷工具栏
     */
    showQuickToolbar() {
      return !this.showErrorState && 
             !this.showEmptyState && 
             this.displayCount > 0
    },
    
    /**
     * 是否可以应用快捷设置
     */
    canApplyQuickSettings() {
      // 检查是否有可应用的人员
      const hasTargetPersonnel = this.quickApplyMode === 'all' 
        ? this.displayCount > 0 
        : this.selectedCount > 0
      
      // 需要有目标人员且至少设置了时间、数量或设备
      return hasTargetPersonnel && 
             ((this.quickStartTime && this.quickEndTime) || 
              this.quickBatchQuantity > 0 ||
              this.quickEquipmentId)
    }
  },
  
  watch: {
    selectedTeam(newVal) {
      this.internalSelectedTeam = newVal
    },
    
    internalSelectedTeam(newVal) {
      if (newVal !== this.selectedTeam) {
        this.$emit('team-change', newVal)
      }
    }
  },
  
  methods: {
    /**
     * 获取选择描述文本
     */
    getSelectionDescription(count) {
      if (count === 1) {
        return '单个派工模式：请在下方表格中为每个人员单独设置派工信息'
      } else {
        return '多人选择：建议使用批量设置功能进行统一配置'
      }
    },
    
    /**
     * 处理班组变更
     */
    handleTeamChange(teamId) {
      this.$emit('team-change', teamId)
    },
    
    /**
     * 重试加载数据
     */
    retryLoadData() {
      this.$emit('retry-load-data')
    },
    
    /**
     * 切换到批量模式
     */
    switchToBatchMode() {
      this.$emit('switch-to-batch-mode')
    },
    
    /**
     * 全选可见人员
     */
    selectAllVisible() {
      this.$emit('select-all-visible')
    },
    
    /**
     * 清空选择
     */
    clearSelection() {
      this.$emit('clear-selection')
    },
    
    /**
     * 选择有排班的人员
     */
    selectScheduled() {
      this.$emit('select-scheduled')
    },
    
    /**
     * 设置快速时间
     */
    setQuickTime(mode) {
      const now = new Date()
      let startTime, endTime
      
      if (mode === 'now') {
        startTime = now
        endTime = new Date(now.getTime() + 8 * 60 * 60 * 1000) // +8小时
      } else if (mode === 'nextHour') {
        startTime = new Date(now.getTime() + 60 * 60 * 1000) // +1小时
        endTime = new Date(now.getTime() + 9 * 60 * 60 * 1000) // +9小时
      }
      
      this.quickStartTime = this.formatTimeOnly(startTime)
      this.quickEndTime = this.formatTimeOnly(endTime)
    },
    
    /**
     * 格式化时间为HH:mm:ss
     */
    formatTimeOnly(date) {
      if (!date || !(date instanceof Date)) return "00:00:00"
      
      const hours = String(date.getHours()).padStart(2, '0')
      const minutes = String(date.getMinutes()).padStart(2, '0')
      const seconds = String(date.getSeconds()).padStart(2, '0')
      return `${hours}:${minutes}:${seconds}`
    },
    
    /**
     * 处理快捷数量变化
     */
    handleQuickQuantityChange(value) {
      if (value && this.selectedCount > 0 && this.quickDistributionMode === 'total') {
        const perPerson = Math.ceil(value / this.selectedCount)
        console.log(`[PersonnelSelector] 总数量分配: ${value} ÷ ${this.selectedCount} = ${perPerson}/人`)
      }
    },
    
    /**
     * 应用快捷批量设置
     */
    applyQuickBatchSettings() {
      if (!this.canApplyQuickSettings) {
        this.$message.warning('请至少设置一个参数')
        return
      }
      
      // 构建设置参数
      const settings = {}
      
      // 处理时间设置
      if (this.quickStartTime && this.quickEndTime) {
        settings.planStartTime = this.quickStartTime
        settings.planEndTime = this.quickEndTime
      }
      
      // 处理数量设置
      if (this.quickBatchQuantity > 0) {
        if (this.quickDistributionMode === 'each') {
          // 每人分配指定数量
          settings.dispatchQuantity = this.quickBatchQuantity
        } else {
          // 总数量平均分配
          const targetCount = this.quickApplyMode === 'all' ? this.displayCount : this.selectedCount
          settings.dispatchQuantity = Math.ceil(this.quickBatchQuantity / targetCount)
        }
      }
      
      // 处理设备设置
      if (this.quickEquipmentId) {
        settings.equipmentId = this.quickEquipmentId
      }
      
      // 发出快捷设置事件
      this.$emit('apply-quick-settings', {
        applyMode: this.quickApplyMode,
        settings: settings,
        distributionMode: this.quickDistributionMode,
        totalQuantity: this.quickBatchQuantity
      })
      
      // 成功提示
      const targetCount = this.quickApplyMode === 'all' ? this.displayCount : this.selectedCount
      this.$message.success(`已为 ${targetCount} 名人员应用快捷设置`)
      
      // 清空快捷设置
      this.clearQuickSettings()
    },
    
    /**
     * 清空快捷设置
     */
    clearQuickSettings() {
      this.quickStartTime = ''
      this.quickEndTime = ''
      this.quickBatchQuantity = 0
      this.quickEquipmentId = null
    },
    
    /**
     * 重置所有状态
     */
    resetState() {
      this.internalSelectedTeam = null
      this.clearQuickSettings()
    }
  }
}
</script>

<style scoped>
.personnel-selector {
  margin-bottom: 16px;
}

/* 错误和空状态 */
.error-state, .empty-state {
  margin-bottom: 16px;
}

/* 班组选择器 */
.team-selector-wrapper {
  background: #f8f9fa;
  border: 1px solid #e9ecef;
  border-radius: 6px;
  padding: 16px;
  margin-bottom: 16px;
}

.selector-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.selector-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: #2c3e50;
  display: flex;
  align-items: center;
  gap: 6px;
}

.selector-title i {
  color: #409eff;
}

.selector-stats {
  display: flex;
  gap: 8px;
}

.team-selection {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}

.team-member-count {
  color: #909399;
  font-size: 12px;
  margin-left: 8px;
}

.work-hour-stats {
  display: flex;
  gap: 16px;
  font-size: 12px;
  color: #606266;
}

.stats-item {
  display: flex;
  align-items: center;
  gap: 4px;
}

.stats-item i {
  color: #409eff;
}

/* 选择提示 */
.selection-hint {
  margin-bottom: 16px;
}

/* 快捷工具栏 */
.quick-toolbar {
  background: #f8f9fa;
  border: 1px solid #e9ecef;
  border-radius: 6px;
  padding: 16px;
  margin-bottom: 16px;
}

.toolbar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid #e9ecef;
}

.toolbar-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: #2c3e50;
  display: flex;
  align-items: center;
  gap: 6px;
}

.toolbar-title i {
  color: #67c23a;
}

/* 超紧凑工具栏 */
.ultra-compact-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.toolbar-label {
  font-size: 12px;
  font-weight: 600;
  color: #606266;
  white-space: nowrap;
}

.compact-time {
  display: flex;
  align-items: center;
  gap: 4px;
}

.time-mini {
  width: 100px !important;
}

.time-sep {
  color: #909399;
  font-size: 12px;
}

.time-quick .btn-xs {
  padding: 4px 8px;
  font-size: 11px;
}

.compact-quantity, .compact-equipment {
  display: flex;
  align-items: center;
  gap: 4px;
}

.control-label {
  font-size: 12px;
  color: #606266;
  white-space: nowrap;
}

.quantity-mini {
  width: 80px !important;
}

.mode-mini {
  margin-left: 4px;
}

.equipment-mini {
  width: 120px !important;
}

.scope-mini {
  margin-left: 8px;
}

.apply-mini {
  margin-left: 8px;
}

/* 响应式设计 */
@media (max-width: 1200px) {
  .ultra-compact-toolbar {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }
  
  .compact-time, .compact-quantity, .compact-equipment {
    justify-content: flex-start;
  }
}

@media (max-width: 768px) {
  .team-selection {
    flex-direction: column;
    align-items: stretch;
  }
  
  .work-hour-stats {
    flex-direction: column;
    gap: 8px;
  }
  
  .selector-header {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }
}

/* 紧凑模式 */
.personnel-selector.compact .team-selector-wrapper,
.personnel-selector.compact .quick-toolbar {
  padding: 12px;
}

.personnel-selector.compact .ultra-compact-toolbar {
  gap: 8px;
}
</style>