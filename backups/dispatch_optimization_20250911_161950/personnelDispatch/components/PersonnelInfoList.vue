<template>
  <div class="personnel-info-container">
    <div class="personnel-header">
      <h4>人员任务</h4>
      <div class="header-actions">
        <el-tooltip content="全选/取消全选">
          <el-checkbox 
            v-model="selectAll" 
            @change="handleSelectAll"
            :indeterminate="isIndeterminate"
          >
            全选
          </el-checkbox>
        </el-tooltip>
      </div>
    </div>
    
    <div class="personnel-table-container">
      <el-table 
        :data="personnelList" 
        size="small"
        height="200"
        border
        @selection-change="handleSelectionChange"
        @row-click="handleRowClick"
      >
        <el-table-column type="selection" width="50" align="center" />
        
        <el-table-column label="人员信息" width="320" align="left">
          <template slot-scope="scope">
            <div class="personnel-info-combined">
              <div class="personnel-main-info">
                <el-link type="primary" @click="handlePersonnelDetail(scope.row)" class="personnel-name">
                  {{ scope.row.personnelName }}
                </el-link>
                <el-tag 
                  :type="getStatusType(scope.row.personnelStatus)" 
                  size="mini"
                  class="personnel-status"
                >
                  {{ getStatusText(scope.row.personnelStatus) }}
                </el-tag>
              </div>
              <div class="personnel-detail-info">
                <span class="team-info">
                  <i class="el-icon-s-custom"></i>
                  {{ scope.row.teamName || '未分配' }}
                </span>
                <span class="phone-info">
                  <i class="el-icon-phone"></i>
                  {{ scope.row.phoneNumber || '-' }}
                </span>
              </div>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column label="负荷率" prop="workloadRate" width="80" align="center">
          <template slot-scope="scope">
            <span :class="getWorkloadClass(scope.row.workloadRate)">
              {{ scope.row.workloadRate }}%
            </span>
          </template>
        </el-table-column>
        
        <el-table-column label="技能等级" prop="skillLevel" width="80" align="center">
          <template slot-scope="scope">
            <el-rate 
              v-model="scope.row.skillLevel" 
              disabled 
              show-score 
              text-color="#ff9900"
              :max="5"
            />
          </template>
        </el-table-column>
        
        <el-table-column label="当前排班" prop="scheduleDisplay" width="200" align="center">
          <template slot-scope="scope">
            <div class="schedule-info">
              <div v-if="scope.row.hasSchedule" class="schedule-content">
                <el-tooltip 
                  :content="getScheduleTooltip(scope.row)" 
                  placement="top"
                  effect="dark"
                >
                  <div class="schedule-text">
                    <i :class="getScheduleIcon(scope.row.scheduleStatus)" 
                       :style="{ color: getScheduleIconColor(scope.row.scheduleStatus) }"></i>
                    <span class="schedule-summary">
                      {{ scope.row.scheduleDisplay || '无排班' }}
                    </span>
                  </div>
                </el-tooltip>
                <el-link 
                  type="primary" 
                  size="mini"
                  @click="showScheduleDetail(scope.row)"
                >
                  详情
                </el-link>
              </div>
              <div v-else class="no-schedule">
                <i class="el-icon-warning-outline" style="color: #e6a23c;"></i>
                <span>无排班</span>
              </div>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column label="当前任务" prop="currentTaskCount" width="80" align="center">
          <template slot-scope="scope">
            <el-badge 
              :value="scope.row.currentTaskCount || 0" 
              :type="scope.row.currentTaskCount > 3 ? 'danger' : 'primary'"
            >
              <el-button size="mini" type="text">任务</el-button>
            </el-badge>
          </template>
        </el-table-column>
        
        <el-table-column label="操作" width="120" align="center" fixed="right">
          <template slot-scope="scope">
            <el-button 
              size="mini" 
              type="text" 
              @click="handlePersonnelDetail(scope.row)"
            >
              详情
            </el-button>
            <el-button 
              size="mini" 
              type="text" 
              @click="handleAssignTask(scope.row)"
              :disabled="!scope.row.availableForDispatch"
            >
              派工
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>
    
    <!-- 统计信息 -->
    <div class="personnel-statistics">
      <div class="stat-item">
        <span class="stat-label">总计:</span>
        <span class="stat-value">{{ personnelList.length }}人</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">在线:</span>
        <span class="stat-value stat-online">{{ onlineCount }}人</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">可派工:</span>
        <span class="stat-value stat-available">{{ availableCount }}人</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">已选择:</span>
        <span class="stat-value stat-selected">{{ selectedPersonnel.length }}人</span>
      </div>
    </div>
    
    <!-- 人员详情弹窗 -->
    <PersonnelDetailDialog 
      v-if="detailDialogVisible"
      :visible.sync="detailDialogVisible"
      :personnel-info="selectedPersonnelInfo"
    />
  </div>
</template>

<script>
import PersonnelDetailDialog from './PersonnelDetailDialog'

export default {
  name: 'PersonnelInfoList',
  components: {
    PersonnelDetailDialog
  },
  props: {
    personnelList: {
      type: Array,
      default: () => []
    },
    selectedPersonnel: {
      type: Array,
      default: () => []
    }
  },
  
  data() {
    return {
      selectAll: false,
      isIndeterminate: false,
      detailDialogVisible: false,
      selectedPersonnelInfo: null
    }
  },
  
  computed: {
    /**
     * 在线人员数量
     */
    onlineCount() {
      return this.personnelList.filter(p => p.isOnline).length
    },
    
    /**
     * 可派工人员数量
     */
    availableCount() {
      return this.personnelList.filter(p => p.availableForDispatch).length
    }
  },
  
  watch: {
    selectedPersonnel: {
      handler(newSelected) {
        this.updateSelectAllState(newSelected)
      },
      immediate: true
    }
  },
  
  methods: {
    /**
     * 获取人员状态类型
     */
    getStatusType(status) {
      const statusMap = {
        'AVAILABLE': 'success',
        'BUSY': 'warning', 
        'OFFLINE': 'info',
        'LEAVE': 'danger'
      }
      return statusMap[status] || 'info'
    },
    
    /**
     * 获取人员状态文本
     */
    getStatusText(status) {
      const statusMap = {
        'AVAILABLE': '可用',
        'BUSY': '忙碌',
        'OFFLINE': '离线',
        'LEAVE': '请假'
      }
      return statusMap[status] || status
    },
    
    /**
     * 获取负荷率样式类
     */
    getWorkloadClass(rate) {
      if (rate >= 90) return 'workload-high'
      if (rate >= 70) return 'workload-medium'
      return 'workload-low'
    },
    
    /**
     * 更新全选状态
     */
    updateSelectAllState(selected) {
      const selectedCount = selected.length
      const totalCount = this.personnelList.length
      
      this.selectAll = selectedCount === totalCount && totalCount > 0
      this.isIndeterminate = selectedCount > 0 && selectedCount < totalCount
    },
    
    /**
     * 处理全选变化
     */
    handleSelectAll(checked) {
      const newSelected = checked ? [...this.personnelList] : []
      this.$emit('personnel-select', newSelected)
    },
    
    /**
     * 处理选择变化
     */
    handleSelectionChange(selection) {
      this.$emit('personnel-select', selection)
    },
    
    /**
     * 处理行点击
     */
    handleRowClick(row) {
      this.$emit('personnel-click', row)
    },
    
    /**
     * 处理人员详情
     */
    handlePersonnelDetail(personnel) {
      this.selectedPersonnelInfo = personnel
      this.detailDialogVisible = true
    },
    
    /**
     * 处理分配任务
     */
    handleAssignTask(personnel) {
      if (!personnel.availableForDispatch) {
        this.$modal.msgWarning(`${personnel.personnelName}当前不可派工：${personnel.unavailableReason}`)
        return
      }
      
      this.$emit('assign-task', personnel)
    },

    // ======================= 排班信息相关方法 =======================

    /**
     * 获取排班状态图标
     */
    getScheduleIcon(status) {
      const iconMap = {
        'ON_DUTY': 'el-icon-time',
        'BEFORE_SHIFT': 'el-icon-timer', 
        'AFTER_SHIFT': 'el-icon-alarm-clock',
        'NO_SCHEDULE': 'el-icon-warning-outline'
      }
      return iconMap[status] || 'el-icon-time'
    },

    /**
     * 获取排班状态图标颜色
     */
    getScheduleIconColor(status) {
      const colorMap = {
        'ON_DUTY': '#67c23a',      // 绿色 - 上班中
        'BEFORE_SHIFT': '#409eff', // 蓝色 - 班次开始前
        'AFTER_SHIFT': '#909399',  // 灰色 - 班次结束后
        'NO_SCHEDULE': '#e6a23c'   // 黄色 - 无排班
      }
      return colorMap[status] || '#909399'
    },

    /**
     * 获取排班提示信息
     */
    getScheduleTooltip(personnel) {
      if (!personnel.hasSchedule) {
        return '该员工暂无排班安排'
      }
      
      const statusTextMap = {
        'ON_DUTY': '当前正在上班',
        'BEFORE_SHIFT': '班次尚未开始',
        'AFTER_SHIFT': '班次已经结束',
        'NO_SCHEDULE': '无排班安排'
      }
      
      const statusText = statusTextMap[personnel.scheduleStatus] || '未知状态'
      const scheduleInfo = personnel.scheduleDisplay || '无排班信息'
      
      return `排班状态：${statusText}\n排班信息：${scheduleInfo}`
    },

    /**
     * 显示排班详情
     */
    showScheduleDetail(personnel) {
      this.$emit('show-schedule-detail', personnel)
    }
  }
}
</script>

<style lang="scss" scoped>
.personnel-info-container {
  .personnel-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 15px;
    
    h4 {
      margin: 0;
      color: #303133;
      font-size: 16px;
    }
    
    .header-actions {
      .el-checkbox {
        margin-left: 10px;
      }
    }
  }
  
  .personnel-table-container {
    margin-bottom: 15px;
    
    :deep(.el-table) {
      .el-table__row {
        cursor: pointer;
        
        &:hover {
          background-color: #f5f7fa;
        }
      }
      
      .el-link {
        font-weight: 600;
      }
    }
  }
  
  .personnel-statistics {
    display: flex;
    justify-content: space-around;
    align-items: center;
    padding: 10px;
    background-color: #f8f9fa;
    border-radius: 4px;
    border: 1px solid #e6ebf5;
    
    .stat-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      
      .stat-label {
        font-size: 12px;
        color: #909399;
        margin-bottom: 4px;
      }
      
      .stat-value {
        font-size: 14px;
        font-weight: 600;
        color: #303133;
        
        &.stat-online {
          color: #67c23a;
        }
        
        &.stat-available {
          color: #409eff;
        }
        
        &.stat-selected {
          color: #e6a23c;
        }
      }
    }
  }
}

// 负荷率颜色
.workload-high {
  color: #f56c6c;
  font-weight: 600;
}

.workload-medium {
  color: #e6a23c;
  font-weight: 600;
}

.workload-low {
  color: #67c23a;
  font-weight: 600;
}

// 排班信息样式
.schedule-info {
  .schedule-content {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    
    .schedule-text {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 12px;
      
      .schedule-summary {
        color: #303133;
        font-weight: 500;
        max-width: 150px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    }
    
    .el-link {
      font-size: 12px;
    }
  }
  
  .no-schedule {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    color: #e6a23c;
    font-size: 12px;
    
    span {
      color: #909399;
    }
  }
}

// 排班状态指示器
.schedule-status {
  &.on-duty {
    color: #67c23a;
  }
  
  &.before-shift {
    color: #409eff;
  }
  
  &.after-shift {
    color: #909399;
  }
  
  &.no-schedule {
    color: #e6a23c;
  }
}

// 人员信息合并列样式
.personnel-info-combined {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px 0;
  
  .personnel-main-info {
    display: flex;
    align-items: center;
    gap: 12px;
    
    .personnel-name {
      font-size: 14px;
      font-weight: 600;
      color: #409EFF;
      text-decoration: none;
      
      &:hover {
        text-decoration: underline;
      }
    }
    
    .personnel-status {
      flex-shrink: 0;
    }
  }
  
  .personnel-detail-info {
    display: flex;
    align-items: center;
    gap: 16px;
    
    .team-info,
    .phone-info {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 12px;
      color: #606266;
      
      i {
        color: #909399;
        font-size: 13px;
      }
    }
    
    .team-info {
      color: #E6A23C;
      font-weight: 500;
    }
    
    .phone-info {
      color: #909399;
    }
  }
}

// 响应式设计
@media (max-width: 768px) {
  .personnel-statistics {
    flex-wrap: wrap;
    
    .stat-item {
      width: 50%;
      margin-bottom: 10px;
    }
  }
  
  .schedule-info {
    .schedule-content {
      .schedule-text {
        .schedule-summary {
          max-width: 100px;
        }
      }
    }
  }
  
  .personnel-info-combined {
    .personnel-detail-info {
      flex-direction: column;
      align-items: flex-start;
      gap: 4px;
    }
  }
}
</style>