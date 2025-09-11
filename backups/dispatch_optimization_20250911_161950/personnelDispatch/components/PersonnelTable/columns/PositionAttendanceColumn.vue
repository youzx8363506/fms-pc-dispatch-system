<template>
  <el-table-column label="岗位/考勤" width="150" align="center">
    <template slot-scope="scope">
      <div class="position-attendance-combined">
        <div class="position-row">
          <template v-if="scope.row.positionInfo">
            <el-tag 
              v-for="(position, index) in parsePositionInfo(scope.row.positionInfo)" 
              :key="index"
              type="info" 
              size="mini"
              :style="{ marginRight: index < parsePositionInfo(scope.row.positionInfo).length - 1 ? '2px' : '0' }"
            >
              {{ position.name }}
            </el-tag>
          </template>
          <span v-else class="no-position">未分配</span>
        </div>
        <div class="attendance-row">
          <i class="el-icon-time"></i>
          <span class="attendance-text">{{ formatAttendanceToHMS(scope.row.attendanceDuration) }}</span>
        </div>
      </div>
    </template>
  </el-table-column>
</template>

<script>
export default {
  name: 'PositionAttendanceColumn',
  methods: {
    /**
     * 解析岗位信息字符串
     * @param {string} positionInfo - 格式: "1:操作员;2:质检员"
     * @returns {Array} 解析后的岗位数组
     */
    parsePositionInfo(positionInfo) {
      if (!positionInfo) return []
      
      return positionInfo.split(';').map(item => {
        const [id, name] = item.split(':')
        return { id: parseInt(id), name: name || '未知岗位' }
      }).filter(item => item.name !== '未知岗位')
    },

    /**
     * 格式化考勤时长为HH:mm:ss格式
     * @param {number|string} duration - 时长（小时数或字符串）
     * @returns {string} 格式化后的时间字符串
     */
    formatAttendanceToHMS(duration) {
      if (!duration) return '00:00:00'
      
      try {
        // 如果已经是 HH:mm:ss 格式，直接返回
        if (typeof duration === 'string' && duration.match(/^\d{1,2}:\d{2}:\d{2}$/)) {
          return duration
        }
        
        // 如果是 HH:mm 格式，补充秒
        if (typeof duration === 'string' && duration.match(/^\d{1,2}:\d{2}$/)) {
          return `${duration}:00`
        }
        
        // 处理数字格式（小时数）
        const hours = parseFloat(duration) || 0
        const totalMinutes = Math.round(hours * 60)
        const h = Math.floor(totalMinutes / 60)
        const m = totalMinutes % 60
        
        return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:00`
      } catch (error) {
        console.warn('格式化考勤时长失败:', error)
        return '00:00:00'
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.position-attendance-combined {
  display: flex;
  flex-direction: column;
  gap: 6px;
  align-items: center;
  
  .position-row {
    display: flex;
    flex-wrap: wrap;
    gap: 2px;
    justify-content: center;
    
    .no-position {
      color: #C0C4CC;
      font-size: 12px;
    }
  }
  
  .attendance-row {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 12px;
    color: #606266;
    
    i {
      font-size: 12px;
      color: #909399;
    }
    
    .attendance-text {
      font-family: 'Consolas', 'Monaco', monospace;
    }
  }
}
</style>