<template>
  <div class="personnel-table">
    <el-card shadow="never" class="table-card">
      <!-- 表格头部工具栏 -->
      <div class="table-header">
        <div class="header-left">
          <i class="el-icon-user"></i>
          <span class="header-title">人员列表</span>
          <el-badge 
            :value="selectedPersonnelCount" 
            :max="99"
            class="selection-badge"
            type="primary"
          >
            <span class="badge-text">已选</span>
          </el-badge>
        </div>
        
        <div class="header-actions">
          <!-- 快速操作按钮 -->
          <el-button-group>
            <el-tooltip content="全选可用人员" placement="top">
              <el-button 
                size="mini" 
                icon="el-icon-check" 
                :disabled="availablePersonnelCount === 0"
                @click="handleSelectAllAvailable"
              >
                全选可用
              </el-button>
            </el-tooltip>
            
            <el-tooltip content="清空选择" placement="top">
              <el-button 
                size="mini" 
                icon="el-icon-close" 
                :disabled="selectedPersonnelCount === 0"
                @click="handleClearSelection"
              >
                清空
              </el-button>
            </el-tooltip>
            
            <el-tooltip content="反选" placement="top">
              <el-button 
                size="mini" 
                icon="el-icon-refresh-left"
                :disabled="personnelList.length === 0"
                @click="handleInvertSelection"
              >
                反选
              </el-button>
            </el-tooltip>
          </el-button-group>
          
          <!-- 表格设置 -->
          <el-dropdown trigger="click" placement="bottom-end">
            <el-button size="mini" icon="el-icon-setting" circle />
            <el-dropdown-menu slot="dropdown">
              <el-dropdown-item @click.native="handleExportPersonnel">
                <i class="el-icon-download"></i> 导出人员列表
              </el-dropdown-item>
              <el-dropdown-item @click.native="handleRefreshPersonnel">
                <i class="el-icon-refresh"></i> 刷新数据
              </el-dropdown-item>
              <el-dropdown-item divided @click.native="handleTableSettings">
                <i class="el-icon-setting"></i> 表格设置
              </el-dropdown-item>
            </el-dropdown-menu>
          </el-dropdown>
        </div>
      </div>

      <!-- 过滤和搜索 -->
      <div class="filter-section">
        <div class="filter-left">
          <el-input
            v-model="searchText"
            placeholder="搜索人员姓名、工号..."
            size="small"
            style="width: 200px"
            prefix-icon="el-icon-search"
            clearable
            @input="handleSearch"
            @clear="handleSearchClear"
          />
          
          <el-select
            v-model="skillFilter"
            placeholder="技能等级"
            size="small"
            style="width: 120px; margin-left: 8px"
            clearable
            @change="handleSkillFilter"
          >
            <el-option label="全部" value="" />
            <el-option 
              v-for="level in skillLevels"
              :key="level.value"
              :label="level.label"
              :value="level.value"
            />
          </el-select>
          
          <el-select
            v-model="availabilityFilter"
            placeholder="可用状态"
            size="small"
            style="width: 120px; margin-left: 8px"
            @change="handleAvailabilityFilter"
          >
            <el-option label="全部" value="" />
            <el-option label="可用" value="available" />
            <el-option label="忙碌" value="busy" />
            <el-option label="不可用" value="unavailable" />
          </el-select>
        </div>
        
        <div class="filter-right">
          <span class="filter-summary">
            显示 {{ filteredPersonnelList.length }} / {{ personnelList.length }} 人
          </span>
        </div>
      </div>

      <!-- 人员表格 -->
      <div class="table-container">
        <el-table
          ref="personnelTable"
          :data="paginatedPersonnelList"
          :loading="loading"
          stripe
          border
          size="small"
          :height="tableHeight"
          :row-class-name="getRowClassName"
          @selection-change="handleSelectionChange"
          @sort-change="handleSortChange"
        >
          <!-- 选择列 -->
          <el-table-column
            type="selection"
            width="50"
            align="center"
            :selectable="isRowSelectable"
          />
          
          <!-- 序号列 -->
          <el-table-column
            type="index"
            label="序号"
            width="60"
            align="center"
            :index="getTableIndex"
          />
          
          <!-- 人员基本信息 -->
          <el-table-column
            label="人员信息"
            min-width="180"
            show-overflow-tooltip
          >
            <template slot-scope="{ row }">
              <div class="personnel-info">
                <div class="personnel-main">
                  <div class="personnel-name">
                    {{ row.personnelName }}
                    <el-tag 
                      v-if="row.isLeader" 
                      size="mini" 
                      type="warning"
                      class="leader-tag"
                    >
                      组长
                    </el-tag>
                  </div>
                  <div class="personnel-code">{{ row.personnelCode }}</div>
                </div>
                
                <!-- 人员状态指示器 -->
                <div class="personnel-status">
                  <el-tooltip 
                    :content="getAvailabilityTooltip(row)"
                    placement="top"
                  >
                    <i 
                      :class="getAvailabilityIcon(row)"
                      :style="{ color: getAvailabilityColor(row) }"
                    />
                  </el-tooltip>
                </div>
              </div>
            </template>
          </el-table-column>
          
          <!-- 技能等级 -->
          <el-table-column
            prop="skillLevel"
            label="技能等级"
            width="100"
            align="center"
            sortable="custom"
          >
            <template slot-scope="{ row }">
              <el-rate
                :value="getSkillRating(row.skillLevel)"
                disabled
                show-score
                text-color="#ff9900"
                :max="5"
                :colors="['#99A9BF', '#F7BA2A', '#FF9900']"
              />
            </template>
          </el-table-column>
          
          <!-- 工作效率 -->
          <el-table-column
            prop="workEfficiency"
            label="工作效率"
            width="120"
            align="center"
            sortable="custom"
          >
            <template slot-scope="{ row }">
              <div class="efficiency-cell">
                <el-progress
                  :percentage="Math.min(row.workEfficiency || 0, 200)"
                  :color="getEfficiencyColor(row.workEfficiency)"
                  :show-text="false"
                  :stroke-width="6"
                />
                <span class="efficiency-text">
                  {{ row.workEfficiency || 0 }}%
                </span>
              </div>
            </template>
          </el-table-column>
          
          <!-- 班组信息 -->
          <el-table-column
            label="班组信息"
            width="140"
            show-overflow-tooltip
          >
            <template slot-scope="{ row }">
              <div class="team-info">
                <div class="team-name">{{ row.teamName || '未分配' }}</div>
                <div class="shift-info" v-if="row.shiftName">
                  <i class="el-icon-time"></i>
                  {{ row.shiftName }}
                </div>
              </div>
            </template>
          </el-table-column>
          
          <!-- 工位信息 -->
          <el-table-column
            label="负责工位"
            width="140"
            show-overflow-tooltip
          >
            <template slot-scope="{ row }">
              <div class="workstation-info">
                <el-tag
                  v-for="workstation in getPersonnelWorkstations(row)"
                  :key="workstation.workstationId"
                  size="mini"
                  class="workstation-tag"
                >
                  {{ workstation.workstationName }}
                </el-tag>
                
                <span v-if="!getPersonnelWorkstations(row).length" class="no-workstation">
                  未指定
                </span>
              </div>
            </template>
          </el-table-column>
          
          <!-- 当前任务 -->
          <el-table-column
            label="当前任务"
            width="160"
            show-overflow-tooltip
          >
            <template slot-scope="{ row }">
              <div class="current-task">
                <div v-if="row.currentTask" class="task-item">
                  <div class="task-name">{{ row.currentTask.taskName }}</div>
                  <div class="task-progress">
                    <el-progress
                      :percentage="row.currentTask.progress || 0"
                      :show-text="false"
                      :stroke-width="4"
                    />
                    <span class="progress-text">{{ row.currentTask.progress || 0 }}%</span>
                  </div>
                </div>
                <span v-else class="no-task">空闲</span>
              </div>
            </template>
          </el-table-column>
          
          <!-- 可用状态 -->
          <el-table-column
            prop="availability"
            label="可用状态"
            width="100"
            align="center"
            sortable="custom"
          >
            <template slot-scope="{ row }">
              <el-tag 
                :type="getAvailabilityTagType(row.availability)"
                size="mini"
              >
                {{ getAvailabilityText(row.availability) }}
              </el-tag>
            </template>
          </el-table-column>
          
          <!-- 操作列 -->
          <el-table-column
            label="操作"
            width="120"
            align="center"
            fixed="right"
          >
            <template slot-scope="{ row }">
              <div class="action-buttons">
                <el-tooltip content="查看详情" placement="top">
                  <el-button
                    size="mini"
                    type="text"
                    icon="el-icon-view"
                    @click="handleViewPersonnel(row)"
                  />
                </el-tooltip>
                
                <el-tooltip content="设置工时" placement="top">
                  <el-button
                    size="mini"
                    type="text"
                    icon="el-icon-time"
                    :disabled="!isRowSelectable(row)"
                    @click="handleSetWorkHour(row)"
                  />
                </el-tooltip>
                
                <el-tooltip content="查看排班" placement="top">
                  <el-button
                    size="mini"
                    type="text"
                    icon="el-icon-date"
                    @click="handleViewSchedule(row)"
                  />
                </el-tooltip>
              </div>
            </template>
          </el-table-column>
        </el-table>
        
        <!-- 分页 -->
        <div class="pagination-wrapper" v-if="filteredPersonnelList.length > pageSize">
          <el-pagination
            :current-page="currentPage"
            :page-sizes="[10, 20, 50, 100]"
            :page-size="pageSize"
            :total="filteredPersonnelList.length"
            layout="total, sizes, prev, pager, next, jumper"
            @size-change="handleSizeChange"
            @current-change="handleCurrentChange"
          />
        </div>
      </div>

      <!-- 选中人员汇总 -->
      <div class="selection-summary" v-if="selectedPersonnelCount > 0">
        <div class="summary-header">
          <i class="el-icon-user-solid"></i>
          <span class="summary-title">已选择 {{ selectedPersonnelCount }} 名人员</span>
          <el-button 
            size="mini" 
            type="text" 
            @click="showSelectionDetails = !showSelectionDetails"
          >
            {{ showSelectionDetails ? '收起' : '展开' }}
          </el-button>
        </div>
        
        <div class="summary-content" v-if="showSelectionDetails">
          <div class="summary-stats">
            <div class="stat-item">
              <span class="stat-label">平均技能等级：</span>
              <span class="stat-value">{{ getAverageSkillLevel() }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">平均工作效率：</span>
              <span class="stat-value">{{ getAverageEfficiency() }}%</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">涵盖工位：</span>
              <span class="stat-value">{{ getCoveredWorkstations().length }} 个</span>
            </div>
          </div>
          
          <div class="selected-personnel-list">
            <el-tag
              v-for="person in selectedPersonnelList"
              :key="person.personnelId"
              closable
              size="small"
              class="selected-person-tag"
              @close="handleRemoveSelection(person)"
            >
              {{ person.personnelName }} ({{ person.personnelCode }})
            </el-tag>
          </div>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script>
export default {
  name: 'PersonnelTable',
  props: {
    // 人员列表数据
    personnelList: {
      type: Array,
      default: () => []
    },
    
    // 已选中的人员列表
    selectedPersonnelList: {
      type: Array,
      default: () => []
    },
    
    // 是否加载中
    loading: {
      type: Boolean,
      default: false
    },
    
    // 表格高度
    tableHeight: {
      type: [Number, String],
      default: 400
    },
    
    // 是否禁用选择
    disabled: {
      type: Boolean,
      default: false
    },
    
    // 任务信息（用于判断人员技能匹配）
    taskInfo: {
      type: Object,
      default: () => ({})
    }
  },
  
  data() {
    return {
      // 搜索文本
      searchText: '',
      
      // 技能等级过滤
      skillFilter: '',
      
      // 可用状态过滤
      availabilityFilter: '',
      
      // 分页参数
      currentPage: 1,
      pageSize: 20,
      
      // 排序参数
      sortColumn: '',
      sortOrder: '',
      
      // 是否显示选择详情
      showSelectionDetails: false,
      
      // 技能等级选项
      skillLevels: [
        { label: '初级', value: 1 },
        { label: '中级', value: 2 },
        { label: '高级', value: 3 },
        { label: '专家', value: 4 },
        { label: '大师', value: 5 }
      ]
    }
  },
  
  computed: {
    /**
     * 已选择人员数量
     */
    selectedPersonnelCount() {
      return this.selectedPersonnelList.length
    },
    
    /**
     * 可用人员数量
     */
    availablePersonnelCount() {
      return this.personnelList.filter(person => 
        this.isRowSelectable(person)
      ).length
    },
    
    /**
     * 过滤后的人员列表
     */
    filteredPersonnelList() {
      let list = [...this.personnelList]
      
      // 文本搜索过滤
      if (this.searchText) {
        const searchTextLower = this.searchText.toLowerCase()
        list = list.filter(person => 
          person.personnelName.toLowerCase().includes(searchTextLower) ||
          person.personnelCode.toLowerCase().includes(searchTextLower) ||
          (person.phoneNumber && person.phoneNumber.includes(this.searchText))
        )
      }
      
      // 技能等级过滤
      if (this.skillFilter) {
        list = list.filter(person => person.skillLevel === this.skillFilter)
      }
      
      // 可用状态过滤
      if (this.availabilityFilter) {
        list = list.filter(person => {
          if (this.availabilityFilter === 'available') {
            return this.isRowSelectable(person)
          } else if (this.availabilityFilter === 'busy') {
            return person.availability === 'BUSY'
          } else if (this.availabilityFilter === 'unavailable') {
            return !this.isRowSelectable(person)
          }
          return true
        })
      }
      
      // 排序
      if (this.sortColumn && this.sortOrder) {
        list.sort((a, b) => {
          let valueA = a[this.sortColumn]
          let valueB = b[this.sortColumn]
          
          // 处理特殊字段的排序
          if (this.sortColumn === 'skillLevel') {
            valueA = Number(valueA) || 0
            valueB = Number(valueB) || 0
          } else if (this.sortColumn === 'workEfficiency') {
            valueA = Number(valueA) || 0
            valueB = Number(valueB) || 0
          } else if (this.sortColumn === 'availability') {
            const statusOrder = { 'AVAILABLE': 1, 'BUSY': 2, 'UNAVAILABLE': 3 }
            valueA = statusOrder[valueA] || 99
            valueB = statusOrder[valueB] || 99
          }
          
          if (this.sortOrder === 'ascending') {
            return valueA > valueB ? 1 : -1
          } else {
            return valueA < valueB ? 1 : -1
          }
        })
      }
      
      return list
    },
    
    /**
     * 分页后的人员列表
     */
    paginatedPersonnelList() {
      const start = (this.currentPage - 1) * this.pageSize
      const end = start + this.pageSize
      return this.filteredPersonnelList.slice(start, end)
    }
  },
  
  watch: {
    selectedPersonnelList: {
      handler() {
        // 同步表格选择状态
        this.$nextTick(() => {
          if (this.$refs.personnelTable) {
            this.$refs.personnelTable.clearSelection()
            
            this.paginatedPersonnelList.forEach(person => {
              const isSelected = this.selectedPersonnelList.some(
                selected => selected.personnelId === person.personnelId
              )
              
              if (isSelected) {
                this.$refs.personnelTable.toggleRowSelection(person, true)
              }
            })
          }
        })
      },
      immediate: true
    }
  },
  
  methods: {
    /**
     * 判断行是否可选择
     */
    isRowSelectable(row) {
      if (this.disabled) return false
      
      // 基本可用性检查
      if (row.availability === 'UNAVAILABLE' || row.availability === 'OFFLINE') {
        return false
      }
      
      // 如果人员已有任务且不是暂停状态，不可选
      if (row.currentTask && row.currentTask.status === 'IN_PROGRESS') {
        return false
      }
      
      return true
    },
    
    /**
     * 获取行样式类名
     */
    getRowClassName({ row }) {
      const classes = []
      
      if (!this.isRowSelectable(row)) {
        classes.push('row-disabled')
      }
      
      if (row.availability === 'BUSY') {
        classes.push('row-busy')
      }
      
      if (row.isLeader) {
        classes.push('row-leader')
      }
      
      return classes.join(' ')
    },
    
    /**
     * 获取表格序号
     */
    getTableIndex(index) {
      return (this.currentPage - 1) * this.pageSize + index + 1
    },
    
    /**
     * 获取技能等级星级
     */
    getSkillRating(skillLevel) {
      return Math.min(Number(skillLevel) || 1, 5)
    },
    
    /**
     * 获取效率颜色
     */
    getEfficiencyColor(efficiency) {
      const eff = Number(efficiency) || 0
      if (eff >= 120) return '#67c23a'
      if (eff >= 100) return '#409eff'
      if (eff >= 80) return '#e6a23c'
      return '#f56c6c'
    },
    
    /**
     * 获取可用性图标
     */
    getAvailabilityIcon(row) {
      const iconMap = {
        'AVAILABLE': 'el-icon-circle-check',
        'BUSY': 'el-icon-warning',
        'UNAVAILABLE': 'el-icon-circle-close',
        'OFFLINE': 'el-icon-remove'
      }
      
      return iconMap[row.availability] || 'el-icon-question'
    },
    
    /**
     * 获取可用性颜色
     */
    getAvailabilityColor(row) {
      const colorMap = {
        'AVAILABLE': '#67c23a',
        'BUSY': '#e6a23c',
        'UNAVAILABLE': '#f56c6c',
        'OFFLINE': '#909399'
      }
      
      return colorMap[row.availability] || '#909399'
    },
    
    /**
     * 获取可用性提示文本
     */
    getAvailabilityTooltip(row) {
      const tooltipMap = {
        'AVAILABLE': '可用 - 可以分配新任务',
        'BUSY': '忙碌 - 正在执行其他任务',
        'UNAVAILABLE': '不可用 - 当前无法分配任务',
        'OFFLINE': '离线 - 人员不在岗'
      }
      
      return tooltipMap[row.availability] || '状态未知'
    },
    
    /**
     * 获取可用性标签类型
     */
    getAvailabilityTagType(availability) {
      const typeMap = {
        'AVAILABLE': 'success',
        'BUSY': 'warning', 
        'UNAVAILABLE': 'danger',
        'OFFLINE': 'info'
      }
      
      return typeMap[availability] || 'info'
    },
    
    /**
     * 获取可用性文本
     */
    getAvailabilityText(availability) {
      const textMap = {
        'AVAILABLE': '可用',
        'BUSY': '忙碌',
        'UNAVAILABLE': '不可用',
        'OFFLINE': '离线'
      }
      
      return textMap[availability] || '未知'
    },
    
    /**
     * 获取人员负责的工位
     */
    getPersonnelWorkstations(person) {
      if (!person.workstations) return []
      return Array.isArray(person.workstations) ? person.workstations : []
    },
    
    /**
     * 处理选择变化
     */
    handleSelectionChange(selectedRows) {
      this.$emit('selection-change', selectedRows)
    },
    
    /**
     * 处理全选可用人员
     */
    handleSelectAllAvailable() {
      const availablePersonnel = this.filteredPersonnelList.filter(person => 
        this.isRowSelectable(person)
      )
      
      this.$emit('select-all-available', availablePersonnel)
    },
    
    /**
     * 处理清空选择
     */
    handleClearSelection() {
      this.$emit('clear-selection')
      this.$refs.personnelTable.clearSelection()
    },
    
    /**
     * 处理反选
     */
    handleInvertSelection() {
      const availablePersonnel = this.filteredPersonnelList.filter(person => 
        this.isRowSelectable(person)
      )
      
      const invertedSelection = availablePersonnel.filter(person => 
        !this.selectedPersonnelList.some(selected => 
          selected.personnelId === person.personnelId
        )
      )
      
      this.$emit('invert-selection', invertedSelection)
    },
    
    /**
     * 处理移除单个选择
     */
    handleRemoveSelection(person) {
      this.$emit('remove-selection', person)
    },
    
    /**
     * 处理搜索
     */
    handleSearch(value) {
      this.searchText = value
      this.currentPage = 1 // 重置到第一页
    },
    
    /**
     * 处理搜索清除
     */
    handleSearchClear() {
      this.searchText = ''
      this.currentPage = 1
    },
    
    /**
     * 处理技能过滤
     */
    handleSkillFilter(value) {
      this.skillFilter = value
      this.currentPage = 1
    },
    
    /**
     * 处理可用性过滤
     */
    handleAvailabilityFilter(value) {
      this.availabilityFilter = value
      this.currentPage = 1
    },
    
    /**
     * 处理排序变化
     */
    handleSortChange({ column, prop, order }) {
      this.sortColumn = prop
      this.sortOrder = order
    },
    
    /**
     * 处理每页数量变化
     */
    handleSizeChange(size) {
      this.pageSize = size
      this.currentPage = 1
    },
    
    /**
     * 处理当前页变化
     */
    handleCurrentChange(page) {
      this.currentPage = page
    },
    
    /**
     * 查看人员详情
     */
    handleViewPersonnel(person) {
      this.$emit('view-personnel', person)
    },
    
    /**
     * 设置人员工时
     */
    handleSetWorkHour(person) {
      this.$emit('set-work-hour', person)
    },
    
    /**
     * 查看人员排班
     */
    handleViewSchedule(person) {
      this.$emit('view-schedule', person)
    },
    
    /**
     * 导出人员列表
     */
    handleExportPersonnel() {
      this.$emit('export-personnel', this.filteredPersonnelList)
    },
    
    /**
     * 刷新人员数据
     */
    handleRefreshPersonnel() {
      this.$emit('refresh-personnel')
    },
    
    /**
     * 表格设置
     */
    handleTableSettings() {
      this.$emit('table-settings')
    },
    
    /**
     * 获取平均技能等级
     */
    getAverageSkillLevel() {
      if (this.selectedPersonnelList.length === 0) return '0'
      
      const total = this.selectedPersonnelList.reduce((sum, person) => 
        sum + (Number(person.skillLevel) || 0), 0
      )
      
      return (total / this.selectedPersonnelList.length).toFixed(1)
    },
    
    /**
     * 获取平均工作效率
     */
    getAverageEfficiency() {
      if (this.selectedPersonnelList.length === 0) return '0'
      
      const total = this.selectedPersonnelList.reduce((sum, person) => 
        sum + (Number(person.workEfficiency) || 0), 0
      )
      
      return Math.round(total / this.selectedPersonnelList.length)
    },
    
    /**
     * 获取涵盖的工位
     */
    getCoveredWorkstations() {
      const workstations = new Set()
      
      this.selectedPersonnelList.forEach(person => {
        if (person.workstations && Array.isArray(person.workstations)) {
          person.workstations.forEach(ws => {
            if (ws.workstationId) {
              workstations.add(ws.workstationId)
            }
          })
        }
      })
      
      return Array.from(workstations)
    }
  }
}
</script>

<style lang="scss" scoped>
.personnel-table {
  .table-card {
    border: 1px solid #e6ebf5;
    border-radius: 6px;
    
    :deep(.el-card__body) {
      padding: 16px;
    }
  }
}

.table-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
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
    
    .selection-badge {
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
    align-items: center;
  }
}

.filter-section {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  
  .filter-left {
    display: flex;
    align-items: center;
  }
  
  .filter-right {
    .filter-summary {
      color: #606266;
      font-size: 13px;
    }
  }
}

.table-container {
  // 表格行样式
  :deep(.el-table) {
    .row-disabled {
      background-color: #f5f7fa;
      opacity: 0.6;
      
      .el-checkbox__input {
        display: none;
      }
    }
    
    .row-busy {
      background-color: #fdf6ec;
    }
    
    .row-leader {
      background-color: #f0f9ff;
    }
  }
  
  .pagination-wrapper {
    margin-top: 16px;
    display: flex;
    justify-content: center;
  }
}

// 人员信息单元格
.personnel-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  
  .personnel-main {
    flex: 1;
    
    .personnel-name {
      display: flex;
      align-items: center;
      font-weight: 500;
      margin-bottom: 2px;
      
      .leader-tag {
        margin-left: 6px;
        height: 16px;
        line-height: 14px;
        font-size: 10px;
      }
    }
    
    .personnel-code {
      color: #909399;
      font-size: 12px;
    }
  }
  
  .personnel-status {
    i {
      font-size: 14px;
    }
  }
}

// 效率进度条
.efficiency-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  
  .el-progress {
    width: 80%;
  }
  
  .efficiency-text {
    font-size: 11px;
    color: #606266;
  }
}

// 班组信息
.team-info {
  .team-name {
    font-size: 13px;
    color: #303133;
    margin-bottom: 2px;
  }
  
  .shift-info {
    font-size: 11px;
    color: #909399;
    display: flex;
    align-items: center;
    
    i {
      margin-right: 2px;
    }
  }
}

// 工位信息
.workstation-info {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  
  .workstation-tag {
    font-size: 11px;
    height: 18px;
    line-height: 16px;
  }
  
  .no-workstation {
    color: #c0c4cc;
    font-size: 12px;
  }
}

// 当前任务
.current-task {
  .task-item {
    .task-name {
      font-size: 12px;
      color: #303133;
      margin-bottom: 4px;
    }
    
    .task-progress {
      display: flex;
      align-items: center;
      gap: 6px;
      
      .el-progress {
        flex: 1;
      }
      
      .progress-text {
        font-size: 11px;
        color: #606266;
        white-space: nowrap;
      }
    }
  }
  
  .no-task {
    color: #67c23a;
    font-size: 12px;
  }
}

// 操作按钮
.action-buttons {
  display: flex;
  gap: 4px;
  justify-content: center;
}

// 选择汇总
.selection-summary {
  margin-top: 16px;
  border: 1px solid #e6ebf5;
  border-radius: 6px;
  padding: 12px;
  background: #fafbfc;
  
  .summary-header {
    display: flex;
    align-items: center;
    margin-bottom: 8px;
    
    i {
      color: #409EFF;
      margin-right: 6px;
    }
    
    .summary-title {
      flex: 1;
      font-weight: 500;
      color: #303133;
    }
  }
  
  .summary-content {
    .summary-stats {
      display: flex;
      gap: 20px;
      margin-bottom: 12px;
      
      .stat-item {
        font-size: 13px;
        
        .stat-label {
          color: #606266;
        }
        
        .stat-value {
          color: #303133;
          font-weight: 500;
        }
      }
    }
    
    .selected-personnel-list {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      
      .selected-person-tag {
        font-size: 12px;
      }
    }
  }
}

// 响应式设计
@media (max-width: 1024px) {
  .filter-section {
    flex-direction: column;
    gap: 12px;
    align-items: stretch;
    
    .filter-left {
      flex-wrap: wrap;
      gap: 8px;
    }
  }
  
  .summary-stats {
    flex-direction: column;
    gap: 8px !important;
  }
}

@media (max-width: 768px) {
  .table-header {
    flex-direction: column;
    gap: 12px;
    align-items: stretch;
  }
  
  .header-actions {
    justify-content: center;
  }
}
</style>