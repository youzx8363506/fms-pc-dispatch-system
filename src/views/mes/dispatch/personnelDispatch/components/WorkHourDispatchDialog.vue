你<template>
  <el-dialog
    :title="dialogTitle"
    :visible.sync="dialogVisible"
    :width="activeTab === 'batch' ? '800px' : '1100px'"
    top="5vh"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    @close="handleClose"
    append-to-body
    custom-class="dispatch-dialog-compact"
  >
    <!-- Tab页切换 -->
    <el-tabs v-model="activeTab" @tab-click="handleTabChange">

      <!-- Tab 1: 单个派工（原有界面） -->
      <el-tab-pane name="single">
        <span slot="label">
          <i class="el-icon-user"></i> 单个派工
        </span>

        <div class="work-hour-dispatch-content">
          <!-- 任务信息头部组件 -->
          <TaskInfoHeader
            :task-info="taskInfo"
            :task-standard-time-display="taskStandardTimeInfo.totalTimeDisplay"
          />

          <!-- 任务时间状态提示 -->
          <el-alert
            v-if="taskTimeStatus && !taskTimeStatus.valid"
            :title="taskTimeStatus.title || '派工时间提示'"
            :description="taskTimeStatus.message"
            :type="taskTimeStatus.type"
            :closable="false"
            show-icon
            style="margin-bottom: 15px;"
          />

          <!-- 班组选择和人员表格 -->
          <div class="dispatch-content" v-loading="dataLoading">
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

        <!-- 🔧 派工错误提示显示 - Element UI标准用法 -->
        <div v-if="showDispatchError && dispatchError" class="dispatch-error-state">
          <el-alert
            :title="dispatchErrorTitle || '派工提交失败'"
            :description="dispatchError"
            type="error"
            show-icon
            :closable="true"
            @close="clearDispatchError"
            style="margin-bottom: 15px;"
          >
          </el-alert>
          <div class="error-actions" style="margin-top: 8px; text-align: right;">
            <el-button
              size="mini"
              type="primary"
              @click="clearDispatchError"
            >
              知道了
            </el-button>
          </div>
        </div>

        <!-- 🔧 冲突详情提示显示 - 参考派工错误提示模式 -->
        <div v-if="showConflictAlert && conflictAlert" class="conflict-alert-state">
          <el-alert
            :title="conflictAlertTitle || '时间冲突提醒'"
            type="warning"
            show-icon
            :closable="true"
            @close="clearConflictAlert"
            style="margin-bottom: 15px;"
          >
            <div slot="description" class="conflict-detail-container">
              <pre class="conflict-detail-text">{{ conflictAlert }}</pre>
            </div>
            <template slot="default">
              <div style="margin-top: 8px;">
                <el-button
                  size="mini"
                  type="warning"
                  @click="clearConflictAlert"
                >
                  我知道了
                </el-button>
              </div>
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
        <TeamSelector
          v-if="showTeamSelector"
          :available-teams="availableTeams"
          :selected-team="selectedTeam"
          :display-count="filteredPersonnelList.length"
          :total-count="allPersonnelList.length"
          :selected-count="selectedPersonnelList.length"
          :total-available-hours="totalAvailableHours"
          :total-dispatched-hours="totalDispatchedHours"
          :utilization-rate="utilizationRate"
          @team-change="handleTeamChange"
        />

        <!-- 单个派工提示信息 -->
        <div v-if="selectedPersonnelList.length > 0" class="single-dispatch-hint">
          <el-alert
            :title="'已选择 ' + selectedPersonnelList.length + ' 名人员'"
            :description="selectedPersonnelList.length === 1 ? '单个派工模式：请在下方表格中为每个人员单独设置派工信息' : '多人选择：建议使用批量设置功能进行统一配置'"
            :type="selectedPersonnelList.length === 1 ? 'info' : 'warning'"
            :closable="false"
            show-icon
            style="margin-bottom: 15px"
          >
            <template v-if="selectedPersonnelList.length > 1">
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
        <QuickBatchToolbar
          :filtered-personnel-list="filteredPersonnelList"
          :selected-personnel-list="selectedPersonnelList"
          :equipment-list="equipmentList"
          :default-start-time="quickStartTime"
          :default-end-time="quickEndTime"
          :default-quantity="quickBatchQuantity"
          :default-equipment-id="quickEquipmentId"
          :default-apply-mode="quickApplyMode"
          :default-distribution-mode="quickDistributionMode"
          @apply-settings="handleQuickBatchToolbarApply"
          @time-change="handleQuickTimeChange"
        />
        </div>

        <!-- 人员表格组件 -->
        <PersonnelTable
          ref="personnelTable"
          v-if="showPersonnelTable"
          :personnel-list="originalPersonnelList"
          :selected-personnel-list="selectedPersonnelList"
          :task-info="taskInfo"
          :equipment-list="equipmentList"
          :task-standard-time="taskStandardTimeInfo"
          :data-management="dataManagement"
          :work-hour-calculation="workHourCalculation"
          :quick-settings-update-key="quickSettingsUpdateKey"
          @personnel-selection-change="handlePersonnelSelectionChange"
          @work-hour-change="handleWorkHourChange"
          @equipment-change="handleEquipmentChange"
          @time-change="handleTimeChange"
          @quantity-change="handleQuantityChange"
          @filtered-list-change="handleFilteredListChange"
          @view-schedule="handleViewSchedule"
          @view-personnel="handleViewPersonnel"
          @show-schedule-detail="handleShowScheduleDetail"
        />
          </div>
        </div>
      </el-tab-pane>

      <!-- Tab 2: 批量设置 -->
      <el-tab-pane name="batch">
        <span slot="label">
          <i class="el-icon-s-operation"></i> 批量设置
        </span>

        <BatchSettingPanel
          ref="batchSettingPanel"
          :task-info="taskInfo"
          :equipment-list="equipmentList"
          :personnel-list="filteredPersonnelList"
          @batch-apply="handleBatchApply"
        />
      </el-tab-pane>
    </el-tabs>

    <!-- 对话框底部操作组件 - 只在单个派工Tab页显示 -->
    <DialogFooter
      :visible="activeTab === 'single'"
      :summary-text="bottomSummaryText"
      :can-submit="canSubmit"
      :is-submitting="submitting"
      @cancel="handleClose"
      @confirm="handleConfirm"
    />
  </el-dialog>
</template>

<script>
// 调试开关 - 已排字段专用日志，其他日志全部禁用
const DEBUG_ENABLED = true
const debugLog = (message, ...args) => {
  if (DEBUG_ENABLED && (message.includes('已排工时') || message.includes('已排字段') || message.includes('dispatched'))) {
    // console.log(`[已排字段] ${message}`, ...args)
  }
}
const debugWarn = () => {}
const debugError = () => {}

// 导入子组件
import TaskInfoHeader from './TaskInfoHeader.vue'
import TeamSelector from './TeamSelector.vue'
import PersonnelTable from './PersonnelTable.vue'
import QuickBatchToolbar from './QuickBatchToolbar.vue'
// import BatchSettingPanelSimple from './BatchSettingPanelSimple.vue'
import BatchSettingPanel from './BatchSettingPanel.vue'
import DialogFooter from './DialogFooter.vue'

// 导入 Composable Hooks
import { useDataManagement } from '@/composables/dispatch/useDataManagement'
import { usePersonnelSelection } from '@/composables/dispatch/usePersonnelSelection'
import { useWorkHourCalculation } from '@/composables/dispatch/useWorkHourCalculation'
import { useDispatchSubmission } from '@/composables/dispatch/useDispatchSubmission'
import { useCacheManagement } from '@/composables/dispatch/useCacheManagement'

// 导入优化版本工具函数 - 统一导入点
import {
  dispatchTime,
  dispatchFormat,
  dispatchValidation,
  dispatchCalculation,
  dispatchQuick,
  dispatchBatch
} from '@/utils/dispatch'

// 向后兼容的单独导入（保持原有代码可用）
import { formatPersonnelDisplay, formatQuantityDisplay, formatPersonnelName } from '@/utils/dispatch/formatUtils'
import { validateTaskInfo, validatePersonnelDispatchInfo } from '@/utils/dispatch/validationUtils'
import { calculateStandardTime } from '@/utils/dispatch/calculationUtils'
import {
  formatDateTime,
  formatTimeOnly,
  calculateStandardHours,
  getCurrentShift
} from '@/utils/dispatch/timeUtils'
import {
  applyBatchQuickSettings,
  selectTargetPersonnel,
  buildBatchSettings,
  filterSelectablePersonnel,
  createForceUpdateKey
} from '@/utils/dispatch/batchUtils'


// 导入API
import { getProtaskMachineryList } from '@/api/mes/pro/protask'

// 导入冲突检测相关服务
import { checkDispatchConflict } from '@/api/mes/dispatch/conflictDetection'
import { batchWorkHourDispatch } from '@/api/mes/personnelDispatch'

export default {
  name: 'WorkHourDispatchDialog',

  components: {
    TaskInfoHeader,
    TeamSelector,
    PersonnelTable,
    QuickBatchToolbar,
    BatchSettingPanel,
    DialogFooter
  },

  props: {
    visible: {
      type: Boolean,
      default: false
    },
    taskInfo: {
      type: Object,
      default: () => ({})
    }
  },

  data() {
    return {
      // 数据管理实例
      dataManagement: null,
      personnelSelection: null,
      workHourCalculation: null,
      dispatchSubmission: null,
      cacheManagement: null,


      // Tab页相关
      activeTab: 'single',            // 当前激活的Tab页

      // 人员选择管理
      selectedPersonnelList: [],       // 选中的人员列表（直接管理）

      // 🔧 新增：表格选择状态保护机制
      isTimeInteracting: false,        // 时间交互标志
      isQuantityInteracting: false,    // 数量交互标志
      selectionProtectionTimer: null,  // 保护定时器
      lastValidSelection: [],          // 最后有效的选择状态

      // 🔧 新增：区分原始列表和过滤后列表
      internalFilteredPersonnelList: [],

      // 🔧 派工错误提示相关
      dispatchError: null,              // 派工错误信息
      dispatchErrorTitle: null,         // 派工错误标题
      showDispatchError: false,         // 是否显示派工错误

      // 🔧 冲突详情提示相关
      conflictAlert: null,              // 冲突详情信息
      conflictAlertTitle: null,         // 冲突详情标题
      showConflictAlert: false,         // 是否显示冲突详情

      // 智能工具栏（保留有用功能）
      quickStartTime: '',              // 快速开始时间
      quickEndTime: '',                // 快速结束时间
      quickBatchQuantity: 0,           // 快速批量数量
      quickEquipmentId: null,          // 快速设备选择
      quickApplyMode: 'selected',      // 快捷设置应用模式：selected(仅选中人员) | all(所有人员)
      quickDistributionMode: 'each',   // 数量分配模式：each(每人指定数量) | total(总数量平均分配)
      quickSettingsUpdateKey: 0,        // 快捷设置更新key，用于强制组件重新渲染

      // 任务设备列表
      taskEquipmentList: [],           // 任务绑定的设备列表
      taskEquipmentLoading: false,     // 设备加载状态

      // 时间选择器配置
      startTimeOptions: {
        disabledDate(time) {
          return time.getTime() < Date.now() - 8.64e7
        }
      },
      endTimeOptions: {
        disabledDate(time) {
          return time.getTime() < Date.now() - 8.64e7
        }
      },

      // 冲突检测相关状态
      conflictDetectionEnabled: true,
      lastTimeChangeTimestamp: null,
      timeChangeDebounceTimer: null
    }
  },

  computed: {
    dialogVisible: {
      get() {
        return this.visible
      },
      set(value) {
        this.$emit('update:visible', value)
      }
    },

    dialogTitle() {
      if (!this.taskInfo || !this.taskInfo.taskCode) {
        return '工时派工'
      }
      return `工时派工 - ${this.taskInfo.taskCode}`
    },

    // 从Hook实例的state对象获取状态
    dataLoading() {
      return this.dataManagement && this.dataManagement.state && this.dataManagement.state.dataLoading || false
    },

    errorMessage() {
      return this.dataManagement && this.dataManagement.state && this.dataManagement.state.errorMessage || ''
    },

    allPersonnelList() {
      return this.dataManagement && this.dataManagement.state && this.dataManagement.state.allPersonnelList || []
    },

    equipmentList() {
      // 🔧 修复设备列表逻辑：使用任务绑定的设备列表
      if (!this.taskInfo || !this.taskInfo.taskId) {
        debugLog('[WorkHourDispatchDialog] 🔧 任务信息不完整，返回空设备列表')
        return []
      }

      // 优先使用从API加载的任务设备列表
      const taskEquipmentList = this.taskEquipmentList || []

      // 如果任务设备列表为空，降级使用工位设备列表
      if (taskEquipmentList.length === 0) {
        debugLog('[WorkHourDispatchDialog] 🔧 任务设备列表为空，降级使用工位设备列表')

        // 获取所有人员的工位ID（包括选中和未选中的）
        const allPersonnelList = this.filteredPersonnelList || []
        const workstationIds = [...new Set(
          allPersonnelList
            .map(p => p.workstationId)
            .filter(id => id && id > 0)
        )]

        // 合并所有工位的设备列表
        let allEquipment = []
        workstationIds.forEach(workstationId => {
          if (this.dataManagement && this.dataManagement.getWorkstationEquipmentList) {
            const workstationEquipment = this.dataManagement.getWorkstationEquipmentList(workstationId)
            if (workstationEquipment && workstationEquipment.length > 0) {
              allEquipment = [...allEquipment, ...workstationEquipment]
            }
          }
        })

        // 去重（基于machineryId）
        const uniqueEquipment = allEquipment.reduce((unique, equipment) => {
          if (!unique.find(e => e.machineryId === equipment.machineryId)) {
            unique.push(equipment)
          }
          return unique
        }, [])

        debugLog('[WorkHourDispatchDialog] 🔧 使用工位设备列表:', {
          涉及工位: workstationIds,
          找到设备数量: uniqueEquipment.length
        })

        return uniqueEquipment
      }

      debugLog('[WorkHourDispatchDialog] 🔧 使用任务绑定设备列表:', {
        任务ID: this.taskInfo.taskId,
        设备数量: taskEquipmentList.length,
        设备列表: taskEquipmentList.map(e => ({ id: e.machineryId, name: e.machineryName }))
      })

      return taskEquipmentList
    },

    availableTeams() {
      return this.dataManagement && this.dataManagement.state && this.dataManagement.state.availableTeams || []
    },

    selectedTeam: {
      get() {
        return this.dataManagement && this.dataManagement.state && this.dataManagement.state.selectedTeam || null
      },
      set(value) {
        if (this.dataManagement && this.dataManagement.state) {
          this.dataManagement.state.selectedTeam = value
        }
      }
    },

    // 🔧 新增：原始人员列表（只根据班组过滤）
    originalPersonnelList() {
      return this.dataManagement && this.dataManagement.getFilteredPersonnelList && this.dataManagement.getFilteredPersonnelList() || []
    },

    // 🔧 修改：使用真正过滤后的列表
    filteredPersonnelList() {
      // 如果内部过滤列表有数据，使用它；否则使用原始列表
      return this.internalFilteredPersonnelList.length > 0 ?
             this.internalFilteredPersonnelList :
             this.originalPersonnelList
    },


    submitting() {
      return this.dispatchSubmission && this.dispatchSubmission.submitting || false
    },

    taskStandardTimeInfo() {
      // 🔧 优化：使用优化版本工具函数处理标准工时计算
      // 优先从dataManagement中获取标准工时数据
      const taskData = this.dataManagement && this.dataManagement.taskInfo
      if (taskData && (taskData.standardManualTime !== undefined || taskData.standardMachineTime !== undefined)) {
        const manual = Number(taskData.standardManualTime) || 0
        const machine = Number(taskData.standardMachineTime) || 0
        const total = manual + machine

        debugLog('[WorkHourDispatchDialog] ✅ 从dataManagement获取标准工时:', {
          manual: manual,
          machine: machine,
          total: total,
          dataSource: taskData.dataSource || '未知来源'
        })

        return {
          manual,
          machine,
          total,
          // 使用优化版本的时间格式化工具
          manualTime: dispatchTime.formatTime(new Date(manual * 1000), 'HH:mm:ss'),
          machineTime: dispatchTime.formatTime(new Date(machine * 1000), 'HH:mm:ss'),
          totalTimeDisplay: dispatchTime.formatTime(new Date(total * 1000), 'HH:mm:ss'),
          calculationFormula: `${dispatchTime.formatTime(new Date(manual * 1000), 'HH:mm:ss')} + ${dispatchTime.formatTime(new Date(machine * 1000), 'HH:mm:ss')} = ${dispatchTime.formatTime(new Date(total * 1000), 'HH:mm:ss')}`
        }
      }

      // 兜底逻辑 - 从props传入的taskInfo获取标准工时
      if (!this.taskInfo || (this.taskInfo.standardManualTime === undefined && this.taskInfo.standardMachineTime === undefined)) {
        return {
          manual: 0,
          machine: 0,
          total: 0,
          manualTime: '00:00:00',
          machineTime: '00:00:00',
          totalTimeDisplay: '00:00:00',
          calculationFormula: '00:00:00 + 00:00:00 = 00:00:00'
        }
      }

      // 使用优化版本的计算工具
      const manual = Number(this.taskInfo.standardManualTime) || 0
      const machine = Number(this.taskInfo.standardMachineTime) || 0
      const total = dispatchCalculation.calculateStandardTime(manual + machine, 1, 1.0) / 60 // 转换为秒

      debugLog('[WorkHourDispatchDialog] ⚠️ 从taskInfo获取标准工时（兜底）:', {
        manual: manual,
        machine: machine,
        total: total,
        taskInfoKeys: Object.keys(this.taskInfo),
        standardManualTime: this.taskInfo.standardManualTime,
        standardMachineTime: this.taskInfo.standardMachineTime
      })

      return {
        manual,
        machine,
        total,
        // 使用优化版本的格式化工具
        manualTime: dispatchFormat.formatDuration(manual / 60), // 转换为分钟后格式化
        machineTime: dispatchFormat.formatDuration(machine / 60),
        totalTimeDisplay: dispatchFormat.formatDuration(total / 60),
        calculationFormula: `${dispatchFormat.formatDuration(manual / 60)} + ${dispatchFormat.formatDuration(machine / 60)} = ${dispatchFormat.formatDuration(total / 60)}`
      }
    },

    showErrorState() {
      return this.dataManagement && this.dataManagement.getShowErrorState && this.dataManagement.getShowErrorState() || false
    },

    showEmptyState() {
      return this.dataManagement && this.dataManagement.getShowEmptyState && this.dataManagement.getShowEmptyState() || false
    },

    showTeamSelector() {
      return !this.showErrorState &&
             !this.showEmptyState &&
             this.availableTeams.length > 1
    },

    showPersonnelTable() {
      return !this.showErrorState &&
             !this.showEmptyState &&
             this.filteredPersonnelList.length > 0
    },

    /**
     * 总可用工时 - 从PersonnelTable组件获取
     */
    totalAvailableHours() {
      const table = this.$refs.personnelTable
      if (!table) return '0.00h'
      return table.totalAvailableHours || '0.00h'
    },

    /**
     * 总派工工时 - 从PersonnelTable组件获取
     */
    totalDispatchedHours() {
      debugLog(`[WorkHourDispatchDialog] totalDispatchedHours 计算属性被调用`)
      const table = this.$refs.personnelTable
      debugLog(`[WorkHourDispatchDialog] PersonnelTable ref:`, !!table)
      if (!table) {
        debugLog(`[WorkHourDispatchDialog] PersonnelTable ref不存在，返回默认值`)
        return '0.00h'
      }
      const result = table.totalDispatchedHours || '0.00h'
      debugLog(`[WorkHourDispatchDialog] 从PersonnelTable获取到的总派工工时: ${result}`)
      return result
    },

    /**
     * 工时利用率 - 从PersonnelTable组件获取
     */
    utilizationRate() {
      const table = this.$refs.personnelTable
      if (!table) return '0%'
      return table.overallUtilizationRate || '0%'
    },


    canSubmit() {
      // 🔧 优化：使用优化版本的验证工具函数
      // 基础验证
      const hasSelectedPersonnel = this.selectedPersonnelList.length > 0
      const notSubmitting = !this.submitting
      const hasTaskInfo = this.taskInfo && this.taskInfo.taskId

      // 使用优化版本的验证工具进行任务信息验证
      const taskValidation = dispatchValidation.validateWorkHourData(this.taskInfo, {
        checkRequired: ['taskId'],
        skipTimeValidation: true,
        skipQuantityValidation: true
      })

      // 使用优化版本的批量验证工具验证选中人员
      const personnelValidation = dispatchBatch.validateWorkOrders(this.selectedPersonnelList, {
        checkRequired: ['userId', 'personnelName'],
        skipTimeValidation: true,
        skipQuantityValidation: true
      })

      const basicValidation = hasSelectedPersonnel && hasTaskInfo && notSubmitting &&
                            taskValidation.valid && personnelValidation.valid

      // console.log('[WorkHourDispatchDialog] canSubmit检查:')
      // console.log('  - hasSelectedPersonnel:', hasSelectedPersonnel)
      // console.log('  - hasTaskInfo:', hasTaskInfo)
      // console.log('  - notSubmitting:', notSubmitting)
      // console.log('  - taskValidation.valid:', taskValidation.valid)
      // console.log('  - personnelValidation.valid:', personnelValidation.valid)
      // console.log('  - selectedCount:', this.selectedPersonnelList.length)
      // console.log('  - taskId:', this.taskInfo && this.taskInfo.taskId)
      // console.log('  - 最终canSubmit结果:', basicValidation)
      if (!taskValidation.valid) {
        // console.log('  - 任务验证错误:', taskValidation.message)
      }
      if (!personnelValidation.valid) {
        // console.log('  - 人员验证错误:', personnelValidation.errors)
      }

      return basicValidation
    },

    bottomSummaryText() {
      if (this.selectedPersonnelList.length === 0) {
        return '请选择人员进行派工'
      }

      // 🔧 优化：使用优化版本的计算和格式化工具
      const personnelCount = this.selectedPersonnelList.length

      // 使用优化版本的批量统计工具
      const statistics = dispatchBatch.calculateStatistics(this.selectedPersonnelList.map(person => ({
        ...person,
        standardTime: person.standardTime || this.taskStandardTimeInfo.total,
        completedQuantity: person.dispatchQuantity || 0,
        totalQuantity: person.dispatchQuantity || 1
      })))

      // 使用优化版本的格式化工具
      const formattedTotalHours = statistics.totalWorkHoursFormatted || '0小时0分钟'
      const avgCompletionRate = statistics.avgCompletionRate || 0

      // 增强的摘要信息
      let summaryParts = [`已选择 ${personnelCount} 人`]

      if (statistics.totalWorkHours > 0) {
        summaryParts.push(`总工时 ${formattedTotalHours}`)
      }

      if (avgCompletionRate > 0 && avgCompletionRate < 100) {
        summaryParts.push(`平均完工率 ${avgCompletionRate}%`)
      }

      return summaryParts.join('，')
    },

    /**
     * 派工时间状态检查
     * 检查选中人员的派工时间是否满足条件
     */
    taskTimeStatus() {
      // 🔧 强制响应式更新：创建一个会随时间变化而变化的签名
      const now = new Date()
      const currentTimestamp = Math.floor(now.getTime() / 60000) // 每分钟更新一次

      // 🔧 添加响应式依赖：确保数组长度变化和内部对象变化都能触发重新计算
      const selectedCount = this.selectedPersonnelList.length
      const personnelTimeSignature = this.selectedPersonnelList.map(p => {
        const timeStr = p.planStartTime || 'notime'
        const id = p.personnelId || p.userId || 'noid'
        return `${id}:${timeStr}`
      }).join('|')

      // 创建一个包含当前时间戳的签名，强制每分钟重新计算
      const fullSignature = `${currentTimestamp}|${selectedCount}|${personnelTimeSignature}`

      console.log('🕒 [taskTimeStatus] 响应式签名:', {
        currentTimestamp,
        selectedCount,
        personnelTimeSignature: personnelTimeSignature.substring(0, 100) + '...',
        fullSignature: fullSignature.substring(0, 150) + '...'
      })

      // 没有选中人员时，不显示提示
      if (selectedCount === 0) {
        return { valid: true }
      }

      const problemPersonnel = []

      // 检查所有选中人员的派工时间
      for (const person of this.selectedPersonnelList) {
        if (person.planStartTime) {
          const dispatchStartTime = new Date(person.planStartTime)

          // 🔧 修改：允许2小时内的回溯派工
          const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000)

          console.log('⏰ [taskTimeStatus] 检查人员时间:', {
            name: person.personnelName || person.userName,
            planStartTime: person.planStartTime,
            dispatchStartTime: dispatchStartTime.toLocaleString(),
            currentTime: now.toLocaleString(),
            twoHoursAgo: twoHoursAgo.toLocaleString(),
            isEarlierThanAllowed: dispatchStartTime < twoHoursAgo,
            isWithinAllowedRange: dispatchStartTime >= twoHoursAgo
          })

          // 只有当派工时间早于2小时前才算有问题
          if (dispatchStartTime < twoHoursAgo) {
            problemPersonnel.push({
              name: person.personnelName || person.userName || '未知人员',
              dispatchTime: this.formatDateTime(dispatchStartTime)
            })
          }
        }
      }

      if (problemPersonnel.length > 0) {
        const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000)
        const title = problemPersonnel.length === 1
          ? `派工时间超出允许范围`
          : `${problemPersonnel.length}个人员的派工时间超出允许范围`

        let message = problemPersonnel.length === 1
          ? `人员 ${problemPersonnel[0].name} 的派工时间超出允许范围（不能早于2小时前），请调整派工时间。`
          : `${problemPersonnel.map(p => p.name).join('、')} 的派工时间超出允许范围（不能早于2小时前），请调整派工时间。`

        message += `\n💡 允许范围：${this.formatDateTime(twoHoursAgo)} 至 将来任意时间`

        console.log('❌ [taskTimeStatus] 发现时间问题:', {
          problemCount: problemPersonnel.length,
          title,
          message
        })

        return {
          valid: false,
          type: 'warning',
          title: title,
          message: message
        }
      }

      console.log('✅ [taskTimeStatus] 时间检查通过')
      return { valid: true }
    }
  },

  watch: {
    visible: {
      async handler(newVal) {
        // console.log('=== ✅ visible 监听器被调用 ===', newVal, 'taskInfo:', !!this.taskInfo)
        if (newVal && this.taskInfo) {
          // console.log('初始化 Hooks...')
          this.initializeHooks()
          
          // 等待一个微任务确保初始化完成
          await this.$nextTick()
          
          // console.log('开始加载数据，dataManagement:', !!this.dataManagement)
          await this.loadAllData()
          
          this.loadTaskEquipmentList()

          // 🔧 重置内部过滤列表，等待PersonnelTable组件触发过滤
          this.internalFilteredPersonnelList = []
        } else {
          // console.log('visible 变化但条件不满足:', { newVal, taskInfo: !!this.taskInfo })
        }
      },
      immediate: true
    },

    taskInfo: {
      handler(newTaskInfo) {
        // console.log('=== ✅ taskInfo 监听器被调用 ===', !!newTaskInfo, 'visible:', this.visible)
        if (newTaskInfo && this.visible) {
          // console.log('taskInfo 变化触发 loadAllData')
          this.loadAllData()
        }
      },
      deep: true  // 深度监听，确保标准工时等属性变化也能触发
    },

    // 🔧 新增：监听dataManagement的taskInfo变化，确保标准工时及时更新
    'dataManagement.taskInfo': {
      handler(newVal, oldVal) {
        if (newVal && newVal.standardManualTime !== undefined) {
          debugLog('[WorkHourDispatchDialog] dataManagement.taskInfo更新，触发组件更新:', {
            manual: newVal.standardManualTime,
            machine: newVal.standardMachineTime
          })
          // 强制触发计算属性重新计算
          this.$forceUpdate()
        }
      },
      deep: true
    },

    // 🔧 增强：监听选中人员列表变化，触发统计更新 + 状态恢复机制
    selectedPersonnelList: {
      handler(newList, oldList) {
        debugLog(`[WorkHourDispatchDialog] selectedPersonnelList 变化:`, {
          oldCount: oldList ? oldList.length : 0,
          newCount: newList ? newList.length : 0,
          isTimeInteracting: this.isTimeInteracting,
          lastValidCount: this.lastValidSelection.length
        })

        // 🔧 强制更新taskTimeStatus计算属性
        this.$nextTick(() => {
          this.$forceUpdate()
        })

        // 🔧 状态恢复：检测异常状态丢失并自动恢复
        if (oldList && oldList.length > 0 &&
            (!newList || newList.length === 0) &&
            this.lastValidSelection.length > 0) {

          // console.warn('⚠️ [状态恢复] 检测到选择状态异常丢失:', {
          //   oldCount: oldList.length,
          //   newCount: newList ? newList.length : 0,
          //   lastValidCount: this.lastValidSelection.length,
          //   isTimeInteracting: this.isTimeInteracting,
          //   isQuantityInteracting: this.isQuantityInteracting
          // })

          // 延迟恢复检查，确保不是正常的用户操作
          this.$nextTick(() => {
            if (this.selectedPersonnelList.length === 0 && this.lastValidSelection.length > 0) {
              // console.warn('🔄 [状态恢复] 自动恢复选择状态到最后有效状态')
              this.selectedPersonnelList = [...this.lastValidSelection]

              // 🔧 同步到表格选择状态
              if (this.$refs.personnelTable && this.$refs.personnelTable.syncSelection) {
                this.$refs.personnelTable.syncSelection(this.lastValidSelection)
              }

              return  // 跳过后续逻辑，避免递归
            }
          })
        }

        // 强制触发计算属性重新计算
        this.$nextTick(() => {
          debugLog(`[WorkHourDispatchDialog] 强制更新统计数据`)
          // 触发计算属性重新计算
          this.$forceUpdate()
        })
      },
      immediate: false
    }
  },

  methods: {
    /**
     * 清除派工错误提示
     */
    clearDispatchError() {
      this.showDispatchError = false
      this.dispatchError = null
      this.dispatchErrorTitle = null
    },

    /**
     * 🔧 新增：强制同步最新数据
     * 确保验证时使用的是最新的时间和数量数据
     */
    async forceSyncLatestData() {
      console.log('🔄 [强制同步] 开始强制同步最新数据...')

      // 验证子组件引用是否可用
      if (!this.$refs.personnelTable) {
        console.warn('🔄 [强制同步] 警告：personnelTable引用不可用，跳过同步')
        return
      }

      // 获取最新的时间映射和数量映射
      const timeMap = this.$refs.personnelTable?.getTimeMap?.() || {}
      const quantityMap = this.$refs.personnelTable?.getQuantityMap?.() || {}

      console.log('🔄 [强制同步] 获取到的timeMap:', timeMap)
      console.log('🔄 [强制同步] 获取到的quantityMap:', quantityMap)
      console.log('🔄 [强制同步] 当前selectedPersonnelList长度:', this.selectedPersonnelList?.length || 0)

      if (!this.selectedPersonnelList || this.selectedPersonnelList.length === 0) {
        console.log('🔄 [强制同步] 无选中人员，跳过同步')
        return
      }

      let syncedCount = 0
      let timeChangedPersonnel = []

      // 强制更新每个选中人员的数据
      this.selectedPersonnelList.forEach((person, index) => {
        const personnelId = person.personnelId || person.userId
        const personName = person.personnelName || person.userName

        console.log(`🔄 [强制同步] 处理人员 ${personName} (ID: ${personnelId})...`)

        if (personnelId) {
          let hasTimeChange = false

          // 强制同步时间数据
          if (timeMap[personnelId]) {
            const timeData = timeMap[personnelId]
            const oldStartTime = person.planStartTime
            const oldEndTime = person.planEndTime

            // 🔧 修复：智能同步时间数据，不覆盖有效的默认值
            console.log(`🔄 [强制同步] ${personName} timeData详情:`, {
              timeData: timeData,
              planStartTime: timeData.planStartTime,
              planStartTimeType: typeof timeData.planStartTime,
              planEndTime: timeData.planEndTime,
              planEndTimeType: typeof timeData.planEndTime,
              当前person开始时间: oldStartTime,
              当前person结束时间: oldEndTime
            });

            // 只有当timeMap中的时间不为空字符串时才同步
            if (timeData.planStartTime !== undefined && timeData.planStartTime !== '') {
              this.$set(person, 'planStartTime', timeData.planStartTime)
              if (oldStartTime !== timeData.planStartTime) hasTimeChange = true
              console.log(`🔄 [强制同步] ${personName} 开始时间已同步: ${oldStartTime} -> ${timeData.planStartTime}`)
            } else {
              console.log(`🔄 [强制同步] ${personName} 开始时间跳过同步 (timeMap值为空或空字符串)`)
            }

            if (timeData.planEndTime !== undefined && timeData.planEndTime !== '') {
              this.$set(person, 'planEndTime', timeData.planEndTime)
              if (oldEndTime !== timeData.planEndTime) hasTimeChange = true
              console.log(`🔄 [强制同步] ${personName} 结束时间已同步: ${oldEndTime} -> ${timeData.planEndTime}`)
            } else {
              console.log(`🔄 [强制同步] ${personName} 结束时间跳过同步 (timeMap值为空或空字符串)`)
            }

            console.log(`🔄 [强制同步] ${personName} 时间同步:`, {
              开始时间: `${oldStartTime} -> ${person.planStartTime}`,
              结束时间: `${oldEndTime} -> ${person.planEndTime}`,
              是否有时间变化: hasTimeChange
            })

            if (hasTimeChange) {
              syncedCount++
              timeChangedPersonnel.push({
                name: personName,
                oldStartTime,
                newStartTime: person.planStartTime,
                oldEndTime,
                newEndTime: person.planEndTime
              })
            }
          } else {
            console.log(`🔄 [强制同步] ${personName} 在timeMap中未找到对应数据`)
          }

          // 强制同步数量数据
          if (quantityMap[personnelId] !== undefined) {
            const oldQuantity = person.dispatchQuantity
            this.$set(person, 'dispatchQuantity', quantityMap[personnelId])
            this.$set(person, 'allocatedQuantity', quantityMap[personnelId])

            console.log(`🔄 [强制同步] ${personName} 数量同步: ${oldQuantity} -> ${person.dispatchQuantity}`)
          }
        } else {
          console.warn(`🔄 [强制同步] ${personName} 缺少personnelId/userId`)
        }
      })

      console.log(`🔄 [强制同步] 同步完成，共更新 ${syncedCount} 个人员的时间数据`)
      if (timeChangedPersonnel.length > 0) {
        console.log('🔄 [强制同步] 时间变化详情:', timeChangedPersonnel)
      }

      // 等待Vue响应式更新完成
      await this.$nextTick()

      // 验证同步后的数据状态
      const finalData = this.selectedPersonnelList.map(p => ({
        name: p.personnelName || p.userName,
        id: p.personnelId || p.userId,
        planStartTime: p.planStartTime,
        planEndTime: p.planEndTime,
        dispatchQuantity: p.dispatchQuantity
      }))

      console.log('🔄 [强制同步] 最终的selectedPersonnelList数据:', finalData)

      // 返回同步结果
      return {
        syncedCount,
        timeChangedPersonnel,
        finalData
      }
    },


    /**
     * 清除冲突详情提示
     */
    clearConflictAlert() {
      this.showConflictAlert = false
      this.conflictAlert = null
      this.conflictAlertTitle = null
    },

    /**
     * 验证派工时间是否满足条件
     * @returns {Object} 验证结果 {valid: boolean, message?: string}
     */
    validateDispatchTime() {
      // 检查是否有选中的人员
      if (!this.selectedPersonnelList || this.selectedPersonnelList.length === 0) {
        return {
          valid: false,
          title: "未选择人员",
          message: "请先选择要派工的人员"
        }
      }

      const now = new Date()
      const problemPersonnel = []
      const unsetTimePersonnel = []

      // 检查每个选中人员的派工时间
      console.log('🔍 [验证开始] 检查selectedPersonnelList中的时间字段:')
      for (const person of this.selectedPersonnelList) {
        const personName = person.personnelName || person.userName || '未知人员'

        console.log(`🔍 [验证] 人员 ${personName}:`, {
          planStartTime: person.planStartTime,
          planEndTime: person.planEndTime,
          hasStartTime: !!person.planStartTime,
          hasEndTime: !!person.planEndTime,
          startTimeType: typeof person.planStartTime,
          endTimeType: typeof person.planEndTime
        })

        if (!person.planStartTime || person.planStartTime === '') {
          console.error(`❌ [验证失败] 人员 ${personName} 的planStartTime为空或空字符串:`, person.planStartTime)
          unsetTimePersonnel.push(personName)
          continue
        }

        const dispatchStartTime = new Date(person.planStartTime)

        // 🔧 修改：允许2小时内的回溯派工
        const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000) // 当前时间减去2小时

        console.log(`🔍 [时间验证] 人员 ${personName} 时间检查:`, {
          当前时间: this.formatDateTime(now),
          派工开始时间: this.formatDateTime(dispatchStartTime),
          两小时前时间: this.formatDateTime(twoHoursAgo),
          是否早于两小时前: dispatchStartTime < twoHoursAgo,
          是否在允许范围内: dispatchStartTime >= twoHoursAgo
        })

        // 只有当派工时间早于2小时前才算违规
        if (dispatchStartTime < twoHoursAgo) {
          const hoursEarly = Math.ceil((now.getTime() - dispatchStartTime.getTime()) / (1000 * 60 * 60))
          problemPersonnel.push({
            name: personName,
            dispatchTime: this.formatDateTime(dispatchStartTime),
            hoursEarly: hoursEarly
          })
        }
      }

      // 🔧 关键修复：必须所有人员都校验通过才能派工

      // 优先处理未设置时间的人员 - 这会阻止派工提交
      if (unsetTimePersonnel.length > 0) {
        return {
          valid: false,
          title: "派工时间未设置",
          message: `以下人员的派工开始时间未设置，无法提交派工：\n\n${unsetTimePersonnel.map((name, index) => `${index + 1}. ${name}`).join('\n')}\n\n必须为所有人员设置派工时间后才能提交`
        }
      }

      // 🔧 修改：处理时间超出允许范围的人员（早于2小时前）
      if (problemPersonnel.length > 0) {
        const title = problemPersonnel.length === 1
          ? `派工时间超出允许范围，无法提交`
          : `${problemPersonnel.length}个人员的派工时间超出允许范围，无法提交`

        const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000)
        let message = `当前时间：${this.formatDateTime(now)}\n`
        message += `允许范围：${this.formatDateTime(twoHoursAgo)} 至 将来任意时间\n\n`
        message += `以下人员的派工时间超出允许范围，必须全部调整后才能提交：\n\n`

        problemPersonnel.forEach((person, index) => {
          message += `${index + 1}. ${person.name}：${person.dispatchTime} (早于当前时间 ${person.hoursEarly} 小时)\n`
        })

        message += `\n❌ 派工规则：派工时间不能早于当前时间2小时以上\n`
        message += `✅ 解决方法：请将以上 ${problemPersonnel.length} 个人员的派工时间调整为 ${this.formatDateTime(twoHoursAgo)} 或更晚的时间后再提交\n`
        message += `💡 提示：您可以设置当前时间前2小时内的任意时间进行回溯派工`

        return {
          valid: false,
          title: title,
          message: message
        }
      }

      // 🔧 所有人员都校验通过，允许提交派工
      return { valid: true }
    },

    /**
     * 手动触发时间验证更新
     * 当人员的派工时间发生变化时调用此方法
     */
    refreshTimeValidation() {
      console.log('🔄 [refreshTimeValidation] 强制更新时间验证状态')

      // 🔧 多重更新机制确保响应式更新
      this.$nextTick(() => {
        // 1. 强制重新计算计算属性
        this.$forceUpdate()

        // 2. 触发选中列表的深度更新
        const tempList = [...this.selectedPersonnelList]
        this.selectedPersonnelList = []
        this.$nextTick(() => {
          this.selectedPersonnelList = tempList
        })
      })
    },

    /**
     * 显示冲突详情提示 - 参考派工错误提示模式
     */
    displayConflictAlert(personnel, conflictData) {
      const personnelName = personnel.personnelName || personnel.nickName || '人员'
      
      // 构建冲突详情标题
      let conflictTitle = `${personnelName} 存在时间冲突`
      if (conflictData.conflictCount > 1) {
        conflictTitle = `${personnelName} 存在${conflictData.conflictCount}个时间冲突`
      }
      
      // 构建详细的冲突信息
      let conflictDetail = `检测时间：${new Date().toLocaleString()}\n\n`
      
      if (conflictData.checkSummary) {
        const summary = conflictData.checkSummary
        conflictDetail += `派工时间段：${summary.timeRange}\n`
        conflictDetail += `派工时长：${summary.duration}\n`
        conflictDetail += `设备：${summary.machineryName || '无'}\n\n`
      }
      
      if (conflictData.conflicts && conflictData.conflicts.length > 0) {
        conflictDetail += `冲突详情：\n`
        conflictData.conflicts.forEach((conflict, index) => {
          conflictDetail += `${index + 1}. 与任务"${conflict.taskName}"冲突\n`
          conflictDetail += `   已有派工时间：${conflict.planStartTime} ~ ${conflict.planEndTime}\n`
          if (conflict.overlapDetails) {
            conflictDetail += `   冲突时间段：${conflict.overlapDetails.overlapStart} ~ ${conflict.overlapDetails.overlapEnd}\n`
            conflictDetail += `   重叠时长：${conflict.overlapDetails.overlapDuration}\n`
            conflictDetail += `   冲突类型：${conflict.overlapDetails.description}\n`
          }
          conflictDetail += `\n`
        })
      }
      
      if (conflictData.suggestions && conflictData.suggestions.length > 0) {
        conflictDetail += `解决建议：\n`
        conflictData.suggestions.forEach((suggestion, index) => {
          conflictDetail += `${index + 1}. ${suggestion}\n`
        })
      }
      
      // 设置冲突提示信息
      this.conflictAlertTitle = conflictTitle
      this.conflictAlert = conflictDetail.trim()
      this.showConflictAlert = true
      
      // 自动滚动到冲突提示区域
      this.$nextTick(() => {
        const conflictElement = document.querySelector('.conflict-alert-state')
        if (conflictElement) {
          conflictElement.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }
      })
    },

    /**
     * 显示派工错误提示 - 🔧 增强版：支持详细错误信息显示
     */
    showDispatchErrorMessage(errorMessage, errorResult = null) {
      console.log('🔍 [showDispatchErrorMessage] 方法被调用')
      console.log('🔍 [showDispatchErrorMessage] 接收到的errorMessage:', errorMessage)
      console.log('🔍 [showDispatchErrorMessage] 接收到的errorResult:', errorResult)

      // 🔧 提取具体的错误标题和详细信息
      let errorTitle = '派工提交失败'
      let detailedError = errorMessage || '未知错误'
      
      if (errorResult) {
        // 🔧 优先使用后端返回的具体错误消息作为标题
        if (errorResult.error && errorResult.error.responseData && errorResult.error.responseData.msg) {
          errorTitle = errorResult.error.responseData.msg
        } else if (errorResult.message && errorResult.message !== '派工提交失败' && errorResult.message !== '派工创建失败') {
          errorTitle = errorResult.message
        } else if (errorMessage && errorMessage !== '派工提交失败' && errorMessage !== '派工创建失败') {
          errorTitle = errorMessage
        }
        
        // 构建详细信息
        const details = []
        
        // 添加错误代码
        if (errorResult.code) {
          details.push(`错误代码: ${errorResult.code}`)
        }
        
        // 添加时间戳
        if (errorResult.timestamp) {
          const time = new Date(errorResult.timestamp).toLocaleString()
          details.push(`发生时间: ${time}`)
        }
        
        // 提取更详细的错误信息
        if (errorResult.data) {
          if (errorResult.data.message) {
            details.push(`详细信息: ${errorResult.data.message}`)
          }
          if (errorResult.data.details) {
            details.push(`错误详情: ${errorResult.data.details}`)
          }
          if (errorResult.data.cause) {
            details.push(`错误原因: ${errorResult.data.cause}`)
          }
        }
        
        // 🔧 处理Axios响应错误中的详细信息
        if (errorResult.responseData) {
          const responseData = errorResult.responseData

          // 提取500错误中的详细结果信息
          if (responseData.data && responseData.data.results) {
            const results = responseData.data.results
            results.forEach((result, index) => {
              console.log(`🔍 [错误显示] 分析result${index + 1}:`, result)
              // 🔧 修复：使用正确的字段判断条件
              if (result.success === false && result.message) {
                const cleanMessage = result.message
                  .replace(/Thu Sep \d+ /g, '')
                  .replace(/Fri Sep \d+ /g, '')
                  .replace(/CST \d+/g, '')
                  .replace(/~/g, ' 至 ')
                details.push(`人员${result.personnelId || index + 1}: ${cleanMessage}`)
                console.log(`✅ [错误显示] 添加错误详情: 人员${result.personnelId || index + 1}`)
              } else if (result.status === 'failed' && result.message) {
                details.push(`人员${index + 1}: ${result.message}`)
              } else if (result.error) {
                details.push(`人员${index + 1}: ${result.error}`)
              }
            })
            console.log(`🔍 [错误显示] 最终提取的details数量: ${details.length}`)
          }

          // 提取其他详细信息
          if (responseData.data && typeof responseData.data === 'string') {
            details.push(`系统提示: ${responseData.data}`)
          }
        }

        // 如果有error对象中的详细信息
        if (errorResult.error && errorResult.error.responseData) {
          const responseData = errorResult.error.responseData
          if (responseData.data && typeof responseData.data === 'string') {
            details.push(`系统提示: ${responseData.data}`)
          }
        }

        // 🔧 如果有详细信息，组合显示；否则只显示主要错误信息
        if (details.length > 0) {
          detailedError = details.join('\n')
        } else {
          // 如果没有额外的详细信息，就显示主要错误信息
          detailedError = errorTitle
        }
        
        // 输出详细错误信息到控制台，便于开发调试
        // console.group('🚨 派工提交详细错误信息')
        // console.log('错误标题:', errorTitle)
        // console.log('基础错误消息:', errorMessage)
        // console.log('完整错误结果:', errorResult)
        // console.log('格式化错误信息:', detailedError)
        // console.groupEnd()
      }
      
      // 🔧 存储错误标题和详细信息
      this.dispatchErrorTitle = errorTitle
      this.dispatchError = detailedError
      this.showDispatchError = true
      
      // 自动滚动到错误提示区域
      this.$nextTick(() => {
        const errorElement = document.querySelector('.dispatch-error-state')
        if (errorElement) {
          errorElement.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }
      })
    },

    /**
     * 处理Tab切换
     */
    handleTabChange(tab) {
      // 调试日志已移除

      // 🔧 关键修复：切换到批量设置时，同步PersonnelTable的选择状态
      if (tab.name === 'batch' && this.$refs.batchSettingPanel) {
        this.$nextTick(() => {
          // 优先同步当前PersonnelTable中的选择状态
          if (this.selectedPersonnelList && this.selectedPersonnelList.length > 0) {
            // 🔧 关键修复：只同步在当前筛选范围内的选中人员
            // 获取当前筛选后的人员ID列表
            const currentFilteredIds = this.filteredPersonnelList.map(p => p.userId || p.personnelId)

            // 过滤出既被选中又在当前筛选范围内的人员
            const validSelectedPersonnel = this.selectedPersonnelList.filter(p => {
              const personId = p.userId || p.personnelId
              return currentFilteredIds.includes(personId)
            })

            // 将有效的选中人员同步到BatchSettingPanel
            const selectedIds = validSelectedPersonnel.map(p => p.userId || p.personnelId)
            this.$refs.batchSettingPanel.selectedPersonnelIds = selectedIds

            debugLog('🔄 [Tab切换] 同步选择状态到批量设置面板:', {
              originalSelectedCount: this.selectedPersonnelList.length,
              filteredSelectedCount: selectedIds.length,
              currentFilterCount: this.filteredPersonnelList.length,
              selectedIds
            })

            // 如果过滤后没有选中的人员，给出提示
            if (this.selectedPersonnelList.length > 0 && selectedIds.length === 0) {
              this.$message.warning('当前筛选条件下没有已选中的人员')
            } else if (selectedIds.length < this.selectedPersonnelList.length) {
              this.$message.info(`已过滤，当前筛选条件下有 ${selectedIds.length} 人被选中`)
            }
          } else {
            // 如果没有选择，则选中已派工的人员
            const dispatchedPersonnel = this.filteredPersonnelList.filter(p =>
              p.planStartTime && p.planEndTime && p.dispatchQuantity > 0
            )

            if (dispatchedPersonnel.length > 0) {
              this.$refs.batchSettingPanel.setSelectedPersonnel(dispatchedPersonnel)
            }
          }
        })
      }

      // 🔧 关键修复：切换回单个派工时，同步BatchSettingPanel的选择状态回PersonnelTable
      if (tab.name === 'single' && this.$refs.batchSettingPanel && this.$refs.personnelTable) {
        const batchSelectedIds = this.$refs.batchSettingPanel.selectedPersonnelIds
        if (batchSelectedIds && batchSelectedIds.length > 0) {
          // 找到对应的人员对象
          const selectedPersonnel = this.filteredPersonnelList.filter(p =>
            batchSelectedIds.includes(p.userId || p.personnelId)
          )

          // 同步到PersonnelTable
          this.$nextTick(() => {
            if (this.$refs.personnelTable && this.$refs.personnelTable.updateSelection) {
              this.$refs.personnelTable.updateSelection(selectedPersonnel)
              debugLog('🔄 [Tab切换] 同步选择状态回PersonnelTable:', {
                selectedCount: selectedPersonnel.length
              })
            }
          })
        }
      }
    },


    /**
     * 处理批量应用设置 - 复用单个派工逻辑
     */
    async handleBatchApply(batchData) {
      // 调试日志已移除

      // 🔧 修复：移除自动选中逻辑，完全遵循用户的筛选和选择
      // this.autoSelectScheduledPersonnel() // 注释掉，不要自动选中

      // 🔒 关键修复：在处理前保存BatchSettingPanel的状态
      const batchPanel = this.$refs.batchSettingPanel
      const savedBatchSettings = batchPanel ? JSON.parse(JSON.stringify(batchPanel.batchSettings)) : null

      // 🔧 修复：直接使用传入的选中人员，不再额外添加有排班的人员
      // 这样就完全遵循筛选条件的限制
      const allSelectedPersonnel = batchData.selectedPersonnel

      const { settings } = batchData

      // 记录成功和失败的数量
      let successCount = 0
      let failedCount = 0

      // 🔧 关键修复：改为异步串行处理，确保设备变更完成后再更新派工数据
      for (const person of allSelectedPersonnel) {
        try {
          // 找到人员在完整列表中的实际对象
          const targetPerson = this.filteredPersonnelList.find(p => p.userId === person.userId)

          if (!targetPerson) {
            debugWarn(`[批量设置] 未找到人员: ${person.userId}`)
            failedCount++
            continue
          }

          // 1. 🔧 关键修复：不要直接修改响应式对象
          // 创建一个临时对象来存储更新
          const updatedData = {
            planStartTime: settings.planStartTime,
            planEndTime: settings.planEndTime,
            dispatchQuantity: settings.dispatchQuantity
          }

          // 2. 处理设备变更（如果指定）
          if (settings.equipmentId && this.handleEquipmentChange) {
            debugLog(`[批量设置] 开始为人员${targetPerson.personnelName}设置设备${settings.equipmentId}`)
            // 创建一个包含更新数据的临时对象
            const personnelWithUpdates = { ...targetPerson, ...updatedData }
            await this.handleEquipmentChange({
              personnel: personnelWithUpdates,
              machineryId: settings.equipmentId,
              taskInfo: this.taskInfo
            })
            debugLog(`[批量设置] 人员${targetPerson.personnelName}设备变更完成`)

            // 小延迟确保设备变更的标准工时计算完全完成
            await new Promise(resolve => setTimeout(resolve, 100))
          }

          // 3. 更新派工映射数据
          if (this.$refs.personnelTable && this.$refs.personnelTable.updatePersonnelDispatchData) {
            // 传递包含更新数据的临时对象，不修改原始对象
            const personnelForUpdate = { ...targetPerson, ...updatedData }
            this.$refs.personnelTable.updatePersonnelDispatchData(targetPerson.personnelId, personnelForUpdate)
            debugLog(`[批量设置] 人员${targetPerson.personnelName}派工数据更新完成`)
          }

          // 🔧 关键修复：批量设置后同步数量和时间到PersonnelTableView的映射表
          if (this.$refs.personnelTable) {
            const tableView = this.$refs.personnelTable.$refs.personnelTableView
            if (tableView) {
              const personnelId = targetPerson.personnelId || targetPerson.userId
              if (personnelId) {
                // 同步数量到quantityMap
                if (settings.dispatchQuantity > 0 && tableView.quantityMap) {
                  this.$set(tableView.quantityMap, personnelId, settings.dispatchQuantity)
                  // console.log(`[批量设置] 同步数量到quantityMap - 人员ID: ${personnelId}, 姓名: ${targetPerson.personnelName || targetPerson.userName}, 数量: ${settings.dispatchQuantity}`)
                }

                // 🔧 关键修复：同步时间到timeMap
                if (tableView.timeMap) {
                  // 确保timeMap中有该人员的条目
                  if (!tableView.timeMap[personnelId]) {
                    this.$set(tableView.timeMap, personnelId, {
                      planStartTime: '',
                      planEndTime: ''
                    })
                  }

                  // 更新时间值
                  if (settings.planStartTime) {
                    this.$set(tableView.timeMap[personnelId], 'planStartTime', settings.planStartTime)
                    // console.log(`[批量设置] 同步开始时间到timeMap - 人员ID: ${personnelId}, 时间: ${settings.planStartTime}`)
                  }
                  if (settings.planEndTime) {
                    this.$set(tableView.timeMap[personnelId], 'planEndTime', settings.planEndTime)
                    // console.log(`[批量设置] 同步结束时间到timeMap - 人员ID: ${personnelId}, 时间: ${settings.planEndTime}`)
                  }
                }

                // 🔧 关键修复：同步更新dispatchInfo以更新显示控件
                // 提取时间部分（HH:mm:ss）
                const startTime = settings.planStartTime ? (settings.planStartTime.split(' ')[1] || settings.planStartTime) : ''
                const endTime = settings.planEndTime ? (settings.planEndTime.split(' ')[1] || settings.planEndTime) : ''

                // 创建新的dispatchInfo对象以触发Vue响应式更新
                const newDispatchInfo = {
                  startTime: startTime,
                  endTime: endTime,
                  quantity: targetPerson.dispatchInfo?.quantity || 0,
                  _updateKey: Date.now()
                }

                // 使用$set设置新对象
                this.$set(targetPerson, 'dispatchInfo', newDispatchInfo)

                // console.log(`[批量设置] 更新dispatchInfo - 人员: ${targetPerson.personnelName || targetPerson.userName}, 开始: ${startTime}, 结束: ${endTime}`)
              }
            }
          }

          // 4. 调用工时计算逻辑
          this.handleWorkHourChange(targetPerson.userId, {
            startTime: updatedData.planStartTime,
            endTime: updatedData.planEndTime,
            quantity: updatedData.dispatchQuantity
          })

          // 5. 🔧 关键修复：通过事件通知父组件更新数据，而不是直接修改
          // 这样可以避免触发表格的重新渲染
          this.$emit('personnel-batch-updated', {
            personnelId: targetPerson.personnelId || targetPerson.userId,
            updates: updatedData
          })

          // 6. 🔧 关键修复：不要使用$set更新列表数据，这会触发表格重新渲染
          // 数据已经通过直接属性赋值更新了，不需要再次触发响应式更新
          // this.$set(this.filteredPersonnelList,
          //   this.filteredPersonnelList.findIndex(p => p.userId === targetPerson.userId),
          //   targetPerson
          // )

          successCount++

        } catch (error) {
          debugError(`[批量设置] 处理人员 ${person.userId} 时出错:`, error)
          failedCount++
        }
      }

      // 🔧 关键修复：先保存选择状态
      const savedSelection = batchPanel ? [...batchPanel.selectedPersonnelIds] : []

      // 🔧 修复：保持在批量设置Tab，不强制切换，让用户看到设置保持状态
      // this.activeTab = 'single' // 移除强制切换逻辑

      // 🔒 关键修复：强制恢复BatchSettingPanel的设置状态
      this.$nextTick(() => {
        if (savedBatchSettings && batchPanel) {
          // 检查设置是否被意外清空
          const currentSettings = batchPanel.batchSettings
          if (!currentSettings.planStartTime || !currentSettings.planEndTime || currentSettings.dispatchQuantity === 0) {
            debugWarn('[WorkHourDispatchDialog] 检测到BatchSettingPanel设置被清空，正在恢复...')
            batchPanel.batchSettings = savedBatchSettings
            batchPanel.$forceUpdate()
          }
        }

        // 🎯 关键修复：由于批量设置在batch tab中操作，需要保持该tab的选择状态
        if (savedSelection && savedSelection.length > 0) {
          // 1. 保持BatchSettingPanel的选择状态不变
          if (batchPanel) {
            batchPanel.selectedPersonnelIds = savedSelection
            debugLog('🔄 [批量应用] 保持BatchSettingPanel选择状态:', savedSelection)
          }

          // 2. 如果切换回single tab，需要同步选择状态到PersonnelTable
          // 但由于我们当前在batch tab，所以只需要准备数据
          const selectedPersonnelObjects = this.filteredPersonnelList.filter(person =>
            savedSelection.includes(person.userId || person.personnelId)
          )

          // 3. 更新主对话框的选择状态（这是共享状态）
          this.selectedPersonnelList = selectedPersonnelObjects

          // 4. 延迟触发统计更新
          setTimeout(() => {
            if (this.$refs.personnelTable && this.$refs.personnelTable.triggerStatisticsUpdate) {
              this.$refs.personnelTable.triggerStatisticsUpdate()
              debugLog(`[批量设置] 延迟触发统计数据更新`)
            }
          }, 200)
        } else {
          // 如果没有选择状态需要恢复，直接触发统计更新
          if (this.$refs.personnelTable && this.$refs.personnelTable.triggerStatisticsUpdate) {
            this.$refs.personnelTable.triggerStatisticsUpdate()
            debugLog(`[批量设置] 触发统计数据更新`)
          }
        }
      })

      // 显示操作结果，包含自动选中有排班人员的提示
      const autoSelectedCount = allSelectedPersonnel.length - batchData.selectedPersonnel.length
      if (failedCount === 0) {
        if (autoSelectedCount > 0) {
          this.$message.success(`成功为 ${successCount} 名人员设置派工信息（含自动选中的 ${autoSelectedCount} 名有排班人员）`)
        } else {
          this.$message.success(`成功为 ${successCount} 名人员设置派工信息`)
        }
      } else {
        if (autoSelectedCount > 0) {
          this.$message.warning(`成功: ${successCount} 人，失败: ${failedCount} 人（含自动选中的 ${autoSelectedCount} 名有排班人员）`)
        } else {
          this.$message.warning(`成功: ${successCount} 人，失败: ${failedCount} 人`)
        }
      }
    },

    /**
     * 加载任务绑定的设备列表
     */
    async loadTaskEquipmentList() {
      if (!this.taskInfo || !this.taskInfo.taskId) {
        debugLog('[WorkHourDispatchDialog] 任务信息不完整，跳过设备列表加载')
        return
      }

      this.taskEquipmentLoading = true

      try {
        debugLog('[WorkHourDispatchDialog] 开始加载任务设备列表，taskId:', this.taskInfo.taskId)

        const response = await getProtaskMachineryList(this.taskInfo.taskId)

        if (response.code === 200 && response.rows) {
          this.taskEquipmentList = response.rows || []
          debugLog('[WorkHourDispatchDialog] ✅ 任务设备列表加载成功:', {
            任务ID: this.taskInfo.taskId,
            设备数量: this.taskEquipmentList.length,
            设备列表: this.taskEquipmentList.map(e => ({ id: e.machineryId, name: e.machineryName }))
          })
        } else {
          debugWarn('[WorkHourDispatchDialog] 任务设备列表加载失败:', response.msg)
          this.taskEquipmentList = []
        }
      } catch (error) {
        debugError('[WorkHourDispatchDialog] 加载任务设备列表异常:', error)
        this.taskEquipmentList = []
      } finally {
        this.taskEquipmentLoading = false
      }
    },

    /**
     * 初始化Hooks实例
     */
    initializeHooks() {
      // 初始化数据管理Hook
      this.dataManagement = useDataManagement()

      // 初始化人员选择Hook
      this.personnelSelection = usePersonnelSelection()

      // 🔧 修复：工时计算Hook不再需要传入taskInfo参数
      this.workHourCalculation = useWorkHourCalculation()

      // 初始化派工提交Hook
      this.dispatchSubmission = useDispatchSubmission()

      // 初始化缓存管理Hook
      this.cacheManagement = useCacheManagement()

      // 初始化缓存系统
      this.cacheManagement.initializeCache()

      // 调试日志已移除
    },

    /**
     * 加载所有数据
     */
    async loadAllData() {
      // console.log('=== ✅ loadAllData 方法被调用 ===')
      // console.log('loadAllData 调用堆栈:', new Error().stack)
      
      if (this.dataManagement && this.taskInfo) {
        await this.dataManagement.loadAllData(this.taskInfo)

        // 🆕 触发已排工时数据库查询
        await this.queryDispatchedHoursFromDatabase()

        // 🔧 Vue 2响应式修复：强制更新组件以确保计算属性重新计算
        this.$forceUpdate()

        // 通知子组件数据已更新
        this.$nextTick(() => {
          debugLog('[WorkHourDispatchDialog] 数据加载完成，强制更新组件', {
            taskInfo: this.taskInfo,
            standardTime: this.taskStandardTimeInfo
          })
        })
      }
    },

    /**
     * 查询数据库中的已排工时
     */
    async queryDispatchedHoursFromDatabase() {
      // console.log('=== queryDispatchedHoursFromDatabase 方法被调用 ===')
      // console.log('当前时间:', new Date().toISOString())
      // console.log('组件状态:', {
      //   visible: this.visible,
      //   taskInfo: this.taskInfo,
      //   personnelTableRef: !!this.$refs.personnelTable
      // })
      
      try {
        const personnelTable = this.$refs.personnelTable
        if (!personnelTable || !personnelTable.personnelList || personnelTable.personnelList.length === 0) {
          // console.log('[已排工时查询] PersonnelTable引用不存在或人员列表为空，跳过查询')
          return
        }

        const personnelIds = personnelTable.personnelList.map(p => p.personnelId || p.userId).filter(Boolean)

        if (personnelIds.length === 0) {
          // console.log('[已排工时查询] 无有效人员ID，跳过查询')
          return
        }

        // console.log('[已排工时查询] 开始查询已排工时，人员数量:', personnelIds.length)

        // console.log('PersonnelTable组件检查:', {
        //   personnelTable: !!personnelTable,
        //   reactiveStatistics: !!personnelTable.reactiveStatistics,
        //   queryDispatchedHoursFromDB: !!personnelTable.reactiveStatistics?.queryDispatchedHoursFromDB
        // })
        
        if (personnelTable.reactiveStatistics && personnelTable.reactiveStatistics.queryDispatchedHoursFromDB) {
          const queryOptions = {
            date: new Date().toLocaleDateString('en-CA'),
            excludeTaskId: this.taskInfo?.taskId
          }
          
          // console.log('即将调用 queryDispatchedHoursFromDB，参数:', {
          //   personnelIds,
          //   queryOptions
          // })

          await personnelTable.reactiveStatistics.queryDispatchedHoursFromDB(personnelIds, queryOptions)
          
          // console.log('queryDispatchedHoursFromDB 调用完成')

          // console.log('[已排工时查询] 数据库查询完成，开始更新人员对象数据')

          if (personnelTable.reactiveStatistics) {
            // ✅ 修复：正确映射API数据，但保护dispatchQuantity等数量字段不被覆盖
            const realApiData = personnelTable.reactiveStatistics.dbDispatchedHours || {}
            
            // console.log('获取真实API数据映射，保护数量字段:', realApiData)
            
            if (this.personnelList && this.personnelList.length > 0) {
              this.personnelList.forEach(personnel => {
                const personnelId = personnel.personnelId || personnel.userId
                if (personnelId && realApiData[personnelId]) {
                  const apiData = realApiData[personnelId]
                  
                  // 🔥 关键：保存当前数量字段，防止被覆盖
                  const currentDispatchQuantity = personnel.dispatchQuantity
                  const currentAllocatedQuantity = personnel.allocatedQuantity
                  
                  // 正常映射排工时间相关字段
                  this.$set(personnel, 'dispatchedHours', apiData.dispatchedHours)
                  if (apiData.totalWorkHours) this.$set(personnel, 'totalWorkHours', apiData.totalWorkHours)
                  if (apiData.todayHours) this.$set(personnel, 'todayHours', apiData.todayHours)
                  if (apiData.nextDayHours) this.$set(personnel, 'nextDayHours', apiData.nextDayHours)
                  if (apiData.hasCrossDayWork !== undefined) this.$set(personnel, 'hasCrossDayWork', apiData.hasCrossDayWork)
                  if (apiData.dispatchDetails) this.$set(personnel, 'dispatchDetails', apiData.dispatchDetails)
                  
                  // 映射tooltip字段
                  if (apiData.crossDayWorkHours) {
                    this.$set(personnel, 'crossDayWorkHours', apiData.crossDayWorkHours)
                  }
                  if (apiData.fullDateTimeRange) {
                    this.$set(personnel, 'fullDateTimeRange', apiData.fullDateTimeRange)
                  }
                  
                  // 🔥 关键：恢复数量字段，确保不被API数据覆盖
                  if (currentDispatchQuantity !== undefined) {
                    this.$set(personnel, 'dispatchQuantity', currentDispatchQuantity)
                  }
                  if (currentAllocatedQuantity !== undefined) {
                    this.$set(personnel, 'allocatedQuantity', currentAllocatedQuantity)
                  }
                  
                  // console.log(`更新人员${personnel.personnelName}的数据:`, {
                  //   排工时间: apiData.dispatchedHours,
                  //   保护的数量: personnel.dispatchQuantity,
                  //   tooltip字段: apiData.fullDateTimeRange
                  // })
                }
              })
            }

            if (this.filteredPersonnelList && this.filteredPersonnelList.length > 0) {
              this.filteredPersonnelList.forEach(personnel => {
                const personnelId = personnel.personnelId || personnel.userId
                if (personnelId && realApiData[personnelId]) {
                  const apiData = realApiData[personnelId]
                  
                  // 🔥 关键：保存当前数量字段，防止被覆盖
                  const currentDispatchQuantity = personnel.dispatchQuantity
                  const currentAllocatedQuantity = personnel.allocatedQuantity
                  
                  // console.log(`[filteredPersonnelList数据映射保护] 人员${personnel.personnelName}当前数量:`, {
                  //   dispatchQuantity: currentDispatchQuantity,
                  //   allocatedQuantity: currentAllocatedQuantity,
                  //   apiData: apiData
                  // })
                  
                  // 正常映射排工时间相关字段
                  this.$set(personnel, 'dispatchedHours', apiData.dispatchedHours)
                  if (apiData.totalWorkHours) this.$set(personnel, 'totalWorkHours', apiData.totalWorkHours)
                  if (apiData.todayHours) this.$set(personnel, 'todayHours', apiData.todayHours)
                  if (apiData.nextDayHours) this.$set(personnel, 'nextDayHours', apiData.nextDayHours)
                  if (apiData.hasCrossDayWork !== undefined) this.$set(personnel, 'hasCrossDayWork', apiData.hasCrossDayWork)
                  if (apiData.dispatchDetails) this.$set(personnel, 'dispatchDetails', apiData.dispatchDetails)
                  
                  // 映射tooltip字段
                  if (apiData.crossDayWorkHours) {
                    this.$set(personnel, 'crossDayWorkHours', apiData.crossDayWorkHours)
                  }
                  if (apiData.fullDateTimeRange) {
                    this.$set(personnel, 'fullDateTimeRange', apiData.fullDateTimeRange)
                  }
                  
                  // 🔥 关键：恢复数量字段，确保不被API数据覆盖
                  if (currentDispatchQuantity !== undefined) {
                    this.$set(personnel, 'dispatchQuantity', currentDispatchQuantity)
                  }
                  if (currentAllocatedQuantity !== undefined) {
                    this.$set(personnel, 'allocatedQuantity', currentAllocatedQuantity)
                  }
                }
              })
            }
            
            // console.log('已完成人员对象数据更新')
          } else {
            // console.warn('未找到有效的API数据源')
          }

          if (personnelTable.triggerStatisticsUpdate) {
            personnelTable.triggerStatisticsUpdate('dispatched hours from database loaded')
          }
        } else {
          // console.warn('[已排工时查询] PersonnelTable组件缺少reactiveStatistics或queryDispatchedHoursFromDB方法')
        }

      } catch (error) {
        // console.error('[已排工时查询] 查询已排工时失败:', error)
      }
    },

    /**
     * 处理班组变更
     * @param {number} teamId 选中的班组ID
     */
    handleTeamChange(teamId) {
      if (this.dataManagement && this.dataManagement.state) {
        this.dataManagement.state.selectedTeam = teamId
      }
      if (this.personnelSelection && this.$refs.personnelTable && this.$refs.personnelTable.$refs.personnelTableView) {
        this.personnelSelection.clearSelection(this.$refs.personnelTable.$refs.personnelTableView.$refs.personnelTable)
      }
      // 调试日志已移除
    },

    /**
     * 🔧 新增：处理过滤列表变化
     * @param {Array} filteredList 过滤后的人员列表
     */
    handleFilteredListChange(filteredList) {
      // 更新内部过滤列表
      this.internalFilteredPersonnelList = filteredList || []

      // 初始化时如果没有数据，使用原始列表
      if (!filteredList || filteredList.length === 0) {
        this.internalFilteredPersonnelList = this.originalPersonnelList
      }
    },

    /**
     * 处理查看排班事件
     */
    handleViewSchedule(personnel) {
      this.$emit('show-schedule-detail', personnel)
    },

    /**
     * 处理查看人员详情事件
     */
    handleViewPersonnel(personnel) {
      // 也触发show-schedule-detail事件来显示排班详情
      this.$emit('show-schedule-detail', personnel)
    },

    /**
     * 处理显示排班详情事件 - 从PersonnelTableView传递过来
     */
    handleShowScheduleDetail(personnel) {
      // 转发事件给父组件
      this.$emit('show-schedule-detail', personnel)
    },

    /**
     * 处理人员选择变化 - 🔧 增强版：带状态保护机制
     * @param {Array} selection 选中的人员列表
     */
    handlePersonnelSelectionChange(selection) {
      // 🔧 状态保护：如果是在交互过程中意外触发的空选择，则忽略并恢复UI显示
      const isInteracting = this.isTimeInteracting || this.isQuantityInteracting
      if (isInteracting && (!selection || selection.length === 0) && this.lastValidSelection.length > 0) {
        // console.warn('🛡️ [状态保护] 检测到交互期间的意外状态清空，已忽略', {
        //   isTimeInteracting: this.isTimeInteracting,
        //   isQuantityInteracting: this.isQuantityInteracting,
        //   selectionLength: selection ? selection.length : 0,
        //   lastValidCount: this.lastValidSelection.length
        // })

        // 🔧 强化修复：多重恢复机制确保UI状态正确
        this.$nextTick(() => {
          const table = this.$refs.personnelTable
          if (table && table.$refs && table.$refs.personnelTableRef) {
            const elTable = table.$refs.personnelTableRef

            // console.log('🔄 [状态保护] 开始强制恢复表格选择状态...')

            // 方法1: 先清空再重新选择
            elTable.clearSelection()

            // 方法2: 逐个恢复选择状态
            this.$nextTick(() => {
              this.lastValidSelection.forEach(row => {
                // 通过personnelId匹配找到当前表格中的行
                const currentRow = table.displayPersonnelList.find(p => p.personnelId === row.personnelId)
                if (currentRow) {
                  elTable.toggleRowSelection(currentRow, true)
                  // console.log('✅ [状态保护] 恢复选择:', currentRow.personnelName || currentRow.realName)
                }
              })

              // 方法3: 验证恢复是否成功，如有必要再次尝试
              setTimeout(() => {
                const currentSelection = elTable.store.states.selection || []
                if (currentSelection.length !== this.lastValidSelection.length) {
                  // console.warn('⚠️ [状态保护] 首次恢复不完整，进行二次恢复...')
                  this.lastValidSelection.forEach(row => {
                    const currentRow = table.displayPersonnelList.find(p => p.personnelId === row.personnelId)
                    if (currentRow) {
                      elTable.toggleRowSelection(currentRow, true)
                    }
                  })
                }
              }, 50)
            })
          }
        })

        return
      }

      // 直接更新选中的人员列表，并同步设备信息
      if (selection && selection.length > 0) {
        // 🔧 修复：确保选中的人员包含完整的设备信息，同时过滤掉undefined的项
        this.selectedPersonnelList = selection.filter(person => person).map(person => {
          // 安全检查：确保person对象存在
          if (!person) {
            // console.warn('警告：检测到undefined的人员对象')
            return null
          }

          // 从personnelEquipmentMap获取当前设备选择
          const personnelId = person.personnelId || person.userId
          if (!personnelId) {
            // console.warn('警告：人员对象缺少ID', person)
            return { ...person }
          }

          // 获取personnelEquipmentMap，可能从PersonnelTable组件引用中获取
          const personnelEquipmentMap = this.$refs.personnelTable?.personnelEquipmentMap || {}
          const selectedEquipmentId = personnelEquipmentMap[personnelId]

          // 🔧 关键修复：为选中人员设置默认派工时间
          const now = new Date()

          // 🔧 使用更可靠的时间格式化方法，避免formatDateTime返回空字符串
          const getReliableTimeString = (date) => {
            if (!date || isNaN(date.getTime())) {
              date = new Date(); // 如果传入无效日期，使用当前时间
            }
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            const hours = String(date.getHours()).padStart(2, '0');
            const minutes = String(date.getMinutes()).padStart(2, '0');
            const seconds = String(date.getSeconds()).padStart(2, '0');
            return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
          };

          const formattedNow = getReliableTimeString(now)
          const formattedEndTime = getReliableTimeString(new Date(now.getTime() + 8 * 60 * 60 * 1000))

          console.log('🔧 [人员选择时间] 时间生成过程:', {
            now: now,
            formattedNow: formattedNow,
            formattedEndTime: formattedEndTime,
            taskStartTime: this.taskInfo?.planStartTime,
            taskEndTime: this.taskInfo?.planEndTime
          });

          // 🔧 确保默认时间不为空字符串
          const defaultStartTime = (this.taskInfo?.planStartTime && this.taskInfo.planStartTime !== '')
            ? this.taskInfo.planStartTime
            : formattedNow;
          const defaultEndTime = (this.taskInfo?.planEndTime && this.taskInfo.planEndTime !== '')
            ? this.taskInfo.planEndTime
            : formattedEndTime;

          console.log('🔧 [人员选择时间] 最终默认时间:', {
            defaultStartTime: defaultStartTime,
            defaultEndTime: defaultEndTime
          });

          console.log(`🔧 [人员选择] 处理人员 ${person.personnelName || person.userName}:`, {
            原始人员数据: person,
            原始planStartTime: person.planStartTime,
            原始planEndTime: person.planEndTime,
            defaultStartTime: defaultStartTime,
            defaultEndTime: defaultEndTime,
            将设置开始时间: (person.planStartTime && person.planStartTime !== '') ? person.planStartTime : defaultStartTime,
            将设置结束时间: (person.planEndTime && person.planEndTime !== '') ? person.planEndTime : defaultEndTime
          });

          let enhancedPerson = {
            ...person,
            // 🚨 重要：设置默认派工时间，防止"时间未设置"错误，特别处理空字符串
            planStartTime: (person.planStartTime && person.planStartTime !== '') ? person.planStartTime : defaultStartTime,
            planEndTime: (person.planEndTime && person.planEndTime !== '') ? person.planEndTime : defaultEndTime,
            dispatchQuantity: person.dispatchQuantity || person.allocatedQuantity || 1
          }

          console.log(`🔧 [人员选择] 生成的enhancedPerson:`, {
            人员名称: enhancedPerson.personnelName || enhancedPerson.userName,
            设置后planStartTime: enhancedPerson.planStartTime,
            设置后planEndTime: enhancedPerson.planEndTime,
            完整enhancedPerson: enhancedPerson
          });

          // 如果有选择的设备，获取完整设备信息
          if (selectedEquipmentId && this.equipmentList) {
            const equipment = this.equipmentList.find(eq => eq.machineryId === selectedEquipmentId)
            if (equipment) {
              // 返回包含完整设备信息的人员对象
              enhancedPerson = {
                ...enhancedPerson,
                machineryId: equipment.machineryId,
                machineryName: equipment.machineryName,
                machineryCode: equipment.machineryCode,
                equipmentId: equipment.machineryId  // 兼容字段
              }
            }
          }

          // 如果人员本身已有设备信息，保留它
          if (person.machineryId || person.equipmentId) {
            enhancedPerson.machineryId = person.machineryId || person.equipmentId
            enhancedPerson.machineryName = person.machineryName || person.equipmentName
            enhancedPerson.machineryCode = person.machineryCode
          }

          console.log(`🔧 [人员选择] 为人员 ${enhancedPerson.personnelName || enhancedPerson.userName} 设置默认时间:`, {
            planStartTime: enhancedPerson.planStartTime,
            planEndTime: enhancedPerson.planEndTime,
            dispatchQuantity: enhancedPerson.dispatchQuantity
          })

          return enhancedPerson
        }).filter(person => person !== null)  // 过滤掉返回null的项

        // console.log('=== 人员选择变化 - 包含设备信息 ===')
        this.selectedPersonnelList.forEach((person, index) => {
          // console.log(`人员${index + 1}: ${person.personnelName || person.userName}`)
          if (person.machineryId) {
            // console.log(`  设备ID: ${person.machineryId}`)
            // console.log(`  设备名称: ${person.machineryName || '未设置'}`)
            // console.log(`  设备编码: ${person.machineryCode || '未设置'}`)
          } else {
            // console.log(`  设备: 未分配`)
          }
        })
        // console.log('=====================================')

        this.lastValidSelection = [...this.selectedPersonnelList]
        debugLog('✅ [状态保护] 记录最后有效选择（含设备信息）:', this.lastValidSelection.length)
      } else {
        this.selectedPersonnelList = []
      }

      // 调用人员选择Hook处理（这会更新内部状态）
      if (this.personnelSelection) {
        // 创建一个安全的emit函数
        const emitFn = (eventName, data) => {
          this.$emit(eventName, data)
        }
        this.personnelSelection.handlePersonnelSelectionChange(selection, emitFn)
      }

      // 🔧 清除保护定时器
      if (this.selectionProtectionTimer) {
        clearTimeout(this.selectionProtectionTimer)
        this.selectionProtectionTimer = null
      }

      debugLog('🔧 [智能工具栏调试] 人员选择变化:', {
        selectedCount: this.selectedPersonnelList.length,
        selectedPersonnel: this.selectedPersonnelList,
        shouldShowToolbar: this.selectedPersonnelList.length >= 1,
        protectionActive: this.isTimeInteracting
      })
    },

    /**
     * 🔧 优化：处理时间变化事件 - 使用优化版本工具函数
     * @param {Object} data 时间变化数据
     */
    handleTimeChange(data) {
      debugLog('⏰ [时间变化] 触发时间变化事件:', data)

      // 🔧 优化：使用优化版本的时间验证工具
      const timeValidation = dispatchValidation.validateTimeRange(data.startTime, data.endTime, {
        allowEmpty: true,
        maxDuration: 24 * 60, // 最大24小时
        checkOverlap: false
      })

      if (!timeValidation.valid && data.startTime && data.endTime) {
        this.$message.warning(`时间设置有误: ${timeValidation.message}`)
        return
      }

      // 设置时间交互保护标志
      this.isTimeInteracting = true

      // 更新selectedPersonnelList中对应人员的时间
      if (data.personnel) {
        const personnelId = data.personnel.personnelId || data.personnel.userId
        if (personnelId) {
          const selectedPerson = this.selectedPersonnelList.find(p =>
            (p.personnelId || p.userId) === personnelId
          )

          if (selectedPerson) {
            // 使用优化版本的时间格式化工具
            const formattedData = {
              startTime: data.startTime ? dispatchTime.formatTime(data.startTime, 'YYYY-MM-DD HH:mm:ss') : undefined,
              endTime: data.endTime ? dispatchTime.formatTime(data.endTime, 'YYYY-MM-DD HH:mm:ss') : undefined
            }

            // 更新选中人员列表中的时间
            if (formattedData.startTime !== undefined) {
              this.$set(selectedPerson, 'planStartTime', formattedData.startTime)
            }
            if (formattedData.endTime !== undefined) {
              this.$set(selectedPerson, 'planEndTime', formattedData.endTime)
            }

            // console.log(`更新人员 ${formatPersonnelName(data.personnel)} 的派工时间:`, {
            //   startTime: formattedData.startTime,
            //   endTime: formattedData.endTime,
            //   duration: formattedData.startTime && formattedData.endTime ?
            //     dispatchCalculation.calculateTotalWorkHours([{
            //       planStartTime: formattedData.startTime,
            //       planEndTime: formattedData.endTime
            //     }], 'planTime') : '未计算'
            // })

            // 同时更新filteredPersonnelList中的时间，保持数据一致性
            const filteredPerson = this.filteredPersonnelList.find(p =>
              (p.personnelId || p.userId) === personnelId
            )
            if (filteredPerson) {
              if (formattedData.startTime !== undefined) {
                this.$set(filteredPerson, 'planStartTime', formattedData.startTime)
              }
              if (formattedData.endTime !== undefined) {
                this.$set(filteredPerson, 'planEndTime', formattedData.endTime)
              }
            }
          }
        }
      }

      // 触发时间冲突检测
      this.handleTimeChangeForConflictDetection(data)

      // 设置保护期定时器
      if (this.selectionProtectionTimer) {
        clearTimeout(this.selectionProtectionTimer)
      }

      this.selectionProtectionTimer = setTimeout(() => {
        this.isTimeInteracting = false
        debugLog('🔓 [时间变化] 保护期结束，取消时间交互标志')
      }, 200)  // 200ms保护期

      debugLog('🛡️ [时间变化] 已设置选择状态保护期:', {
        isTimeInteracting: this.isTimeInteracting,
        protectionDuration: '200ms',
        timeValidation: timeValidation.valid
      })

      // 🔧 触发时间验证状态更新
      this.refreshTimeValidation()
    },

    /**
     * 🆕 处理时间变化的冲突检测
     * @param {Object} data 时间变化数据
     */
    handleTimeChangeForConflictDetection(data) {
      if (!this.conflictDetectionEnabled) {
        return
      }

      // console.log('=== WorkHourDispatchDialog 时间变化冲突检测 ===')
      // console.log('时间数据:', data)

      // 防抖处理，避免频繁检测
      if (this.timeChangeDebounceTimer) {
        clearTimeout(this.timeChangeDebounceTimer)
      }

      this.timeChangeDebounceTimer = setTimeout(() => {
        this.checkTimeConflictForSelectedPersonnel(data)
      }, 1200) // 1200ms防抖，避免触发request.js的防重复提交(1000ms)
    },

    /**
     * 🆕 为选中人员检查时间冲突
     * @param {Object} data 时间数据
     */
    async checkTimeConflictForSelectedPersonnel(data) {
      // 从不同的数据结构中提取时间
      let startTime, endTime

      // 如果data直接包含startTime和endTime
      if (data.startTime && data.endTime) {
        startTime = data.startTime
        endTime = data.endTime
      }
      // 如果是从时间输入框传来的事件
      else if (data.personnel) {
        // 从人员对象中获取时间
        const personnel = data.personnel
        startTime = personnel.planStartTime
        endTime = personnel.planEndTime

        // 如果是更新了某个时间，使用新值
        if (data.type === 'start' && data.value) {
          startTime = data.fullDateTime || data.value
        } else if (data.type === 'end' && data.value) {
          endTime = data.fullDateTime || data.value
        }

        // 转换时间格式（如果只有时分）
        if (startTime && !startTime.includes(' ')) {
          startTime = startTime.includes(':') ? startTime : '08:00'
        }
        if (endTime && !endTime.includes(' ')) {
          endTime = endTime.includes(':') ? endTime : '17:00'
        }
      }

      if (!startTime || !endTime) {
        // console.log('=== WorkHourDispatchDialog 冲突检测 ===')
        // console.log('时间数据不完整，跳过检测:', { startTime, endTime, data })
        return
      }

      // 检查是否有选中的人员
      if (!this.selectedPersonnelList || this.selectedPersonnelList.length === 0) {
        // console.log('=== WorkHourDispatchDialog 冲突检测 ===')
        // console.log('没有选中人员，跳过检测')
        return
      }

      // console.log('=== WorkHourDispatchDialog 开始冲突检测 ===')
      // console.log('选中人员数量:', this.selectedPersonnelList.length)
      // console.log('时间范围:', startTime, '~', endTime)

      try {
        // 如果有明确的人员信息，只检测该人员
        if (data.personnel) {
          // 设置检测中状态（直接赋值，不触发响应式）
          data.personnel.checkingConflict = true
          await this.checkConflictForPersonnel(data.personnel, startTime, endTime)
        } else {
          // 对每个选中的人员进行冲突检测
          for (const personnel of this.selectedPersonnelList) {
            personnel.checkingConflict = true
            await this.checkConflictForPersonnel(personnel, startTime, endTime)
          }
        }
      } catch (error) {
        // console.error('=== WorkHourDispatchDialog 冲突检测异常 ===', error)
      }
    },

    /**
     * 格式化冲突提示信息
     * @param {Object} result 冲突检测结果
     */
    formatConflictTip(result) {
      if (!result || !result.hasConflict) return ''

      const count = result.conflictCount || 0
      
      // 如果有详细的冲突信息，显示具体的冲突时间段
      if (count === 1 && result.conflicts && result.conflicts[0]) {
        const conflict = result.conflicts[0]
        const overlapDetails = conflict.overlapDetails
        
        if (overlapDetails) {
          const overlapStart = overlapDetails.overlapStart
          const overlapEnd = overlapDetails.overlapEnd
          const overlapDuration = overlapDetails.overlapDuration
          
          return `与${conflict.taskName || '任务'}冲突\n重叠时段：${overlapStart} ~ ${overlapEnd}\n重叠时长：${overlapDuration}`
        }
        
        return `与${conflict.taskName || '任务'}时间冲突`
      }
      
      return `与${count}个任务时间冲突`
    },

    /**
     * 🆕 为单个人员检查时间冲突
     * @param {Object} personnel 人员信息
     * @param {string} startTime 开始时间
     * @param {string} endTime 结束时间
     */
    async checkConflictForPersonnel(personnel, startTime, endTime) {
      try {
        // console.log(`=== 检测人员 ${personnel.personnelName || personnel.nickName} 的时间冲突 ===`)

        // 构建完整的日期时间字符串（使用本地时间）
        const now = new Date()
        const year = now.getFullYear()
        const month = String(now.getMonth() + 1).padStart(2, '0')
        const day = String(now.getDate()).padStart(2, '0')
        const currentDate = `${year}-${month}-${day}` // 获取本地 YYYY-MM-DD 格式
        const formatDateTime = (time, isEndTime = false) => {
          if (!time) return null

          let dateStr = currentDate
          let timeStr = time

          // 如果已经是完整格式，提取日期和时间部分
          if (time.includes(' ')) {
            const parts = time.split(' ')
            dateStr = parts[0]
            timeStr = parts[1]
          } else {
            // 处理不同的时间格式
            // 如果是 HH:mm 格式，添加秒
            if (/^\d{2}:\d{2}$/.test(time)) {
              timeStr = `${time}:00`
            }
            // 如果已经是 HH:mm:ss 格式，直接使用
            else if (/^\d{2}:\d{2}:\d{2}$/.test(time)) {
              timeStr = time
            }
          }

          // 判断是否跨天（结束时间小于等于开始时间）
          if (isEndTime && startTime && endTime) {
            // 提取开始和结束的时间部分
            const startTimeOnly = startTime.includes(' ') ? startTime.split(' ')[1] : startTime
            const endTimeOnly = endTime.includes(' ') ? endTime.split(' ')[1] : endTime

            // 将时间转换为分钟数进行比较
            const [startHour, startMin] = startTimeOnly.split(':').map(Number)
            const [endHour, endMin] = endTimeOnly.split(':').map(Number)
            const startMinutes = startHour * 60 + (startMin || 0)
            const endMinutes = endHour * 60 + (endMin || 0)

            // console.log(`跨天检测: 开始时间=${startTimeOnly}(${startMinutes}分钟), 结束时间=${endTimeOnly}(${endMinutes}分钟)`)

            // 如果结束时间小于等于开始时间，说明跨天了
            if (endMinutes <= startMinutes) {
              // console.log('检测到跨天派工，结束日期将设置为第二天')
              // 计算第二天的日期
              const [year, month, day] = dateStr.split('-').map(Number)
              const dateObj = new Date(year, month - 1, day) // month是0-11
              dateObj.setDate(dateObj.getDate() + 1)
              const nextYear = dateObj.getFullYear()
              const nextMonth = String(dateObj.getMonth() + 1).padStart(2, '0')
              const nextDay = String(dateObj.getDate()).padStart(2, '0')
              dateStr = `${nextYear}-${nextMonth}-${nextDay}`
              // console.log(`跨天后的日期: ${dateStr}`)
            }
          }

          const result = `${dateStr} ${timeStr}`
          // console.log(`格式化时间结果: time=${time}, isEndTime=${isEndTime}, result=${result}`)
          return result
        }

        // 获取设备ID - 从多个可能的来源
        const machineryId = this.taskInfo.machineryId || this.taskInfo.currentMachineryId || personnel.machineryId || personnel.equipmentId || '';
        
        // console.log('🔧 冲突检测API请求参数构建:')
        // console.log('  - personnelId:', personnel.personnelId || personnel.userId)
        // console.log('  - taskId:', this.taskInfo.taskId)
        // console.log('  - 原始this.taskInfo.machineryId:', this.taskInfo.machineryId)
        // console.log('  - 原始this.taskInfo.currentMachineryId:', this.taskInfo.currentMachineryId)
        // console.log('  - 原始personnel.machineryId:', personnel.machineryId)
        // console.log('  - 原始personnel.equipmentId:', personnel.equipmentId)
        // console.log('  - 最终使用的machineryId:', machineryId)
        // console.log('  - planStartTime:', formatDateTime(startTime, false))
        // console.log('  - planEndTime:', formatDateTime(endTime, true))

        const conflictParams = {
          personnelId: personnel.personnelId || personnel.userId,
          taskId: this.taskInfo.taskId,
          machineryId: machineryId,
          planStartTime: formatDateTime(startTime, false),
          planEndTime: formatDateTime(endTime, true),
          excludeDispatchId: null
        }
        
        // console.log('🚀 即将发送冲突检测API请求，完整参数:')
        // console.log(JSON.stringify(conflictParams, null, 2))

        const result = await checkDispatchConflict(conflictParams)

        // console.log('📋 冲突检测API响应结果:')
        // console.log(JSON.stringify(result, null, 2))

        // 提取响应数据的核心内容
        const conflictData = result.data || result
        
        // 更新人员的冲突状态（不再弹窗，直接赋值避免触发响应式）
        if (personnel) {
          // 直接设置属性，不触发响应式更新
          personnel.hasConflict = conflictData.hasConflict || false
          personnel.conflictCount = conflictData.conflictCount || 0
          personnel.conflictTip = this.formatConflictTip(conflictData)
          personnel.checkingConflict = false

          if (conflictData.hasConflict) {
            // console.log(`⚠️ 检测到 ${personnel.personnelName || personnel.nickName} 有 ${conflictData.conflictCount} 个时间冲突`)
            
            // 详细输出冲突时间段信息
            if (conflictData.conflicts && conflictData.conflicts.length > 0) {
              // console.log('🕐 详细冲突时间段分析:')
              conflictData.conflicts.forEach((conflict, index) => {
                // console.log(`  冲突${index + 1}: ${conflict.taskName}`)
                // console.log(`    已有派工时间: ${conflict.planStartTime} ~ ${conflict.planEndTime}`)
                if (conflict.overlapDetails) {
                  // console.log(`    冲突时间段: ${conflict.overlapDetails.overlapStart} ~ ${conflict.overlapDetails.overlapEnd}`)
                  // console.log(`    冲突类型: ${conflict.overlapDetails.description}`)
                  // console.log(`    重叠时长: ${conflict.overlapDetails.overlapDuration}`)
                }
              })
            }

            // 显示冲突解决建议
            if (conflictData.suggestions && conflictData.suggestions.length > 0) {
              // console.log('💡 冲突解决建议:')
              conflictData.suggestions.forEach((suggestion, index) => {
                // console.log(`  ${index + 1}. ${suggestion}`)
              })
            }

            // 显示冲突详情提示 - 参考确认派工的错误提示模式
            if (conflictData.conflictCount >= 1) {
              this.displayConflictAlert(personnel, conflictData)
            }
          } else {
            // console.log(`✅ ${personnel.personnelName || personnel.nickName} 无时间冲突`)
          }
        }

        return result
      } catch (error) {
        // console.error(`检测人员 ${personnel.personnelName || personnel.nickName} 时间冲突失败:`, error)

        // 直接修改属性，不触发响应式更新
        if (personnel) {
          personnel.checkingConflict = false
        }

        return null
      }
    },

    /**
     * 🔧 优化：处理数量变化事件 - 使用优化版本工具函数
     * @param {Object} row 人员对象
     * @param {Number} quantity 数量
     */
    handleQuantityChange(row, quantity) {
      // console.log('🔥 [数量变化DEBUG] ==========开始处理数量变化==========')
      // console.log('🔥 [数量变化DEBUG] 输入参数:', { row, quantity })
      // console.log('🔥 [数量变化DEBUG] 当前personnelList数量:', this.personnelList?.length)
      // console.log('🔥 [数量变化DEBUG] 当前filteredPersonnelList数量:', this.filteredPersonnelList?.length)
      // console.log('🔥 [数量变化DEBUG] 当前selectedPersonnelList数量:', this.selectedPersonnelList?.length)
      
      debugLog('🔢 [数量变化] 触发数量变化事件:', { personnel: row?.personnelName, quantity })
      
      // 🔧 修复：正确处理从useEventHandlers传递过来的事件数据
      // 检查第一个参数是否是事件数据对象
      let personnel, finalQuantity
      if (row && typeof row === 'object' && row.personnel && row.quantity !== undefined) {
        // 来自useEventHandlers的事件数据格式: { personnel, quantity, dispatchInfo }
        personnel = row.personnel
        finalQuantity = row.quantity
        // console.log('📋 [handleQuantityChange] 使用事件数据格式:', { personnel: personnel?.personnelName, quantity: finalQuantity })
      } else {
        // 直接传递的参数格式: (personnel, quantity)
        personnel = row
        finalQuantity = quantity
        // console.log('📋 [handleQuantityChange] 使用直接参数格式:', { personnel: personnel?.personnelName, quantity: finalQuantity })
      }
      
      // 🔍 添加详细调试日志
      // console.log('📋 [handleQuantityChange] 详细调试信息:')
      // console.log('  - 输入参数 row:', row)
      // console.log('  - 输入参数 quantity:', quantity, '(类型:', typeof quantity, ')')
      // console.log('  - 处理后 personnel:', personnel)
      // console.log('  - 处理后 finalQuantity:', finalQuantity, '(类型:', typeof finalQuantity, ')')
      // console.log('  - finalQuantity === null:', finalQuantity === null)
      // console.log('  - finalQuantity === undefined:', finalQuantity === undefined)
      // console.log('  - finalQuantity === "":', finalQuantity === '')

      // 🔧 优化：使用优化版本的数量验证工具
      const quantityValidation = dispatchValidation.validateQuantity(finalQuantity, {
        min: 0,
        max: 9999,
        allowZero: true,
        allowDecimal: false
      })
      
      // 🔍 详细记录验证结果
      // console.log('  - 验证选项:', { min: 0, max: 9999, allowZero: true, allowDecimal: false })
      // console.log('  - 验证结果:', quantityValidation)
      // console.log('  - quantityValidation.isValid:', quantityValidation.isValid)
      // console.log('  - quantityValidation.errors:', quantityValidation.errors)

      if (!quantityValidation.isValid) {
        const errorMessage = quantityValidation.errors && quantityValidation.errors.length > 0 
          ? quantityValidation.errors[0] 
          : '数量验证失败'
        // console.log('  - 最终错误消息:', errorMessage)
        this.$message.warning(`数量设置有误: ${errorMessage}`)
        return
      }

      // 设置数量交互保护标志
      this.isQuantityInteracting = true

      // 更新selectedPersonnelList中对应人员的数量
      const personnelId = personnel.personnelId || personnel.userId
      if (personnelId) {
        const selectedPerson = this.selectedPersonnelList.find(p =>
          (p.personnelId || p.userId) === personnelId
        )

        if (selectedPerson) {
          // 使用优化版本的批量更新工具
          const updates = {
            dispatchQuantity: finalQuantity,
            allocatedQuantity: finalQuantity,
            // 使用格式化工具规范显示
            quantityDisplay: dispatchFormat.formatQuantityDisplay ?
              dispatchFormat.formatQuantityDisplay(finalQuantity) : finalQuantity.toString()
          }

          // 批量更新属性
          Object.keys(updates).forEach(key => {
            // 🔧 避免使用$set防止整个表格重新渲染，直接赋值即可
            selectedPerson[key] = updates[key]
          })

          // console.log(`更新人员 ${formatPersonnelName(personnel)} 的派工数量:`, {
          //   quantity: finalQuantity,
          //   formattedQuantity: updates.quantityDisplay,
          //   personnelId
          // })

          // 🔥 关键修复：更新真正的数据源头，确保计算属性能获取到正确数据
          
          // 1. 更新dataManagement中的allPersonnelList (真正的数据源头)
          if (this.dataManagement && this.dataManagement.state && this.dataManagement.state.allPersonnelList) {
            const allPersonnelPerson = this.dataManagement.state.allPersonnelList.find(p =>
              (p.personnelId || p.userId) === personnelId
            )
            if (allPersonnelPerson) {
              Object.keys(updates).forEach(key => {
                // 🔧 避免使用$set防止整个表格重新渲染，直接赋值即可
                allPersonnelPerson[key] = updates[key]
              })
              // console.log(`✅ 同步更新dataManagement.allPersonnelList中人员${allPersonnelPerson.personnelName}的数量: ${finalQuantity}`)
            }
          }

          // 2. 更新personnelList (如果存在)
          const personnelPerson = this.personnelList?.find(p =>
            (p.personnelId || p.userId) === personnelId
          )
          if (personnelPerson) {
            Object.keys(updates).forEach(key => {
              // 🔧 避免使用$set防止整个表格重新渲染，直接赋值即可
              personnelPerson[key] = updates[key]
            })
            // console.log(`✅ 同步更新personnelList中人员${personnelPerson.personnelName}的数量: ${finalQuantity}`)
          }

          // 3. 更新internalFilteredPersonnelList (如果存在且有数据)
          const internalPerson = this.internalFilteredPersonnelList.find(p =>
            (p.personnelId || p.userId) === personnelId
          )
          if (internalPerson) {
            Object.keys(updates).forEach(key => {
              // 🔧 避免使用$set防止整个表格重新渲染，直接赋值即可
              internalPerson[key] = updates[key]
            })
            // console.log(`✅ 同步更新internalFilteredPersonnelList中人员${internalPerson.personnelName}的数量: ${finalQuantity}`)
          }

          // 4. 由于originalPersonnelList和filteredPersonnelList是计算属性，
          //    它们会自动响应allPersonnelList的变化，无需强制更新
          // console.log(`🔧 数据源更新完成，计算属性将自动重新计算`)

          // 使用优化版本的计算工具重新计算工时统计
          if (selectedPerson.planStartTime && selectedPerson.planEndTime) {
            const workHours = dispatchCalculation.calculateTotalWorkHours([{
              standardTime: selectedPerson.standardTime || this.taskStandardTimeInfo.total,
              quantity: finalQuantity
            }])

            // 🔧 避免使用$set防止整个表格重新渲染，直接赋值即可
            selectedPerson.calculatedWorkHours = workHours
            // console.log(`重新计算工时: ${workHours}分钟`)
          }
        }
      }

      // 设置保护期定时器
      if (this.selectionProtectionTimer) {
        clearTimeout(this.selectionProtectionTimer)
      }

      this.selectionProtectionTimer = setTimeout(() => {
        this.isQuantityInteracting = false
        debugLog('🔓 [数量变化] 保护期结束，取消数量交互标志')
      }, 200)  // 200ms保护期

      debugLog('🛡️ [数量变化] 已设置选择状态保护期:', {
        isQuantityInteracting: this.isQuantityInteracting,
        protectionDuration: '200ms',
        quantityValidation: quantityValidation.valid,
        validatedQuantity: finalQuantity
      })
    },

    /**
     * 🔧 新增：检查人员是否被选中 - 供子组件调用
     * @param {Object} personnel 人员对象
     * @return {boolean} 是否选中
     */
    isPersonnelSelected(personnel) {
      if (!personnel || !this.selectedPersonnelList || this.selectedPersonnelList.length === 0) {
        return false
      }

      const personnelId = personnel.personnelId || personnel.userId
      const isSelected = this.selectedPersonnelList.some(p =>
        (p.personnelId || p.userId) === personnelId
      )

      debugLog('🔍 [选择检查] 检查人员选择状态:', {
        personnelName: personnel.personnelName || personnel.realName,
        personnelId: personnelId,
        isSelected: isSelected,
        selectedCount: this.selectedPersonnelList.length
      })

      return isSelected
    },

    /**
     * 🔧 修复：处理工时变更事件 - 接收工时对象参数
     * @param {number} personnelId 人员ID
     * @param {Object|string} workHours 工时对象或工时字符串
     */
    handleWorkHourChange(personnelId, workHours) {
      if (this.workHourCalculation) {
        // 🔧 修复：如果传入的是对象，需要计算实际工时字符串
        let actualWorkHours = workHours
        
        if (typeof workHours === 'object' && workHours !== null) {
          // 从时间范围计算工时
          if (workHours.startTime && workHours.endTime) {
            try {
              const startTime = `2025-09-11 ${workHours.startTime}`
              const endTime = `2025-09-11 ${workHours.endTime}`
              
              const start = moment(startTime)
              const end = moment(endTime)
              
              // 处理跨天情况
              if (end.isBefore(start)) {
                end.add(1, 'day')
              }
              
              const duration = moment.duration(end.diff(start))
              const hours = Math.floor(duration.asHours())
              const minutes = duration.minutes()
              const seconds = duration.seconds()
              
              actualWorkHours = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
              
              // console.log(`=== 开始计算工时 ===`)
              // console.log(`人员ID: ${personnelId}`)
              // console.log(`开始时间: ${startTime}`)
              // console.log(`结束时间: ${endTime}`)
              // console.log(`更新人员 ${personnelId} 的工时为: ${actualWorkHours}`)
            } catch (error) {
              // console.error('工时计算失败:', error)
              actualWorkHours = '00:00:00'
            }
          } else if (workHours.quantity !== undefined) {
            // 如果只有数量信息，使用标准工时 * 数量
            const quantity = Number(workHours.quantity) || 0
            if (quantity > 0 && this.taskStandardTimeInfo && this.taskStandardTimeInfo.total) {
              const totalSeconds = this.taskStandardTimeInfo.total * quantity
              const hours = Math.floor(totalSeconds / 3600)
              const minutes = Math.floor((totalSeconds % 3600) / 60)
              const secs = totalSeconds % 60
              actualWorkHours = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
            } else {
              actualWorkHours = '00:00:00'
            }
          } else {
            actualWorkHours = '00:00:00'
          }
        }
        
        this.workHourCalculation.handleWorkHourChange(personnelId, actualWorkHours)
        
        // 🔧 修复：使用nextTick确保Vue响应式更新完成后再读取状态
        this.$nextTick(() => {
          // console.log(`当前工时分配对象:`, this.workHourCalculation.workHourAllocations)
          // console.log(`人员 ${personnelId} 的具体工时值:`, this.workHourCalculation.workHourAllocations[personnelId])
        })
      }
    },

    /**
     * 处理设备切换事件
     * @param {Object} equipmentChangeData 设备切换数据
     */
    async handleEquipmentChange(equipmentChangeData) {
      try {
        const { personnel, machineryId, taskInfo } = equipmentChangeData

        debugLog('[WorkHourDispatchDialog] 收到设备切换事件:', {
          personnelId: personnel.personnelId,
          personnelName: personnel.personnelName,
          machineryId,
          taskId: taskInfo && taskInfo.taskId
        })

        // 更新选中人员列表中的设备信息
        const selectedPerson = this.selectedPersonnelList.find(p =>
          (p.personnelId || p.userId) === (personnel.personnelId || personnel.userId)
        )

        if (selectedPerson) {
          if (!machineryId) {
            // 清空设备信息
            this.$set(selectedPerson, 'machineryId', null)
            this.$set(selectedPerson, 'machineryName', null)
            this.$set(selectedPerson, 'machineryCode', null)
            // console.log(`清空人员 ${personnel.personnelName} 的设备信息`)
          } else {
            // 获取设备信息
            const equipment = this.equipmentList.find(e => e.machineryId === machineryId)
            if (equipment) {
              this.$set(selectedPerson, 'machineryId', equipment.machineryId)
              this.$set(selectedPerson, 'machineryName', equipment.machineryName)
              this.$set(selectedPerson, 'machineryCode', equipment.machineryCode)
              // console.log(`更新人员 ${personnel.personnelName} 的设备信息:`, {
              //   machineryId: equipment.machineryId,
              //   machineryName: equipment.machineryName,
              //   machineryCode: equipment.machineryCode
              // })
            }
          }
        }

        // 如果没有选择设备，清空该人员的设备程序工时
        if (!machineryId) {
          // 调试日志已移除

          // 通知PersonnelTable组件更新标准工时显示
          const personnelTableRef = this.$refs.personnelTable
          if (personnelTableRef && personnelTableRef.updatePersonnelStandardTime) {
            personnelTableRef.updatePersonnelStandardTime(personnel.personnelId, null)
          }

          this.$message.info(`已清空人员 ${personnel.personnelName} 的设备选择`)
          return
        }

        // 调用useWorkHourCalculation Hook处理设备切换
        if (this.workHourCalculation && this.workHourCalculation.handleEquipmentChange) {
          // 🔧 防御性编程：确保taskInfo参数完整性
          const safeTaskInfo = taskInfo || this.taskInfo || {
            taskId: this.taskId,
            processId: this.processId,
            standardManualTime: this.taskStandardTime?.manual || 0,
            standardMachineTime: this.taskStandardTime?.machine || 0
          }

          debugLog('[WorkHourDispatchDialog] 调用设备切换处理:', {
            personnelId: personnel.personnelId,
            machineryId,
            taskInfo: safeTaskInfo,
            hasTaskId: !!(safeTaskInfo && safeTaskInfo.taskId)
          })

          const newStandardTime = await this.workHourCalculation.handleEquipmentChange(
            personnel.personnelId,
            machineryId,
            safeTaskInfo
          )

          if (newStandardTime) {
            // 调试日志已移除

            // 通知PersonnelTable组件更新标准工时显示
            const personnelTableRef = this.$refs.personnelTable
            if (personnelTableRef && personnelTableRef.updatePersonnelStandardTime) {
              personnelTableRef.updatePersonnelStandardTime(personnel.personnelId, newStandardTime)
            }

            // 🔧 关键修复：不要使用$forceUpdate()，这会导致整个组件重新渲染
            // 计算属性会自动响应数据变化，不需要强制更新
            // this.$forceUpdate()

            // 🔧 取消设备切换成功提示，避免过多的消息干扰
            // this.$message.success(`人员 ${personnel.personnelName} 设备切换成功，标准工时已更新`)
          }
        } else {
          debugWarn('[WorkHourDispatchDialog] 工时计算Hook未初始化')
          this.$message.warning('工时计算功能未就绪，请稍后重试')
        }

      } catch (error) {
        debugError('[WorkHourDispatchDialog] 处理设备切换事件失败:', error)
        this.$message.error(`设备切换失败: ${error.message || '请重试'}`)
      }
    },

    /**
     * 处理对话框关闭
     */
    handleClose() {
      if (this.dataManagement) {
        this.dataManagement.resetDialogState()
      }
      if (this.personnelSelection && this.$refs.personnelTable && this.$refs.personnelTable.$refs.personnelTableView) {
        this.personnelSelection.clearSelection(this.$refs.personnelTable.$refs.personnelTableView.$refs.personnelTable)
      }
      if (this.cacheManagement) {
        this.cacheManagement.clearAllCache()
      }

      // 清空子组件的数量映射
      if (this.$refs.personnelTable && this.$refs.personnelTable.clearQuantityMap) {
        this.$refs.personnelTable.clearQuantityMap()
        // console.log('已清空子组件的数量映射')
      }

      // 清空子组件的时间映射
      if (this.$refs.personnelTable && this.$refs.personnelTable.clearTimeMap) {
        this.$refs.personnelTable.clearTimeMap()
        // console.log('已清空子组件的时间映射')
      }
      
      // 🔧 清空派工结果状态
      const personnelTableView = this.$refs.personnelTable?.$refs?.personnelTableView
      if (personnelTableView && personnelTableView.clearDispatchResults) {
        personnelTableView.clearDispatchResults()
        // console.log('已清空派工结果状态')
      }

      // 清空任务设备列表
      this.taskEquipmentList = []
      this.taskEquipmentLoading = false

      this.$emit('dispatch-cancel')
      this.$emit('update:visible', false)
    },

    /**
     * 处理确认派工
     */
    async handleConfirm() {
      // console.log('=== WorkHourDispatchDialog.handleConfirm 被调用 ===');
      // console.log('当前人员列表:', this.selectedPersonnelList);
      // console.log('任务信息:', this.taskInfo);

      // 🔧 清除之前的派工错误提示
      this.clearDispatchError()

      // 🔄 关键修复：在验证前强制同步最新数据，确保验证使用最新时间数据
      console.log('🔧 [数据同步修复] 派工确认前强制同步最新数据...')
      const syncResult = await this.forceSyncLatestData()

      if (syncResult) {
        console.log('🔧 [数据同步修复] 数据同步结果:', {
          更新人数: syncResult.syncedCount,
          时间变化人员: syncResult.timeChangedPersonnel?.length || 0,
          最终数据数量: syncResult.finalData?.length || 0
        })

        if (syncResult.syncedCount > 0) {
          console.log('✅ [数据同步修复] 已成功同步最新时间数据，现在使用最新数据进行验证')
        } else {
          console.log('ℹ️ [数据同步修复] 没有检测到数据变化，使用当前数据进行验证')
        }
      }

      // 🔧 新增：派工时间验证 - 所有选中人员必须通过验证才能提交
      console.log('🔧 [派工验证] 开始使用最新同步数据进行时间验证...')
      const timeValidation = this.validateDispatchTime()
      if (!timeValidation.valid) {
        this.showDispatchError = true
        this.dispatchError = timeValidation.message
        this.dispatchErrorTitle = timeValidation.title || "派工验证失败"

        // 🚫 验证失败，立即终止派工提交流程
        console.warn('📋 [派工验证] 时间验证失败，阻止派工提交:', {
          title: timeValidation.title,
          message: timeValidation.message.substring(0, 100) + '...'
        })
        return
      }

      console.log('✅ [派工验证] 所有人员时间验证通过，允许提交派工')

      // 🔧 防重复提交检查
      if (this.submitting) {
        // console.log('⚠️ 正在提交中，忽略重复请求');
        return
      }

      if (!this.dispatchSubmission || !this.workHourCalculation) {
        // console.log('组件未初始化，退出');
        return
      }

      try {
        // 🔧 关键修复：在提交前同步子组件的数量映射到selectedPersonnelList
        const quantityMap = this.$refs.personnelTable?.getQuantityMap?.() || {}
        // console.log('从子组件获取的数量映射:', quantityMap)

        // 🔧 关键修复：在提交前同步子组件的时间映射到selectedPersonnelList
        const timeMap = this.$refs.personnelTable?.getTimeMap?.() || {}
        // console.log('[WorkHourDispatchDialog] 从子组件获取的时间映射:', {
        //   timeMap: timeMap,
        //   timeMapKeys: Object.keys(timeMap),
        //   hasPersonnelTable: !!this.$refs.personnelTable,
        //   hasGetTimeMap: !!this.$refs.personnelTable?.getTimeMap
        // })

        // 更新selectedPersonnelList中的数量值和时间值
        this.selectedPersonnelList.forEach(person => {
          const personnelId = person.personnelId || person.userId

          // 同步数量
          if (personnelId && quantityMap[personnelId] !== undefined) {
            const newQuantity = quantityMap[personnelId]
            // console.log(`同步人员 ${person.personnelName || person.userName} (ID: ${personnelId}) 的数量: ${person.dispatchQuantity} -> ${newQuantity}`)
            person.dispatchQuantity = newQuantity
            person.allocatedQuantity = newQuantity
          }

          // 同步时间
          if (personnelId && timeMap[personnelId]) {
            const timeData = timeMap[personnelId]
            // console.log(`[WorkHourDispatchDialog] 检查人员 ${person.personnelName || person.userName} (ID: ${personnelId}) 的时间同步:`, {
            //   timeMapData: timeData,
            //   currentStartTime: person.planStartTime,
            //   currentEndTime: person.planEndTime,
            //   needUpdateStart: timeData.planStartTime !== person.planStartTime,
            //   needUpdateEnd: timeData.planEndTime !== person.planEndTime
            // })

            // 🔧 关键修复：只有当timeMap中的值不为空时才进行同步，避免用空值覆盖正确的时间
            if (timeData.planStartTime && timeData.planStartTime !== person.planStartTime) {
              console.log(`[WorkHourDispatchDialog] 同步开始时间: ${person.planStartTime} -> ${timeData.planStartTime}`)
              // 🔧 使用Vue.set确保响应式更新
              this.$set(person, 'planStartTime', timeData.planStartTime)
            } else if (!timeData.planStartTime && person.planStartTime) {
              console.log(`[WorkHourDispatchDialog] 保持原始开始时间: ${person.planStartTime} (timeMap为空)`)
            }
            if (timeData.planEndTime && timeData.planEndTime !== person.planEndTime) {
              console.log(`[WorkHourDispatchDialog] 同步结束时间: ${person.planEndTime} -> ${timeData.planEndTime}`)
              // 🔧 使用Vue.set确保响应式更新
              this.$set(person, 'planEndTime', timeData.planEndTime)
            } else if (!timeData.planEndTime && person.planEndTime) {
              console.log(`[WorkHourDispatchDialog] 保持原始结束时间: ${person.planEndTime} (timeMap为空)`)
            }
          } else {
            // console.log(`[WorkHourDispatchDialog] 人员 ${person.personnelName || person.userName} (ID: ${personnelId}) 在timeMap中没有找到数据`)
          }
        })

        // console.log('同步后的人员列表:', this.selectedPersonnelList)

        // 🔧 关键修复：验证前强制同步最新数据，避免使用旧数据验证
        console.log('🔄 [数据同步] 验证前强制同步最新时间数据...')
        await this.forceSyncLatestData()

        // 🔧 修复：验证数据（包含时间和其他验证）
        console.log('📋 [数据验证] 使用最新同步的数据进行验证...')
        console.log('📋 [数据验证] 当前selectedPersonnelList数据:', this.selectedPersonnelList.map(p => ({
          name: p.personnelName || p.userName,
          planStartTime: p.planStartTime,
          planEndTime: p.planEndTime
        })))

        const dataValidation = this.dispatchSubmission.validateDispatchData(this.selectedPersonnelList, this.taskInfo)
        if (!dataValidation.isValid) {
          console.error('📋 [数据验证] 派工数据验证失败:', dataValidation.errors)

          // 🔧 显示具体的验证错误信息，让用户明确知道问题所在
          console.log('📋 [错误显示] 原始验证错误:', dataValidation.errors)

          // 格式化错误信息，让用户更容易理解和操作
          const formattedErrors = dataValidation.errors.map((error, index) => {
            console.log(`📋 [错误格式化] 处理第${index + 1}个错误:`, error)

            if (error.includes('⏰ 派工时间不符合规定')) {
              // 时间验证错误 - 已经格式化好，直接返回
              return error
            } else if (error.includes('派工时间验证失败：')) {
              // 兼容旧格式的时间验证错误
              const timeErrors = error.replace('派工时间验证失败：\n', '')
              return `⏰ 时间验证问题：\n${timeErrors}`
            } else if (error.includes('数量分配无效')) {
              return `📊 数量问题：${error}`
            } else if (error.includes('重复选择')) {
              return `👥 人员选择问题：${error}`
            } else if (error.includes('任务信息不完整')) {
              return `📋 任务信息问题：${error}`
            } else {
              return error // 已经有图标的错误信息直接返回
            }
          })

          const finalErrorMessage = formattedErrors.join('\n\n')
          console.log('📋 [错误显示] 最终错误信息:', finalErrorMessage)
          console.log('📋 [错误显示] 错误信息长度:', finalErrorMessage.length)
          console.log('📋 [错误显示] 错误信息类型:', typeof finalErrorMessage)

          this.showDispatchError = true
          this.dispatchError = finalErrorMessage
          this.dispatchErrorTitle = "派工验证失败，请检查以下问题"

          // 🔧 调试：确保错误信息确实被设置了，并在下一个tick后再次检查
          console.log('📋 [错误显示] 设置后的状态:', {
            showDispatchError: this.showDispatchError,
            dispatchError: this.dispatchError,
            dispatchErrorTitle: this.dispatchErrorTitle
          })

          // 🔧 Vue 2调试：确保响应式更新
          this.$nextTick(() => {
            console.log('📋 [错误显示] $nextTick后的状态:', {
              showDispatchError: this.showDispatchError,
              dispatchError: this.dispatchError,
              errorLength: this.dispatchError ? this.dispatchError.length : 0
            })
          })

          // 恢复人员状态
          if (personnelTableView) {
            this.selectedPersonnelList.forEach(person => {
              const personnelId = person.personnelId || person.userId
              personnelTableView.updateDispatchResult(personnelId, 'error', '数据验证失败')
            })
          }

          return  // 阻止提交
        }
        // console.log('派工数据验证通过');

        // 打印详细的人员列表数据
        // console.log('=== 准备提交的人员列表详情 ===');
        this.selectedPersonnelList.forEach((person, index) => {
          // console.log(`人员${index + 1}:`, {
          //   personnelId: person.personnelId,
          //   personnelName: person.personnelName,
          //   planStartTime: person.planStartTime,
          //   planEndTime: person.planEndTime,
          //   dispatchQuantity: person.dispatchQuantity,
          //   machineryId: person.machineryId,
          //   machineryName: person.machineryName,
          //   machineryCode: person.machineryCode,
          //   equipmentId: person.equipmentId,
          //   所有字段: person
          // });
        });

        // 重新计算所有选中人员的工时并处理跨天
        // console.log('=== 重新计算所有选中人员的工时 ===');
        this.selectedPersonnelList.forEach(person => {
          if (person.planStartTime && person.planEndTime) {
            // 获取当前日期
            const now = new Date();
            const currentYear = now.getFullYear();
            const currentMonth = String(now.getMonth() + 1).padStart(2, '0');
            const currentDay = String(now.getDate()).padStart(2, '0');
            const todayDate = `${currentYear}-${currentMonth}-${currentDay}`;

            // 提取时间部分
            const startTimeStr = person.planStartTime.split(' ')[1] || person.planStartTime;
            const endTimeStr = person.planEndTime.split(' ')[1] || person.planEndTime;

            // 判断是否跨天
            const startHour = parseInt(startTimeStr.split(':')[0]);
            const endHour = parseInt(endTimeStr.split(':')[0]);

            if (endHour <= startHour) {
              // 跨天情况，更新结束时间为第二天
              const [year, month, day] = todayDate.split('-').map(Number);
              const nextDate = new Date(year, month - 1, day);
              nextDate.setDate(nextDate.getDate() + 1);
              const nextDateStr = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}-${String(nextDate.getDate()).padStart(2, '0')}`;

              // 🔧 使用Vue.set确保响应式更新
              this.$set(person, 'planStartTime', `${todayDate} ${startTimeStr}`)
              this.$set(person, 'planEndTime', `${nextDateStr} ${endTimeStr}`)

              // console.log(`跨天派工调整: ${person.personnelName}`);
              // console.log(`  开始时间: ${person.planStartTime}`);
              // console.log(`  结束时间: ${person.planEndTime}`);
            } else {
              // 非跨天，确保日期是今天
              // 🔧 使用Vue.set确保响应式更新
              this.$set(person, 'planStartTime', `${todayDate} ${startTimeStr}`)
              this.$set(person, 'planEndTime', `${todayDate} ${endTimeStr}`)
            }

            // 计算工时
            const startTime = new Date(person.planStartTime);
            const endTime = new Date(person.planEndTime);

            let diffMs = endTime - startTime;
            const hours = Math.floor(diffMs / (1000 * 60 * 60));
            const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
            const workHours = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00`;

            // 更新工时分配
            const personnelId = person.personnelId || person.userId;
            this.workHourCalculation.handleWorkHourChange(personnelId, workHours);
            // console.log(`人员 ${person.personnelName} (${personnelId}) 的工时: ${workHours}`);
          }
        });

        // 计算总工时前先检查工时分配数据
        // console.log('=== 工时分配数据状态 ===');
        // console.log('workHourAllocations:', this.workHourCalculation.workHourAllocations);
        const totalHours = this.workHourCalculation.calculateTotalWorkHours();
        // console.log('计算出的总工时:', totalHours);

        // 🔧 派工提交前：设置所有人员状态为"派工中..."
        // console.log('=== 设置派工中状态 ===');
        const personnelTable = this.$refs.personnelTable
        const personnelTableView = personnelTable?.$refs?.personnelTableView
        
        if (personnelTableView) {
          this.selectedPersonnelList.forEach(person => {
            const personnelId = person.personnelId || person.userId
            personnelTableView.updateDispatchResult(personnelId, 'processing', '正在提交派工...')
          })
        }
        
        // 🔧 关键修复：提交前进行最终时间验证，确保提交的数据是最新的有效数据
        console.log('📋 [最终验证] 提交前再次验证派工时间...')
        console.log('📋 [最终验证] 当前selectedPersonnelList数量:', this.selectedPersonnelList.length)
        console.log('📋 [最终验证] selectedPersonnelList详情:', this.selectedPersonnelList.map(p => ({
          name: p.personnelName || p.userName,
          planStartTime: p.planStartTime,
          planEndTime: p.planEndTime,
          hasStartTime: !!p.planStartTime,
          hasEndTime: !!p.planEndTime
        })))

        const finalTimeValidation = this.validateDispatchTime()
        if (!finalTimeValidation.valid) {
          console.error('🚫 [最终验证] 提交前时间验证失败，终止提交:', finalTimeValidation)

          // 🔧 显示具体的最终验证错误信息
          this.showDispatchError = true
          this.dispatchError = `⏰ 提交前最终检查发现时间问题：\n\n${finalTimeValidation.message}\n\n💡 请调整上述人员的派工时间后重新提交。`
          this.dispatchErrorTitle = finalTimeValidation.title || "提交前验证失败"

          // 恢复人员状态
          if (personnelTableView) {
            this.selectedPersonnelList.forEach(person => {
              const personnelId = person.personnelId || person.userId
              personnelTableView.updateDispatchResult(personnelId, 'error', '时间验证失败')
            })
          }

          return // 阻止提交
        }
        console.log('✅ [最终验证] 提交前时间验证通过，准备提交数据')

        // 提交派工
        // 🔧 使用新的批量派工确认接口 - 补充完整数据
        console.log('🔧 [数据构建] 准备构建提交数据，当前selectedPersonnelList完整信息:')
        this.selectedPersonnelList.forEach((person, index) => {
          console.log(`  人员${index + 1} [${person.personnelName || person.userName}]:`, {
            personnelId: person.personnelId || person.userId,
            taskId: person.taskId || this.taskInfo?.taskId,
            workstationId: person.workstationId,
            machineryId: person.machineryId || person.equipmentId,
            dispatchId: person.dispatchId,
            '所有字段': Object.keys(person).filter(key => person[key] !== null && person[key] !== undefined)
          })
        })
        console.log('🔧 [数据构建] taskInfo:', this.taskInfo)

        // 🔧 根据后端batchWorkHourDispatch接口要求构建数据
        console.log('🔧 [数据构建] 开始构建confirmData...')
        console.log('🔧 [数据构建] taskInfo:', this.taskInfo)
        console.log('🔧 [数据构建] selectedPersonnelList数量:', this.selectedPersonnelList?.length || 0)
        console.log('🔧 [数据构建] selectedPersonnelList详情:', this.selectedPersonnelList)

        // 验证必要的数据
        if (!this.taskInfo?.taskId) {
          console.error('❌ [数据验证] 任务ID不存在，taskInfo:', this.taskInfo)
          throw new Error('❌ 任务ID不存在，无法创建派工')
        }
        if (!this.selectedPersonnelList || this.selectedPersonnelList.length === 0) {
          console.error('❌ [数据验证] 未选择任何人员')
          throw new Error('❌ 未选择任何人员，无法创建派工')
        }

        const confirmData = {
          taskId: this.taskInfo.taskId,
          dispatchList: this.selectedPersonnelList.map((person, index) => {
            console.log(`🔧 [数据构建] 处理人员${index + 1}:`, person)
            console.log(`🔧 [设备信息] 人员${index + 1}的设备相关字段:`, {
              machineryId: person.machineryId,
              equipmentId: person.equipmentId,
              machineryName: person.machineryName,
              equipmentName: person.equipmentName,
              workstationId: person.workstationId,
              workstationName: person.workstationName
            })

            // 验证人员数据
            const personnelId = person.personnelId || person.userId
            if (!personnelId) {
              console.error(`❌ [数据验证] 人员${index + 1}缺少personnelId/userId:`, person)
              throw new Error(`人员${index + 1}缺少人员ID`)
            }
            if (!person.planStartTime) {
              console.error(`❌ [数据验证] 人员${index + 1}缺少planStartTime:`, person)
              throw new Error(`人员${index + 1}缺少开始时间`)
            }
            if (!person.planEndTime) {
              console.error(`❌ [数据验证] 人员${index + 1}缺少planEndTime:`, person)
              throw new Error(`人员${index + 1}缺少结束时间`)
            }

            // 🔧 处理设备ID，优先级：machineryId > equipmentId > 任务默认设备
            const machineryId = person.machineryId || person.equipmentId || this.taskInfo?.machineryId || null
            const workstationId = person.workstationId || this.taskInfo?.workstationId || null

            console.log(`🔧 [设备处理] 人员${index + 1}最终设备ID:`, {
              最终machineryId: machineryId,
              最终workstationId: workstationId,
              来源: person.machineryId ? 'person.machineryId' :
                   person.equipmentId ? 'person.equipmentId' :
                   this.taskInfo?.machineryId ? 'taskInfo.machineryId' : '无设备'
            })

            const dispatchItem = {
              // 🚨 关键字段：后端要求的字段名
              personnelId: personnelId,
              startTime: person.planStartTime, // 后端期望的字段名
              endTime: person.planEndTime,     // 后端期望的字段名
              dispatchQuantity: person.dispatchQuantity || person.allocatedQuantity || 1,
              priority: person.priority || "NORMAL",

              // 🔧 设备相关字段（重要修复）
              workstationId: workstationId,
              machineryId: machineryId,

              // 其他可选字段
              personnelName: person.personnelName || person.userName || person.realName,
              remark: person.remark || `${this.taskInfo.taskName}派工`
            }

            // 🔧 如果有设备信息，添加设备名称用于后端记录
            if (machineryId) {
              const equipment = this.equipmentList.find(eq => eq.machineryId === machineryId)
              if (equipment) {
                dispatchItem.machineryName = equipment.machineryName
                dispatchItem.machineryCode = equipment.machineryCode
              }
            }

            console.log(`🔧 [数据构建] 人员${index + 1} ${person.personnelName || person.userName} 的最终派工数据:`, dispatchItem)
            return dispatchItem
          })
        }

        console.log('🔧 [数据构建] confirmData构建完成:', confirmData)

        console.log('🚀 [API调用] 准备发送批量工时派工请求')
        console.log('🚀 [API调用] 请求URL: /mes/dispatch/batch-work-hour-dispatch')
        console.log('🚀 [API调用] 请求方法: POST')
        console.log('🚀 [API调用] 请求数据:', JSON.stringify(confirmData, null, 2))

        let result
        try {
          console.log('⏳ [API调用] 开始执行 batchWorkHourDispatch...')
          result = await batchWorkHourDispatch(confirmData)
          console.log('✅ [API调用] batchWorkHourDispatch 调用成功，收到响应')
        } catch (apiError) {
          console.error('❌ [API调用] batchWorkHourDispatch 调用失败:', apiError)
          console.log('❌ [API错误] apiError.name:', apiError.name)
          console.log('❌ [API错误] apiError.message:', apiError.message)
          console.log('❌ [API错误] apiError.response:', apiError.response)
          console.log('❌ [API错误] apiError.request:', apiError.request)
          console.log('❌ [API错误] apiError.stack:', apiError.stack)
          throw apiError  // 重新抛出错误，由外层catch处理
        }

        console.log('📥 [API响应] ===== 批量工时派工API完整返回结果 =====')
        console.log('📥 [API响应] HTTP状态码:', result.status || '未知')
        console.log('📥 [API响应] 完整响应对象:', JSON.stringify(result, null, 2))
        console.log('📥 [API响应] result.code:', result.code)
        console.log('📥 [API响应] result.msg:', result.msg)
        console.log('📥 [API响应] result.data:', result.data)

        // 详细解析业务状态字段 - batchWorkHourDispatch返回格式
        if (result.data) {
          console.log('📥 [API响应] 批量派工状态详细分析:')
          console.log('  - successCount:', result.data.successCount)
          console.log('  - failedCount:', result.data.failedCount)
          console.log('  - results:', result.data.results)
        }
        console.log('📥 [API响应] =============================================')

        if (result.code === 200) {
          console.log('✅ [业务逻辑] HTTP状态码200，进入成功分支处理')

          // 🔧 重要修复：检查业务逻辑状态字段（batchWorkHourDispatch数据结构）
          const successCount = result.data?.successCount || 0
          const failedCount = result.data?.failedCount || 0
          const hasFailures = failedCount > 0

          console.log('✅ [业务逻辑] 关键状态字段检查:', {
            hasFailures: hasFailures,
            failedCount: failedCount,
            successCount: successCount,
            '业务成功判定': !hasFailures && failedCount === 0 && successCount > 0
          })

          // 🚨 关键修复：检查是否有业务逻辑失败
          if (hasFailures || failedCount > 0) {
            console.error('🚨🚨🚨 [业务逻辑] 检测到业务逻辑失败！！！')
            console.error('🚨 [业务逻辑] hasFailures:', hasFailures)
            console.error('🚨 [业务逻辑] failedCount:', failedCount)
            console.error('🚨 [业务逻辑] 即使HTTP状态200，也需要按失败处理')
            console.error('🚨 [业务逻辑] 准备阻止对话框关闭...')

            // 处理为失败情况
            if (personnelTableView) {
              this.selectedPersonnelList.forEach(person => {
                const personnelId = person.personnelId || person.userId
                personnelTableView.updateDispatchResult(personnelId, 'failed', '派工创建失败')
              })
            }

            // 🚨 显示详细的失败信息（batchWorkHourDispatch数据结构）
            let errorDetails = ''
            if (result.data?.results && result.data.results.length > 0) {
              const failedResults = result.data.results.filter(item => !item.success)
              errorDetails = failedResults.map(item => item.message || '派工创建失败').join('\n')
            } else {
              errorDetails = '派工创建失败'
            }

            console.error('🚨 [错误详情] 派工失败原因:', errorDetails)

            // 🔧 使用原有的错误提示模式
            this.showDispatchError = true
            this.dispatchError = `派工创建失败！失败 ${failedCount} 条，成功 ${successCount} 条\n\n详细错误:\n${errorDetails}\n\n💡 请检查上述错误信息，修正后重新提交。`
            this.dispatchErrorTitle = "派工创建失败"

            console.error('🚨🚨🚨 [业务逻辑] 即将执行return，阻止对话框关闭！！！')
            return // 🚨 关键：不关闭对话框，让用户看到失败信息并可以修正
          }

          console.log('✅ [业务逻辑] 业务逻辑验证通过，真正的成功状态')
          // 🔧 派工创建成功：根据批量处理结果更新人员状态
          console.log('=== 批量派工创建结果 ===', result)

          if (personnelTableView) {
            // 根据batchWorkHourDispatch的返回结构处理
            if (result.data?.results && result.data.results.length > 0) {
              result.data.results.forEach(resultItem => {
                const person = this.selectedPersonnelList.find(p =>
                  (p.personnelId || p.userId) === resultItem.personnelId
                )
                if (person) {
                  const personnelId = person.personnelId || person.userId
                  if (resultItem.success) {
                    personnelTableView.updateDispatchResult(personnelId, 'success', '派工创建成功')
                    console.log(`设置人员 ${person.personnelName || person.userName} 派工创建状态为成功，派工ID: ${resultItem.dispatchId}`)
                  } else {
                    personnelTableView.updateDispatchResult(personnelId, 'failed', resultItem.message || '派工创建失败')
                    console.log(`设置人员 ${person.personnelName || person.userName} 派工创建状态为失败: ${resultItem.message}`)
                  }
                }
              })
            } else {
              // 如果没有详细结果，根据成功数量标记所有人员为成功
              this.selectedPersonnelList.forEach(person => {
                const personnelId = person.personnelId || person.userId
                personnelTableView.updateDispatchResult(personnelId, 'success', '派工创建成功')
              })
            }
          }

          // 显示批量处理结果消息
          const total = this.selectedPersonnelList.length

          if (failedCount === 0) {
            this.$message.success(`派工创建成功！总计 ${total} 条，全部创建成功`)
          } else if (successCount === 0) {
            this.$message.error(`派工创建失败！总计 ${total} 条，全部创建失败`)
          } else {
            this.$message.warning(`派工创建完成！总计 ${total} 条，成功 ${successCount} 条，失败 ${failedCount} 条`)
          }

          // 🔧 只有真正成功时才发送成功事件和关闭对话框
          console.log('✅ [对话框] 真正成功，准备关闭对话框')
          this.$emit('dispatch-success', result)
          this.handleClose()
        } else {
          console.error('❌ [HTTP错误] 非200状态码，状态码:', result.code)
          console.error('❌ [HTTP错误] 错误信息:', result.msg)
          console.error('❌ [HTTP错误] 详细数据:', result.data)

          // 🔧 关键修复：即使是500错误，也要检查data中的详细错误信息
          const successCount = result.data?.successCount || 0
          const failedCount = result.data?.failedCount || 0

          // 🚨 显示详细的失败信息（处理500错误中的results）
          let errorDetails = ''
          if (result.data?.results && result.data.results.length > 0) {
            const failedResults = result.data.results.filter(item => !item.success)
            errorDetails = failedResults.map(item => item.message || '派工创建失败').join('\n')
          } else {
            errorDetails = result.msg || '派工创建失败'
          }

          console.error('❌ [错误详情] 详细失败原因:', errorDetails)

          // 🔧 更新人员状态 - 根据results中的详细信息
          if (personnelTableView && result.data?.results) {
            result.data.results.forEach(resultItem => {
              const person = this.selectedPersonnelList.find(p =>
                (p.personnelId || p.userId) === resultItem.personnelId
              )
              if (person) {
                const personnelId = person.personnelId || person.userId
                const errorMsg = resultItem.message || '派工创建失败'
                personnelTableView.updateDispatchResult(personnelId, 'failed', errorMsg)
                console.error(`❌ 设置人员 ${person.personnelName || person.userName} 状态为失败: ${errorMsg}`)
              }
            })
          } else if (personnelTableView) {
            // 如果没有详细results，使用通用错误信息
            this.selectedPersonnelList.forEach(person => {
              const personnelId = person.personnelId || person.userId
              if (personnelId) {
                personnelTableView.updateDispatchResult(personnelId, 'failed', result.msg || '派工创建失败')
              }
            })
          }

          // 🔧 使用原有的错误提示模式显示详细错误
          this.showDispatchError = true
          this.dispatchError = `派工创建失败！失败 ${failedCount} 条，成功 ${successCount} 条\n\n详细错误:\n${errorDetails}\n\n💡 请检查上述错误信息，修正后重新提交。`
          this.dispatchErrorTitle = "派工创建失败"

          console.error('❌ [HTTP错误] 不关闭对话框，显示详细错误信息')
          // 注意：这里不要调用this.handleClose()，保持对话框打开
        }

      } catch (error) {
        debugError('[WorkHourDispatchDialog] 派工提交异常:', error)
        console.log('=== 捕获到的完整异常对象 ===', error)
        console.log('=== 异常对象详细分析 ===')
        console.log('error.name:', error.name)
        console.log('error.message:', error.message)
        console.log('error.stack:', error.stack)
        console.log('error.response存在:', !!error.response)
        console.log('error.request存在:', !!error.request)
        console.log('error.config存在:', !!error.config)

        // 详细输出error对象的所有属性
        console.log('=== error对象所有属性 ===')
        for (let key in error) {
          try {
            console.log(`error.${key}:`, error[key])
          } catch (e) {
            console.log(`error.${key}: [无法输出]`)
          }
        }

        // 🔧 分析异常对象结构，提取详细错误信息
        let detailedErrorInfo = null
        let errorMessage = '派工提交异常'
        let errorCode = 'EXCEPTION'

        // 检查是否是Axios响应错误
        if (error.response) {
          console.log('=== Axios响应错误详情 ===')
          console.log('响应状态:', error.response.status)
          console.log('响应数据:', error.response.data)

          const responseData = error.response.data
          if (responseData) {
            errorMessage = responseData.msg || responseData.message || errorMessage
            errorCode = responseData.code || error.response.status
            detailedErrorInfo = responseData

            // 🔧 如果500错误中包含详细的results信息，提取并显示
            if (responseData.data && responseData.data.results) {
              console.log('=== 提取500错误中的详细结果信息 ===')
              const results = responseData.data.results
              const errorDetails = []

              results.forEach((result, index) => {
                if (result.status === 'failed' && result.message) {
                  errorDetails.push(`人员${index + 1}: ${result.message}`)
                } else if (result.error) {
                  errorDetails.push(`人员${index + 1}: ${result.error}`)
                }
              })

              if (errorDetails.length > 0) {
                errorMessage = `批量派工失败:\n${errorDetails.join('\n')}`
              }
            }
          }
        } else if (error.request) {
          console.log('=== 网络请求错误 ===')
          errorMessage = '网络连接失败，请检查网络连接'
          errorCode = 'NETWORK_ERROR'
        } else {
          console.log('=== 其他类型错误 ===')
          console.log('检查error.responseData:', error.responseData)

          // 🔧 重要修复：从request.js抛出的异常中提取responseData
          if (error.responseData) {
            console.log('=== 从error.responseData提取详细错误信息 ===')
            const responseData = error.responseData
            detailedErrorInfo = responseData

            errorMessage = responseData.msg || responseData.message || errorMessage
            errorCode = responseData.code || 'EXCEPTION'

            // 🎯 关键修复：提取详细的results信息
            if (responseData.data && responseData.data.results) {
              console.log('=== 提取详细结果信息 ===')
              const results = responseData.data.results
              const errorDetails = []

              results.forEach((result, index) => {
                if (!result.success && result.message) {
                  // 清理时间格式，使其更易读
                  const cleanMessage = result.message
                    .replace(/Thu Sep \d+ /g, '')
                    .replace(/Fri Sep \d+ /g, '')
                    .replace(/CST \d+/g, '')
                    .replace(/~/g, ' 至 ')
                  errorDetails.push(`人员${result.personnelId}: ${cleanMessage}`)
                }
              })

              if (errorDetails.length > 0) {
                errorMessage = `批量派工失败，详细信息:\n${errorDetails.join('\n')}`
              }
            }
          } else {
            errorMessage = error.message || errorMessage
          }
        }

        // 🔧 异常情况：更新所有选中人员状态为"派工失败"
        const personnelTable = this.$refs.personnelTable
        const personnelTableView = personnelTable?.$refs?.personnelTableView

        if (personnelTableView) {
          this.selectedPersonnelList.forEach(person => {
            const personnelId = person.personnelId || person.userId
            personnelTableView.updateDispatchResult(personnelId, 'failed', errorMessage)
          })
        }

        // 🔧 构建增强的错误结果对象
        const errorResult = {
          success: false,
          message: errorMessage,
          error: error,
          code: errorCode,
          timestamp: new Date().toLocaleString('zh-CN'),
          data: detailedErrorInfo,
          responseStatus: error.response?.status,
          responseData: error.response?.data || error.responseData  // 关键修复：同时支持两种数据源
        }

        console.log('=== 最终错误结果对象 ===', errorResult)
        console.log('=== 即将调用showDispatchErrorMessage ===')
        console.log('传入errorMessage:', errorMessage)
        console.log('传入errorResult.responseData:', errorResult.responseData)

        this.showDispatchErrorMessage(errorMessage, errorResult)
      }
    },

    /**
     * 重试加载数据
     */
    retryLoadData() {
      if (this.dataManagement) {
        this.dataManagement.retryLoadData(this.taskInfo)
      }
    },

    /**
     * Phase 1: 批量操作方法
     */

    /**
     * 设置快速时间
     * @param {String} type - 时间类型
     */


    /**
     * 数量变化时的处理
     */
    onQuantityChange(value) {
      if (value && this.selectedPersonnelList.length > 0) {
        const perPerson = Math.ceil(value / this.selectedPersonnelList.length)
        // 调试日志已移除
      }
    },

    /**
     * 格式化日期时间
     */
    formatDateTime(date) {
      return formatDateTime(date);
    },

    /**
     * 格式化时间为HH:mm:ss格式
     */
    formatTimeOnly(date) {
      return formatTimeOnly(date);
    },

    /**
     * 处理QuickBatchToolbar的应用设置事件
     * @param {Object} settingsData - 设置数据
     */
    handleQuickBatchToolbarApply(settingsData) {
      const {
        startTime,
        endTime,
        quantity,
        equipmentId,
        applyMode,
        distributionMode,
        targetPersonnelList
      } = settingsData

      // 更新主组件的状态
      this.quickStartTime = startTime
      this.quickEndTime = endTime
      this.quickBatchQuantity = quantity
      this.quickEquipmentId = equipmentId
      this.quickApplyMode = applyMode
      this.quickDistributionMode = distributionMode

      // 调用原有的批量设置逻辑
      this.applyQuickBatchSettings()
    },

    /**
     * 处理QuickBatchToolbar的时间变化事件
     * @param {Object} timeData - 时间数据
     */
    handleQuickTimeChange(timeData) {
      this.quickStartTime = timeData.startTime
      this.quickEndTime = timeData.endTime

      // 时间变化逻辑已移至QuickBatchToolbar组件中处理
    },

    /**
     * 应用批量快捷设置
     */
    /**
     * 切换到批量设置模式
     */
    switchToBatchMode() {
      this.activeTab = 'batch'
      this.$nextTick(() => {
        // 确保BatchSettingPanel组件已挂载
        if (this.$refs.batchSettingPanel) {
          // 可以在这里做一些初始化工作
          this.$message.success(`已切换到批量设置模式，当前选择 ${this.selectedPersonnelList.length} 名人员`)
        }
      })
    },

    /**
     * 🔧 新增：自动选中有排班但未被选中的人员
     */
    autoSelectScheduledPersonnel() {
      if (!this.filteredPersonnelList || this.filteredPersonnelList.length === 0) {
        return
      }

      debugLog('[快捷设置] 检查是否需要自动选中有排班的人员')

      // 获取当前已选中人员的ID列表
      const selectedPersonnelIds = new Set(
        this.selectedPersonnelList.map(p => p.personnelId || p.userId).filter(Boolean)
      )

      // 找出有排班但未被选中的人员
      const scheduledButUnselected = this.filteredPersonnelList.filter(personnel => {
        const personnelId = personnel.personnelId || personnel.userId
        if (!personnelId) return false

        // 如果已经被选中，跳过
        if (selectedPersonnelIds.has(personnelId)) return false

        // 检查是否有排班：hasSchedule为true 或 有排班时间信息
        const hasSchedule = personnel.hasSchedule ||
                           (personnel.shiftStartTime && personnel.shiftEndTime) ||
                           (personnel.shiftSchedule && personnel.shiftSchedule !== '无排班')

        debugLog(`[快捷设置] 人员${personnel.personnelName || personnel.realName}(${personnelId}) 排班状态:`, {
          hasSchedule: personnel.hasSchedule,
          shiftStartTime: personnel.shiftStartTime,
          shiftEndTime: personnel.shiftEndTime,
          shiftSchedule: personnel.shiftSchedule,
          finalHasSchedule: hasSchedule
        })

        return hasSchedule
      })

      if (scheduledButUnselected.length > 0) {
        debugLog(`[快捷设置] 发现${scheduledButUnselected.length}个有排班但未选中的人员，自动选中:`,
          scheduledButUnselected.map(p => p.personnelName || p.realName))

        // 将有排班的人员添加到选中列表
        const updatedSelection = [...this.selectedPersonnelList, ...scheduledButUnselected]

        // 🔧 关键修复：为新添加的人员设置默认时间
        this.selectedPersonnelList = this.ensurePersonnelHaveDefaultTimes(updatedSelection)

        // 同步到PersonnelTable的选择状态
        if (this.$refs.personnelTable && this.$refs.personnelTable.updateSelection) {
          this.$refs.personnelTable.updateSelection(updatedSelection)
        }

        // 显示提示消息
        this.$message.info(`自动选中了${scheduledButUnselected.length}名有排班的人员`)
      } else {
        debugLog('[快捷设置] 所有有排班的人员都已被选中')
      }
    },

    applyQuickBatchSettings() {
      // 验证逻辑已移至QuickBatchToolbar组件中
      // 使用工具函数执行批量设置逻辑

      // 🔧 关键调试：先检查 filteredPersonnelList 是否正确
      // console.log('🔧 [快捷设置] 开始应用，当前状态:', {
      //   filteredPersonnelList长度: this.filteredPersonnelList ? this.filteredPersonnelList.length : 0,
      //   filteredPersonnelList内容: this.filteredPersonnelList ? this.filteredPersonnelList.map(p => ({
      //     id: p.userId || p.personnelId,
      //     name: p.personnelName || p.realName || p.nickName
      //   })) : [],
      //   selectedPersonnelList长度: this.selectedPersonnelList ? this.selectedPersonnelList.length : 0
      // })

      // 🔧 核心原则：
      // 1. 有筛选条件时 → 应用范围最大就是 filteredPersonnelList
      // 2. 没有筛选条件时 → 应用范围才是全部
      // 3. 有选中时 → 只应用选中的（但必须在筛选范围内）
      // 4. 无选中时 → 自动选中筛选范围内的所有记录

      // 获取当前筛选列表的ID集合（用Set提高查找效率）
      const currentFilteredIds = new Set(
        this.filteredPersonnelList.map(p => p.userId || p.personnelId).filter(Boolean)
      )

      // 🔧 关键检查：严格验证选中的人员是否在当前筛选范围内
      // 不能只依赖selectedPersonnelList，必须从filteredPersonnelList中找到对应的完整对象
      const validSelectedPersonnel = this.filteredPersonnelList.filter(person => {
        const personId = person.userId || person.personnelId
        // 检查这个人是否被选中
        const isSelected = this.selectedPersonnelList.some(selected => {
          const selectedId = selected.userId || selected.personnelId
          return selectedId === personId
        })
        return isSelected
      })

      // console.log('🔧 [快捷设置] 筛选验证:', {
      //   原始选中数: this.selectedPersonnelList.length,
      //   当前筛选数: this.filteredPersonnelList.length,
      //   有效选中数: validSelectedPersonnel.length,
      //   筛选ID集合大小: currentFilteredIds.size
      // })

      let targetSelection = []

      // 判断是否需要自动选中
      if (validSelectedPersonnel.length > 0) {
        // 有选中的人员在当前筛选范围内，使用这些人员
        targetSelection = validSelectedPersonnel
        // console.log(`🔧 [快捷设置] 使用 ${validSelectedPersonnel.length} 个在筛选范围内的选中人员`)

        // 🔧 关键提示：如果有选中的人员不在筛选范围内，给出明确提示
        if (this.selectedPersonnelList.length > validSelectedPersonnel.length) {
          const excludedCount = this.selectedPersonnelList.length - validSelectedPersonnel.length
          const excludedNames = this.selectedPersonnelList
            .filter(selected => {
              const selectedId = selected.userId || selected.personnelId
              return !currentFilteredIds.has(selectedId)
            })
            .map(p => p.personnelName || p.realName || p.nickName || '未知')
            .slice(0, 3) // 最多显示3个名字

          const nameDisplay = excludedNames.length > 0 ? `（${excludedNames.join('、')}${excludedCount > 3 ? '等' : ''}）` : ''
          this.$message.warning(`${excludedCount} 个选中人员${nameDisplay}不在当前筛选范围内，将被忽略`)
        }
      } else {
        // 没有有效的选中人员，自动选中当前筛选的所有记录
        // console.log('🔧 [快捷设置] 没有在筛选范围内的选中记录，自动选中当前筛选的所有人员')

        targetSelection = [...this.filteredPersonnelList]

        // 更新选择状态
        // 🔧 关键修复：为选中的人员设置默认时间
        this.selectedPersonnelList = this.ensurePersonnelHaveDefaultTimes(targetSelection)

        // 同步到PersonnelTable
        if (this.$refs.personnelTable && this.$refs.personnelTable.updateSelection) {
          this.$refs.personnelTable.updateSelection(targetSelection)
        }

        this.$message.info(`已自动选中当前筛选的 ${targetSelection.length} 名人员`)
      }

      // 保存选择状态
      const savedSelection = [...targetSelection]
      const savedSelectionIds = savedSelection.map(p => p.userId || p.personnelId).filter(Boolean)

      // 🔧 关键优化：获取组件引用
      const personnelTableRef = this.$refs.personnelTable

      // 1. 选择目标人员（现在使用 'selected' 模式，因为我们已经处理了选择逻辑）
      const targetPersonnel = selectTargetPersonnel(
        'selected',  // 始终使用 selected 模式，因为我们上面已经处理了自动选择
        this.filteredPersonnelList,
        targetSelection  // 使用目标选择列表
      )

      // 2. 构建设置参数
      // console.log('🔧 [快捷设置] 准备构建设置参数，时间值:', {
      //   quickStartTime: this.quickStartTime,
      //   quickEndTime: this.quickEndTime,
      //   quickBatchQuantity: this.quickBatchQuantity,
      //   quickEquipmentId: this.quickEquipmentId,
      //   quickDistributionMode: this.quickDistributionMode
      // })

      const settings = buildBatchSettings({
        quickStartTime: this.quickStartTime,
        quickEndTime: this.quickEndTime,
        quickBatchQuantity: this.quickBatchQuantity,
        quickEquipmentId: this.quickEquipmentId,
        quickDistributionMode: this.quickDistributionMode
      }, targetPersonnel)

      // console.log('🔧 [快捷设置] 构建后的设置参数:', settings)

      // 🔧 修复：确保PersonnelTable引用存在并且方法可用
      // const personnelTableRef = this.$refs.personnelTable  // 已在上面定义
      let calculateStandardTimeForPersonnel = null
      let getWorkstationEquipmentList = null

      if (personnelTableRef) {
        calculateStandardTimeForPersonnel = personnelTableRef.calculateStandardTimeForPersonnel
        getWorkstationEquipmentList = personnelTableRef.getWorkstationEquipmentList

        // 添加调试日志
        debugLog('[快捷设置] PersonnelTable引用状态:', {
          hasRef: !!personnelTableRef,
          hasCalculateFunc: !!calculateStandardTimeForPersonnel,
          hasGetEquipmentFunc: !!getWorkstationEquipmentList,
          equipmentId: this.quickEquipmentId
        })
      } else {
        debugWarn('[快捷设置] PersonnelTable组件引用不存在，标准工时计算将被跳过')
      }

      // 3. 应用批量设置
      const result = applyBatchQuickSettings({
        targetPersonnelList: targetPersonnel,
        settings,
        dataManagement: this.dataManagement,
        filteredPersonnelList: this.filteredPersonnelList,
        updatePersonnelData: this.$set,
        updatePersonnelDispatchData: personnelTableRef?.updatePersonnelDispatchData?.bind(personnelTableRef),
        personnelEquipmentMap: personnelTableRef?.personnelEquipmentMap,
        personnelStandardTimeMap: personnelTableRef?.personnelStandardTimeMap,
        calculateStandardTimeForPersonnel: calculateStandardTimeForPersonnel,
        getWorkstationEquipmentList: getWorkstationEquipmentList,
        // 🔧 新增：传递事件委托相关参数，确保数量变化时触发完整业务逻辑
        eventDelegation: personnelTableRef?.eventDelegation,
        createCommonContext: personnelTableRef?.createCommonContext?.bind(personnelTableRef),
        eventHandlers: personnelTableRef?.eventHandlers,
        $set: this.$set,
        $delete: this.$delete
      })

      // 🔧 关键修复：快捷设置后同步数量和时间到PersonnelTableView的映射表
      if (personnelTableRef) {
        const tableView = personnelTableRef.$refs.personnelTableView
        if (tableView) {
          targetPersonnel.forEach(person => {
            const personnelId = person.personnelId || person.userId
            if (personnelId) {
              // 同步数量到quantityMap
              if (tableView.quantityMap) {
                if (settings.dispatchQuantity > 0) {
                  // 设置数量时，同步到quantityMap
                  this.$set(tableView.quantityMap, personnelId, settings.dispatchQuantity)
                  // console.log(`[快捷设置] 同步数量到quantityMap - 人员ID: ${personnelId}, 姓名: ${person.personnelName || person.userName}, 数量: ${settings.dispatchQuantity}`)
                } else if (settings.equipmentId === null) {
                  // 清空设备时，也清空quantityMap中的数量
                  this.$delete(tableView.quantityMap, personnelId)
                  // console.log(`[快捷设置] 清空quantityMap中的数量 - 人员ID: ${personnelId}, 姓名: ${person.personnelName || person.userName}`)
                }
              }

              // 🔧 关键修复：同步时间到timeMap
              if (tableView.timeMap) {
                // 确保timeMap中有该人员的条目
                if (!tableView.timeMap[personnelId]) {
                  this.$set(tableView.timeMap, personnelId, {
                    planStartTime: '',
                    planEndTime: ''
                  })
                }

                // 更新时间值
                if (settings.planStartTime) {
                  this.$set(tableView.timeMap[personnelId], 'planStartTime', settings.planStartTime)
                  // console.log(`[快捷设置] 同步开始时间到timeMap - 人员ID: ${personnelId}, 姓名: ${person.personnelName || person.userName}, 时间: ${settings.planStartTime}`)
                }
                if (settings.planEndTime) {
                  this.$set(tableView.timeMap[personnelId], 'planEndTime', settings.planEndTime)
                  // console.log(`[快捷设置] 同步结束时间到timeMap - 人员ID: ${personnelId}, 姓名: ${person.personnelName || person.userName}, 时间: ${settings.planEndTime}`)
                }
              }

              // 🔧 关键修复：同步更新dispatchInfo以更新显示控件
              // 提取时间部分（HH:mm:ss）
              const startTime = settings.planStartTime ? (settings.planStartTime.split(' ')[1] || settings.planStartTime) : ''
              const endTime = settings.planEndTime ? (settings.planEndTime.split(' ')[1] || settings.planEndTime) : ''

              // 创建新的dispatchInfo对象以触发Vue响应式更新
              const newDispatchInfo = {
                startTime: startTime,
                endTime: endTime,
                quantity: person.dispatchInfo?.quantity || 0,
                _updateKey: Date.now()
              }

              // 使用$set设置新对象
              this.$set(person, 'dispatchInfo', newDispatchInfo)

              // console.log(`[快捷设置] 更新dispatchInfo - 人员: ${person.personnelName || person.userName}, 开始: ${startTime}, 结束: ${endTime}`)
            }
          })
        }
      }

      // 4. 更新强制刷新key
      this.quickSettingsUpdateKey = createForceUpdateKey()

      // 5. 显示成功消息
      this.$message.success(`已为 ${result.successCount} 人应用快捷设置`)

      // 6. 🔧 关键修复：保持原有的选择状态，不要根据排班信息过滤
      // 原代码会过滤掉没有排班信息的人员，导致选择状态丢失
      // const selectablePersonnel = filterSelectablePersonnel(targetPersonnel)
      // this.selectedPersonnelList = [...selectablePersonnel]

      // 🔧 关键优化：保持选择状态不变
      // 不要修改selectedPersonnelList，让它保持原样

      // 确保选择状态在更新后能正确显示
      this.$nextTick(() => {
        // 确保PersonnelTable的选择状态正确
        if (personnelTableRef) {
          // 从当前列表中找到仍然有效的选中人员
          const validSelection = this.filteredPersonnelList.filter(p => {
            const id = p.userId || p.personnelId
            return savedSelectionIds.includes(id)
          })

          // 确保选择列表是最新的对象引用
          this.selectedPersonnelList = validSelection

          // 更新PersonnelTable的内部状态
          if (personnelTableRef.updateSelection) {
            personnelTableRef.updateSelection(validSelection)
          }

          // 延迟一下再同步到表格视图，确保数据已更新
          setTimeout(() => {
            const tableView = personnelTableRef.$refs.personnelTableView
            if (tableView && tableView.$refs.personnelTable) {
              const table = tableView.$refs.personnelTable

              // 遍历所有需要选中的人员
              validSelection.forEach(person => {
                // 在当前显示的列表中找到对应的行
                const row = this.filteredPersonnelList.find(p =>
                  (p.userId || p.personnelId) === (person.userId || person.personnelId)
                )
                if (row) {
                  // 确保该行被选中
                  table.toggleRowSelection(row, true)
                }
              })
            }

            debugLog('✅ [快捷设置] 选择状态已保持:', {
              originalCount: savedSelection.length,
              maintainedCount: validSelection.length
            })
          }, 50)
        }
      })

      debugLog('🎯 [快捷设置] 应用完成，选择状态已保持:', {
        totalTargetCount: targetPersonnel.length,
        selectedCount: savedSelection.length,
        selectedCount: this.selectedPersonnelList.length,
        successCount: result.successCount,
        failedCount: result.failedCount
      })

      // 7. UI更新（不使用强制更新，避免影响选择状态）
      this.$nextTick(() => {
        // 🔧 关键修复：不要使用$forceUpdate()，这会导致选择状态丢失
        // const personnelTableRef = this.$refs.personnelTable
        // if (personnelTableRef) {
        //   if (personnelTableRef.$forceUpdate) {
        //     personnelTableRef.$forceUpdate()
        //   }
        //   if (personnelTableRef.forceRefresh) {
        //     personnelTableRef.forceRefresh()
        //   }
        // }

        const personnelTableRef = this.$refs.personnelTable
        if (personnelTableRef) {
          // 🔧 新增：重新计算所有影响人员的派工工时
          debugLog('[快捷设置] 开始重新计算派工工时，影响人员数量:', targetPersonnel.length)

          targetPersonnel.forEach((personnel, index) => {
            if (personnel && (personnel.personnelId || personnel.userId)) {
              debugLog(`[快捷设置] 第${index + 1}个人员 ${personnel.personnelName || personnel.realName} 数据状态:`, {
                personnelId: personnel.personnelId || personnel.userId,
                planStartTime: personnel.planStartTime,
                planEndTime: personnel.planEndTime,
                hasDispatchInfo: !!personnel.dispatchInfo,
                dispatchInfo: personnel.dispatchInfo
              })

              // 触发单个人员的派工工时重新计算
              if (personnelTableRef.updatePersonnelDispatchData) {
                personnelTableRef.updatePersonnelDispatchData(
                  personnel.personnelId || personnel.userId,
                  personnel
                )
              }

              debugLog(`[快捷设置] 已触发人员${personnel.personnelName || personnel.realName}的派工数据更新`)
            }
          })

          // 触发整体统计更新
          if (personnelTableRef.triggerStatisticsUpdate) {
            personnelTableRef.triggerStatisticsUpdate('quick batch settings applied')
          }

          // 🔧 关键修复：不要强制更新子组件，避免影响选择状态
          // if (personnelTableRef.$children) {
          //   personnelTableRef.$children.forEach(child => {
          //     if (child.$options.name === 'PersonnelCard') {
          //       child.$forceUpdate()
          //     }
          //   })
          // }
        }

        // 🔧 关键修复：不要强制更新主组件，避免影响选择状态
        // this.$forceUpdate()

        // 更新响应式key（这个是安全的，只影响表格的key属性）
        if (this.tableKey !== undefined) {
          this.tableKey = Date.now()
        }

        // 通知数据管理层
        if (this.dataManagement && this.dataManagement.triggerUpdate) {
          this.dataManagement.triggerUpdate()
        }

        // 强制更新DOM
        this.$nextTick(() => {
          const allCards = this.$el.querySelectorAll('.personnel-card')
          allCards.forEach((cardEl) => {
            const currentKey = cardEl.getAttribute('data-force-update-key') || '0'
            cardEl.setAttribute('data-force-update-key', (parseInt(currentKey) + 1).toString())
          })
        })
      })
    },

    /**
     * 应用批量设置到选中的人员（旧方法，保留兼容）
     */
    applyBatchSettings() {
      // 调试日志已移除

      // 验证批量设置
      if (!this.validateBatchSettings()) {
        return
      }

      // 确认批量应用
      const selectedCount = this.selectedPersonnelList.length
      this.$confirm(
        `确认将批量设置应用到 ${selectedCount} 个选中的人员吗？`,
        '批量派工确认',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        }
      ).then(() => {
        // 执行批量派工
        this.executeBatchDispatch()
      }).catch(() => {
        // 调试日志已移除
      })
    },

    /**
     * 验证批量设置
     */
    validateBatchSettings() {
      // 检查是否有选中人员
      if (!this.selectedPersonnelList || this.selectedPersonnelList.length === 0) {
        this.$message.warning('请先选择要批量派工的人员')
        return false
      }

      // 检查时间设置
      if (!this.batchForm.planStartTime || !this.batchForm.planEndTime) {
        this.$message.warning('请设置计划开始和结束时间')
        return false
      }

      // 检查时间逻辑
      const startTime = new Date(this.batchForm.planStartTime)
      const endTime = new Date(this.batchForm.planEndTime)
      if (startTime >= endTime) {
        this.$message.warning('开始时间必须早于结束时间')
        return false
      }

      // 检查派工数量
      if (!this.batchForm.dispatchQuantity || this.batchForm.dispatchQuantity <= 0) {
        this.$message.warning('请输入有效的派工数量')
        return false
      }

      // 检查设备选择（如果启用了设备选择）
      if (this.batchForm.requireEquipment && !this.batchForm.equipmentId) {
        this.$message.warning('请选择设备')
        return false
      }

      return true
    },

    /**
     * 执行批量派工
     */
    executeBatchDispatch() {
      debugLog('执行批量派工', {
        personnel: this.selectedPersonnelList,
        settings: this.batchForm
      })

      // 准备批量派工数据
      const batchDispatchData = this.selectedPersonnelList.map(person => ({
        taskId: this.task.taskId,
        personnelId: person.personnelId,
        planStartTime: this.batchForm.planStartTime,
        planEndTime: this.batchForm.planEndTime,
        dispatchQuantity: this.batchForm.dispatchQuantity,
        equipmentId: this.batchForm.equipmentId,
        specialRequirements: this.batchForm.specialRequirements,
        // 计算工时
        standardWorkHours: this.calculateStandardHours(
          this.batchForm.planStartTime,
          this.batchForm.planEndTime
        )
      }))

      // TODO: 调用批量派工API
      this.$message.success(`成功为 ${this.selectedPersonnelList.length} 个人员创建派工单`)

      // 刷新人员列表
      this.$refs.personnelTable && this.$refs.personnelTable.refreshData()

      // 清空选择
      this.selectedPersonnelList = []
      if (this.personnelSelection) {
        // 创建一个安全的emit函数
        const emitFn = (eventName, data) => {
          this.$emit(eventName, data)
        }
        this.personnelSelection.handlePersonnelSelectionChange([], emitFn)
      }
      // 批量模式已移除

      // 折叠批量设置面板
      this.activePanels = []
    },

    /**
     * 使用班次模板快速设置时间
     */
    useShiftTemplate() {
      // 调试日志已移除

      // 获取当前班次信息
      const currentShift = this.getCurrentShift()
      if (!currentShift) {
        this.$message.warning('未找到当前班次信息')
        return
      }

      // 应用班次时间
      this.batchForm.planStartTime = currentShift.startTime
      this.batchForm.planEndTime = currentShift.endTime

      this.$message.success('已应用当前班次时间')
    },



    /**
     * 获取当前班次信息
     */
    getCurrentShift() {
      return getCurrentShift();
    },

    /**
     * 计算标准工时
     */
    calculateStandardHours(startTime, endTime) {
      return calculateStandardHours(startTime, endTime);
    },

    /**
     * Phase 1: 键盘快捷键支持
     */

    /**
     * 添加键盘快捷键监听
     */

    // 🔧 确保人员列表中的所有人员都有默认时间
    ensurePersonnelHaveDefaultTimes(personnelList) {
      if (!personnelList || personnelList.length === 0) {
        return [];
      }

      const now = new Date();

      // 🔧 使用更可靠的时间格式化方法，避免formatDateTime返回空字符串
      const getReliableTimeString = (date) => {
        if (!date || isNaN(date.getTime())) {
          date = new Date(); // 如果传入无效日期，使用当前时间
        }
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const seconds = String(date.getSeconds()).padStart(2, '0');
        return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
      };

      const formattedNow = getReliableTimeString(now);
      const formattedEndTime = getReliableTimeString(new Date(now.getTime() + 8 * 60 * 60 * 1000));

      console.log('🔧 [时间生成] 默认时间生成过程:', {
        now: now,
        formattedNow: formattedNow,
        formattedEndTime: formattedEndTime,
        taskStartTime: this.taskInfo?.planStartTime,
        taskEndTime: this.taskInfo?.planEndTime
      });

      // 🔧 确保默认时间不为空字符串
      const defaultStartTime = (this.taskInfo?.planStartTime && this.taskInfo.planStartTime !== '')
        ? this.taskInfo.planStartTime
        : formattedNow;
      const defaultEndTime = (this.taskInfo?.planEndTime && this.taskInfo.planEndTime !== '')
        ? this.taskInfo.planEndTime
        : formattedEndTime;

      console.log('🔧 [时间生成] 最终默认时间:', {
        defaultStartTime: defaultStartTime,
        defaultEndTime: defaultEndTime
      });

      return personnelList.map(person => {
        if (!person) return null;

        const enhancedPerson = {
          ...person,
          // 🚨 重要：确保有默认派工时间，特别处理空字符串
          planStartTime: (person.planStartTime && person.planStartTime !== '') ? person.planStartTime : defaultStartTime,
          planEndTime: (person.planEndTime && person.planEndTime !== '') ? person.planEndTime : defaultEndTime,
          dispatchQuantity: person.dispatchQuantity || person.allocatedQuantity || 1
        };

        console.log(`🔧 [默认时间] 为人员 ${enhancedPerson.personnelName || enhancedPerson.userName} 设置时间:`, {
          原有开始时间: person.planStartTime,
          原有开始时间类型: typeof person.planStartTime,
          原有开始时间检查: person.planStartTime && person.planStartTime !== '',
          设置开始时间: enhancedPerson.planStartTime,
          原有结束时间: person.planEndTime,
          原有结束时间类型: typeof person.planEndTime,
          原有结束时间检查: person.planEndTime && person.planEndTime !== '',
          设置结束时间: enhancedPerson.planEndTime,
          defaultStartTime: defaultStartTime,
          defaultEndTime: defaultEndTime,
          完整原始人员: person,
          完整增强人员: enhancedPerson
        });

        return enhancedPerson;
      }).filter(person => person !== null);
    }

  },

  mounted() {
    // 调试日志已移除

    // 调试智能工具栏初始状态
    debugLog('🔧 [智能工具栏调试] 组件挂载时初始状态:', {
      selectedPersonnelCount: this.selectedPersonnelList.length,
      selectedPersonnelList: this.selectedPersonnelList,
      note: '工具栏现在根据选中人员直接显示，无需点击切换'
    })


  },

  // 🔧 新增：组件销毁前清理定时器
  beforeDestroy() {
    if (this.selectionProtectionTimer) {
      clearTimeout(this.selectionProtectionTimer)
      this.selectionProtectionTimer = null
    }

    // 🆕 清理冲突检测定时器
    if (this.timeChangeDebounceTimer) {
      clearTimeout(this.timeChangeDebounceTimer)
      this.timeChangeDebounceTimer = null
    }

    this.isTimeInteracting = false
    this.isQuantityInteracting = false
    this.conflictDetectionEnabled = false
    debugLog('🧹 [状态保护] 组件销毁前清理保护定时器和交互标志')
  }
}
</script>

<style lang="scss">
// 引入派工功能样式系统
@import '@/assets/styles/modules/personnel-dispatch/components/dispatch-dialog.scss';

// 🔧 优化版错误信息显示样式 - 使用Element UI标准
.dispatch-error-state {
  // 🔧 确保description内容正确显示换行
  .el-alert__description {
    white-space: pre-wrap;
    word-wrap: break-word;
    line-height: 1.5;
    font-size: 13px;
  }

  .error-actions {
    padding: 0 8px;
  }
}

// 🔧 冲突详情提示显示样式 - 参考派工错误提示模式
.conflict-alert-state {
  .conflict-detail-container {
    margin-top: 8px;
    
    .conflict-detail-text {
      background-color: #fffbf0;
      border: 1px solid #fdd663;
      border-radius: 4px;
      padding: 12px;
      margin: 0;
      font-family: 'Monaco', 'Menlo', 'Courier New', monospace;
      font-size: 12px;
      line-height: 1.5;
      color: #8b572a;
      white-space: pre-wrap;
      word-break: break-all;
      max-height: 200px;
      overflow-y: auto;
      
      // 美化滚动条
      &::-webkit-scrollbar {
        width: 6px;
      }
      
      &::-webkit-scrollbar-track {
        background: #f1f1f1;
        border-radius: 3px;
      }
      
      &::-webkit-scrollbar-thumb {
        background: #e1af5f;
        border-radius: 3px;
        
        &:hover {
          background: #d4a253;
        }
      }
    }
  }
}
</style>
