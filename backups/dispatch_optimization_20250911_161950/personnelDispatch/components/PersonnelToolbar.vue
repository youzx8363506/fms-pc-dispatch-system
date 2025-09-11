<template>
  <div class="personnel-toolbar">
    <!-- 顶部工具栏 - 视图切换和操作按钮 -->
    <div class="top-toolbar">
      <div class="toolbar-left">
        <!-- 视图模式切换 -->
        <div class="view-mode-switch">
          <el-radio-group v-model="currentViewMode" size="mini" @change="handleViewModeChange">
            <el-radio-button label="table">
              <i class="el-icon-s-grid"></i> 表格
            </el-radio-button>
            <el-radio-button label="card">
              <i class="el-icon-s-order"></i> 卡片
            </el-radio-button>
          </el-radio-group>
        </div>
        
        <!-- 紧凑筛选条件 -->
        <div class="compact-filters">
          <el-input
            v-model="filters.personnelName"
            placeholder="人员姓名"
            size="mini"
            clearable
            @input="handleFilterChange"
            style="width: 80px; margin-left: 12px;"
          >
            <i slot="prefix" class="el-icon-user"></i>
          </el-input>
          
          <el-select
            v-model="filters.position"
            placeholder="岗位"
            size="mini"
            clearable
            filterable
            @change="handleFilterChange"
            style="width: 80px; margin-left: 6px;"
          >
            <el-option
              v-for="position in positionOptions"
              :key="position.value"
              :label="position.label"
              :value="position.value"
            >
              <span style="float: left">{{ position.label }}</span>
              <span style="float: right; color: #8492a6; font-size: 12px">{{ position.count }}</span>
            </el-option>
          </el-select>
          
          <el-select
            v-model="filters.schedule"
            placeholder="排班"
            size="mini"
            clearable
            filterable
            @change="handleFilterChange"
            style="width: 100px; margin-left: 6px;"
          >
            <el-option
              v-for="schedule in scheduleOptions"
              :key="schedule.value"
              :label="schedule.label"
              :value="schedule.value"
            >
              <span style="float: left">{{ schedule.label }}</span>
              <span style="float: right; color: #8492a6; font-size: 12px">{{ schedule.count }}</span>
            </el-option>
          </el-select>
          
          <el-button-group style="margin-left: 6px;">
            <el-button 
              size="mini" 
              :type="quickFilter === 'all' ? 'primary' : ''"
              @click="setQuickFilter('all')"
            >
              全部
            </el-button>
            <el-button 
              size="mini" 
              :type="quickFilter === 'hasSchedule' ? 'primary' : ''"
              @click="setQuickFilter('hasSchedule')"
            >
              有排班
            </el-button>
            <el-button 
              size="mini" 
              :type="quickFilter === 'noSchedule' ? 'primary' : ''"
              @click="setQuickFilter('noSchedule')"
            >
              无排班
            </el-button>
          </el-button-group>
          
          <span style="margin-left: 8px; font-size: 12px; color: #606266;">
            {{ filteredCount }}/{{ totalCount }}人
            <span v-if="hasActiveFilters" style="color: #1890ff; margin-left: 4px;">
              {{ activeFilterCount }}个条件
            </span>
          </span>
        </div>
      </div>
      
      <div class="toolbar-right">
        <!-- 人员统计信息组件 -->
        <PersonnelStats
          :personnel-count="personnelCount"
          :selected-count="selectedCount"
        />
      </div>
    </div>

    <!-- 批量操作工具栏组件 -->
    <BatchOperationBar
      :selected-count="selectedCount"
      @select-all="handleSelectAll"
      @invert-selection="handleInvertSelection"
      @clear-selection="handleClearSelection"
      @select-by-condition="handleSelectByCondition"
    />
  </div>
</template>

<script>
import PersonnelStats from './PersonnelStats.vue'
import BatchOperationBar from './BatchOperationBar.vue'

export default {
  name: 'PersonnelToolbar',
  components: {
    PersonnelStats,
    BatchOperationBar
  },
  props: {
    // 视图模式
    viewMode: {
      type: String,
      default: 'table',
      validator: value => ['table', 'card'].includes(value)
    },
    // 人员总数
    personnelCount: {
      type: Number,
      default: 0
    },
    // 已选择人员数
    selectedCount: {
      type: Number,
      default: 0
    },
    // 人员列表数据（用于筛选）
    personnelList: {
      type: Array,
      default: () => []
    },
    // 筛选后的人员数量
    filteredCount: {
      type: Number,
      default: 0
    },
    // 总人员数量
    totalCount: {
      type: Number,
      default: 0
    }
  },
  data() {
    return {
      currentViewMode: this.viewMode,
      // 筛选条件
      filters: {
        personnelName: '', // 人员姓名
        position: '',      // 岗位
        schedule: ''       // 排班
      },
      // 快捷筛选（默认显示有排班的人员）
      quickFilter: 'hasSchedule'
    }
  },
  mounted() {
    // 组件挂载时，触发默认的筛选（有排班）
    this.$nextTick(() => {
      this.$emit('filter-change', {
        filters: { ...this.filters },
        quickFilter: this.quickFilter
      })
    })
  },
  watch: {
    viewMode: {
      handler(newVal) {
        this.currentViewMode = newVal
      },
      immediate: true
    }
  },
  
  computed: {
    /**
     * 岗位选项列表（含统计）
     */
    positionOptions() {
      const positionMap = new Map()
      
      this.personnelList.forEach(person => {
        const positions = this.extractPositions(person.positionInfo || person.postName || '')
        positions.forEach(position => {
          if (positionMap.has(position)) {
            positionMap.set(position, positionMap.get(position) + 1)
          } else {
            positionMap.set(position, 1)
          }
        })
      })
      
      return Array.from(positionMap.entries())
        .map(([position, count]) => ({
          value: position,
          label: position,
          count: `${count}人`
        }))
        .sort((a, b) => a.label.localeCompare(b.label, 'zh-CN'))
    },
    
    /**
     * 排班选项列表（含统计）
     */
    scheduleOptions() {
      const scheduleMap = new Map()
      
      this.personnelList.forEach(person => {
        const scheduleTime = this.extractScheduleTime(person.scheduleDisplay || '')
        if (scheduleMap.has(scheduleTime)) {
          scheduleMap.set(scheduleTime, scheduleMap.get(scheduleTime) + 1)
        } else {
          scheduleMap.set(scheduleTime, 1)
        }
      })
      
      return Array.from(scheduleMap.entries())
        .map(([schedule, count]) => ({
          value: schedule,
          label: schedule,
          count: `${count}人`
        }))
        .sort((a, b) => {
          // 无排班排在最后
          if (a.value === '无排班') return 1
          if (b.value === '无排班') return -1
          return a.label.localeCompare(b.label, 'zh-CN')
        })
    },
    
    /**
     * 活跃筛选条件数量
     */
    activeFilterCount() {
      let count = 0
      if (this.filters.personnelName) count++
      if (this.filters.position) count++
      if (this.filters.schedule) count++
      if (this.quickFilter !== 'all') count++
      return count
    },
    
    /**
     * 是否有活跃筛选条件
     */
    hasActiveFilters() {
      return this.activeFilterCount > 0
    }
  },
  
  methods: {
    /**
     * 视图模式变化处理
     */
    handleViewModeChange(mode) {
      this.$emit('view-mode-change', mode)
    },
    
    /**
     * 全选操作
     */
    handleSelectAll() {
      this.$emit('select-all')
    },
    
    /**
     * 反选操作
     */
    handleInvertSelection() {
      this.$emit('invert-selection')
    },
    
    /**
     * 清空选择
     */
    handleClearSelection() {
      this.$emit('clear-selection')
    },
    
    /**
     * 条件选择
     */
    handleSelectByCondition(condition) {
      this.$emit('select-by-condition', condition)
    },
    
    /**
     * 提取岗位信息
     */
    extractPositions(positionInfo) {
      if (!positionInfo || positionInfo === '未知岗位') {
        return ['未知岗位']
      }
      
      // 处理多种格式的岗位信息
      const positions = positionInfo
        .split(/[|,，、]/)
        .map(pos => pos.trim())
        .filter(pos => pos && pos !== '未知岗位')
      
      return positions.length > 0 ? positions : ['未知岗位']
    },
    
    /**
     * 提取排班时间信息
     */
    extractScheduleTime(scheduleDisplay) {
      if (!scheduleDisplay) {
        return '无排班'
      }
      
      // 提取时间部分（格式如：08:00-20:00）
      const timeMatch = scheduleDisplay.match(/(\d{2}:\d{2}-\d{2}:\d{2})/)
      if (timeMatch) {
        return timeMatch[1]
      }
      
      // 如果包含班次名称但没有时间，返回班次名称
      if (scheduleDisplay.includes('白班') || scheduleDisplay.includes('夜班') || 
          scheduleDisplay.includes('早班') || scheduleDisplay.includes('晚班')) {
        return scheduleDisplay.trim()
      }
      
      // 如果有其他排班信息但格式不标准
      if (scheduleDisplay.trim() && scheduleDisplay !== '无排班') {
        return scheduleDisplay.trim()
      }
      
      return '无排班'
    },
    
    /**
     * 处理筛选条件变化
     */
    handleFilterChange() {
      this.quickFilter = 'all' // 重置快捷筛选
      this.$emit('filter-change', {
        filters: { ...this.filters },
        quickFilter: this.quickFilter
      })
    },
    
    /**
     * 设置快捷筛选
     */
    setQuickFilter(type) {
      this.quickFilter = type
      this.$emit('filter-change', {
        filters: { ...this.filters },
        quickFilter: this.quickFilter
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.personnel-toolbar {
  margin-bottom: 16px;
}

.top-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  padding: 8px 0;
  
  .toolbar-left {
    display: flex;
    align-items: center;
    
    .view-mode-switch {
      .el-radio-group {
        .el-radio-button {
          .el-radio-button__inner {
            border-radius: 4px;
            margin: 0 2px;
            
            i {
              margin-right: 4px;
            }
          }
        }
      }
    }
  }
  
  .toolbar-right {
    display: flex;
    align-items: center;
    
    // 统计信息组件在PersonnelStats.vue中定义
  }
}

// 批量操作栏在BatchOperationBar.vue中定义

// 响应式适配
@media (max-width: 768px) {
  .top-toolbar {
    flex-direction: column;
    align-items: stretch;
    
    .toolbar-left {
      justify-content: center;
      margin-bottom: 8px;
    }
    
    .toolbar-right {
      justify-content: center;
    }
  }
  
  .batch-operation-bar {
    flex-wrap: wrap;
    gap: 8px;
    
    .el-button-group {
      flex-shrink: 0;
    }
  }
}
</style>