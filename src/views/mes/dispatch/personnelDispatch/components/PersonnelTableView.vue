<template>
  <div class="personnel-table-view">
    <!-- 虚拟滚动表格 -->
    <VirtualScroller
      v-if="enableVirtualScroll"
      :items="personnelList"
      :item-height="itemHeight"
      :height="height"
      :key-field="keyField"
      :is-loading="isLoadingMore"
      :has-more="hasMoreData"
      @load-more="handleLoadMore"
      @visible-range-change="handleVisibleRangeChange"
    >
      <template #default="{ item: personnel, index }">
        <PersonnelTableRow
          :key="getRowKey(personnel, index)"
          :personnel="personnel"
          :index="index"
          :selected="isPersonnelSelected(personnel)"
          :task-standard-time="taskStandardTime"
          :task-info="taskInfo"
          :available-equipment="availableEquipment"
          :personnel-equipment-map="personnelEquipmentMap"
          :personnel-standard-time-map="personnelStandardTimeMap"
          :show-conflict-warning="hasTimeConflict(personnel)"
          @selection-change="handleRowSelectionChange"
          @time-change="handleTimeChange"
          @quantity-change="handleQuantityChange"
          @show-schedule-detail="handleShowScheduleDetail"
        />
      </template>
    </VirtualScroller>
    
    <!-- 标准表格 -->
    <el-table 
      v-else
      ref="personnelTable"
      :data="personnelList" 
      :row-key="getPersonnelRowKey"
      reserve-selection
      border
      class="work-hour-dispatch-table"
      :row-class-name="getRowClassName"
      @selection-change="handleSelectionChange"
      size="small"
      :height="height"
      v-loading="loading"
      element-loading-text="加载人员数据..."
    >
      <el-table-column 
        type="selection" 
        width="45"
        :selectable="checkSelectable"
      />
      
      <!-- 人员信息合并列 -->
      <el-table-column label="人员" width="120" align="left">
        <template slot-scope="scope">
          <div class="personnel-info-combined">
            <div class="personnel-main-info">
              <span class="personnel-name">{{ scope.row.personnelName }}</span>
              <!-- 状态标签 -->
              <el-tag :type="getPersonnelStatusType(scope.row.personnelStatus)" size="mini" class="personnel-status-tag">
                {{ getPersonnelStatusText(scope.row.personnelStatus) }}
              </el-tag>
            </div>
            <div class="personnel-secondary-info">
              <el-tag v-if="scope.row.gender" size="mini" :type="scope.row.gender === '1' ? 'primary' : 'success'" class="gender-tag">
                {{ scope.row.gender === '1' ? '男' : '女' }}
              </el-tag>
              <span class="team-info">
                <i class="el-icon-s-custom"></i>
                {{ scope.row.teamName || '未分配' }}
              </span>
            </div>
            <div class="personnel-phone-info">
              <i class="el-icon-phone"></i>
              {{ scope.row.phoneNumber || '-' }}
            </div>
          </div>
        </template>
      </el-table-column>
      
      <!-- 岗位与考勤合并列 -->
      <el-table-column label="岗位/考勤" width="120" align="center">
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
      
      <!-- 当前排班信息列 -->
      <el-table-column label="排班" width="120" align="center">
        <template slot-scope="scope">
          <div class="schedule-time-with-detail">
            <div v-if="scope.row.hasSchedule" class="schedule-content">
              <div class="schedule-time">
                <i 
                  :class="getScheduleIcon(scope.row.scheduleStatus)" 
                  :style="{ color: getScheduleIconColor(scope.row.scheduleStatus) }"
                ></i>
                <span class="time-display">
                  {{ getScheduleTimeDisplay(scope.row) }}
                </span>
              </div>
              <el-link 
                type="primary" 
                size="mini"
                @click="handleShowScheduleDetail(scope.row)"
                class="detail-link"
              >
                明细
              </el-link>
            </div>
            <div v-else class="no-schedule">
              <i class="el-icon-warning-outline" style="color: #e6a23c;"></i>
              <span>无排班</span>
            </div>
          </div>
        </template>
      </el-table-column>
      
      <!-- 工时状态合并列（包含标准工时） -->
      <el-table-column label="工时状态" width="140" align="center">
        <template slot-scope="scope">
          <div class="work-hours-combined">
            <div class="dispatched-hours-row">
              <span class="hours-label">已排:</span>
              <el-tooltip 
                :content="getDispatchedHoursDetail(scope.row)"
                placement="top"
                :open-delay="500"
                :disabled="!hasDispatchedHours(scope.row)"
              >
                <span class="time-value dispatched-time-hover">{{ getDispatchedHoursToday(scope.row) }}</span>
              </el-tooltip>
            </div>
            <div class="available-hours-row">
              <span class="hours-label">可用:</span>
              <span class="time-value">{{ getAvailableWorkHours(scope.row) }}</span>
            </div>
            <div class="standard-hours-row">
              <span class="hours-label">标准:</span>
              <span class="time-value">{{ getPersonnelDynamicStandardTime(scope.row) }}</span>
            </div>
          </div>
        </template>
      </el-table-column>
      
      <!-- 设备/派工数量合并列 -->
      <el-table-column width="180" align="center">
        <template slot="header">
          <div class="equipment-quantity-header">
            <span class="header-equipment">设备</span>
            <span class="header-quantity">派工数量</span>
          </div>
        </template>
        <template slot-scope="scope">
          <div 
            class="equipment-quantity-cell-two-rows"
            :style="{
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              padding: '6px 4px',
              minHeight: '40px',
              width: '100%',
              boxSizing: 'border-box'
            }"
          >
            <!-- 第一行：设备标签和组件 -->
            <div class="equipment-row" :style="{display: 'flex', alignItems: 'center'}">
              <span class="field-label" :style="{fontSize: '11px', color: '#606266', whiteSpace: 'nowrap', flexShrink: 0, width: '30px', textAlign: 'left'}">设备:</span>
              <div :style="{flex: 1}">
                <el-select
                  v-model="personnelEquipmentMap[scope.row.personnelId]"
                  placeholder="选择设备"
                  filterable
                  clearable
                  size="mini"
                  style="width: 100%; box-sizing: border-box;"
                  @change="handleEquipmentChange(scope.row, $event)"
                  :loading="isCalculatingEquipment(scope.row)"
                >
                  <el-option
                    v-for="equipment in getWorkstationEquipmentList(scope.row)"
                    :key="equipment.machineryId"
                    :label="`${equipment.machineryCode} - ${equipment.machineryName}`"
                    :value="Number(equipment.machineryId)"
                  />
                </el-select>
              </div>
            </div>
            <!-- 第二行：数量标签和组件 -->
            <div class="quantity-row" :style="{display: 'flex', alignItems: 'center'}">
              <span class="field-label" :style="{fontSize: '11px', color: '#606266', whiteSpace: 'nowrap', flexShrink: 0, width: '30px', textAlign: 'left'}">数量:</span>
              <div :style="{flex: 1}">
                <el-input-number
                  :value="getQuantityValue(scope.row)"
                  @input="handleQuantityInputValue(scope.row, $event)"
                  :key="`quantity-${scope.row.personnelId}-upd${quickSettingsUpdateKey}`"
                  :min="0"
                  :max="getMaxQuantity(scope.row)"
                  :precision="0"
                  :step="1"
                  @change="handleQuantityChange(scope.row, $event)"
                  @focus="handleQuantityFocus(scope.row)"
                  @blur="handleQuantityBlur(scope.row)"
                  size="mini"
                  style="width: 100%; box-sizing: border-box;"
                  controls-position="right"
                />
              </div>
            </div>
          </div>
        </template>
      </el-table-column>
      
      <!-- 派工设定编辑列 -->
      <el-table-column label="派工设定" width="200" class-name="editable-column">
        <template slot-scope="scope">
          <div class="dispatch-setting-cell">
            <WorkHourEditCell
              :key="`dispatch-${scope.row.personnelId}`"
              :personnel="scope.row"
              :dispatch-info="scope.row.dispatchInfo || {}"
              :max-quantity="getMaxQuantity(scope.row)"
              :calculating="isCalculating(scope.row)"
              :has-time-conflict="hasTimeConflict(scope.row)"
              :checking-conflict="scope.row.checkingConflict || false"
              :has-conflict="scope.row.hasConflict || false"
              :conflict-tip="scope.row.conflictTip || ''"
              :show-conflict-indicator="true"
              :show-quantity="false"
              :dispatch-result="getDispatchResult(scope.row)"
              @time-change="handleTimeChange"
              @time-focus="handleTimeFocus"
              @time-blur="handleTimeBlur"
              @quantity-change="handleQuantityChange"
              @field-change="handleFieldChange"
              @update:dispatch-info="handleDispatchInfoDirectUpdate($event, scope.row)"
            />
            <!-- 派工失败标识 -->
            <el-tag 
              v-if="scope.row.dispatchError"
              type="danger"
              size="mini"
              style="margin-top: 4px;"
              :title="scope.row.dispatchError"
            >
              <i class="el-icon-warning"></i>
              {{ getShortErrorMessage(scope.row.dispatchError) }}
            </el-tag>
          </div>
        </template>
      </el-table-column>
      
      
      <!-- 工时统计列 -->
      <el-table-column label="统计" min-width="120">
        <template slot-scope="scope">
          <div class="work-hour-stats" :key="`stats-${scope.row.personnelId}-${statisticsUpdateKey}`">
            <div class="stat-item">
              <span class="stat-label">派工:</span>
              <span class="stat-value">{{ getDispatchedHours(scope.row) }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">可用:</span>
              <span class="stat-value">{{ getAvailableWorkHours(scope.row) }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">利用率:</span>
              <span class="stat-value" :class="getUtilizationRateClass(scope.row)">
                {{ getUtilizationRate(scope.row) }}
              </span>
            </div>
          </div>
        </template>
      </el-table-column>
    </el-table>
    
    <!-- 错误汇总提示 -->
    <div v-if="hasDispatchErrors" class="dispatch-error-summary">
      <el-alert
        title="派工失败提示"
        type="error"
        :closable="false"
        show-icon
      >
        <div class="error-summary-content">
          <div class="error-summary-header">
            共有 {{ getDispatchErrorCount() }} 条派工记录失败，请检查以下问题：
          </div>
          <div class="error-summary-list">
            <div v-for="(error, index) in getUniqueErrors()" :key="index" class="error-item">
              <i class="el-icon-warning-outline"></i>
              {{ error }}
            </div>
          </div>
          <div class="error-summary-footer">
            请修正错误后重新提交派工
          </div>
        </div>
      </el-alert>
    </div>
  </div>
</template>

<script>
import { dispatchLog } from '@/utils/dispatch/monitoringSystem'

import VirtualScroller from '@/components/VirtualScroller'
import PersonnelTableRow from './PersonnelTableRow'
import WorkHourEditCell from './WorkHourEditCell'
import { useRowStatistics } from '@/composables/dispatch/useRowStatistics'

export default {
  name: 'PersonnelTableView',
  components: {
    VirtualScroller,
    PersonnelTableRow,
    WorkHourEditCell
  },
  props: {
    // 人员列表数据
    personnelList: {
      type: Array,
      default: () => []
    },
    // 表格高度
    height: {
      type: Number,
      default: 500
    },
    // 是否启用虚拟滚动
    enableVirtualScroll: {
      type: Boolean,
      default: false
    },
    // 虚拟滚动项目高度
    itemHeight: {
      type: Number,
      default: 120
    },
    // 虚拟滚动键值字段
    keyField: {
      type: String,
      default: 'personnelId'
    },
    // 是否正在加载更多
    isLoadingMore: {
      type: Boolean,
      default: false
    },
    // 是否有更多数据
    hasMoreData: {
      type: Boolean,
      default: false
    },
    // 加载状态
    loading: {
      type: Boolean,
      default: false
    },
    // 任务标准工时
    taskStandardTime: {
      type: Object,
      default: () => ({})
    },
    // 任务信息（包含标准工时数据）
    taskInfo: {
      type: Object,
      default: () => ({})
    },
    // 快速设置更新键
    quickSettingsUpdateKey: {
      type: [String, Number],
      default: 0
    },
    // 人员设备映射
    personnelEquipmentMap: {
      type: Object,
      default: () => ({})
    },
    // 可用设备列表
    availableEquipment: {
      type: Array,
      default: () => []
    },
    // 人员标准工时映射
    personnelStandardTimeMap: {
      type: Object,
      default: () => ({})
    }
  },
  
  // 🔧 简化：基于应用层状态管理的选择保护机制
  data() {
    // 初始化统计功能
    const rowStatistics = useRowStatistics()
    
    return {
      // 🔧 主要状态：本地维护的选择状态（不依赖Element UI内部状态）
      selectedPersonnelIds: new Set(),
      // 🔧 防抖标志
      isSyncingSelection: false,
      // 行级别统计功能
      rowStatistics: rowStatistics,
      statisticsUpdateKey: 0,
      // 🔧 新增：数量映射表，避免直接修改row对象
      quantityMap: {},
      // 🔧 新增：时间映射表，避免直接修改row对象导致checkbox状态丢失
      timeMap: {},
      
      // 🔧 新增：派工结果映射表，跟踪每个人员的派工状态
      dispatchResultMap: {
        // personnelId: { status: 'pending|processing|success|failed', message: '', timestamp: '' }
      }
    }
  },
  
  computed: {
    // 🔧 基于本地状态的选择数据
    selectedPersonnelList() {
      return this.personnelList.filter(person => 
        this.selectedPersonnelIds.has(this.getPersonnelRowKey(person))
      )
    },
    
    // 是否有派工错误
    hasDispatchErrors() {
      return this.personnelList.some(person => person.dispatchError)
    },
    
    selectedCount() {
      return this.selectedPersonnelIds.size
    }
  },
  
  // 🔧 简化监听：只监听数据变化并同步视觉状态
  watch: {
    personnelList: {
      handler(newList, oldList) {
        if (this.isSyncingSelection) return
        
        // 🔧 关键修复：任何数据变化都立即恢复选择状态
        // 深度监听会在编辑输入框时触发，此时必须恢复选择
        if (newList && newList.length > 0) {
          // 初始化数量映射表
          this.initializeQuantityMap(newList)
          
          // 使用requestAnimationFrame确保DOM更新完成后恢复选择
          requestAnimationFrame(() => {
            this.$nextTick(() => {
              this.syncVisualSelection()
              // 触发统计更新
              this.triggerStatisticsUpdate()
            })
          })
        }
      },
      deep: true,  // 🔧 重要：需要深度监听以捕获输入框编辑引起的变化
      immediate: true  // 立即执行，初始化映射表
    },
    // 监听统计更新键，强制刷新统计显示
    statisticsUpdateKey() {
      this.$forceUpdate()
    }
  },
  
  methods: {
    // ==================== 错误信息处理 ====================
    
    /**
     * 获取简短的错误信息
     */
    getShortErrorMessage(errorMsg) {
      if (!errorMsg) return ''
      
      // 如果是时间冲突信息
      if (errorMsg.includes('时间冲突')) {
        // 提取派工ID
        const match = errorMsg.match(/派工#(\d+)/)
        if (match) {
          return `冲突#${match[1]}`
        }
        return '时间冲突'
      }
      
      // 其他错误，截断显示
      return errorMsg.length > 10 ? errorMsg.substring(0, 10) + '...' : errorMsg
    },
    
    /**
     * 更新派工失败记录
     * @param {Array} failedResults - 失败的派工结果
     */
    updateDispatchErrors(failedResults) {
      if (!failedResults || failedResults.length === 0) return
      
      // 创建错误映射
      const errorMap = {}
      failedResults.forEach(result => {
        if (!result.success && result.personnelId) {
          errorMap[result.personnelId] = result.error
        }
      })
      
      // 更新表格数据
      this.personnelList.forEach(person => {
        const personnelId = person.personnelId || person.userId
        if (errorMap[personnelId]) {
          this.$set(person, 'dispatchError', errorMap[personnelId])
        } else {
          this.$delete(person, 'dispatchError')
        }
      })
    },
    
    /**
     * 清除所有错误标识
     */
    clearDispatchErrors() {
      this.personnelList.forEach(person => {
        this.$delete(person, 'dispatchError')
      })
    },
    
    /**
     * 获取派工错误数量
     */
    getDispatchErrorCount() {
      return this.personnelList.filter(person => person.dispatchError).length
    },
    
    /**
     * 获取唯一的错误列表
     */
    getUniqueErrors() {
      const errors = new Set()
      this.personnelList.forEach(person => {
        if (person.dispatchError) {
          // 提取错误的主要信息，去掉具体的派工编号
          let errorMsg = person.dispatchError
          if (errorMsg.includes('时间冲突')) {
            errors.add('时间冲突：派工时间与已有派工时间重叠')
          } else if (errorMsg.includes('超出工作时间')) {
            errors.add('超出工作时间：派工时间超出人员可用工作时间')
          } else if (errorMsg.includes('数量超限')) {
            errors.add('数量超限：派工数量超出任务剩余数量')
          } else {
            errors.add(errorMsg)
          }
        }
      })
      return Array.from(errors)
    },
    
    /**
     * 获取行样式类名
     */
    getRowClassName({ row }) {
      if (row.dispatchError) {
        return 'has-dispatch-error'
      }
      if (row.hasConflict) {
        return 'has-conflict'
      }
      return ''
    },
    
    // ==================== 核心：基于应用层状态的简化选择管理 ====================
    
    /**
     * 初始化数量映射表
     */
    initializeQuantityMap(personnelList) {
      if (!personnelList || personnelList.length === 0) return
      
      personnelList.forEach(person => {
        const personnelId = person.personnelId || person.userId
        if (personnelId) {
          // 如果映射表中还没有这个人员的数量，则初始化
          if (this.quantityMap[personnelId] === undefined) {
            const quantity = person.dispatchQuantity !== undefined ? person.dispatchQuantity : 
                           (person.allocatedQuantity !== undefined ? person.allocatedQuantity : 0)
            this.$set(this.quantityMap, personnelId, quantity)
          }
          
          // 🔧 初始化时间映射表
          if (this.timeMap[personnelId] === undefined) {
            this.$set(this.timeMap, personnelId, {
              planStartTime: person.planStartTime || '',
              planEndTime: person.planEndTime || ''
            })
          }
        }
      })
    },
    
    /**
     * 🔧 核心方法：同步视觉选择状态（基于本地应用层状态）
     */
    syncVisualSelection() {
      if (!this.$refs.personnelTable) {
        return
      }
      
      // 🔧 关键修复：即使没有选择，也需要同步（可能是清空选择）
      // 移除这个早期返回，让方法能够正确处理空选择的情况
      // if (this.selectedPersonnelIds.size === 0) {
      //   return
      // }
      
      // 防止重复同步
      if (this.isSyncingSelection) {
        return
      }
      
      this.isSyncingSelection = true
      
      try {
        // 🔧 优化：不清空选择，而是比较差异并精确更新
        const currentSelection = this.$refs.personnelTable.selection || []
        const currentSelectionIds = new Set(currentSelection.map(row => this.getPersonnelRowKey(row)))
        
        // 只处理差异，避免不必要的操作
        this.selectedPersonnelIds.forEach(personnelId => {
          if (!currentSelectionIds.has(personnelId)) {
            const row = this.personnelList.find(p => 
              this.getPersonnelRowKey(p) === personnelId
            )
            if (row) {
              this.$refs.personnelTable.toggleRowSelection(row, true)
            }
          }
        })
        
        // 移除不应该选中的行
        currentSelection.forEach(row => {
          const rowKey = this.getPersonnelRowKey(row)
          if (!this.selectedPersonnelIds.has(rowKey)) {
            this.$refs.personnelTable.toggleRowSelection(row, false)
          }
        })
        
      } catch (error) {
        dispatchLog.error('视觉状态同步失败', error)
      } finally {
        setTimeout(() => {
          this.isSyncingSelection = false
        }, 50)
      }
    },

    // ==================== 表格行标识方法 ====================
    /**
     * 🔧 获取人员行的唯一标识 - 用于Element UI表格的row-key
     * 这是解决数据变化导致选中状态清空问题的关键方法
     */
    getPersonnelRowKey(row) {
      // 🔧 关键修复：确保返回稳定不变的字符串ID
      const id = row.personnelId || row.userId || row.id
      if (!id) {
        dispatchLog.warn('PersonnelTableView 行数据缺少稳定ID', row)
        return `personnel_${row.personnelName}_${row.teamName || 'unknown'}`
      }
      return String(id)  // 转为字符串确保类型一致
    },
    
    // ==================== 时间格式转换辅助方法 ====================
    formatMinutesToHMS(totalMinutes) {
      if (!totalMinutes || totalMinutes === 0) {
        return '00:00:00'
      }
      
      const hours = Math.floor(totalMinutes / 60)
      const minutes = Math.floor(totalMinutes % 60)
      const seconds = Math.floor((totalMinutes % 1) * 60) // 处理小数部分为秒
      
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
    },
    
    formatSecondsToHMS(totalSeconds) {
      if (!totalSeconds || totalSeconds <= 0) {
        return '00:00:00'
      }
      
      const hours = Math.floor(totalSeconds / 3600)
      const mins = Math.floor((totalSeconds % 3600) / 60)
      const secs = Math.floor(totalSeconds % 60)
      
      const hoursStr = String(hours).padStart(2, '0')
      const minsStr = String(mins).padStart(2, '0')
      const secsStr = String(secs).padStart(2, '0')
      
      return `${hoursStr}:${minsStr}:${secsStr}`
    },
    
    // ==================== 数据显示方法 ====================
    // 通过计算属性和简单方法处理数据显示，的方法调用父组件
    getRowKey(personnel, index) {
      return `row-${personnel.personnelId || index}`
    },
    isPersonnelSelected(personnel) {
      // 调用父组件的方法来检查选择状态
      return this.$parent.isPersonnelSelected && this.$parent.isPersonnelSelected(personnel)
    },
    hasTimeConflict(personnel) {
      return this.$parent.hasTimeConflict && this.$parent.hasTimeConflict(personnel)
    },
    checkSelectable(row) {
      return this.$parent.checkSelectable ? this.$parent.checkSelectable(row) : true
    },
    parsePositionInfo(positionInfo) {
      if (!positionInfo) return []
      return positionInfo.split(';').map(item => {
        const parts = item.split(':')
        return {
          id: parts[0],
          name: parts[1] || item
        }
      })
    },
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
        
        // 处理字符串格式 (如 "8.5h", "8.5小时")
        if (typeof duration === 'string') {
          const numMatch = duration.match(/[\d.]+/)
          if (numMatch) {
            const hours = parseFloat(numMatch[0])
            const totalMinutes = Math.floor(hours * 60)
            const h = Math.floor(totalMinutes / 60)
            const m = totalMinutes % 60
            return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:00`
          }
        }
        
        // 处理数字类型（分钟数）
        if (typeof duration === 'number') {
          const hours = Math.floor(duration / 60)
          const minutes = duration % 60
          return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:00`
        }
        
        return '00:00:00'
      } catch (error) {
        debugWarn('formatAttendanceToHMS error:', error, duration)
        return '00:00:00'
      }
    },
    getScheduleIcon(status) {
      const iconMap = {
        'working': 'el-icon-success',
        'break': 'el-icon-time',
        'offline': 'el-icon-warning'
      }
      return iconMap[status] || 'el-icon-time'
    },
    getScheduleIconColor(status) {
      const colorMap = {
        'working': '#67C23A',
        'break': '#E6A23C', 
        'offline': '#F56C6C'
      }
      return colorMap[status] || '#909399'
    },
    getScheduleTimeDisplay(row) {
      // 提取时间部分，去掉班组名称
      const scheduleDisplay = row.scheduleDisplay || ''
      
      // 如果包含时间格式（HH:MM-HH:MM），提取时间部分
      const timeMatch = scheduleDisplay.match(/(\d{2}:\d{2}-\d{2}:\d{2})/)
      if (timeMatch) {
        return timeMatch[1]
      }
      
      // 如果没有标准时间格式，但有班次时间信息，尝试提取
      if (row.shiftStartTime && row.shiftEndTime) {
        return `${row.shiftStartTime}-${row.shiftEndTime}`
      }
      
      // 默认返回简化后的排班信息
      return scheduleDisplay.replace(/^[^0-9]*/, '') || '待定'
    },
    getPersonnelStatusType(status) {
      const typeMap = {
        'AVAILABLE': 'success',
        'BUSY': 'warning', 
        'LEAVE': 'danger',
        'ABSENT': 'info'
      }
      return typeMap[status] || 'info'
    },
    getPersonnelStatusText(status) {
      const textMap = {
        'AVAILABLE': '可用',
        'BUSY': '忙碌',
        'LEAVE': '请假',
        'ABSENT': '缺勤'
      }
      return textMap[status] || '未知'
    },
    // 获取已排产工时（今日）
    getDispatchedHoursToday(row) {
      if (!row) return '00:00:00'
      
      // 🎯 优先使用API返回的正确派工工时数据
      if (row.dispatchedHours && typeof row.dispatchedHours === 'string' && row.dispatchedHours.includes(':')) {
        console.log('✅ 使用API返回的正确派工工时', {
          personnelName: row.personnelName || row.userName,
          personnelId: row.personnelId || row.userId,
          apiDispatchedHours: row.dispatchedHours
        })
        return row.dispatchedHours
      }
      
      // 🔧 添加详细日志输出来调试已派工时显示问题
      dispatchLog.table('getDispatchedHoursToday 被调用', {
        personnelName: row.personnelName || row.userName,
        personnelId: row.personnelId || row.userId,
        row_原始数据: row,
        assignedWorkHours: row.assignedWorkHours,
        dispatchedHours: row.dispatchedHours,
        scheduledHours: row.scheduledHours,
        dispatchQuantity: row.dispatchQuantity,
        planStartTime: row.planStartTime,
        planEndTime: row.planEndTime,
        standardTime: row.standardTime,
        standardManualTime: row.standardManualTime,
        standardMachineTime: row.standardMachineTime
      })
      
      // 获取设备ID并查找设备对象
      const equipmentId = this.personnelEquipmentMap[row.personnelId || row.userId]
      let equipmentObj = null
      if (equipmentId && this.$parent && this.$parent.equipmentList) {
        equipmentObj = this.$parent.equipmentList.find(eq => 
          eq.machineryId === equipmentId || 
          eq.equipmentId === equipmentId ||
          eq.id === equipmentId
        )
      }
      
      dispatchLog.table('设备和任务信息', {
        equipmentId,
        equipmentObj: equipmentObj ? {
          id: equipmentObj.id,
          machineryId: equipmentObj.machineryId,
          name: equipmentObj.machineryName || equipmentObj.name
        } : null,
        taskInfo: this.taskInfo,
        taskStandardTime: this.taskStandardTime,
        parentCurrentTaskInfo: this.$parent ? this.$parent.currentTaskInfo : null
      })
      
      // 使用新的统计计算逻辑，优先使用 taskInfo props
      const statistics = this.rowStatistics.calculateAllStatistics(row, {
        equipment: equipmentObj,
        task: this.taskInfo || this.taskStandardTime || this.$parent.currentTaskInfo || {}
      })
      
      dispatchLog.statistics('统计计算结果', {
        personnelName: row.personnelName || row.userName,
        statistics: statistics,
        dispatched: statistics.dispatched,
        displayValue: statistics.dispatched.display
      })
      
      return statistics.dispatched.display
    },
    
    // 获取可用工时
    getAvailableWorkHours(row) {
      if (!row) return '00:00:00'
      
      // 获取设备ID并查找设备对象
      const equipmentId = this.personnelEquipmentMap[row.personnelId || row.userId]
      let equipmentObj = null
      if (equipmentId && this.$parent && this.$parent.equipmentList) {
        equipmentObj = this.$parent.equipmentList.find(eq => 
          eq.machineryId === equipmentId || 
          eq.equipmentId === equipmentId ||
          eq.id === equipmentId
        )
      }
      
      // 使用新的统计计算逻辑，优先使用 taskInfo props
      const statistics = this.rowStatistics.calculateAllStatistics(row, {
        equipment: equipmentObj,
        task: this.taskInfo || this.taskStandardTime || this.$parent.currentTaskInfo || {}
      })
      
      return statistics.available.display
    },
    getWorkstationEquipmentList(personnel) {
      // 调用父组件的方法获取设备列表
      return this.$parent.getWorkstationEquipmentList ? this.$parent.getWorkstationEquipmentList(personnel) : []
    },
    isCalculatingEquipment(row) {
      // 防御性编程：确保row和personnelId存在
      if (!row || !row.personnelId) {
        debugWarn('PersonnelTableView - isCalculatingEquipment: 无效的row数据', row)
        return false
      }
      
      // 确保父组件和方法存在
      if (!this.$parent || !this.$parent.isCalculatingEquipment) {
        debugWarn('PersonnelTableView - isCalculatingEquipment: 父组件方法不存在')
        return false
      }
      
      return this.$parent.isCalculatingEquipment(row)
    },
    // 动态获取人员的标准时间
    getPersonnelDynamicStandardTime(row) {
      if (!row) return '00:00:00'
      
      // 格式化时间的辅助函数
      const formatTime = (seconds) => {
        if (!seconds || seconds <= 0) return "00:00:00"
        const hours = Math.floor(seconds / 3600)
        const minutes = Math.floor((seconds % 3600) / 60)
        const secs = seconds % 60
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
      }
      
      // 获取设备ID
      const equipmentId = this.personnelEquipmentMap[row.personnelId || row.userId]
      // 设备ID日志已被禁用
      
      // 如果有设备ID，优先从设备获取标准工时
      if (equipmentId && this.availableEquipment && this.availableEquipment.length > 0) {
        const selectedEquipment = this.availableEquipment.find(eq => 
          (eq.machineryId || eq.id) === Number(equipmentId)
        );
        
        // 设备查找日志已被禁用
        
        if (selectedEquipment) {
          // 优先使用设备程序的标准工时
          const manual = Number(selectedEquipment.standardManualTime) || 0
          const machine = Number(selectedEquipment.standardMachineTime) || 0
          const total = manual + machine
          
          // 设备标准工时日志已被禁用
          
          if (total > 0) {
            const timeDisplay = formatTime(total)
            // 设备程序标准工时日志已被禁用
            return timeDisplay
          }
          
          // 如果设备没有标准工时，降级到任务默认标准工时
          if (this.taskInfo && (this.taskInfo.standardManualTime || this.taskInfo.standardMachineTime)) {
            const taskManual = Number(this.taskInfo.standardManualTime) || 0
            const taskMachine = Number(this.taskInfo.standardMachineTime) || 0
            const taskTotal = taskManual + taskMachine
            
            if (taskTotal > 0) {
              const timeDisplay = formatTime(taskTotal)
              // 任务默认标准工时日志已被禁用
              return timeDisplay
            }
          }
        }
      }
      
      // 从props传入的标准工时映射中获取
      const standardTimeData = this.personnelStandardTimeMap[row.personnelId]
      if (standardTimeData && standardTimeData.totalTimeDisplay) {
        // 映射标准工时日志已被禁用
        return standardTimeData.totalTimeDisplay
      }
      
      // 使用taskStandardTime作为最后备选
      if (this.taskStandardTime && this.taskStandardTime.totalTimeDisplay) {
        // taskStandardTime日志已被禁用
        return this.taskStandardTime.totalTimeDisplay
      }
      
      // 默认标准工时日志已被禁用
      return "00:00:00"
    },
    
    // 触发统计更新
    triggerStatisticsUpdate() {
      this.rowStatistics.triggerUpdate()
      this.statisticsUpdateKey++
      this.$forceUpdate()
    },
    getMaxQuantity(row) {
      return row.maxQuantity || 999999
    },
    getQuantityValue(row) {
      // 优先从映射表中获取值，避免直接访问row对象
      const personnelId = row.personnelId || row.userId
      if (personnelId && this.quantityMap[personnelId] !== undefined) {
        return this.quantityMap[personnelId]
      }
      
      // 如果映射表中没有，则从row对象获取
      const value = row.dispatchQuantity
      if (value === undefined || value === null || isNaN(value)) {
        return 0
      }
      return Math.floor(Number(value)) // 取整数部分，避免显示小数点
    },
    handleQuantityInputValue(row, value) {
      // 🔧 关键修复：不要直接修改row对象，这会触发表格重新渲染
      // row.dispatchQuantity = value  // 移除这行
      
      // 只调用input处理逻辑，不修改原始数据
      this.handleQuantityInput(row, value)
    },
    isCalculating(row) {
      return this.$parent.isCalculating ? this.$parent.isCalculating(row) : false
    },
    // 获取已排产工时（简化版）
    getDispatchedHours(row) {
      if (!row) return '0h'
      
      // 获取设备ID并查找设备对象
      const equipmentId = this.personnelEquipmentMap[row.personnelId || row.userId]
      let equipmentObj = null
      if (equipmentId && this.$parent && this.$parent.equipmentList) {
        equipmentObj = this.$parent.equipmentList.find(eq => 
          eq.machineryId === equipmentId || 
          eq.equipmentId === equipmentId ||
          eq.id === equipmentId
        )
      }
      
      // 传递必要的选项参数，确保计算正确
      const statistics = this.rowStatistics.calculateAllStatistics(row, {
        equipment: equipmentObj,
        task: this.taskStandardTime || this.$parent.currentTaskInfo || {},
        force: true  // 强制重新计算
      })
      
      // 修复NaN问题：确保hours和minutes都是有效数值
      const rawHours = statistics.dispatched.hours || 0
      const rawMinutes = statistics.dispatched.minutes || 0
      
      // 处理NaN情况
      if (isNaN(rawHours) || isNaN(rawMinutes)) {
        dispatchLog.warn(`getDispatchedHours 检测到NaN值 - 人员: ${row.personnelName}`, {
          人员: row.personnelName,
          统计对象: statistics.dispatched,
          planStartTime: row.planStartTime,
          planEndTime: row.planEndTime
        })
        return '0h'
      }
      
      const hours = Math.floor(rawHours)
      const minutes = Math.floor(rawMinutes % 60)
      
      if (minutes > 0) {
        return `${hours}h${minutes}m`
      }
      return `${hours}h`
    },
    
    // 获取利用率样式类
    getUtilizationRateClass(row) {
      if (!row) return 'low-utilization'
      
      const statistics = this.rowStatistics.calculateAllStatistics(row)
      const rate = statistics.utilization.percentage
      
      if (rate >= 80) return 'high-utilization'
      if (rate >= 60) return 'medium-utilization'
      return 'low-utilization'
    },
    
    // 获取工时利用率
    getUtilizationRate(row) {
      if (!row) return '0%'
      
      const statistics = this.rowStatistics.calculateAllStatistics(row)
      return statistics.utilization.display
    },
    
    // 事件处理方法
    handleLoadMore() {
      this.$emit('load-more')
    },
    handleVisibleRangeChange(range) {
      this.$emit('visible-range-change', range)
    },
    handleRowSelectionChange(data) {
      this.$emit('row-selection-change', data)
    },
    handleSelectionChange(selection) {
      // 🔧 简化：基于应用层状态管理
      if (this.isSyncingSelection) {
        return
      }
      
      // 更新本地应用层状态
      this.selectedPersonnelIds.clear()
      selection.forEach(row => {
        const rowKey = this.getPersonnelRowKey(row)
        this.selectedPersonnelIds.add(rowKey)
      })
      
      // 发送选择变化事件给父组件
      this.$emit('selection-change', selection)
    },
    handleShowScheduleDetail(row) {
      this.$emit('show-schedule-detail', row)
    },
    handleEquipmentChange(row, equipmentId) {
      // 触发统计更新
      this.$nextTick(() => {
        this.triggerStatisticsUpdate()
      })
      this.$emit('equipment-change', row, equipmentId)
    },
    handleQuantityChange(row, quantity) {
      // 🔍 添加调用堆栈追踪，找出第二次调用的来源
      console.log('🔥 [PersonnelTableView] handleQuantityChange调用详情:', {
        personnel: row?.personnelName || row?.userName || 'unknown',
        quantity: quantity,
        quantityType: typeof quantity,
        argumentsLength: arguments.length,
        timestamp: new Date().toISOString(),
        stackTrace: new Error().stack?.split('\n').slice(0, 8).join('\n')
      })
      
      // 🔍 添加详细调试日志来分析参数传递
      dispatchLog.debug('PersonnelTableView.handleQuantityChange 详细调试', {
        'row': row,
        'rowType': typeof row,
        'quantity': quantity,
        'quantityType': typeof quantity,
        'argumentsLength': arguments.length,
        'allArguments': arguments
      })
      
      // 🔧 检查是否是WorkHourEditCell传来的对象格式
      if (typeof row === 'object' && row.hasOwnProperty('value') && row.hasOwnProperty('personnel')) {
        dispatchLog.debug('检测到WorkHourEditCell格式: {value, personnel}')
        // 重新组织参数
        const actualPersonnel = row.personnel
        const actualQuantity = row.value
        dispatchLog.debug('重新组织参数', { actualPersonnel, actualQuantity })
        
        // 递归调用，使用正确的参数
        return this.handleQuantityChange(actualPersonnel, actualQuantity)
      }
      
      // 不直接修改row对象，避免触发表格重新渲染导致checkbox状态丢失
      // 更新映射表中的值
      const personnelId = row.personnelId || row.userId
      dispatchLog.debug('提取的personnelId', personnelId)
      
      if (personnelId) {
        this.$set(this.quantityMap, personnelId, quantity)
        dispatchLog.table(`更新数量映射 - 人员ID: ${personnelId}, 姓名: ${row.personnelName || row.userName}, 新数量: ${quantity}`)
      }
      
      // 触发统计更新
      this.$nextTick(() => {
        this.triggerStatisticsUpdate()
      })
      
      // 将完整的数据传递给父组件，包含新的数量值
      const updatedRow = { ...row, dispatchQuantity: quantity, allocatedQuantity: quantity }
      this.$emit('quantity-change', updatedRow, quantity)
    },
    handleQuantityInput(row, value) {
      this.$emit('quantity-input', row, value)
    },
    handleQuantityFocus(row) {
      // 🔧 关键修复：在获得焦点时立即保存选择状态
      this.saveSelectionBeforeEdit()
      this.$emit('quantity-focus', row)
    },
    handleQuantityBlur(row) {
      // 🔧 在失去焦点后恢复选择状态
      this.$nextTick(() => {
        this.restoreSelectionAfterEdit()
      })
      this.$emit('quantity-blur', row)
    },
    
    /**
     * 🔧 新增：在编辑前保存选择状态
     */
    saveSelectionBeforeEdit() {
      if (this.$refs.personnelTable) {
        // 保存当前的选择状态到临时变量
        this._tempSelectedIds = new Set(this.selectedPersonnelIds)
      }
    },
    
    /**
     * 🔧 新增：在编辑后恢复选择状态
     */
    restoreSelectionAfterEdit() {
      if (this._tempSelectedIds && this._tempSelectedIds.size > 0) {
        // 恢复临时保存的选择状态
        this.selectedPersonnelIds = new Set(this._tempSelectedIds)
        this.syncVisualSelection()
        this._tempSelectedIds = null
      }
    },
    handleTimeChange(eventData) {
      // 从事件数据中提取人员信息和时间数据
      const { personnel, type, value, fullDateTime } = eventData
      
      dispatchLog.time('handleTimeChange 收到事件', {
        personnelName: personnel?.personnelName,
        type,
        value,
        fullDateTime
      })
      
      // 更新人员的计划时间
      if (personnel) {
        if (type === 'start') {
          this.$set(personnel, 'planStartTime', fullDateTime)
          dispatchLog.time(`设置 planStartTime: ${fullDateTime}`)
        } else if (type === 'end') {
          this.$set(personnel, 'planEndTime', fullDateTime)
          dispatchLog.time(`设置 planEndTime: ${fullDateTime}`)
        }
      }
      
      // 触发统计更新
      this.$nextTick(() => {
        this.triggerStatisticsUpdate()
      })
      
      // 向父组件发射事件
      this.$emit('time-change', eventData)
    },
    
    /**
     * 🔧 新增：处理时间选择器获得焦点
     */
    handleTimeFocus(data) {
      // 在时间选择器获得焦点时保存选择状态
      this.saveSelectionBeforeEdit()
      this.$emit('time-focus', data)
    },
    
    /**
     * 🔧 新增：处理时间选择器失去焦点
     */
    handleTimeBlur(data) {
      // 在时间选择器失去焦点后恢复选择状态
      this.$nextTick(() => {
        this.restoreSelectionAfterEdit()
      })
      this.$emit('time-blur', data)
    },

    /**
     * 🔧 兼容方法：统一的选择状态恢复
     */
    restoreSelectionAfterDataUpdate() {
      this.syncVisualSelection()
    },
    
    /**
     * 🔧 优化：同步选择状态 - 供外部调用（批量操作后同步表格勾选状态）
     */
    syncSelection(selectedPersonnel) {
      if (!this.$refs.personnelTable) {
        return
      }
      
      // 🔧 简化：更新本地状态并同步视觉
      this.selectedPersonnelIds.clear()
      selectedPersonnel.forEach(person => {
        const rowKey = this.getPersonnelRowKey(person)
        this.selectedPersonnelIds.add(rowKey)
      })
      
      // 同步视觉选择状态
      this.syncVisualSelection()
    },
    handleFieldChange(personnel, field, value) {
      this.$emit('field-change', personnel, field, value)
    },
    handleDispatchInfoDirectUpdate(dispatchInfo, personnel) {
      if (personnel && dispatchInfo) {
        dispatchLog.data('handleDispatchInfoDirectUpdate 开始', {
          personnelName: personnel.personnelName,
          dispatchInfo: dispatchInfo,
          currentPlanStartTime: personnel.planStartTime,
          currentPlanEndTime: personnel.planEndTime
        })
        
        // 确保dispatchInfo对象存在
        if (!personnel.dispatchInfo) {
          personnel.dispatchInfo = {}
        }
        
        // 逐个更新dispatchInfo的属性，避免破坏响应式
        Object.keys(dispatchInfo).forEach(key => {
          if (personnel.dispatchInfo[key] !== dispatchInfo[key]) {
            this.$set(personnel.dispatchInfo, key, dispatchInfo[key])
          }
        })
        
        // 🔧 关键修复：使用timeMap存储时间值，避免直接修改personnel对象
        const personnelId = personnel.personnelId || personnel.userId
        
        if (personnelId) {
          // 确保timeMap中有该人员的条目
          if (!this.timeMap[personnelId]) {
            this.$set(this.timeMap, personnelId, {
              planStartTime: personnel.planStartTime || '',
              planEndTime: personnel.planEndTime || ''
            })
          }
          
          // 检查startTime字段（可能是空字符串、null、undefined或有值）
          if ('startTime' in dispatchInfo) {
            let fullStartTime = dispatchInfo.startTime
            
            // 如果有值且不包含日期部分，添加日期
            if (fullStartTime && !fullStartTime.includes(' ')) {
              const now = new Date()
              const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
              fullStartTime = `${dateStr} ${fullStartTime}`
            }
            
            // 更新timeMap中的planStartTime（即使是空值也要更新）
            if (fullStartTime !== this.timeMap[personnelId].planStartTime) {
              const oldValue = this.timeMap[personnelId].planStartTime
              this.$set(this.timeMap[personnelId], 'planStartTime', fullStartTime || '')
              dispatchLog.data(`同步更新 planStartTime到timeMap`, {
                personnelId: personnelId,
                personnelName: personnel.personnelName,
                oldValue: oldValue,
                newValue: fullStartTime,
                currentTimeMap: {...this.timeMap[personnelId]}
              })
            }
          }
          
          // 检查endTime字段
          if ('endTime' in dispatchInfo) {
            let fullEndTime = dispatchInfo.endTime
            
            // 如果有值且不包含日期部分，添加日期
            if (fullEndTime && !fullEndTime.includes(' ')) {
              const now = new Date()
              const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
              fullEndTime = `${dateStr} ${fullEndTime}`
            }
            
            // 更新timeMap中的planEndTime（即使是空值也要更新）
            if (fullEndTime !== this.timeMap[personnelId].planEndTime) {
              this.$set(this.timeMap[personnelId], 'planEndTime', fullEndTime || '')
              dispatchLog.data(`同步更新 planEndTime到timeMap`, {
                personnelId: personnelId,
                personnelName: personnel.personnelName,
                oldValue: this.timeMap[personnelId].planEndTime,
                newValue: fullEndTime,
                currentTimeMap: {...this.timeMap[personnelId]}
              })
            }
          }
        }
        
        dispatchLog.data('handleDispatchInfoDirectUpdate 完成', {
          personnelName: personnel.personnelName,
          updatedPlanStartTime: personnel.planStartTime,
          updatedPlanEndTime: personnel.planEndTime,
          dispatchInfo: personnel.dispatchInfo
        })
      }
      
      // 继续向上传递事件
      this.$emit('dispatch-info-update', dispatchInfo, personnel)
    },
    
    /**
     * 获取当前的数量映射数据
     * 供父组件在提交前同步数据使用
     */
    getQuantityMap() {
      dispatchLog.data('获取当前数量映射', this.quantityMap)
      return { ...this.quantityMap }
    },
    
    /**
     * 清空数量映射（在对话框关闭时调用）
     */
    clearQuantityMap() {
      this.quantityMap = {}
      dispatchLog.data('数量映射已清空')
    },
    
    /**
     * 获取当前的时间映射数据
     * 供父组件在提交前同步数据使用
     */
    getTimeMap() {
      dispatchLog.data('获取当前时间映射', {
        timeMap: this.timeMap,
        timeMapKeys: Object.keys(this.timeMap),
        timeMapEntries: Object.entries(this.timeMap).map(([id, data]) => ({
          personnelId: id,
          planStartTime: data.planStartTime,
          planEndTime: data.planEndTime
        }))
      })
      return { ...this.timeMap }
    },
    
    /**
     * 清空时间映射（在对话框关闭时调用）
     */
    clearTimeMap() {
      this.timeMap = {}
      dispatchLog.data('时间映射已清空')
    },
    
    /**
     * 🔧 获取人员的派工结果状态
     */
    getDispatchResult(personnel) {
      const personnelId = personnel.personnelId || personnel.userId
      const result = this.dispatchResultMap[personnelId]
      
      if (!result) {
        return {
          status: 'pending',
          message: '未派工',
          timestamp: null
        }
      }
      
      return result
    },
    
    /**
     * 🔧 更新人员的派工结果状态
     */
    updateDispatchResult(personnelId, status, message = '', timestamp = null) {
      this.$set(this.dispatchResultMap, personnelId, {
        status,
        message,
        timestamp: timestamp || new Date().toISOString()
      })
      
      console.log(`🎯 [派工结果] 人员${personnelId}状态更新为: ${status}`, message)
    },
    
    /**
     * 🔧 批量更新派工结果状态
     */
    batchUpdateDispatchResults(resultsArray) {
      resultsArray.forEach(({ personnelId, status, message }) => {
        this.updateDispatchResult(personnelId, status, message)
      })
    },
    
    /**
     * 🔧 清空所有派工结果（在对话框关闭或重新派工时调用）
     */
    clearDispatchResults() {
      this.dispatchResultMap = {}
      console.log('🧹 [派工结果] 所有派工结果状态已清空')
    },
    
    /**
     * 🔧 判断是否有已派工时（用于控制tooltip显示）
     */
    hasDispatchedHours(personnel) {
      const hoursDisplay = this.getDispatchedHoursToday(personnel)
      return hoursDisplay && hoursDisplay !== '00:00:00' && hoursDisplay !== '0h'
    },
    
    /**
     * 🔧 获取已派工时的详细信息（用于tooltip显示）
     * 修复：直接使用后端返回的fullDateTimeRange字段
     */
    getDispatchedHoursDetail(personnel) {
      if (!personnel) return '无派工信息'
      
      const personnelName = personnel.personnelName || personnel.userName || '未知人员'
      const personnelId = personnel.personnelId || personnel.userId
      
      // ✨ 新增：优先检查后端提供的fullDateTimeRange字段
      if (personnel.fullDateTimeRange) {
        return personnel.fullDateTimeRange
      }
      
      // ✨ 新增：检查crossDayWorkHours对象中的fullDateTimeRange
      if (personnel.crossDayWorkHours && personnel.crossDayWorkHours.fullDateTimeRange) {
        return personnel.crossDayWorkHours.fullDateTimeRange
      }
      
      // 原有的fallback逻辑：检查API数据映射
      if (personnel.dispatchedHours && personnel.dispatchedHours !== '00:00:00') {
        return `人员：${personnelName} 派工时长：${personnel.dispatchedHours}`
      }
      
      // 降级处理：显示基本信息
      const details = [`人员：${personnelName}`]
      
      // 优先级1：检查是否有当日派工记录列表
      if (personnel.todayDispatchOrders && Array.isArray(personnel.todayDispatchOrders) && personnel.todayDispatchOrders.length > 0) {
        details.push(`今日派工记录（${personnel.todayDispatchOrders.length} 条）：`)
        
        personnel.todayDispatchOrders.forEach((order, index) => {
          const orderDetails = []
          
          // 工单编码
          if (order.workorderCode || order.workOrderCode) {
            orderDetails.push(`工单：${order.workorderCode || order.workOrderCode}`)
          }
          
          // 任务名称
          if (order.taskName || order.itemName) {
            orderDetails.push(`任务：${order.taskName || order.itemName}`)
          }
          
          // 派工时间段
          if (order.planStartTime && order.planEndTime) {
            const startTime = (order.planStartTime.split(' ')[1] || order.planStartTime).substring(0, 5)
            const endTime = (order.planEndTime.split(' ')[1] || order.planEndTime).substring(0, 5)
            orderDetails.push(`时间：${startTime}-${endTime}`)
          }
          
          // 派工数量
          if (order.dispatchQuantity || order.quantity) {
            orderDetails.push(`数量：${order.dispatchQuantity || order.quantity}`)
          }
          
          // 设备信息
          if (order.machineryName || order.equipmentName) {
            orderDetails.push(`设备：${order.machineryName || order.equipmentName}`)
          }
          
          // 工时信息
          if (order.estimatedHours || order.standardTime) {
            const hours = order.estimatedHours || (order.standardTime / 3600).toFixed(1)
            orderDetails.push(`工时：${hours}h`)
          }
          
          details.push(`  ${index + 1}. ${orderDetails.join(' | ')}`)
        })
        
        return details.join('\n')
      }
      
      // 优先级2：检查当前派工信息（单条记录）
      if (personnel.planStartTime && personnel.planEndTime) {
        const startTime = (personnel.planStartTime.split(' ')[1] || personnel.planStartTime).substring(0, 5)
        const endTime = (personnel.planEndTime.split(' ')[1] || personnel.planEndTime).substring(0, 5)
        details.push(`当前派工时间：${startTime} - ${endTime}`)
        
        // 计算工时时长
        const start = new Date(personnel.planStartTime)
        const end = new Date(personnel.planEndTime)
        if (!isNaN(start.getTime()) && !isNaN(end.getTime())) {
          let diffMinutes = (end - start) / (1000 * 60)
          // 处理跨天情况
          if (diffMinutes < 0) {
            diffMinutes += 24 * 60
          }
          const hours = Math.floor(diffMinutes / 60)
          const minutes = Math.floor(diffMinutes % 60)
          details.push(`派工时长：${hours}小时${minutes}分钟`)
        }
        
        // 派工数量
        if (personnel.dispatchQuantity && personnel.dispatchQuantity > 0) {
          details.push(`派工数量：${personnel.dispatchQuantity} 件`)
        }
        
        // 当前设备信息
        const equipmentId = this.personnelEquipmentMap[personnelId]
        if (equipmentId && this.availableEquipment) {
          const equipment = this.availableEquipment.find(eq => 
            (eq.machineryId || eq.id) === Number(equipmentId)
          )
          if (equipment) {
            details.push(`使用设备：${equipment.machineryName || equipment.name}`)
          }
        }
        
        // 工单信息
        if (personnel.workorderCode || personnel.workOrderCode) {
          details.push(`工单编码：${personnel.workorderCode || personnel.workOrderCode}`)
        }
        
        // 任务信息
        if (personnel.taskName || personnel.itemName) {
          details.push(`任务名称：${personnel.taskName || personnel.itemName}`)
        }
        
        return details.join('\n')
      }
      
      // 优先级3：检查已派工时字段（显示累计信息）
      const statistics = this.rowStatistics.calculateAllStatistics(personnel)
      if (statistics && statistics.dispatched && statistics.dispatched.display !== '00:00:00') {
        details.push(`今日已派工时：${statistics.dispatched.display}`)
        
        // 如果有可用工时信息，也显示
        if (statistics.available && statistics.available.display !== '00:00:00') {
          details.push(`剩余可用工时：${statistics.available.display}`)
        }
        
        // 工时利用率
        if (statistics.utilization) {
          details.push(`工时利用率：${statistics.utilization.display}`)
        }
        
        details.push('\n💡 提示：显示的是累计统计信息')
        details.push('具体派工记录请查看甘特图或工单列表')
        
        return details.join('\n')
      }
      
      // 无派工记录的情况
      return `${personnelName}\n暂无派工记录\n\n状态：待派工`
    }
  },
  
  // 🔧 组件销毁时清理
  beforeDestroy() {
    // 清理定时器等资源
  }
}
</script>

<style lang="scss" scoped>
.personnel-table-view {
  width: 100%;
  
  // 工时派工表格样式
  :deep(.work-hour-dispatch-table) {
    .editable-column {
      background-color: #fff3cd !important;
      
      .cell {
        padding: 4px 8px;
      }
    }
    
    .el-table__header th {
      background-color: #fafafa;
    }
    
    .has-conflict {
      background-color: #fef0f0 !important;
      
      .cell {
        border: 1px solid #f56c6c;
        border-radius: 4px;
      }
    }
    
    // 派工错误行样式
    .has-dispatch-error {
      background-color: #ffe6e6 !important;
      
      td {
        position: relative;
      }
    }
    
    // 设备/数量水平布局样式
    .equipment-quantity-header {
      display: flex;
      width: 100%;
      
      .header-equipment {
        flex: 0 0 50%;
        font-weight: 500;
        color: #606266;
        text-align: center;
        border-right: 1px solid #dcdfe6;
      }
      
      .header-quantity {
        flex: 0 0 50%;
        font-weight: 500;
        color: #606266;
        text-align: center;
      }
    }
    
    /* 使用更高特异性的选择器强制应用flex布局 */
    .work-hour-dispatch-table .equipment-quantity-cell-horizontal {
      width: 100% !important;
      display: flex !important;
      flex-direction: row !important;
      align-items: center !important;
      gap: 8px !important;
      padding: 8px 4px !important;
      min-height: 40px !important;
      box-sizing: border-box !important;
    }
    
    /* 备用选择器，使用最高特异性 */
    .personnel-table-view .work-hour-dispatch-table .equipment-quantity-cell-horizontal {
      width: 100% !important;
      display: flex !important;
      flex-direction: row !important;
      align-items: center !important;
      gap: 8px !important;
      padding: 8px 4px !important;
      min-height: 40px !important;
      
      .equipment-selector-horizontal {
        flex: 0 0 50%;  // 设备选择器占50%宽度
        border-right: 1px solid #e4e7ed;
        padding-right: 8px;
        
        .el-select {
          width: 100% !important;
          
          .el-input {
            .el-input__inner {
              font-size: 12px !important;
              height: 32px !important;
              line-height: 32px !important;
              padding: 0 26px 0 8px !important;
              border-radius: 4px !important;
            }
          }
          
          .el-select__caret {
            font-size: 12px !important;
          }
        }
      }
      
      .quantity-input-horizontal {
        flex: 0 0 50%;  // 数量输入框占50%宽度
        display: flex;
        justify-content: center;
        align-items: center;
        padding-left: 8px;
        
        .el-input-number {
          width: 100% !important;
          max-width: 80px !important;
          
          .el-input {
            width: 100% !important;
            
            .el-input__inner {
              width: 100% !important;
              padding-left: 8px !important;
              padding-right: 26px !important;
              text-align: center !important;
              font-size: 12px !important;
              height: 32px !important;
              line-height: 32px !important;
              border-radius: 4px !important;
            }
          }
          
          .el-input-number__increase,
          .el-input-number__decrease {
            width: 20px !important;
            height: 16px !important;
            right: 1px !important;
            border: none !important;
            background: #f5f7fa !important;
            
            &:hover {
              background: #e6f4ff !important;
              color: #1890ff !important;
            }
            
            i {
              font-size: 11px !important;
            }
          }
          
          .el-input-number__increase {
            top: 1px !important;
            border-radius: 0 4px 0 0 !important;
          }
          
          .el-input-number__decrease {
            bottom: 1px !important;
            border-radius: 0 0 4px 0 !important;
          }
        }
      }
    }
    
    // 设备/数量合并列样式 - 优化显示效果
    .equipment-quantity-cell {
      width: 100%;
      display: flex;
      flex-direction: column;
      gap: 6px;  // 增加间距
      padding: 6px 4px;  // 增加内边距
      min-height: 68px;  // 确保足够高度
      
      .equipment-selector {
        width: 100%;
        
        .el-select {
          width: 100% !important;
          
          .el-input {
            .el-input__inner {
              font-size: 12px !important;  // 略微增大字体
              height: 28px !important;     // 增加高度
              line-height: 28px !important;
              padding: 0 26px 0 8px !important;  // 调整内边距
              border-radius: 3px !important;
            }
          }
          
          .el-select__caret {
            font-size: 12px !important;
          }
        }
      }
      
      .quantity-input {
        width: 100%;
        display: flex;
        justify-content: center;
        
        .el-input-number {
          width: 110px !important;  // 增加宽度
          
          .el-input {
            width: 100% !important;
            
            .el-input__inner {
              width: 100% !important;
              padding-left: 8px !important;  // 增加左边距
              padding-right: 26px !important;
              text-align: center !important;
              box-sizing: border-box !important;
              font-size: 12px !important;  // 增大字体
              height: 28px !important;     // 增加高度
              line-height: 28px !important;
              border-radius: 3px !important;
            }
          }
          
          // 右侧控制按钮优化
          .el-input-number__increase,
          .el-input-number__decrease {
            width: 20px !important;  // 增加按钮宽度
            height: 14px !important;
            right: 1px !important;
            border: none !important;
            
            i {
              font-size: 11px !important;  // 增大图标
            }
          }
          
          .el-input-number__increase {
            top: 1px !important;
          }
          
          .el-input-number__decrease {
            bottom: 1px !important;
          }
        }
      }
    }
    
    // 数量列输入框样式 - 在120px列宽内完整显示
    .quantity-input-cell {
      width: 100%;
      display: flex;
      justify-content: center;
      align-items: center;
      
      .el-input-number {
        width: 116px !important;  // 适配120px列宽，留出4px边距
        
        .el-input {
          width: 100% !important;
          
          .el-input__inner {
            width: 100% !important;
            padding-left: 6px !important;   // 紧凑左边距
            padding-right: 24px !important; // 为右侧按钮预留空间
            text-align: center !important;
            box-sizing: border-box !important;
            font-size: 12px !important;
            height: 28px !important;
            line-height: 28px !important;
          }
        }
        
        // 右侧控制按钮紧凑布局
        .el-input-number__increase,
        .el-input-number__decrease {
          width: 18px !important;
          right: 0px !important;
          
          i {
            font-size: 10px !important;
          }
        }
        
        .el-input-number__increase {
          top: 1px !important;
        }
        
        .el-input-number__decrease {
          bottom: 1px !important;
        }
      }
    }
    
    /* 单行布局的设备/数量列样式 */
    .equipment-quantity-cell-single-line {
      width: 100% !important;
      display: flex !important;
      flex-direction: row !important;
      align-items: center !important;
      gap: 8px !important;
      padding: 6px 4px !important;
      min-height: 40px !important;
      box-sizing: border-box !important;
      
      /* 设备选择行样式 */
      .equipment-selector-row {
        display: flex !important;
        align-items: center !important;
        gap: 4px !important;
        flex-shrink: 0 !important;
        
        .field-label {
          font-size: 11px !important;
          color: #606266 !important;
          white-space: nowrap !important;
          flex-shrink: 0 !important;
        }
        
        .el-select {
          width: 90px !important;
          flex-shrink: 0 !important;
        }
      }
      
      /* 数量输入行样式 */  
      .quantity-input-row {
        display: flex !important;
        align-items: center !important;
        gap: 4px !important;
        flex-shrink: 0 !important;
        
        .field-label {
          font-size: 11px !important;
          color: #606266 !important;
          white-space: nowrap !important;
          flex-shrink: 0 !important;
        }
        
        .el-input-number {
          width: 60px !important;
          flex-shrink: 0 !important;
        }
      }
    }
  }
  
  // 派工设定单元格样式
  .dispatch-setting-cell {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  
  // 派工错误汇总样式
  .dispatch-error-summary {
    margin-top: 16px;
    
    .error-summary-content {
      padding: 8px 0;
      
      .error-summary-header {
        font-weight: 500;
        margin-bottom: 12px;
        color: #303133;
      }
      
      .error-summary-list {
        margin: 8px 0;
        
        .error-item {
          padding: 4px 0;
          color: #606266;
          display: flex;
          align-items: center;
          gap: 8px;
          
          i {
            color: #F56C6C;
            font-size: 14px;
          }
        }
      }
      
      .error-summary-footer {
        margin-top: 12px;
        font-size: 13px;
        color: #909399;
        font-style: italic;
      }
    }
  }
  
  // 🔧 派工结果列样式
  .dispatch-result-column {
    .dispatch-result-cell {
      .dispatch-status {
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 4px;
        border-radius: 50%;
        cursor: default;
        width: 24px;
        height: 24px;
        margin: 0 auto;
        box-sizing: border-box;
        
        i {
          font-size: 14px;
          line-height: 1;
        }
        
        &.success {
          color: #67C23A;
          background-color: #f0f9ff;
        }
        
        &.failed {
          color: #F56C6C;
          background-color: #fef0f0;
          cursor: pointer;
          
          &:hover {
            background-color: #fde2e2;
          }
        }
        
        &.processing {
          color: #E6A23C;
          background-color: #fdf6ec;
          
          .el-icon-loading {
            animation: rotating 1s linear infinite;
          }
        }
        
        &.pending {
          color: #909399;
          background-color: #f4f4f5;
        }
      }
    }
  }
  
  // 🔧 工时状态显示样式 - 已派工时悬浮效果
  .work-hours-combined {
    .dispatched-hours-row {
      .time-value.dispatched-time-hover {
        cursor: help;
        border-bottom: 1px dashed #409EFF;
        transition: color 0.2s ease;
        
        &:hover {
          color: #409EFF;
          border-bottom-color: #409EFF;
        }
      }
    }
  }
}
</style>