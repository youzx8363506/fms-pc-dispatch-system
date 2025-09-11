<template>
  <div class="schedule-info">
    <div v-if="personnel.hasSchedule" class="schedule-content">
      <div class="schedule-text">
        <i 
          :class="scheduleIcon" 
          :style="{ color: scheduleIconColor }"
        ></i>
        <span class="schedule-summary">
          {{ scheduleDisplay }}
        </span>
      </div>
      <el-tooltip 
        :content="scheduleTooltip" 
        placement="top"
        effect="dark"
      >
        <el-link 
          type="primary" 
          size="mini"
          @click="showDetail"
        >
          详情
        </el-link>
      </el-tooltip>
    </div>
    <div v-else class="no-schedule">
      <i class="el-icon-warning-outline" style="color: #e6a23c;"></i>
      <span>无排班</span>
    </div>
  </div>
</template>

<script>
/**
 * Phase 2 Task 2: 组件架构重构 - 排班信息单元格组件
 * 
 * 功能说明:
 * - 显示人员排班状态
 * - 排班详情提示信息
 * - 支持点击查看详情
 * - 状态图标和颜色区分
 * 
 * 作者: Claude Code Assistant
 * 创建时间: 2025-08-27
 * 版本: v2.0
 */
export default {
  name: 'ScheduleInfoCell',
  
  props: {
    // 人员信息对象
    personnel: {
      type: Object,
      required: true
    }
  },
  
  computed: {
    /**
     * 排班显示文本
     */
    scheduleDisplay() {
      return this.personnel.scheduleDisplay || '无排班'
    },
    
    /**
     * 排班状态图标
     */
    scheduleIcon() {
      const status = this.personnel.scheduleStatus
      
      const iconMap = {
        'NORMAL': 'el-icon-circle-check',      // 正常排班
        'OVERTIME': 'el-icon-time',            // 加班
        'HOLIDAY': 'el-icon-star-off',         // 节假日
        'LEAVE': 'el-icon-remove-outline',     // 请假
        'ABSENT': 'el-icon-warning-outline',   // 缺勤
        'CONFLICT': 'el-icon-warning'          // 冲突
      }
      
      return iconMap[status] || 'el-icon-question'
    },
    
    /**
     * 排班状态图标颜色
     */
    scheduleIconColor() {
      const status = this.personnel.scheduleStatus
      
      const colorMap = {
        'NORMAL': '#67c23a',     // 绿色 - 正常
        'OVERTIME': '#e6a23c',   // 橙色 - 加班
        'HOLIDAY': '#909399',    // 灰色 - 节假日
        'LEAVE': '#f56c6c',      // 红色 - 请假
        'ABSENT': '#f56c6c',     // 红色 - 缺勤
        'CONFLICT': '#f56c6c'    // 红色 - 冲突
      }
      
      return colorMap[status] || '#909399'
    },
    
    /**
     * 排班详情提示文本
     */
    scheduleTooltip() {
      const personnel = this.personnel
      
      if (!personnel.hasSchedule) {
        return '该人员当日无排班安排'
      }
      
      const parts = [
        `班组: ${personnel.teamName || '未知'}`,
        `班次: ${personnel.shiftName || '未知'}`,
      ]
      
      if (personnel.shiftStartTime && personnel.shiftEndTime) {
        parts.push(`时间: ${personnel.shiftStartTime} - ${personnel.shiftEndTime}`)
      }
      
      if (personnel.scheduleStatus) {
        const statusText = this.getScheduleStatusText(personnel.scheduleStatus)
        parts.push(`状态: ${statusText}`)
      }
      
      return parts.join('\n')
    }
  },
  
  methods: {
    /**
     * 显示排班详情
     */
    showDetail() {
      // 调试日志已移除
      this.$emit('show-detail', this.personnel)
    },
    
    /**
     * 获取排班状态文本
     */
    getScheduleStatusText(status) {
      const statusMap = {
        'NORMAL': '正常排班',
        'OVERTIME': '加班安排',
        'HOLIDAY': '节假日班',
        'LEAVE': '请假',
        'ABSENT': '缺勤',
        'CONFLICT': '时间冲突'
      }
      
      return statusMap[status] || '未知状态'
    }
  }
}
</script>

<style lang="scss" scoped>
.schedule-info {
  text-align: center;
  
  .schedule-content {
    .schedule-text {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      margin-bottom: 4px;
      
      i {
        font-size: 14px;
      }
      
      .schedule-summary {
        font-size: 12px;
        color: #606266;
      }
    }
    
    .el-link {
      font-size: 11px;
    }
  }
  
  .no-schedule {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    color: #e6a23c;
    font-size: 12px;
    
    i {
      font-size: 14px;
    }
  }
}

// 响应式设计
@media (max-width: 768px) {
  .schedule-info {
    .schedule-content .schedule-text {
      flex-direction: column;
      gap: 2px;
      
      .schedule-summary {
        font-size: 11px;
      }
    }
  }
}
</style>