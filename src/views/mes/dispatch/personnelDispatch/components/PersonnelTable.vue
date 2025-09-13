<template>
  <div class="personnel-table-wrapper">
    <!-- 人员工具栏组件（集成筛选功能） -->
    <PersonnelToolbar
      :view-mode="viewMode"
      :personnel-count="filteredPersonnelList.length"
      :selected-count="selectedPersonnelIds.length"
      :personnel-list="personnelList"
      :filtered-count="filteredPersonnelList.length"
      :total-count="personnelList.length"
      @view-mode-change="handleViewModeChange"
      @filter-change="handleFilterChange"
      @select-all="selectAll"
      @invert-selection="invertSelection"
      @clear-selection="clearSelection"
      @select-by-condition="selectByCondition"
    />

    <!-- 卡片视图组件 -->
    <PersonnelCardView
      v-if="viewMode === 'card'"
      ref="personnelCardView"
      :personnel-list="filteredPersonnelList"
      :height="tableHeight"
      :quick-settings-update-key="quickSettingsUpdateKey"
      :available-equipment-list="availableEquipmentList"
      :personnel-equipment-map="personnelEquipmentMap"
      :personnel-standard-time-map="personnelStandardTimeMap"
      :task-info="taskInfo"
      @selection-change="handleCardSelectionChange"
      @equipment-change="handleCardEquipmentChange"
      @standard-time-change="handleStandardTimeChange"
      @quantity-change="handleQuantityChange"
      @start-time-change="handleStartTimeChange"
      @end-time-change="handleEndTimeChange"
      @dispatch="handleCardDispatch"
      @view-details="handleViewDetails"
      @edit="handleCardEdit"
    />
    
    <!-- 表格视图组件 -->
    <PersonnelTableView
      v-if="viewMode === 'table'"
      ref="personnelTableView"
      :personnel-list="filteredPersonnelList"
      :height="tableHeight"
      :enable-virtual-scroll="enableVirtualScroll"
      :item-height="itemHeight"
      :key-field="keyField"
      :is-loading-more="isLoadingMore"
      :has-more-data="hasMoreData"
      :loading="loading"
      :task-standard-time="taskStandardTime"
      :task-info="taskInfo"
      :quick-settings-update-key="quickSettingsUpdateKey"
      :personnel-equipment-map="personnelEquipmentMap"
      :available-equipment="availableEquipmentList"
      :personnel-standard-time-map="personnelStandardTimeMap"
      @load-more="$emit('load-more')"
      @visible-range-change="$emit('visible-range-change', $event)"
      @row-selection-change="$emit('row-selection-change', $event)"
      @selection-change="handleSelectionChange"
      @show-schedule-detail="$emit('show-schedule-detail', $event)"
      @equipment-change="handleEquipmentChange"
      @quantity-change="handleQuantityChange"
      @quantity-input="handleQuantityInput"
      @quantity-focus="handleQuantityFocus"
      @quantity-blur="handleQuantityBlur"
      @time-change="handleTimeChange"
      @field-change="handleFieldChange"
      @dispatch-info-update="handleDispatchInfoDirectUpdate"
    />
  </div>
</template>

<script>
// 调试开关 - 只显示已排字段相关日志
const DEBUG_ENABLED = false
const debugLog = (message, ...args) => {
  if (DEBUG_ENABLED && (message.includes('已排工时') || message.includes('已排字段') || message.includes('totalDispatchedHours'))) {
    console.log(`[已排字段] ${message}`, ...args)
  }
}
const debugWarn = () => {}
const debugError = () => {}

// 导入子组件
import PersonnelTableView from './PersonnelTableView.vue'
import PersonnelCardView from './PersonnelCardView.vue'
import PersonnelFilter from './PersonnelFilter.vue'

// 导入Composables
import { usePersonnelSelection } from '@/composables/dispatch/usePersonnelSelection'
import { usePersonnelEquipment } from '@/composables/dispatch/usePersonnelEquipment'
import { usePersonnelUtilization } from '@/composables/dispatch/usePersonnelUtilization'
import { useEventHandlers } from '@/composables/dispatch/useEventHandlers'
import { useDispatchInfo } from '@/composables/dispatch/useDispatchInfo'
import { useKeyboardShortcuts } from '@/composables/dispatch/useKeyboardShortcuts'
import { useStandardTimeCalculation } from '@/composables/dispatch/useStandardTimeCalculation'
import { useEquipmentInitialization } from '@/composables/dispatch/useEquipmentInitialization'
import { useCardModeEvents } from '@/composables/dispatch/useCardModeEvents'
import { useEventDelegation } from '@/composables/dispatch/useEventDelegation'
import { useDataAccessors } from '@/composables/dispatch/useDataAccessors'
import { usePersonnelTableViewManagement } from '@/composables/dispatch/usePersonnelTableViewManagement'
import { usePersonnelViewManagement } from '@/composables/dispatch/usePersonnelViewManagement'
import { useEquipmentChangeHandler } from '@/composables/dispatch/useEquipmentChangeHandler'
import { useStandardTimeWrapper } from '@/composables/dispatch/useStandardTimeWrapper'
import { useDataManagement } from '@/composables/dispatch/useDataManagement'
import { useDispatchSubmission } from '@/composables/dispatch/useDispatchSubmission'
import { usePersonnelEquipmentManagement } from '@/composables/dispatch/usePersonnelEquipmentManagement'
import { useEquipmentManagement } from '@/composables/dispatch/useEquipmentManagement'
import { useContextHelpers } from '@/composables/dispatch/useContextHelpers'
import { useComputedProperties } from '@/composables/dispatch/useComputedProperties'
import { useReactiveStatistics } from '@/composables/dispatch/useReactiveStatistics'

/**
 * Phase 2 Task 2: 组件架构重构 - 人员工时表格组件
 * 
 * 功能说明:
 * - 支持虚拟滚动的大数据表格
 * - 模块化的子组件结构
 * - 工时编辑和统计功能
 * - 响应式表格设计
 * 
 * 作者: Claude Code Assistant
 * 创建时间: 2025-08-27
 * 版本: v2.0
 */
export default {
  name: 'PersonnelTable',
  
  components: {
    PersonnelToolbar: () => import('./PersonnelToolbar.vue'),
    PersonnelCardView,
    PersonnelTableView,
    PersonnelFilter
  },
  
  props: {
    // 人员列表数据
    personnelList: {
      type: Array,
      default: () => []
    },
    
    // 任务标准工时信息
    taskStandardTime: {
      type: Object,
      default: () => ({})
    },

    // 任务信息（用于设备程序工时计算）
    taskInfo: {
      type: Object,
      default: () => ({})
    },

    // 设备列表数据
    equipmentList: {
      type: Array,
      default: () => []
    },

    // 数据管理实例（用于获取工位设备数据）
    dataManagement: {
      type: Object,
      default: null
    },
    
    // 工时计算实例
    workHourCalculation: {
      type: Object,
      default: null
    },
    
    // 选中的人员列表
    selectedPersonnelList: {
      type: Array,
      default: () => []
    },
    // 是否显示底部汇总
    showFooter: {
      type: Boolean,
      default: true
    }
  },
  
  data() {
    return {
      // 视图模式控制
      viewMode: 'table', // 'table' | 'card'
      
      // 虚拟滚动和表格配置
      enableVirtualScroll: false,
      tableHeight: 400,
      itemHeight: 120,
      keyField: 'personnelId',
      
      // 加载状态
      loading: false,
      isLoadingMore: false,
      hasMoreData: false,
      
      // 快捷设置更新key
      quickSettingsUpdateKey: 0,
      
      // 计算状态Map
      calculatingPersonnel: new Set(),
      
      // 设备相关状态
      personnelEquipmentMap: {}, 
      personnelStandardTimeMap: {},
      equipmentCalculatingMap: {}, // 设备工时计算状态
      
      // 派工数据映射 - 用于存储人员派工信息
      personnelDispatchMap: {}, // 格式: { personnelId: { quantity, standardTime, totalHours } }
      
      // 选择状态
      internalSelection: [],
      selectedPersonnelIds: [],
      
      // 过滤相关
      filteredPersonnelList: [], // 过滤后的人员列表
      filterConfig: {            // 过滤配置
        personnelName: '',
        position: '',
        status: '',
        quickFilter: 'hasSchedule'  // 🔧 修改默认值为有排班
      },
      
      // 批量操作相关
      batchOperationVisible: false,  
      batchSettings: {              
        planStartTime: null,
        planEndTime: null,
        dispatchQuantity: 0,
        equipmentId: null,
        specialRequirements: ''
      },

      
      // 响应式统计相关
      dataWatchers: [], // 数据监听器数组
      
      // Composable实例  
      equipmentManagement: null,
      viewManagement: null,
      reactiveStatistics: null, // 响应式统计实例
      
      // 🔧 行编辑状态标志
      isRowEditing: false,      // 是否正在进行行内编辑
      editingRowId: null,        // 正在编辑的行ID
      editingFieldType: null     // 正在编辑的字段类型（quantity/time/equipment）
    }
  },

  created() {
    // 初始化Composables
    this.personnelSelection = usePersonnelSelection()
    this.personnelEquipment = usePersonnelEquipment()  
    this.personnelUtilization = usePersonnelUtilization()
    this.eventHandlers = useEventHandlers()
    this.reactiveStatistics = useReactiveStatistics() // 初始化响应式统计
    this.dispatchInfo = useDispatchInfo()
    this.keyboardShortcuts = useKeyboardShortcuts()
    this.standardTimeCalculation = useStandardTimeCalculation()
    this.equipmentInitialization = useEquipmentInitialization()
    this.cardModeEvents = useCardModeEvents()
    this.eventDelegation = useEventDelegation()
    this.dataAccessors = useDataAccessors()
    this.tableViewManagement = usePersonnelTableViewManagement()
    this.equipmentChangeHandler = useEquipmentChangeHandler()
    this.standardTimeWrapper = useStandardTimeWrapper()
    this.equipmentManagement = usePersonnelEquipmentManagement()
    this.viewManagement = usePersonnelViewManagement()
    this.internalDataManagement = useDataManagement()
    this.dispatchSubmission = useDispatchSubmission()
    this.newEquipmentManagement = useEquipmentManagement()
    this.contextHelpers = useContextHelpers()
    this.computedProperties = useComputedProperties()
    
    // 验证辅助工具
    const contextValid = this.contextHelpers?.validateContextHelpers(this) || true
    const computedValid = this.computedProperties?.validateComputedProperties() || true
    
    if (!contextValid) {
      debugWarn('[PersonnelTable] Context辅助工具验证失败')
    }
    if (!computedValid) {
      debugWarn('[PersonnelTable] 计算属性工具验证失败')
    }
    
    debugLog('[PersonnelTable] Composables初始化完成 (含Context辅助工具和计算属性优化)')
  },
  
  computed: {
    /**
     * 数据管理实例访问器 - 优先使用prop，否则使用内部实例
     */
    dataManager() {
      return this.dataManagement || this.internalDataManagement
    },
    
    /**
     * 当前任务信息 - 供子组件访问
     */
    currentTaskInfo() {
      return this.taskInfo || {}
    },
    
    /**
     * 可用设备列表 - 为PersonnelCardView组件提供 (已优化)
     */
    availableEquipmentList() {
      if (this.computedProperties) {
        return this.computedProperties.getAvailableEquipmentList(
          this.personnelList, 
          this.dataManager, 
          this.methods
        )
      }
      
      // Fallback to original logic if computedProperties not available
      if (this.dataManager && this.personnelList.length > 0) {
        const firstPersonnel = this.personnelList[0]
        if (firstPersonnel && firstPersonnel.workstationId) {
          return this.methods?.getWorkstationEquipmentList?.(firstPersonnel.workstationId) ||
                 this.dataManager?.getWorkstationEquipmentList(firstPersonnel.workstationId) || []
        }
      }
      return []
    },
    /**
     * 内部选中的人员列表 (已优化) - 确保包含完整的人员数据
     */
    internalSelectedList() {
      let baseList = []
      
      if (this.computedProperties) {
        baseList = this.computedProperties.getInternalSelectedList(
          this.internalSelection, 
          this.selectedPersonnelList
        )
      } else {
        // Fallback to original logic
        baseList = this.internalSelection.length > 0 ? this.internalSelection : (this.selectedPersonnelList || [])
      }
      
      // 确保返回的列表包含完整的人员数据（包括planStartTime和planEndTime）
      // 从filteredPersonnelList或personnelList中获取完整数据
      return baseList.map(selected => {
        const personnelId = selected.personnelId || selected.userId
        
        // 先从过滤列表中查找
        let fullPersonnel = this.filteredPersonnelList.find(p => 
          (p.personnelId || p.userId) === personnelId
        )
        
        // 如果过滤列表中没有，从完整列表中查找
        if (!fullPersonnel) {
          fullPersonnel = this.personnelList.find(p => 
            (p.personnelId || p.userId) === personnelId
          )
        }
        
        // 返回完整的人员对象，确保包含所有必要的字段（特别是planStartTime和planEndTime）
        return fullPersonnel || selected
      })
    },
    
    /**
     * 总可用工时 - 使用响应式统计（增强版）
     */
    totalAvailableHours() {
      // console.log('=== 计算总可用工时 ===')
      // console.log('internalSelectedList:', this.internalSelectedList)
      // console.log('internalSelectedList长度:', this.internalSelectedList ? this.internalSelectedList.length : 0)
      
      if (this.reactiveStatistics) {
        const dataMaps = {
          personnelEquipmentMap: this.personnelEquipmentMap,
          personnelStandardTimeMap: this.personnelStandardTimeMap,
          personnelDispatchMap: this.personnelDispatchMap || {}
        }
        const result = this.reactiveStatistics.calculateReactiveTotalAvailableHours(this.internalSelectedList, dataMaps)
        // console.log('总可用工时结果:', result)
        return result
      }
      return this.methods?.calculateTotalAvailableHours?.(this.internalSelectedList) || '0.00h'
    },
    
    /**
     * 总派工工时 - 使用响应式统计（增强版）
     */
    totalDispatchedHours() {
      // console.log('=== 计算总派工工时 ===')
      // console.log('internalSelectedList:', this.internalSelectedList)
      // console.log('internalSelectedList长度:', this.internalSelectedList ? this.internalSelectedList.length : 0)
      
      // 打印每个选中人员的派工时间
      if (this.internalSelectedList && this.internalSelectedList.length > 0) {
        this.internalSelectedList.forEach((person, index) => {
          // console.log(`人员${index + 1}:`, {
          //   name: person.personnelName || person.userName,
          //   planStartTime: person.planStartTime,
          //   planEndTime: person.planEndTime
          // })
        })
      }
      
      debugLog(`[PersonnelTable] totalDispatchedHours 计算属性被调用`)
      debugLog(`[PersonnelTable] internalSelectedList 长度: ${this.internalSelectedList ? this.internalSelectedList.length : 0}`)
      debugLog(`[PersonnelTable] reactiveStatistics 实例:`, !!this.reactiveStatistics)
      
      if (this.reactiveStatistics) {
        const dataMaps = {
          personnelEquipmentMap: this.personnelEquipmentMap,
          personnelStandardTimeMap: this.personnelStandardTimeMap,
          personnelDispatchMap: this.personnelDispatchMap || {}
        }
        debugLog(`[PersonnelTable] 调用响应式统计方法`)
        const result = this.reactiveStatistics.calculateReactiveTotalDispatchedHours(this.internalSelectedList, dataMaps)
        // console.log('总派工工时结果:', result)
        return result
      }
      debugLog(`[PersonnelTable] 使用后备方法`)
      return this.methods?.calculateTotalDispatchedHours?.(this.internalSelectedList) || '0.00h'
    },
    
    /**
     * 整体工时利用率 - 使用响应式统计（增强版）
     */
    overallUtilizationRate() {
      if (this.reactiveStatistics) {
        const dataMaps = {
          personnelEquipmentMap: this.personnelEquipmentMap,
          personnelStandardTimeMap: this.personnelStandardTimeMap,
          personnelDispatchMap: this.personnelDispatchMap || {}
        }
        return this.reactiveStatistics.calculateReactiveOverallUtilizationRate(this.internalSelectedList, dataMaps)
      }
      return this.methods?.calculateOverallUtilizationRate?.(this.internalSelectedList) || '0%'
    }
  },
  
  watch: {
    // 监听人员选择变化，触发统计更新
    selectedPersonnelIds: {
      handler() {
        this.triggerStatisticsUpdate('selectedPersonnelIds changed')
      },
      deep: true
    },
    
    // 监听人员设备映射变化
    personnelEquipmentMap: {
      handler() {
        this.triggerStatisticsUpdate('personnelEquipmentMap changed')
      },
      deep: true
    },
    
    // 监听标准工时映射变化
    personnelStandardTimeMap: {
      handler() {
        this.triggerStatisticsUpdate('personnelStandardTimeMap changed')
      },
      deep: true
    },
    
    // 监听派工映射变化
    personnelDispatchMap: {
      handler() {
        this.triggerStatisticsUpdate('personnelDispatchMap changed')
      },
      deep: true
    }
  },
  
  mounted() {
    // 在组件挂载后执行初始化
    this.initializeEquipmentIfNeeded()
    
    // 🎯 过滤功能：初始化过滤列表
    this.filteredPersonnelList = [...this.personnelList]
    
    // 添加键盘事件监听
    if (this.viewManagement) {
      this.viewManagement.addKeyboardListeners(this.handleKeydown)
    }
    
    // 🚀 响应式统计：初始化数据监听器
    this.setupStatisticsWatchers()
  },
  
  beforeDestroy() {
    // 移除键盘事件监听
    if (this.viewManagement) {
      this.viewManagement.removeKeyboardListeners()
    }
    
    // 清理保留的独立Composables
    if (this.equipmentManagement) {
      this.equipmentManagement.clearAllEquipmentData()
    }
    
    // 清理计算属性缓存
    if (this.computedProperties) {
      this.computedProperties?.clearCache()
    }
    
    // 🚀 响应式统计：清理数据监听器
    this.cleanupStatisticsWatchers()
    
    // 🚀 Phase 4优化：使用统一管理器清理
    if (this.manager) {
      this.manager.cleanup()
    }
    
    debugLog('[PersonnelTable] Phase 5.2优化清理完成 (含计算属性缓存)')
  },
  
  watch: {
    personnelList: {
      immediate: true,
      deep: true, // 保持原有的深度监听
      async handler(newList, oldList) {
        if (newList && newList.length > 0) {
          
          // 监听每个人员的dispatchQuantity变化
          newList.forEach(person => {
          })
          
          // 步骤1: 只在列表真正变化时初始化派工信息（避免编辑触发）
          const isListChange = !oldList || oldList.length !== newList.length || 
                               oldList === newList // 列表引用变化
          
          if (isListChange) {
            // 使用统一管理器批量初始化派工信息
            if (this.methods?.batchInitializeDispatchInfo) {
              this.methods.batchInitializeDispatchInfo(newList, this.dataManager?.taskInfo || this.taskInfo, this.$set)
            } else if (this.dispatchInfo?.batchInitializeDispatchInfo) {
              this.dispatchInfo.batchInitializeDispatchInfo(newList, this.dataManager?.taskInfo || this.taskInfo, this.$set)
            }
          }
          
          // 步骤2: 初始化人员派工映射数据
          this.initializePersonnelDispatchMap(newList)

          // 如果是首次加载或列表变化，执行设备初始化
          if (!oldList || oldList.length !== newList.length) {
            await this.initializeEquipmentIfNeeded()
          }
        }
        
        // 🎯 过滤功能：当人员列表变化时，重新应用过滤
        this.applyCurrentFilter()
      }
    }
  },
  
  methods: {
    /**
     * 🚀 响应式统计：设置数据监听器
     */
    setupStatisticsWatchers() {
      if (!this.reactiveStatistics) return
      
      debugLog('[PersonnelTable] 初始化响应式统计数据监听器')
      
      // 监听人员设备映射变化
      const equipmentWatcher = this.reactiveStatistics.createDataWatcher(
        this.personnelEquipmentMap,
        () => {
          debugLog('[PersonnelTable] 人员设备映射变化，触发统计更新')
        },
        this // 传递Vue实例
      )
      
      // 监听标准工时映射变化
      const standardTimeWatcher = this.reactiveStatistics.createDataWatcher(
        this.personnelStandardTimeMap,
        () => {
          debugLog('[PersonnelTable] 标准工时映射变化，触发统计更新')
        },
        this // 传递Vue实例
      )
      
      // 保存监听器以便后续清理
      if (equipmentWatcher) this.dataWatchers.push(equipmentWatcher)
      if (standardTimeWatcher) this.dataWatchers.push(standardTimeWatcher)
    },
    
    /**
     * 🚀 响应式统计：清理数据监听器
     */
    cleanupStatisticsWatchers() {
      debugLog(`[PersonnelTable] 清理${this.dataWatchers.length}个数据监听器`)
      
      this.dataWatchers.forEach(unwatch => {
        if (typeof unwatch === 'function') {
          unwatch()
        }
      })
      
      this.dataWatchers = []
    },
    
    /**
     * 🚀 响应式统计：手动触发统计更新
     * @param {string} reason - 触发原因
     */
    triggerStatisticsUpdate(reason = 'manual') {
      if (this.reactiveStatistics) {
        debugLog(`[PersonnelTable] 统计更新触发: ${reason}`)
        this.reactiveStatistics.triggerStatisticsUpdate()
      }
    },

    /**
     * 初始化人员派工映射数据
     * @param {Array} personnelList - 人员列表
     */
    initializePersonnelDispatchMap(personnelList = []) {
      debugLog(`[PersonnelTable] 初始化人员派工映射，人员数量: ${personnelList.length}`)
      
      const newDispatchMap = {}
      
      personnelList.forEach(personnel => {
        if (!personnel || !personnel.personnelId) return
        
        const personnelId = personnel.personnelId
        
        // 从人员对象中提取派工信息
        const dispatchQuantity = personnel.dispatchQuantity || personnel.planQuantity || 0
        // 🔧 修复：获取标准工时的优先级顺序
        const standardTime = personnel.standardTime || 
                            this.taskStandardTime?.total || 
                            this.taskInfo?.totalSeconds || 0
        
        // 🔧 修复：派工工时应该基于时间差而非数量×标准工时
        const totalHours = this.calculateDispatchHoursFromTime(personnel)
        
        newDispatchMap[personnelId] = {
          quantity: dispatchQuantity,
          standardTime: standardTime,
          totalHours: totalHours  // 这里存储的是小时数（number类型）
        }
        
        debugLog(`[PersonnelTable] 人员${personnel.personnelName}(${personnelId}): 数量=${dispatchQuantity}, 标准工时=${standardTime}s, 总工时=${totalHours}`)
      })
      
      // 使用Vue.set确保响应式更新
      this.$set(this, 'personnelDispatchMap', newDispatchMap)
      
      // 触发统计更新
      this.triggerStatisticsUpdate('personnelDispatchMap initialized')
      
      debugLog(`[PersonnelTable] 人员派工映射初始化完成，映射数量: ${Object.keys(newDispatchMap).length}`)
    },

    /**
     * 更新单个人员的派工映射数据
     * @param {number} personnelId - 人员ID
     * @param {Object} personnel - 人员对象
     */
    updatePersonnelDispatchData(personnelId, personnel = null) {
      if (!personnelId) return
      
      // 如果没有提供人员对象，从人员列表中查找
      if (!personnel) {
        personnel = this.personnelList.find(p => p.personnelId === personnelId)
        if (!personnel) {
          debugWarn(`[PersonnelTable] 未找到人员ID: ${personnelId}`)
          return
        }
      }
      
      // 🔧 修复：优先从人员标准工时映射获取数据，确保数据来源准确
      const standardTimeData = this.personnelStandardTimeMap[personnelId]
      const dispatchQuantity = personnel.dispatchQuantity || personnel.planQuantity || 0
      
      // 从标准工时映射获取标准工时（秒数），否则使用任务标准工时
      let standardTime = 0
      if (standardTimeData && standardTimeData.total) {
        standardTime = standardTimeData.total
        debugLog(`[PersonnelTable] 从标准工时映射获取人员${personnel.personnelName}标准工时: ${standardTime}s`)
      } else if (this.taskStandardTime?.total) {
        // 🔧 修复：使用total字段而不是standardTime字段
        standardTime = this.taskStandardTime.total
        debugLog(`[PersonnelTable] 使用任务标准工时为人员${personnel.personnelName}: ${standardTime}s`)
      } else if (this.taskInfo?.totalSeconds) {
        // 🔧 兜底：直接从taskInfo获取totalSeconds
        standardTime = this.taskInfo.totalSeconds
        debugLog(`[PersonnelTable] 从taskInfo获取人员${personnel.personnelName}标准工时: ${standardTime}s`)
      }
      
      // 🔧 修复：派工工时应该基于时间差而非数量×标准工时
      const totalHours = this.calculateDispatchHoursFromTime(personnel)
      
      // 🔧 关键修复：派工工时直接使用计算的小时数
      const finalDispatchedHours = totalHours
      
      debugLog(`[PersonnelTable] 更新人员${personnel.personnelName}派工数据: 数量=${dispatchQuantity}, 标准工时=${standardTime}s, 最终工时=${finalDispatchedHours}h`)
      
      // 🔧 关键修复：一次性更新整个映射对象
      // 避免多次$set操作触发多次响应式更新
      const updatedDispatchData = {
        quantity: dispatchQuantity,
        standardTime: standardTime,
        totalHours: finalDispatchedHours  // 这里存储的是小时数（number类型）
      }
      this.$set(this.personnelDispatchMap, personnelId, updatedDispatchData)
      
      // 🔧 修复：不直接修改personnel对象，而是通过事件通知父组件
      // 这样可以避免触发表格的重新渲染
      const updates = {
        dispatchQuantity,
        standardTime,
        dispatchedHours: finalDispatchedHours
      }
      
      // 发射事件通知父组件更新数据（如果需要的话）
      // this.$emit('personnel-update', personnelId, updates)
      
      debugLog(`[PersonnelTable] 更新映射表完成，不修改personnel对象`)
      
      debugLog(`[PersonnelTable] 人员${personnel.personnelName}派工数据更新完成`)
      
      // 触发统计更新
      this.triggerStatisticsUpdate(`personnelId ${personnelId} dispatch data updated`)
    },
    
    /**
     * 🔧 新增：计算基于时间差的派工工时
     * @param {Object} personnel - 人员对象
     * @returns {number} 派工工时（小时数）
     */
    calculateDispatchHoursFromTime(personnel) {
      try {
        // 获取开始和结束时间
        const startTime = personnel.planStartTime || personnel.dispatchInfo?.startTime
        const endTime = personnel.planEndTime || personnel.dispatchInfo?.endTime
        
        // 🔧 增强调试：打印详细的时间信息
        debugLog(`[派工工时计算] 人员${personnel.personnelName || personnel.realName}时间数据:`, {
          startTime,
          endTime,
          startTimeType: typeof startTime,
          endTimeType: typeof endTime,
          hasDispatchInfo: !!personnel.dispatchInfo,
          personnelId: personnel.personnelId || personnel.userId
        })
        
        if (!startTime || !endTime) {
          debugLog(`[派工工时计算] 人员${personnel.personnelName || personnel.realName}缺少时间信息:`, {
            startTime,
            endTime,
            hasDispatchInfo: !!personnel.dispatchInfo
          })
          return 0
        }
        
        // 解析时间，支持多种格式
        let startDate, endDate
        
        // 如果是 "YYYY-MM-DD HH:mm:ss" 格式
        if (typeof startTime === 'string' && startTime.includes(' ')) {
          // 修复单位数小时的问题
          const fixedStartTime = startTime.replace(/(\d{4}-\d{2}-\d{2} )(\d):/, '$10$2:')
          const fixedEndTime = endTime.replace(/(\d{4}-\d{2}-\d{2} )(\d):/, '$10$2:')
          startDate = new Date(fixedStartTime)
          endDate = new Date(fixedEndTime)
        }
        // 如果只是时间部分 "HH:mm:ss"
        else if (typeof startTime === 'string' && startTime.includes(':')) {
          const today = new Date().toISOString().split('T')[0] // 今天的日期
          const [startHours, startMinutes, startSeconds] = startTime.split(':').map(Number)
          const [endHours, endMinutes, endSeconds] = endTime.split(':').map(Number)
          
          startDate = new Date(today)
          startDate.setHours(startHours, startMinutes, startSeconds || 0, 0)
          
          endDate = new Date(today)
          endDate.setHours(endHours, endMinutes, endSeconds || 0, 0)
        }
        // 其他格式
        else {
          startDate = new Date(startTime)
          endDate = new Date(endTime)
        }
        
        // 检查日期有效性
        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
          debugWarn(`[派工工时计算] 人员${personnel.personnelName || personnel.realName}时间格式无效:`, {
            startTime,
            endTime,
            startDate: startDate.toString(),
            endDate: endDate.toString()
          })
          return 0
        }
        
        // 计算时间差（毫秒）
        let timeDiffMs = endDate.getTime() - startDate.getTime()
        
        // 处理跨天情况（如果结束时间早于开始时间，说明跨天了）
        if (timeDiffMs < 0) {
          timeDiffMs += 24 * 60 * 60 * 1000 // 加24小时
          debugLog(`[派工工时计算] 检测到跨天，调整后的时间差: ${timeDiffMs}ms`)
        }
        
        // 转换为小时数
        const hours = timeDiffMs / (1000 * 60 * 60)
        
        debugLog(`[派工工时计算] 人员${personnel.personnelName || personnel.realName}派工工时: ${hours.toFixed(2)}小时`)
        
        // 返回小时数（数字类型）
        return hours
        
      } catch (error) {
        debugError(`[派工工时计算] 人员${personnel.personnelName || personnel.realName}时间计算出错:`, error)
        return 0
      }
    },

    /**
     * 🔧 新增：独立的秒数格式化方法
     * @param {number} seconds - 秒数
     * @returns {string} HH:mm:ss格式的时间字符串
     */
    formatSecondsToHMS(seconds) {
      if (!seconds || seconds <= 0) {
        return "00:00:00"
      }
      const hours = Math.floor(seconds / 3600)
      const minutes = Math.floor((seconds % 3600) / 60)
      const secs = seconds % 60
      
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    },
    
    /**
     * 创建通用上下文对象 - 统一管理上下文创建，减少代码重复
     * @param {Object} additionalProps - 额外的上下文属性
     * @returns {Object} 上下文对象
     */
    createCommonContext(additionalProps = {}) {
      const baseContext = {
        // 核心Composables
        personnelSelection: this.personnelSelection,
        personnelEquipment: this.personnelEquipment,
        viewManagement: this.viewManagement,
        equipmentInitialization: this.equipmentInitialization,
        
        // Vue实例方法
        $emit: this.contextHelpers?.createBoundEmit(this) || this.$emit.bind(this),
        $set: this.$set,
        $delete: this.$delete,
        $nextTick: this.$nextTick,
        $refs: this.$refs,
        $forceUpdate: this.$forceUpdate,
        
        // 数据状态
        personnelEquipmentMap: this.personnelEquipmentMap,
        personnelStandardTimeMap: this.personnelStandardTimeMap,
        equipmentCalculatingMap: this.equipmentCalculatingMap,
        
        // 业务方法
        methods: this.methods,
        dataManager: this.dataManager,
        
        // 其他常用属性
        taskInfo: this.taskInfo,
        equipmentList: this.equipmentList
      }
      
      return { ...baseContext, ...additionalProps }
    },

    /**
     * 计算表格高度
     */
    calculateTableHeight() {
      const context = this.createCommonContext({
        defaultHeight: this.height
      })
      return this.tableViewManagement.calculateTableHeight(context)
    },
    
    /**
     * 视图模式变化处理
     * @param {string} mode - 视图模式 'table' | 'card'
     */
    handleViewModeChange(mode) {
      const previousMode = this.viewMode
      this.viewMode = mode
      const context = this.createCommonContext()
      this.tableViewManagement.handleViewModeChange(mode, context)
      
      // 🎯 关键修复：视图切换时保持选择状态
      // 当切换视图时，需要将当前选择状态同步到新视图
      this.$nextTick(() => {
        const currentSelection = this.internalSelection || []
        if (currentSelection.length > 0) {
          debugLog('🔄 [PersonnelTable] 视图切换时同步选择状态:', {
            fromMode: previousMode,
            toMode: mode,
            selectionCount: currentSelection.length
          })
          
          // 同步到新的视图组件
          if (mode === 'table' && this.$refs.personnelTableView && this.$refs.personnelTableView.syncSelection) {
            this.$refs.personnelTableView.syncSelection(currentSelection)
          } else if (mode === 'card' && this.$refs.personnelCardView && this.$refs.personnelCardView.syncSelection) {
            this.$refs.personnelCardView.syncSelection(currentSelection)
          }
        }
      })
    },
    
    /**
     * 解析岗位信息字符串
     */
    parsePositionInfo(positionInfo) {
      const context = this.createCommonContext()
      return this.tableViewManagement.parsePositionInfo(positionInfo, context)
    },
    
    /**
     * 解析排班信息字符串
     */
    parseScheduleInfo(scheduleInfo) {
      const context = this.createCommonContext()
      return this.tableViewManagement.parseScheduleInfo(scheduleInfo, context)
    },
    
    /**
     * 处理键盘事件
     * 支持的快捷键：
     * - Ctrl+A / Cmd+A: 全选
     * - Ctrl+Shift+A / Cmd+Shift+A: 反选
     * - Escape: 清空选择
     * - Ctrl+D / Cmd+D: 快速选择可用工时>=8h的人员
     * - Ctrl+S / Cmd+S: 快速选择技能等级高的人员
     * - Ctrl+B / Cmd+B: 开启/关闭批量模式
     */
    handleKeydown(event) {
      this.keyboardShortcuts.handleKeydown(event, this)
    },
    
    /**
     * 处理表格选择变化 - 使用事件委托Composable
     */
    handleSelectionChange(selection) {
      const context = this.createCommonContext()
      this.eventDelegation.handleSelectionChange(selection, context)
      
      // 同步本地状态
      this.internalSelection = this.personnelSelection.internalSelection || []
      this.selectedPersonnelIds = this.personnelSelection.selectedPersonnelIds || []
    },
    
    /**
     * 全选操作 - 使用视图管理Composable
     */
    selectAll() {
      const context = this.createCommonContext()
      this.tableViewManagement.selectAll(this.personnelList, context)
    },
    
    /**
     * 反选操作 - 使用视图管理Composable
     */
    invertSelection() {
      const context = this.createCommonContext()
      this.tableViewManagement.invertSelection(this.personnelList, context)
    },
    
    /**
     * 清空选择 - 使用视图管理Composable
     */
    clearSelection() {
      const context = this.createCommonContext()
      this.tableViewManagement.clearSelection(context)
      // 同步本地状态
      this.selectedPersonnelIds = []
      this.internalSelection = []
    },

    /**
     * 更新选择状态 - 供外部调用（如批量操作后同步选择状态）
     */
    updateSelection(selectedPersonnel) {
      if (!selectedPersonnel || !Array.isArray(selectedPersonnel)) {
        return
      }
      
      // 更新内部状态
      this.internalSelection = [...selectedPersonnel]
      this.selectedPersonnelIds = selectedPersonnel.map(p => p.userId || p.personnelId)
      
      // 同步到表格视图组件
      if (this.$refs.personnelTableView && this.$refs.personnelTableView.syncSelection) {
        this.$refs.personnelTableView.syncSelection(selectedPersonnel)
      }
      
      // 同步到卡片视图组件
      if (this.$refs.personnelCardView && this.$refs.personnelCardView.syncSelection) {
        this.$refs.personnelCardView.syncSelection(selectedPersonnel)
      }
      
      // 触发选择变化事件
      this.$emit('personnel-selection-change', selectedPersonnel)
      this.$emit('selection-change', selectedPersonnel)
      
      debugLog('🎯 [PersonnelTable] 更新选择状态:', {
        selectedCount: selectedPersonnel.length,
        selectedIds: this.selectedPersonnelIds
      })
    },
    
    /**
     * 条件选择 - 使用视图管理Composable
     */
    selectByCondition(condition) {
      const context = this.createCommonContext()
      this.tableViewManagement.selectByCondition(condition, this.filteredPersonnelList, context)
    },

    // ==================== 过滤功能相关方法 ====================

    /**
     * 执行人员筛选逻辑
     * @param {Array} personnelList - 原始人员列表
     * @param {Object} filters - 筛选条件
     * @param {string} quickFilter - 快捷筛选
     * @returns {Array} 筛选后的人员列表
     */
    applyFilters(personnelList, filters, quickFilter) {
      return personnelList.filter(person => {
        // 人员姓名筛选
        if (filters.personnelName) {
          const name = person.realName || person.nickName || person.userName || person.name || person.personnelName || ''
          if (!name.toLowerCase().includes(filters.personnelName.toLowerCase())) {
            return false
          }
        }
        
        // 岗位筛选
        if (filters.position) {
          const positions = this.extractPositions(person.positionInfo || person.postName || '')
          if (!positions.includes(filters.position)) {
            return false
          }
        }
        
        // 排班筛选
        if (filters.schedule) {
          const scheduleStatus = this.getPersonnelScheduleStatus(person)
          if (scheduleStatus !== filters.schedule) {
            return false
          }
        }
        
        // 快捷筛选
        if (quickFilter !== 'all') {
          if (!this.matchesQuickFilter(person, quickFilter)) {
            return false
          }
        }
        
        return true
      })
    },
    
    /**
     * 提取岗位信息
     */
    extractPositions(positionInfo) {
      if (!positionInfo || positionInfo === '未知岗位') {
        return ['未知岗位']
      }
      
      const positions = positionInfo
        .split(/[|,，、]/)
        .map(pos => pos.trim())
        .filter(pos => pos && pos !== '未知岗位')
      
      return positions.length > 0 ? positions : ['未知岗位']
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
     * 获取人员排班时间
     */
    getPersonnelScheduleStatus(person) {
      const scheduleDisplay = person.scheduleDisplay || ''
      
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
        case 'online':
          return this.getPersonnelStatus(person) === 'online'
        case 'available':
          return person.availableForDispatch === true || this.getPersonnelStatus(person) === 'idle'
        default:
          return true
      }
    },
    
    /**
     * 处理过滤器变化事件
     * @param {Object} filterData - 过滤数据 { filters, quickFilter }
     */
    handleFilterChange(filterData) {
      const { filters, quickFilter } = filterData
      
      // 🔧 关键修复：不要修改选择状态，过滤不应该影响选择
      // 选择状态应该完全独立于过滤状态
      
      // 更新过滤配置
      this.filterConfig = { ...filters, quickFilter }
      
      // 执行筛选逻辑
      const filteredPersonnel = this.applyFilters(this.personnelList, filters, quickFilter)
      
      // 更新过滤后的人员列表
      this.filteredPersonnelList = filteredPersonnel
      
      // 🔧 关键修复：向父组件发送过滤后的数据
      this.$emit('filtered-list-change', filteredPersonnel)
      
      // 🔧 关键修复：不要修改 internalSelection 和 selectedPersonnelIds
      // 它们应该保持所有选中的人员，包括被过滤掉的
      // this.internalSelection = stillSelectedPersonnel  // 删除这行
      // this.selectedPersonnelIds = stillSelectedPersonnel.map(p => p.userId || p.personnelId)  // 删除这行
      
      // 找出在过滤结果中的已选中人员（用于视觉显示）
      const visibleSelectedPersonnel = filteredPersonnel.filter(person => {
        const personId = person.userId || person.personnelId
        return this.selectedPersonnelIds.includes(personId)
      })
      
      // 🔧 关键修复：先设置标记，避免监听器清空选择
      if (this.$refs.personnelTableView) {
        this.$refs.personnelTableView.isSyncingSelection = true
      }
      
      // 🔧 关键修复：同步视觉选择状态（只显示当前可见的选中项）
      this.$nextTick(() => {
        
        // 更新PersonnelTableView的视觉选择状态
        if (this.$refs.personnelTableView) {
          const tableView = this.$refs.personnelTableView
          
          // 🔧 重要：不要清空，而是保持原有的选择状态
          // 确保selectedPersonnelIds包含所有选中的ID
          if (!tableView.selectedPersonnelIds) {
            tableView.selectedPersonnelIds = new Set()
          }
          
          // 同步所有选中的ID到tableView（不清空原有的）
          // 先清空再添加，确保数据一致性
          tableView.selectedPersonnelIds.clear()
          this.selectedPersonnelIds.forEach(id => {
            tableView.selectedPersonnelIds.add(id)
          })
          
          // 立即同步表格的视觉选择状态
          if (tableView.$refs.personnelTable) {
            const table = tableView.$refs.personnelTable
            
            // 先清空表格的所有选择
            if (table.clearSelection) {
              table.clearSelection()
            }
            
            // 然后选中可见的已选项
            this.$nextTick(() => {
              visibleSelectedPersonnel.forEach(person => {
                const row = this.filteredPersonnelList.find(p => 
                  (p.userId || p.personnelId) === (person.userId || person.personnelId)
                )
                if (row) {
                  table.toggleRowSelection(row, true)
                }
              })
              
              // 恢复标记
              setTimeout(() => {
                tableView.isSyncingSelection = false
              }, 100)
            })
          }
          
          debugLog('🔧 [PersonnelTable] 过滤后选择状态已同步:', {
            totalSelected: this.selectedPersonnelIds.length,
            visibleSelected: visibleSelectedPersonnel.length,
            selectedIds: this.selectedPersonnelIds
          })
        }
        
        // 同步到卡片视图（只显示可见的选中项）
        if (this.$refs.personnelCardView && this.$refs.personnelCardView.syncSelection) {
          this.$refs.personnelCardView.syncSelection(visibleSelectedPersonnel)
        }
      })
      
      // 触发过滤变化事件，通知父组件
      this.$emit('filter-change', {
        originalCount: this.personnelList.length,
        filteredCount: filteredPersonnel.length,
        filterConfig: this.filterConfig,
        filteredPersonnel
      })
      
      // 🔧 修复：不需要触发选择变化事件，因为选择没有改变
      // 过滤不应该改变选择状态
      
      debugLog('🔍 [PersonnelTable] 过滤条件已更新:', {
        originalCount: this.personnelList.length,
        filteredCount: filteredPersonnel.length,
        activeFilters: Object.keys(filters).filter(key => filters[key]).length,
        quickFilter,
        totalSelected: this.selectedPersonnelIds.length,
        visibleSelected: visibleSelectedPersonnel.length
      })
    },

    /**
     * 应用当前过滤条件（内部使用）
     */
    applyCurrentFilter() {
      // 如果没有任何过滤条件，显示全部数据
      if (this.isEmptyFilter()) {
        this.filteredPersonnelList = [...this.personnelList]
        // 🔧 关键修复：向父组件发送过滤后的数据
        this.$emit('filtered-list-change', this.filteredPersonnelList)
        return
      }
      
      // 应用过滤逻辑
      this.filteredPersonnelList = this.personnelList.filter(person => {
        // 人员姓名过滤
        if (this.filterConfig.personnelName) {
          const name = person.nickName || person.userName || person.name || ''
          if (!name.toLowerCase().includes(this.filterConfig.personnelName.toLowerCase())) {
            return false
          }
        }
        
        // 岗位过滤
        if (this.filterConfig.position) {
          const positions = this.extractPositions(person.positionInfo || person.postName || '')
          if (!positions.includes(this.filterConfig.position)) {
            return false
          }
        }
        
        // 状态过滤
        if (this.filterConfig.status) {
          const status = this.getPersonnelStatus(person)
          if (status !== this.filterConfig.status) {
            return false
          }
        }
        
        // 快捷过滤
        if (this.filterConfig.quickFilter && this.filterConfig.quickFilter !== 'all') {
          if (!this.matchesQuickFilter(person, this.filterConfig.quickFilter)) {
            return false
          }
        }
        
        return true
      })
      
      // 🔧 关键修复：向父组件发送过滤后的数据
      this.$emit('filtered-list-change', this.filteredPersonnelList)
    },

    /**
     * 检查是否为空过滤条件
     */
    isEmptyFilter() {
      return !this.filterConfig.personnelName && 
             !this.filterConfig.position && 
             !this.filterConfig.status && 
             (!this.filterConfig.quickFilter || this.filterConfig.quickFilter === 'all')
    },

    /**
     * 提取岗位信息（内部辅助方法）
     */
    extractPositions(positionInfo) {
      if (!positionInfo || positionInfo === '未知岗位') {
        return ['未知岗位']
      }
      
      const positions = positionInfo
        .split(/[|,，、]/)
        .map(pos => pos.trim())
        .filter(pos => pos && pos !== '未知岗位')
      
      return positions.length > 0 ? positions : ['未知岗位']
    },

    /**
     * 获取人员状态（内部辅助方法）
     */
    getPersonnelStatus(person) {
      if (person.isOnline === true || person.status === 'ONLINE') return 'online'
      if (person.isOnline === false || person.status === 'OFFLINE') return 'offline'
      if (person.status === 'BUSY' || person.isWorking) return 'busy'
      if (person.status === 'IDLE' || person.availableForDispatch) return 'idle'
      return 'offline'
    },

    /**
     * 检查是否匹配快捷过滤（内部辅助方法）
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
        case 'online':
          return this.getPersonnelStatus(person) === 'online'
        case 'available':
          return person.availableForDispatch === true || this.getPersonnelStatus(person) === 'idle'
        default:
          return true
      }
    },

    /**
     * 重置过滤条件
     */
    resetFilter() {
      this.filterConfig = {
        personnelName: '',
        position: '',
        status: '',
        quickFilter: 'all'
      }
      this.filteredPersonnelList = [...this.personnelList]
      this.$message.success('已重置所有过滤条件')
    },

    /**
     * 安全的清空选择（避免composable错误）
     */
    safeClearSelection() {
      try {
        // 尝试使用原始的清空选择方法
        const context = this.createCommonContext()
        if (this.tableViewManagement && this.tableViewManagement.clearSelection) {
          this.tableViewManagement.clearSelection(context)
        }
      } catch (error) {
        debugWarn('[PersonnelTable] composable清空选择失败，使用备用方案:', error.message)
      }
      
      // 直接清空本地选择状态（备用方案）
      this.selectedPersonnelIds = []
      this.internalSelection = []
      
      // 清空视图组件的选择状态
      this.$nextTick(() => {
        try {
          // 清空表格视图选择
          if (this.$refs.personnelTableView && this.$refs.personnelTableView.syncSelection) {
            this.$refs.personnelTableView.syncSelection([])
          }
          
          // 清空卡片视图选择  
          if (this.$refs.personnelCardView && this.$refs.personnelCardView.syncSelection) {
            this.$refs.personnelCardView.syncSelection([])
          }
        } catch (viewError) {
          debugWarn('[PersonnelTable] 视图选择状态清空失败:', viewError.message)
        }
      })
      
      // 触发选择变化事件
      this.$emit('selection-change', [])
      this.$emit('personnel-selection-change', [])
    },
    /**
     * 更新批量统计 - 使用事件委托Composable
     */
    updateBatchStatistics(selection) {
      const context = {
        workHourCalculation: this.workHourCalculation,
        $emit: this.contextHelpers?.createBoundEmit(this) || this.$emit.bind(this)
      }
      this.eventDelegation.updateBatchStatistics(selection, context)
    },
    /**
     * 处理时间变化 - 使用事件委托Composable
     */
    handleTimeChange(data) {
      debugLog('[PersonnelTable] 处理时间变化:', data)
      
      // 🔧 关键修复：设置行编辑标志
      if (data && data.personnel) {
        this.isRowEditing = true
        this.editingRowId = data.personnel.personnelId || data.personnel.userId
        this.editingFieldType = 'time'
      }
      
      this.eventDelegation.handleTimeChange(data, this.createCommonContext({ eventHandlers: this.eventHandlers }))
      
      // 🆕 发射时间变化事件给父组件（WorkHourDispatchDialog）
      this.$emit('time-change', data)
      
      // 🔧 新增：时间变化时重新计算派工工时
      if (data && data.personnel) {
        const personnelId = data.personnel.personnelId || data.personnel.userId
        const personnel = data.personnel
        debugLog(`[PersonnelTable] 时间变化触发派工工时重新计算: ${personnel.personnelName || personnel.realName}`)
        
        // 🔧 关键修复：更新人员对象的时间字段
        if (data.type === 'start' && data.fullDateTime) {
          // 更新人员列表中的开始时间
          const personnelInList = this.personnelList.find(p => 
            (p.personnelId || p.userId) === personnelId
          )
          if (personnelInList) {
            this.$set(personnelInList, 'planStartTime', data.fullDateTime)
          }
          // 同时更新过滤列表中的数据
          const personnelInFilteredList = this.filteredPersonnelList.find(p => 
            (p.personnelId || p.userId) === personnelId
          )
          if (personnelInFilteredList) {
            this.$set(personnelInFilteredList, 'planStartTime', data.fullDateTime)
          }
        } else if (data.type === 'end' && data.fullDateTime) {
          // 更新人员列表中的结束时间
          const personnelInList = this.personnelList.find(p => 
            (p.personnelId || p.userId) === personnelId
          )
          if (personnelInList) {
            this.$set(personnelInList, 'planEndTime', data.fullDateTime)
          }
          // 同时更新过滤列表中的数据
          const personnelInFilteredList = this.filteredPersonnelList.find(p => 
            (p.personnelId || p.userId) === personnelId
          )
          if (personnelInFilteredList) {
            this.$set(personnelInFilteredList, 'planEndTime', data.fullDateTime)
          }
        }
        
        // 延迟更新并清除编辑标志
        this.$nextTick(() => {
          // 获取更新后的人员对象
          const updatedPersonnel = this.personnelList.find(p => 
            (p.personnelId || p.userId) === personnelId
          ) || personnel
          
          // 🔧 新增：计算并更新工时
          if (updatedPersonnel.planStartTime && updatedPersonnel.planEndTime && this.workHourCalculation) {
            console.log('=== 开始计算工时 ===')
            console.log('人员ID:', personnelId)
            console.log('开始时间:', updatedPersonnel.planStartTime)
            console.log('结束时间:', updatedPersonnel.planEndTime)
            
            // 计算工时（考虑跨天情况）
            const startTime = new Date(updatedPersonnel.planStartTime)
            const endTime = new Date(updatedPersonnel.planEndTime)
            
            let diffMs = endTime - startTime
            // 如果结束时间早于开始时间，说明跨天了，加24小时
            if (diffMs < 0) {
              diffMs += 24 * 60 * 60 * 1000
            }
            
            const hours = Math.floor(diffMs / (1000 * 60 * 60))
            const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60))
            const workHours = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00`
            
            // 更新工时分配
            this.workHourCalculation.handleWorkHourChange(personnelId, workHours)
            console.log(`更新人员 ${personnelId} 的工时为: ${workHours}`)
            
            // 🔧 修复：使用nextTick确保Vue响应式更新完成后再读取状态
            this.$nextTick(() => {
              console.log('当前工时分配对象:', this.workHourCalculation.workHourAllocations)
              console.log(`人员 ${personnelId} 的具体工时值:`, this.workHourCalculation.workHourAllocations[personnelId])
            })
          } else {
            console.log('=== 无法计算工时 ===')
            console.log('planStartTime:', updatedPersonnel.planStartTime)
            console.log('planEndTime:', updatedPersonnel.planEndTime)
            console.log('workHourCalculation:', this.workHourCalculation)
          }
          
          this.updatePersonnelDispatchData(personnelId, updatedPersonnel)
          
          // 触发统计更新
          this.triggerStatisticsUpdate('time change')
          
          // 延迟清除编辑标志
          setTimeout(() => {
            this.isRowEditing = false
            this.editingRowId = null
            this.editingFieldType = null
          }, 100)
        })
      }
    },
    
    /**
     * 处理数量变化 - 使用事件委托Composable
     */
    handleQuantityChange(personnel, quantity) {
      // 🔧 关键修复：设置行编辑标志，防止触发列表重新初始化
      this.isRowEditing = true
      this.editingRowId = personnel.personnelId
      this.editingFieldType = 'quantity'
      
      // 🔧 关键修复：必须向父组件发射数量变化事件，确保视图间数量同步
      // 使用标志位防止循环调用
      if (!this._isHandlingQuantityFromParent) {
        this.$emit('quantity-change', personnel, quantity)
      }
      
      this.eventDelegation.handleQuantityChange(personnel, quantity, this.createCommonContext({ eventHandlers: this.eventHandlers }))
      
      // 更新派工映射数据
      if (personnel && personnel.personnelId) {
        // 🔧 修复：不直接修改personnel对象，只更新映射表
        // personnel.dispatchQuantity = quantity // 移除这行，避免触发表格重新渲染
        
        // 延迟更新派工映射，并在完成后清除编辑标志
        this.$nextTick(() => {
          // 创建一个临时对象传递给更新方法，而不是修改原始对象
          const tempPersonnel = {
            ...personnel,
            dispatchQuantity: quantity
          }
          this.updatePersonnelDispatchData(personnel.personnelId, tempPersonnel)
          
          // 延迟清除编辑标志
          setTimeout(() => {
            this.isRowEditing = false
            this.editingRowId = null
            this.editingFieldType = null
          }, 100)
        })
      }
    },

    /**
     * 处理数量输入事件 - 使用事件委托Composable
     */
    handleQuantityInput(personnel, value) {
      this.eventDelegation.handleQuantityInput(personnel, value, this.createCommonContext({ eventHandlers: this.eventHandlers }))
    },

    /**
     * 处理数量聚焦事件 - 使用事件委托Composable
     */
    handleQuantityFocus(personnel) {
      this.eventDelegation.handleQuantityFocus(personnel, this.createCommonContext({ eventHandlers: this.eventHandlers }))
    },

    /**
     * 处理数量失焦事件 - 使用事件委托Composable
     */
    handleQuantityBlur(personnel) {
      this.eventDelegation.handleQuantityBlur(personnel, this.createCommonContext({ eventHandlers: this.eventHandlers }))
    },
    
    /**
     * 处理字段变化 - 使用事件委托Composable
     */
    handleFieldChange(data) {
      this.eventDelegation.handleFieldChange(data, this.createCommonContext({ eventHandlers: this.eventHandlers }))
    },
    
    /**
     * 处理派工信息更新 - 使用事件委托Composable
     */
    handleDispatchInfoUpdate(personnel, dispatchInfo) {
      const context = {
        eventHandlers: this.eventHandlers,
        $emit: this.contextHelpers?.createBoundEmit(this) || this.$emit.bind(this)
      }
      this.eventDelegation.handleDispatchInfoUpdate(personnel, dispatchInfo, context)
    },
    
    /**
     * 处理派工信息直接更新 - 使用事件委托Composable
     */
    handleDispatchInfoDirectUpdate(dispatchInfo, personnel) {
      const context = {
        eventHandlers: this.eventHandlers
      }
      this.eventDelegation.handleDispatchInfoDirectUpdate(dispatchInfo, personnel, context)
    },
    
    
    /**
     * 获取行键值 - 使用数据访问器Composable
     */
    getRowKey(personnel, index) {
      return this.dataAccessors.getRowKey(personnel, index)
    },
    
    /**
     * 检查人员是否被选中 - 使用数据访问器Composable
     */
    isPersonnelSelected(personnel) {
      const context = this.createCommonContext({
        selectedPersonnelIds: this.selectedPersonnelIds
      })
      return this.dataAccessors.isPersonnelSelected(personnel, context)
    },
    
    /**
     * 检查是否正在计算 - 使用数据访问器Composable
     */
    isCalculating(personnel) {
      const context = this.createCommonContext({
        calculatingPersonnel: this.calculatingPersonnel,
        equipmentCalculatingMap: this.equipmentCalculatingMap
      })
      return this.dataAccessors.isCalculating(personnel, context)
    },
    
    /**
     * 检查是否有时间冲突 - 使用数据访问器Composable
     */
    hasTimeConflict(personnel) {
      return this.dataAccessors.hasTimeConflict(personnel)
    },
    
    /**
     * 获取派工信息 - 使用数据访问器Composable
     */
    getDispatchInfo(personnel) {
      const context = this.createCommonContext()
      return this.dataAccessors.getDispatchInfo(personnel, context)
    },
    
    // ==================== 利用率相关方法 (已迁移到usePersonnelUtilization Composable) ====================

    /**
     * 获取利用率 - 使用数据访问器Composable
     */
    getUtilizationRate(personnel) {
      const context = this.createCommonContext()
      return this.dataAccessors.getUtilizationRate(personnel, context)
    },
    
    /**
     * 获取利用率样式类 - 使用数据访问器Composable
     */
    getUtilizationRateClass(personnel) {
      const context = this.createCommonContext()
      return this.dataAccessors.getUtilizationRateClass(personnel, context)
    },

    // ==================== 人员选择相关方法 ====================

    /**
     * 检查人员是否可选择 - 使用数据访问器Composable
     */
    checkSelectable(row) {
      const context = this.createCommonContext()
      return this.dataAccessors.checkSelectable(row, context)
    },

    // ==================== 设备选择相关方法 ====================

    // ==================== 设备选择相关方法 (已迁移到usePersonnelEquipment Composable) ====================
    // getWorkstationEquipmentList 和 getPersonnelSelectedEquipment 方法已迁移
    // 使用方式: this.personnelEquipment.getWorkstationEquipmentList() / this.personnelEquipment.getPersonnelSelectedEquipment()

    /**
     * 获取工位设备列表 - 使用设备变更处理器Composable
     * @param {Object|number} personnelOrWorkstationId 人员信息或工作站ID
     * @returns {Array} 设备列表
     */
    getWorkstationEquipmentList(personnelOrWorkstationId) {
      const context = this.createCommonContext()
      
      // 兼容性处理：支持传入workstationId或personnel对象
      if (typeof personnelOrWorkstationId === 'number') {
        // 传入的是workstationId，构造一个临时的personnel对象
        const tempPersonnel = { workstationId: personnelOrWorkstationId }
        return this.equipmentChangeHandler.getWorkstationEquipmentList(tempPersonnel, context)
      } else if (personnelOrWorkstationId && typeof personnelOrWorkstationId === 'object') {
        // 传入的是personnel对象
        return this.equipmentChangeHandler.getWorkstationEquipmentList(personnelOrWorkstationId, context)
      } else {
        debugWarn('[PersonnelTable] getWorkstationEquipmentList 参数无效:', personnelOrWorkstationId)
        return []
      }
    },

    /**
     * 获取人员选择的设备ID - 使用设备变更处理器Composable
     * @param {Object} personnel 人员信息
     * @returns {number|null} 设备ID
     */
    getPersonnelSelectedEquipment(personnel) {
      const context = this.createCommonContext()
      return this.equipmentChangeHandler.getPersonnelSelectedEquipment(personnel, context)
    },

    /**
     * 处理设备切换 - 使用设备变更处理Composable
     */
    async handleEquipmentChange(personnel, machineryId) {
      // 🔧 关键修复：设置行编辑标志
      this.isRowEditing = true
      this.editingRowId = personnel.personnelId || personnel.userId
      this.editingFieldType = 'equipment'
      
      const context = this.createCommonContext({
        $message: this.$message,
        calculateStandardTimeForPersonnel: this.calculateStandardTimeForPersonnel.bind(this),
        getWorkstationEquipmentList: this.getWorkstationEquipmentList.bind(this)
      })
      
      await this.equipmentChangeHandler.handleEquipmentChange(personnel, machineryId, context)
      
      // 延迟清除编辑标志
      setTimeout(() => {
        this.isRowEditing = false
        this.editingRowId = null
        this.editingFieldType = null
      }, 100)
    },

    /**
     * 标准工时包装方法 - 使用标准工时包装器Composable
     */
    async calculateStandardTimeForPersonnel(personnel, equipment) {
      return await this.standardTimeWrapper.calculateStandardTimeForPersonnel(personnel, equipment, this.createStandardTimeContext())
    },

    extractStandardTimeFromEquipment(equipment, taskInfo) {
      return this.standardTimeWrapper.extractStandardTimeFromEquipment(equipment, taskInfo, this.createStandardTimeContext())
    },

    getTaskDefaultStandardTime(taskInfo) {
      return this.standardTimeWrapper.getTaskDefaultStandardTime(taskInfo, this.createStandardTimeContext())
    },

    formatTimeFromSeconds(seconds) {
      return this.standardTimeWrapper.formatTimeFromSeconds(seconds, this.createStandardTimeContext())
    },

    isCalculatingEquipment(personnel) {
      return this.standardTimeWrapper.isCalculatingEquipment(personnel, this.createStandardTimeContext())
    },

    getPersonnelDynamicStandardTime(personnel) {
      return this.standardTimeWrapper.getPersonnelDynamicStandardTime(personnel, this.createStandardTimeContext())
    },

    getPersonnelDynamicTimeBreakdown(personnel) {
      return this.standardTimeWrapper.getPersonnelDynamicTimeBreakdown(personnel, this.createStandardTimeContext())
    },

    getPersonnelTimeSource(personnel) {
      return this.standardTimeWrapper.getPersonnelTimeSource(personnel, this.createStandardTimeContext())
    },

    updatePersonnelStandardTime(personnelId, standardTime) {
      this.standardTimeWrapper.updatePersonnelStandardTime(personnelId, standardTime, this.createStandardTimeContext())
    },

    createStandardTimeContext() {
      return {
        standardTimeCalculation: this.standardTimeCalculation,
        personnelUtilization: this.personnelUtilization,
        dataManager: this.dataManager,
        taskInfo: this.taskInfo,
        $set: this.$set,
        $delete: this.$delete,
        $nextTick: this.$nextTick,
        $forceUpdate: this.$forceUpdate.bind(this),
        personnelStandardTimeMap: this.personnelStandardTimeMap,
        personnelEquipmentMap: this.personnelEquipmentMap,
        equipmentCalculatingMap: this.equipmentCalculatingMap
      }
    },




    /**
     * 初始化设备选择（如果需要）
     * 在mounted钩子中调用，检查是否有人员数据需要初始化
     */
    async initializeEquipmentIfNeeded() {
      const context = this.createEquipmentContext()
      if (this.equipmentInitialization?.initializeEquipmentIfNeeded) {
        await this.equipmentInitialization.initializeEquipmentIfNeeded(this.personnelList, context)
      }
    },

    /**
     * 创建设备上下文 - 使用设备变更处理器Composable
     */
    createEquipmentContext() {
      const baseContext = {
        personnelEquipment: this.personnelEquipment,
        dataManager: this.dataManager,
        equipmentList: this.equipmentList,
        $forceUpdate: this.$forceUpdate.bind(this),
        $set: this.$set,
        $delete: this.$delete,
        personnelEquipmentMap: this.personnelEquipmentMap,
        personnelStandardTimeMap: this.personnelStandardTimeMap,
        equipmentCalculatingMap: this.equipmentCalculatingMap,
        calculateStandardTimeForPersonnel: this.calculateStandardTimeForPersonnel.bind(this),
        $emit: this.contextHelpers?.createBoundEmit(this) || this.$emit.bind(this),
        $nextTick: this.$nextTick,
        taskInfo: this.taskInfo
      }
      return this.equipmentChangeHandler?.createEquipmentContext(baseContext) || baseContext
    },

    /**
     * 处理待处理的设备变更事件
     */
    async waitForEquipmentData() {
      const context = this.createEquipmentContext()
      if (this.equipmentInitialization?.checkAllWorkstationsHaveEquipment && this.equipmentInitialization?.waitForEquipmentData) {
        const checkFn = () => this.equipmentInitialization.checkAllWorkstationsHaveEquipment(this.personnelList, context)
        return await this.equipmentInitialization.waitForEquipmentData(checkFn)
      }
      return false
    },

    async checkAllWorkstationsHaveEquipment() {
      const context = this.createEquipmentContext()
      if (this.equipmentInitialization?.checkAllWorkstationsHaveEquipment) {
        return await this.equipmentInitialization.checkAllWorkstationsHaveEquipment(this.personnelList, context)
      }
      return false
    },

    async initializeEquipmentData(personnelList) {
      const context = this.createEquipmentContext()
      if (this.equipmentInitialization?.initializeEquipmentData) {
        await this.equipmentInitialization.initializeEquipmentData(personnelList, context)
      }
    },

    async setDefaultEquipmentSelection(personnel) {
      const context = this.createEquipmentContext()
      if (this.equipmentInitialization?.setDefaultEquipmentSelection) {
        await this.equipmentInitialization.setDefaultEquipmentSelection(personnel, context)
      }
    },
    

    // ===============================
    // 卡片模式相关事件处理方法
    // ===============================

    // ==================== 卡片模式事件处理方法 (使用useCardModeEvents Composable) ====================

    /**
     * 处理卡片选择变化
     */
    handleCardSelectionChange(personnel, selected) {
      const context = this.createCommonContext({
        internalSelection: this.internalSelection,
        selectedPersonnelIds: this.selectedPersonnelIds,
        cardModeHandlers: this.cardModeHandlers
      })
      
      this.cardModeEvents.handleCardSelectionChange(personnel, selected, context)
    },

    /**
     * 处理卡片设备变化
     */
    async handleCardEquipmentChange(personnel, machineryId) {
      const context = this.createCommonContext({
        handleEquipmentChange: this.handleEquipmentChange.bind(this),
        cardModeHandlers: this.cardModeHandlers
      })
      
      await this.cardModeEvents.handleCardEquipmentChange(personnel, machineryId, context)
    },

    /**
     * 处理卡片标准工时变化
     */
    handleStandardTimeChange(personnel, time) {
      this.cardModeEvents.handleStandardTimeChange(personnel, time, this.createCommonContext({ cardModeHandlers: this.cardModeHandlers }))
    },

    /**
     * 处理卡片开始时间变化
     */
    handleStartTimeChange(personnel, time) {
      this.cardModeEvents.handleStartTimeChange(personnel, time, this.createCommonContext({ cardModeHandlers: this.cardModeHandlers }))
    },

    /**
     * 处理卡片结束时间变化
     */
    handleEndTimeChange(personnel, time) {
      this.cardModeEvents.handleEndTimeChange(personnel, time, this.createCommonContext({ cardModeHandlers: this.cardModeHandlers }))
    },

    /**
     * 处理卡片派工操作
     */
    handleCardDispatch(personnel) {
      this.cardModeEvents.handleCardDispatch(personnel, this.createCommonContext({ cardModeHandlers: this.cardModeHandlers }))
    },

    /**
     * 处理查看详情
     */
    handleViewDetails(personnel) {
      this.cardModeEvents.handleViewDetails(personnel, this.createCommonContext({ cardModeHandlers: this.cardModeHandlers }))
    },

    /**
     * 处理卡片编辑
     */
    handleCardEdit(personnel) {
      this.cardModeEvents.handleCardEdit(personnel, this.createCommonContext({ cardModeHandlers: this.cardModeHandlers }))
    },
    
    /**
     * 获取当前的数量映射数据（从子组件）
     * 供父组件在提交前同步数据使用
     */
    getQuantityMap() {
      if (this.$refs.personnelTableView && this.$refs.personnelTableView.getQuantityMap) {
        return this.$refs.personnelTableView.getQuantityMap()
      }
      return {}
    },
    
    /**
     * 清空数量映射（在对话框关闭时调用）
     */
    clearQuantityMap() {
      if (this.$refs.personnelTableView && this.$refs.personnelTableView.clearQuantityMap) {
        this.$refs.personnelTableView.clearQuantityMap()
      }
    },
    
    /**
     * 获取当前的时间映射数据
     * 供父组件在提交前同步数据使用
     */
    getTimeMap() {
      if (this.$refs.personnelTableView && this.$refs.personnelTableView.getTimeMap) {
        return this.$refs.personnelTableView.getTimeMap()
      }
      return {}
    },
    
    /**
     * 清空时间映射（在对话框关闭时调用）
     */
    clearTimeMap() {
      if (this.$refs.personnelTableView && this.$refs.personnelTableView.clearTimeMap) {
        this.$refs.personnelTableView.clearTimeMap()
      }
    }
  }
}
</script>

<style lang="scss">
// 引入派工功能样式系统
@import '@/assets/styles/modules/personnel-dispatch/components/personnel-table.scss';
</style>