<template>
  <div class="personnel-filter">
    <div class="filter-header">
      <div class="filter-title">
        <i class="el-icon-search"></i>
        筛选条件
        <el-badge 
          v-if="activeFilterCount > 0" 
          :value="activeFilterCount" 
          class="filter-badge"
        />
      </div>
      <div class="filter-actions">
        <el-button 
          v-if="hasActiveFilters"
          @click="clearAllFilters" 
          type="text" 
          size="small"
        >
          清空筛选
        </el-button>
        <el-button 
          @click="toggleExpanded" 
          type="text" 
          size="small"
        >
          {{ isExpanded ? '收起' : '展开' }}
          <i :class="isExpanded ? 'el-icon-arrow-up' : 'el-icon-arrow-down'"></i>
        </el-button>
      </div>
    </div>
    
    <el-collapse-transition>
      <div v-show="isExpanded" class="filter-content">
        <!-- 紧凑布局：单行显示所有筛选条件 -->
        <div class="compact-filters">
          <div class="filter-row">
            <div class="filter-item">
              <el-input
                v-model="filters.personnelName"
                placeholder="人员姓名"
                size="mini"
                clearable
                @input="handleFilterChange"
                style="width: 100px;"
              >
                <i slot="prefix" class="el-icon-user"></i>
              </el-input>
            </div>
            
            <div class="filter-item">
              <el-select
                v-model="filters.position"
                placeholder="岗位"
                size="mini"
                clearable
                filterable
                @change="handleFilterChange"
                style="width: 100px;"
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
            </div>
            
            <div class="filter-item">
              <el-select
                v-model="filters.status"
                placeholder="状态"
                size="mini"
                clearable
                @change="handleFilterChange"
                style="width: 70px;"
              >
                <el-option label="在线" value="online">
                  <span style="color: #67c23a;">● 在线</span>
                </el-option>
                <el-option label="离线" value="offline">
                  <span style="color: #f56c6c;">● 离线</span>
                </el-option>
                <el-option label="忙碌" value="busy">
                  <span style="color: #e6a23c;">● 忙碌</span>
                </el-option>
                <el-option label="空闲" value="idle">
                  <span style="color: #909399;">● 空闲</span>
                </el-option>
              </el-select>
            </div>
            
            <!-- 快捷筛选按钮 -->
            <div class="filter-item">
              <el-button-group>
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
            </div>
            
            <!-- 筛选结果 -->
            <div class="filter-result">
              <span class="result-text">{{ filteredCount }}/{{ totalCount }}人</span>
              <span v-if="hasActiveFilters" class="active-count">{{ activeFilterCount }}个条件</span>
            </div>
          </div>
        </div>
      </div>
    </el-collapse-transition>
  </div>
</template>

<script>
export default {
  name: 'PersonnelFilter',
  
  props: {
    // 人员列表数据
    personnelList: {
      type: Array,
      default: () => []
    }
  },
  
  data() {
    return {
      // 展开状态
      isExpanded: false,
      
      // 筛选条件
      filters: {
        personnelName: '', // 人员姓名
        position: '',      // 岗位
        status: ''         // 状态
      },
      
      // 快捷筛选（默认显示有排班的人员）
      quickFilter: 'hasSchedule'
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
     * 活跃筛选条件数量
     */
    activeFilterCount() {
      let count = 0
      if (this.filters.personnelName) count++
      if (this.filters.position) count++
      if (this.filters.status) count++
      if (this.quickFilter !== 'all') count++
      return count
    },
    
    /**
     * 是否有活跃筛选条件
     */
    hasActiveFilters() {
      return this.activeFilterCount > 0
    },
    
    /**
     * 筛选后的人员数量
     */
    filteredCount() {
      return this.getFilteredPersonnel().length
    },
    
    /**
     * 总人员数量
     */
    totalCount() {
      return this.personnelList.length
    }
  },
  
  watch: {
    personnelList: {
      immediate: true,
      handler() {
        // 当人员列表变化时，重新应用筛选
        this.applyFilters()
      }
    }
  },
  
  methods: {
    /**
     * 提取岗位信息
     */
    extractPositions(positionInfo) {
      if (!positionInfo || positionInfo === '未知岗位') {
        return ['未知岗位']
      }
      
      // 处理多种格式的岗位信息
      // 例如: "操作员|技术员" 或 "操作员" 或 "岗位1,岗位2"
      const positions = positionInfo
        .split(/[|,，、]/)
        .map(pos => pos.trim())
        .filter(pos => pos && pos !== '未知岗位')
      
      return positions.length > 0 ? positions : ['未知岗位']
    },
    
    /**
     * 获取筛选后的人员列表
     */
    getFilteredPersonnel() {
      return this.personnelList.filter(person => {
        // 人员姓名筛选
        if (this.filters.personnelName) {
          // 尝试多种可能的姓名字段
          const name = person.realName || person.nickName || person.userName || person.name || person.personnelName || ''
          const matches = name.toLowerCase().includes(this.filters.personnelName.toLowerCase())
          
          // 🔍 调试：人员姓名筛选详情
          console.log('🔍 [PersonnelFilter] 人员姓名筛选:', {
            筛选关键词: this.filters.personnelName,
            人员姓名字段: { 
              realName: person.realName, 
              nickName: person.nickName, 
              userName: person.userName, 
              name: person.name, 
              personnelName: person.personnelName,
              用户ID: person.userId,
              人员ID: person.personnelId
            },
            实际使用姓名: name,
            是否匹配: matches
          })
          
          if (!matches) {
            return false
          }
        }
        
        // 岗位筛选
        if (this.filters.position) {
          const positions = this.extractPositions(person.positionInfo || person.postName || '')
          if (!positions.includes(this.filters.position)) {
            return false
          }
        }
        
        // 状态筛选
        if (this.filters.status) {
          const status = this.getPersonnelStatus(person)
          if (status !== this.filters.status) {
            return false
          }
        }
        
        // 快捷筛选
        if (this.quickFilter !== 'all') {
          if (!this.matchesQuickFilter(person, this.quickFilter)) {
            return false
          }
        }
        
        return true
      })
    },
    
    /**
     * 获取人员状态
     */
    getPersonnelStatus(person) {
      if (person.isOnline === true || person.status === 'ONLINE') return 'online'
      if (person.isOnline === false || person.status === 'OFFLINE') return 'offline'
      if (person.status === 'BUSY' || person.isWorking) return 'busy'
      if (person.status === 'IDLE' || person.availableForDispatch) return 'idle'
      return 'offline' // 默认状态
    },
    
    /**
     * 检查是否匹配快捷筛选
     */
    matchesQuickFilter(person, filterType) {
      switch (filterType) {
        case 'all':
          return true
        case 'hasSchedule':
          // 有排班：检查多个可能的排班字段
          const hasSchedule = !!(
            (person.scheduleDisplay && person.scheduleDisplay !== '无排班') ||
            (person.shiftName && person.shiftName !== '无排班') ||
            (person.scheduleName && person.scheduleName !== '无排班') ||
            person.scheduleStartTime || 
            person.scheduleEndTime ||
            person.hasSchedule === true
          )
          
          console.log('🔍 [PersonnelFilter] 排班筛选检查:', {
            人员: person.realName || person.nickName || person.userName,
            筛选类型: filterType,
            排班显示: person.scheduleDisplay,
            班次名称: person.shiftName,
            排班名称: person.scheduleName,
            是否有排班: hasSchedule
          })
          
          return hasSchedule
        case 'noSchedule':
          // 无排班：没有任何排班信息
          const noSchedule = !(
            (person.scheduleDisplay && person.scheduleDisplay !== '无排班') ||
            (person.shiftName && person.shiftName !== '无排班') ||
            (person.scheduleName && person.scheduleName !== '无排班') ||
            person.scheduleStartTime || 
            person.scheduleEndTime ||
            person.hasSchedule === true
          )
          
          return noSchedule
        default:
          return true
      }
    },
    
    /**
     * 处理筛选条件变化
     */
    handleFilterChange() {
      this.quickFilter = 'all' // 重置快捷筛选
      this.applyFilters()
      
      // 🔍 调试信息：输出筛选条件和结果
      console.log('🔍 [PersonnelFilter] 筛选条件变化:', {
        personnelName: this.filters.personnelName,
        position: this.filters.position,
        status: this.filters.status,
        原始人员数: this.personnelList.length,
        筛选后人员数: this.getFilteredPersonnel().length
      })
    },
    
    /**
     * 设置快捷筛选
     */
    setQuickFilter(type) {
      this.quickFilter = type
      // 清空状态筛选，因为我们现在用排班筛选
      this.filters.status = ''
      this.applyFilters()
    },
    
    /**
     * 应用筛选
     */
    applyFilters() {
      const filteredPersonnel = this.getFilteredPersonnel()
      this.$emit('filter-change', {
        filteredPersonnel,
        filters: { ...this.filters },
        quickFilter: this.quickFilter,
        statistics: {
          total: this.totalCount,
          filtered: filteredPersonnel.length,
          activeFilterCount: this.activeFilterCount
        }
      })
    },
    
    /**
     * 清空所有筛选
     */
    clearAllFilters() {
      this.filters = {
        personnelName: '',
        position: '',
        status: ''
      }
      this.quickFilter = 'all'
      this.applyFilters()
      this.$message.success('已清空所有筛选条件')
    },
    
    /**
     * 切换展开状态
     */
    toggleExpanded() {
      this.isExpanded = !this.isExpanded
    }
  }
}
</script>

<style lang="scss" scoped>
.personnel-filter {
  background: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  margin-bottom: 8px;
  
  .filter-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 6px 12px;
    background: #fafafa;
    border-bottom: 1px solid #e4e7ed;
    
    .filter-title {
      display: flex;
      align-items: center;
      gap: 8px;
      font-weight: 500;
      color: #303133;
      
      .el-icon-search {
        color: #909399;
      }
      
      .filter-badge {
        margin-left: 4px;
      }
    }
    
    .filter-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }
  }
  
  .filter-content {
    padding: 4px 8px;
    
    .compact-filters {
      .filter-row {
        display: flex;
        align-items: center;
        gap: 4px;
        flex-wrap: wrap;
        
        .filter-item {
          flex-shrink: 0;
        }
        
        .filter-result {
          margin-left: auto;
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 12px;
          color: #606266;
          
          .result-text {
            color: #1890ff;
            font-weight: 500;
          }
          
          .active-count {
            background: #e1f3ff;
            color: #1890ff;
            padding: 2px 6px;
            border-radius: 10px;
            font-size: 11px;
          }
        }
      }
    }
  }
}

// 响应式设计
@media (max-width: 768px) {
  .personnel-filter {
    .filter-content {
      padding: 8px;
      
      .compact-filters .filter-row {
        flex-direction: column;
        align-items: stretch;
        gap: 6px;
        
        .filter-item {
          width: 100%;
          
          .el-input, .el-select {
            width: 100% !important;
          }
        }
        
        .filter-result {
          margin-left: 0;
          justify-content: center;
          padding-top: 6px;
          border-top: 1px solid #e4e7ed;
        }
      }
    }
  }
}
</style>