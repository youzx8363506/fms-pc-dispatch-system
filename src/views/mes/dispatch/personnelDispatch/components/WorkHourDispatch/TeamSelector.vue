<template>
  <div class="team-selector">
    <el-card shadow="never" class="selector-card">
      <!-- 班组选择头部 -->
      <div class="selector-header">
        <div class="header-left">
          <i class="el-icon-s-custom"></i>
          <span class="header-title">班组选择</span>
          <el-badge 
            v-if="selectedTeam && selectedTeam.memberCount" 
            :value="selectedTeam.memberCount" 
            class="team-badge"
            type="primary"
          >
            <span class="badge-text">可用人员</span>
          </el-badge>
        </div>
        
        <div class="header-actions">
          <el-tooltip content="刷新班组列表" placement="top">
            <el-button 
              icon="el-icon-refresh" 
              size="small" 
              circle 
              :loading="refreshLoading"
              @click="handleRefresh"
            />
          </el-tooltip>
          
          <el-tooltip content="展开/收起" placement="top">
            <el-button 
              :icon="collapsed ? 'el-icon-arrow-down' : 'el-icon-arrow-up'" 
              size="small" 
              circle 
              @click="toggleCollapse"
            />
          </el-tooltip>
        </div>
      </div>

      <!-- 班组选择内容 -->
      <div class="selector-content" v-show="!collapsed">
        <!-- 快速过滤 -->
        <div class="filter-section">
          <el-input
            v-model="filterText"
            placeholder="搜索班组名称..."
            size="small"
            clearable
            prefix-icon="el-icon-search"
            style="width: 250px"
            @clear="handleFilterClear"
            @input="handleFilterChange"
          />
          
          <div class="filter-tags">
            <el-tag
              :type="shiftFilter === 'all' ? 'primary' : 'info'"
              size="small"
              @click="handleShiftFilter('all')"
              class="filter-tag"
            >
              全部班次
            </el-tag>
            <el-tag
              v-for="shift in availableShifts"
              :key="shift.value"
              :type="shiftFilter === shift.value ? 'primary' : 'info'"
              size="small"
              @click="handleShiftFilter(shift.value)"
              class="filter-tag"
            >
              {{ shift.label }}
            </el-tag>
          </div>
        </div>

        <!-- 班组列表 -->
        <div class="team-list" v-loading="loading">
          <div v-if="filteredTeams.length === 0" class="empty-state">
            <el-empty 
              :image-size="80"
              description="暂无可用班组"
            />
          </div>
          
          <div v-else class="team-grid">
            <div
              v-for="team in filteredTeams"
              :key="team.teamId"
              :class="[
                'team-card',
                { 'selected': selectedTeamId === team.teamId },
                { 'disabled': team.disabled }
              ]"
              @click="handleTeamSelect(team)"
            >
              <!-- 班组基本信息 -->
              <div class="team-main">
                <div class="team-info">
                  <div class="team-name">{{ team.teamName }}</div>
                  <div class="team-meta">
                    <span class="shift-info">
                      <i class="el-icon-time"></i>
                      {{ team.shiftName || '未排班' }}
                    </span>
                    <span class="time-range" v-if="team.shiftStartTime && team.shiftEndTime">
                      {{ formatTime(team.shiftStartTime) }} - {{ formatTime(team.shiftEndTime) }}
                    </span>
                  </div>
                </div>
                
                <!-- 班组状态 -->
                <div class="team-status">
                  <el-tag 
                    :type="getTeamStatusType(team.status)"
                    size="mini"
                  >
                    {{ getTeamStatusText(team.status) }}
                  </el-tag>
                  
                  <div class="member-count">
                    <i class="el-icon-user"></i>
                    <span>{{ team.memberCount || 0 }}人</span>
                  </div>
                </div>
              </div>

              <!-- 班组成员预览 -->
              <div class="team-members" v-if="team.members && team.members.length > 0">
                <div class="members-header">
                  <span class="members-title">班组成员</span>
                  <span class="available-count">
                    可派工: {{ getAvailableMemberCount(team) }}/{{ team.memberCount }}
                  </span>
                </div>
                
                <div class="members-list">
                  <el-tag
                    v-for="member in team.members.slice(0, 6)"
                    :key="member.personnelId"
                    :type="member.available ? 'success' : 'info'"
                    size="mini"
                    class="member-tag"
                  >
                    {{ member.personnelName }}
                  </el-tag>
                  
                  <span v-if="team.members.length > 6" class="more-members">
                    +{{ team.members.length - 6 }}人
                  </span>
                </div>
              </div>

              <!-- 选中指示器 -->
              <div class="selection-indicator" v-if="selectedTeamId === team.teamId">
                <i class="el-icon-check"></i>
              </div>
            </div>
          </div>
        </div>

        <!-- 选中班组详情 -->
        <div class="selected-team-info" v-if="selectedTeam">
          <div class="info-header">
            <i class="el-icon-info"></i>
            <span class="info-title">已选班组：{{ selectedTeam.teamName }}</span>
          </div>
          
          <div class="info-content">
            <div class="info-item">
              <span class="info-label">班次时间：</span>
              <span class="info-value">
                {{ selectedTeam.shiftStartTime ? formatTime(selectedTeam.shiftStartTime) : '--' }} - 
                {{ selectedTeam.shiftEndTime ? formatTime(selectedTeam.shiftEndTime) : '--' }}
              </span>
            </div>
            
            <div class="info-item">
              <span class="info-label">可用人员：</span>
              <span class="info-value available-personnel">
                {{ getAvailableMemberCount(selectedTeam) }}人 / 总{{ selectedTeam.memberCount || 0 }}人
              </span>
            </div>
            
            <div class="info-item" v-if="selectedTeam.workstations && selectedTeam.workstations.length > 0">
              <span class="info-label">负责工位：</span>
              <span class="info-value">
                {{ selectedTeam.workstations.map(ws => ws.workstationName).join(', ') }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script>
export default {
  name: 'TeamSelector',
  props: {
    // 当前选中的班组ID
    selectedTeam: {
      type: Object,
      default: () => null
    },
    
    // 可用班组列表
    availableTeams: {
      type: Array,
      default: () => []
    },
    
    // 是否加载中
    loading: {
      type: Boolean,
      default: false
    },
    
    // 是否禁用选择
    disabled: {
      type: Boolean,
      default: false
    },
    
    // 是否默认折叠
    defaultCollapsed: {
      type: Boolean,
      default: false
    }
  },
  
  data() {
    return {
      // 过滤文本
      filterText: '',
      
      // 班次过滤
      shiftFilter: 'all',
      
      // 是否折叠
      collapsed: this.defaultCollapsed,
      
      // 刷新加载状态
      refreshLoading: false,
      
      // 可用班次选项
      availableShifts: [
        { label: '白班', value: 'day' },
        { label: '夜班', value: 'night' },
        { label: '中班', value: 'evening' }
      ]
    }
  },
  
  computed: {
    /**
     * 当前选中的班组ID
     */
    selectedTeamId() {
      return this.selectedTeam ? this.selectedTeam.teamId : null
    },
    
    /**
     * 过滤后的班组列表
     */
    filteredTeams() {
      let teams = [...this.availableTeams]
      
      // 文本过滤
      if (this.filterText) {
        const filterTextLower = this.filterText.toLowerCase()
        teams = teams.filter(team => 
          team.teamName.toLowerCase().includes(filterTextLower) ||
          (team.shiftName && team.shiftName.toLowerCase().includes(filterTextLower))
        )
      }
      
      // 班次过滤
      if (this.shiftFilter !== 'all') {
        teams = teams.filter(team => {
          if (this.shiftFilter === 'day') {
            return team.shiftType === 'DAY' || team.shiftName === '白班'
          } else if (this.shiftFilter === 'night') {
            return team.shiftType === 'NIGHT' || team.shiftName === '夜班'
          } else if (this.shiftFilter === 'evening') {
            return team.shiftType === 'EVENING' || team.shiftName === '中班'
          }
          return true
        })
      }
      
      // 按班组名称排序
      teams.sort((a, b) => a.teamName.localeCompare(b.teamName))
      
      return teams
    }
  },
  
  watch: {
    selectedTeam: {
      handler(newTeam) {
        // 当选中班组变化时，确保界面同步
        if (newTeam && this.collapsed) {
          this.collapsed = false
        }
      },
      immediate: true
    }
  },
  
  methods: {
    /**
     * 格式化时间显示
     */
    formatTime(timeStr) {
      if (!timeStr) return '--'
      
      // 如果是HH:mm:ss格式，取前5位
      if (timeStr.includes(':') && timeStr.length > 5) {
        return timeStr.substring(0, 5)
      }
      
      return timeStr
    },
    
    /**
     * 获取班组状态类型
     */
    getTeamStatusType(status) {
      const statusMap = {
        'ACTIVE': 'success',
        'ON_DUTY': 'primary',
        'OFF_DUTY': 'info',
        'BUSY': 'warning',
        'UNAVAILABLE': 'danger'
      }
      
      return statusMap[status] || 'info'
    },
    
    /**
     * 获取班组状态文本
     */
    getTeamStatusText(status) {
      const statusMap = {
        'ACTIVE': '活跃',
        'ON_DUTY': '值班中',
        'OFF_DUTY': '非值班',
        'BUSY': '忙碌',
        'UNAVAILABLE': '不可用'
      }
      
      return statusMap[status] || '正常'
    },
    
    /**
     * 获取可用成员数量
     */
    getAvailableMemberCount(team) {
      if (!team.members || !Array.isArray(team.members)) {
        return 0
      }
      
      return team.members.filter(member => member.available).length
    },
    
    /**
     * 处理班组选择
     */
    handleTeamSelect(team) {
      if (this.disabled || team.disabled) {
        return
      }
      
      // 如果是当前已选中的班组，不重复触发
      if (this.selectedTeamId === team.teamId) {
        return
      }
      
      this.$emit('change', team)
    },
    
    /**
     * 处理刷新
     */
    async handleRefresh() {
      this.refreshLoading = true
      
      try {
        await this.$emit('refresh')
        this.$message.success('班组列表已刷新')
      } catch (error) {
        console.error('刷新班组列表失败:', error)
        this.$message.error('刷新失败，请稍后重试')
      } finally {
        this.refreshLoading = false
      }
    },
    
    /**
     * 切换折叠状态
     */
    toggleCollapse() {
      this.collapsed = !this.collapsed
      this.$emit('collapse-change', this.collapsed)
    },
    
    /**
     * 处理过滤文本变化
     */
    handleFilterChange(value) {
      this.filterText = value
      this.$emit('filter-change', {
        text: this.filterText,
        shift: this.shiftFilter
      })
    },
    
    /**
     * 处理过滤清除
     */
    handleFilterClear() {
      this.filterText = ''
      this.$emit('filter-change', {
        text: '',
        shift: this.shiftFilter
      })
    },
    
    /**
     * 处理班次过滤
     */
    handleShiftFilter(shiftType) {
      this.shiftFilter = shiftType
      this.$emit('filter-change', {
        text: this.filterText,
        shift: this.shiftFilter
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.team-selector {
  .selector-card {
    border: 1px solid #e6ebf5;
    border-radius: 6px;
    
    :deep(.el-card__body) {
      padding: 16px;
    }
  }
}

.selector-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  
  .header-left {
    display: flex;
    align-items: center;
    
    i {
      color: #409EFF;
      font-size: 18px;
      margin-right: 8px;
    }
    
    .header-title {
      font-size: 16px;
      font-weight: 600;
      color: #303133;
      margin-right: 12px;
    }
    
    .team-badge {
      :deep(.el-badge__content) {
        font-size: 10px;
      }
      
      .badge-text {
        color: #909399;
        font-size: 12px;
      }
    }
  }
  
  .header-actions {
    display: flex;
    gap: 8px;
  }
}

.selector-content {
  .filter-section {
    margin-bottom: 16px;
    
    .filter-tags {
      margin-top: 8px;
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      
      .filter-tag {
        cursor: pointer;
        transition: all 0.3s;
        
        &:hover {
          transform: scale(1.05);
        }
      }
    }
  }
}

.team-list {
  min-height: 120px;
  
  .empty-state {
    display: flex;
    justify-content: center;
    align-items: center;
    height: 120px;
  }
  
  .team-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
    gap: 12px;
  }
}

.team-card {
  border: 1px solid #e6ebf5;
  border-radius: 6px;
  padding: 12px;
  cursor: pointer;
  transition: all 0.3s;
  position: relative;
  background: #fff;
  
  &:hover {
    border-color: #409EFF;
    box-shadow: 0 2px 8px rgba(64, 158, 255, 0.15);
    transform: translateY(-2px);
  }
  
  &.selected {
    border-color: #409EFF;
    background: #f0f9ff;
    box-shadow: 0 2px 8px rgba(64, 158, 255, 0.2);
  }
  
  &.disabled {
    opacity: 0.6;
    cursor: not-allowed;
    
    &:hover {
      transform: none;
      box-shadow: none;
      border-color: #e6ebf5;
    }
  }
}

.team-main {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 8px;
  
  .team-info {
    flex: 1;
    
    .team-name {
      font-size: 14px;
      font-weight: 600;
      color: #303133;
      margin-bottom: 4px;
    }
    
    .team-meta {
      display: flex;
      flex-direction: column;
      gap: 2px;
      
      .shift-info {
        color: #606266;
        font-size: 12px;
        display: flex;
        align-items: center;
        
        i {
          margin-right: 4px;
        }
      }
      
      .time-range {
        color: #909399;
        font-size: 11px;
      }
    }
  }
  
  .team-status {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 4px;
    
    .member-count {
      display: flex;
      align-items: center;
      color: #606266;
      font-size: 12px;
      
      i {
        margin-right: 2px;
        font-size: 11px;
      }
    }
  }
}

.team-members {
  border-top: 1px solid #f0f2f7;
  padding-top: 8px;
  
  .members-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 6px;
    
    .members-title {
      font-size: 12px;
      color: #606266;
      font-weight: 500;
    }
    
    .available-count {
      font-size: 11px;
      color: #67C23A;
      font-weight: 500;
    }
  }
  
  .members-list {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    align-items: center;
    
    .member-tag {
      font-size: 11px;
      height: 20px;
      line-height: 18px;
    }
    
    .more-members {
      font-size: 11px;
      color: #909399;
      margin-left: 4px;
    }
  }
}

.selection-indicator {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 20px;
  height: 20px;
  background: #409EFF;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  
  i {
    color: white;
    font-size: 12px;
  }
}

.selected-team-info {
  margin-top: 16px;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 6px;
  border-left: 3px solid #409EFF;
  
  .info-header {
    display: flex;
    align-items: center;
    margin-bottom: 8px;
    
    i {
      color: #409EFF;
      margin-right: 6px;
    }
    
    .info-title {
      font-size: 14px;
      font-weight: 600;
      color: #303133;
    }
  }
  
  .info-content {
    display: flex;
    flex-direction: column;
    gap: 4px;
    
    .info-item {
      display: flex;
      align-items: center;
      font-size: 12px;
      
      .info-label {
        color: #606266;
        margin-right: 8px;
        width: 70px;
      }
      
      .info-value {
        color: #303133;
        
        &.available-personnel {
          color: #67C23A;
          font-weight: 500;
        }
      }
    }
  }
}

// 响应式设计
@media (max-width: 768px) {
  .team-grid {
    grid-template-columns: 1fr;
  }
  
  .filter-section {
    .el-input {
      width: 100% !important;
    }
  }
  
  .team-main {
    flex-direction: column;
    gap: 8px;
    
    .team-status {
      align-items: flex-start;
      flex-direction: row;
      justify-content: space-between;
    }
  }
}
</style>