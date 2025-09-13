/**
 * 数据管理 Composable Hook - Vue 2 兼容版本
 * @author: Claude Code
 * @created: 2025-08-28
 * @description: 从WorkHourDispatchDialog.vue中提取的数据加载和管理逻辑
 * @version: 2.1.0 - Vue 2响应式优化版本
 */

// 调试开关 - 只显示已排字段相关日志
const DEBUG_ENABLED = false
const debugLog = (message, ...args) => {
  if (DEBUG_ENABLED && (message.includes('已排工时') || message.includes('已排字段'))) {
//     console.log(`[已排字段] ${message}`, ...args)
  }
}
const debugWarn = () => {}
const debugError = () => {}

import Vue from 'vue'
import { 
  getWorkHourDispatchData,
  getEquipmentByWorkstation,
  getBatchWorkstationEquipment,
  getEquipmentWithStandardTime
} from '@/api/mes/personnelDispatch'
import { safeParseResponseData, validatePersonnelData, validateEquipmentData, validateTeamData } from '@/utils/dispatch/responseParser'

/**
 * 数据管理Hook - 处理人员、设备、班组数据的加载和管理
 * Vue 2 兼容版本，使用Vue.observable创建响应式状态
 */
export function useDataManagement() {
  // ==================== 响应式状态对象 ====================
  // 使用Vue.observable创建响应式状态，确保Vue 2能够检测到所有数据变化
  const state = Vue.observable({
    dataLoading: false,
    errorMessage: '',
    allPersonnelList: [],
    equipmentList: [],
    availableTeams: [],
    selectedTeam: null,
    // 新增：独立的任务信息状态，保存从API获取的完整数据
    taskInfo: null,
    // 新增：设备管理状态
    equipmentLoading: false,
    workstationEquipmentMap: {},     // 工位设备映射 {workstationId: [equipment...]}
    equipmentCache: new Map(),       // 设备数据缓存
    loadingWorkstations: new Set()   // 正在加载设备的工位集合
  })

  // ==================== 计算属性方法 ====================
  const getFilteredPersonnelList = () => {
    // 如果没有选择班组，返回所有人员（与原始版本逻辑一致）
    if (!state.selectedTeam) {
      return state.allPersonnelList
    }
    
    // 判断selectedTeam是teamId（数字）还是team对象
    const teamId = typeof state.selectedTeam === 'object' 
      ? state.selectedTeam.teamId 
      : state.selectedTeam
    
    debugLog('[useDataManagement] 过滤人员列表，班组ID:', teamId, '总人数:', state.allPersonnelList.length)
    
    // 如果选择了班组，过滤对应班组的人员
    const filteredList = state.allPersonnelList.filter(personnel => 
      personnel.teamId === teamId
    )
    
    debugLog('[useDataManagement] 过滤后人数:', filteredList.length)
    
    return filteredList
  }

  const getShowErrorState = () => {
    return !state.dataLoading && state.allPersonnelList.length === 0 && state.errorMessage
  }

  const getShowEmptyState = () => {
    return !state.dataLoading && state.allPersonnelList.length === 0 && !state.errorMessage
  }

  // ==================== 数据加载方法 ====================
  
  /**
   * 验证任务信息
   * @param {Object} taskInfo 任务信息
   * @returns {boolean} 验证结果
   */
  const validateTaskInfo = (taskInfo) => {
    if (!taskInfo) {
      debugWarn('[useDataManagement] taskInfo 参数为空')
      return false
    }
    
    if (!taskInfo.taskId) {
      debugWarn('[useDataManagement] taskInfo.taskId 未设置')
      return false
    }
    
    return true
  }

  /**
   * 增强任务信息（从已有数据补充缺失字段）
   * @param {Object} taskInfo 任务信息
   * @param {Array} personnelList 人员列表
   */
  const enhanceTaskInfoFromExistingData = (taskInfo, personnelList) => {
    if (personnelList && personnelList.length > 0) {
      const firstPersonnel = personnelList[0]
      
      // 从人员数据补充工位和工序信息
      if (!taskInfo.workstationName && firstPersonnel.workstationName) {
        taskInfo.workstationName = firstPersonnel.workstationName
      }
      
      if (!taskInfo.processName && firstPersonnel.processName) {
        taskInfo.processName = firstPersonnel.processName
      }
    }

    // 设置默认值
    if (!taskInfo.taskCode) taskInfo.taskCode = '未设定'
    if (!taskInfo.taskName) taskInfo.taskName = '未设定'
    if (!taskInfo.workorderCode) taskInfo.workorderCode = '未设定'
    if (!taskInfo.itemCode) taskInfo.itemCode = '未设定'
    if (!taskInfo.quantity) taskInfo.quantity = 0
    if (!taskInfo.unitOfMeasure) taskInfo.unitOfMeasure = '个'
    if (!taskInfo.workstationName) taskInfo.workstationName = '未设定'
    if (!taskInfo.processName) taskInfo.processName = '未设定'
  }

  /**
   * 重置所有数据状态
   */
  const resetDialogState = () => {
    // 清空所有数据状态，确保每次打开获取最新数据
    state.allPersonnelList = []
    state.equipmentList = []
    state.availableTeams = []
    state.selectedTeam = null
    state.taskInfo = null  // 清空任务信息，确保获取最新数据
    
    // 重置加载状态
    state.dataLoading = false
    state.errorMessage = ''
    
    // 清空设备相关状态
    state.equipmentLoading = false
    // 使用Vue.set清空对象，确保响应式
    const emptyMap = {}
    Object.keys(state.workstationEquipmentMap).forEach(key => {
      Vue.delete(state.workstationEquipmentMap, key)
    })
    state.equipmentCache.clear()
    state.loadingWorkstations.clear()
    
    debugLog('[useDataManagement] 对话框状态已完全重置，确保下次获取最新数据')
  }

  /**
   * 加载所有必需数据 - 使用原始版本的统一API
   * @param {Object} taskInfoRef 任务信息的响应式引用（Vue组件的this.taskInfo）
   */
  const loadAllData = async (taskInfoRef) => {
    if (!validateTaskInfo(taskInfoRef)) {
      return
    }

    state.dataLoading = true
    state.errorMessage = ''

    try {
      debugLog('[useDataManagement] 开始加载派工数据，taskId:', taskInfoRef.taskId)
      
      // 使用原始版本的统一API调用
      const response = await getWorkHourDispatchData(taskInfoRef.taskId)
      debugLog('[useDataManagement] API响应数据:', response)
      
      if (response.code === 200 && response.data) {
        // 解析API返回的完整数据结构
        const data = response.data
        
        // 修复任务信息缺失问题：从API响应中更新任务信息  
        if (data.taskInfo) {
          // 🔧 Vue 2兼容修复：使用Vue.set()确保新属性的响应式检测
          // 修复标准工时显示问题：不要先清空再设置，而是直接更新属性
          const newTaskInfo = { ...data.taskInfo }
          
          // 🔧 关键修复：直接更新属性，避免清空导致的数据丢失
          // 使用Object.assign保持原对象引用，同时更新所有属性
          Object.assign(taskInfoRef, newTaskInfo)
          
          // 保存完整的任务信息到内部状态，确保标准工时数据不丢失
          state.taskInfo = { ...newTaskInfo }
          
          debugLog('[useDataManagement] ✅ 任务信息已从API更新，包含标准工时:', {
            standardManualTime: taskInfoRef.standardManualTime,
            standardMachineTime: taskInfoRef.standardMachineTime,
            dataSource: taskInfoRef.dataSource,
            processStandardTime: taskInfoRef.processStandardTime,
            taskInfo: taskInfoRef
          })
          
          debugLog('[useDataManagement] ✅ 内部taskInfo已保存，包含标准工时:', {
            internalStandardManualTime: state.taskInfo.standardManualTime,
            internalStandardMachineTime: state.taskInfo.standardMachineTime,
            internalDataSource: state.taskInfo.dataSource
          })
          
          // 🔍 数据来源验证：确认这些数据确实来自数据库
          if (taskInfoRef.standardManualTime && taskInfoRef.standardMachineTime) {
            debugLog('🎯 [数据来源验证] 标准工时数据确实从数据库获取:', {
              '手工时间(秒)': taskInfoRef.standardManualTime,
              '机械时间(秒)': taskInfoRef.standardMachineTime, 
              '总工时(秒)': (taskInfoRef.standardManualTime + taskInfoRef.standardMachineTime),
              '数据来源': taskInfoRef.dataSource || '未知来源',
              '预期来源': '数据库-设备程序标准工时或工艺路线标准工时'
            })
          } else {
            debugWarn('⚠️ [数据来源验证] 标准工时数据为空或未从数据库获取:', {
              standardManualTime: taskInfoRef.standardManualTime,
              standardMachineTime: taskInfoRef.standardMachineTime,
              dataSource: taskInfoRef.dataSource
            })
          }
        } else {
          // 备选方案：如果API没有返回taskInfo，尝试从数据中提取信息补全
          debugWarn('[useDataManagement] ⚠️  API未返回taskInfo，尝试从现有数据补全')
          enhanceTaskInfoFromExistingData(taskInfoRef, data.personnelList || [])
        }
        
        // 设置人员数据
        state.allPersonnelList = data.personnelList || []
        state.equipmentList = data.availableEquipment || []
        state.availableTeams = data.availableTeams || []
        
        debugLog('[useDataManagement] 🔧 设备列表数据设置:', {
          API响应中的availableEquipment: data.availableEquipment,
          设置后的equipmentList: state.equipmentList,
          equipmentList长度: state.equipmentList ? state.equipmentList.length : 0,
          equipmentList是否为数组: Array.isArray(state.equipmentList)
        })
        
        // 新增：预加载工位设备数据
        if (state.allPersonnelList.length > 0) {
          await preloadPersonnelWorkstationEquipment()
        }
        
        // 为每个人员初始化数据字段
        state.allPersonnelList.forEach(personnel => {
          // 🔍 关键调试：输出每个人员的完整原始数据，重点关注排班和班组信息
          // console.log(`=== 人员${personnel.personnelName || personnel.nickName}完整数据结构 ===`)
          // console.log('完整人员对象:', JSON.stringify(personnel, null, 2))
          // console.log('班组相关字段:', {
          //   teamId: personnel.teamId,
          //   teamName: personnel.teamName,
          //   teamCode: personnel.teamCode,
          //   deptId: personnel.deptId,
          //   deptName: personnel.deptName
          // })
          // 排班相关字段已被注释
//           console.log('=====================================')
          
          // 🔧 修复已排产工时字段映射问题
          // 添加更详细的调试信息，查看实际数据字段
          debugLog(`[useDataManagement] 人员${personnel.personnelName}原始数据字段:`, {
            dispatchedHoursToday: personnel.dispatchedHoursToday,
            todayScheduledMinutes: personnel.todayScheduledMinutes,
            todayScheduledWorkMinutes: personnel.todayScheduledWorkMinutes,
            scheduledWorkHours: personnel.scheduledWorkHours,
            todayTotalScheduledMinutes: personnel.todayTotalScheduledMinutes,
            todayScheduledTime: personnel.todayScheduledTime,
            dispatchedMinutes: personnel.dispatchedMinutes,
            dispatchedHours: personnel.dispatchedHours
          })
          
          // 统一处理不同的字段名，确保PersonnelTable组件能正确获取数据
          // 重要：PersonnelTable期望的是时分秒格式字符串！
          let dispatchedMinutes = 0
          let foundField = false
          
          // 如果已有时分秒格式数据，直接使用
          if (personnel.dispatchedHoursToday && typeof personnel.dispatchedHoursToday === 'string' && personnel.dispatchedHoursToday.includes(':')) {
            debugLog(`✅ 人员${personnel.personnelName}已有时分秒格式: ${personnel.dispatchedHoursToday}`)
            foundField = true
          } else {
            // 尝试从多个可能的字段获取已排产工时数据
            if (personnel.todayScheduledTime !== undefined && personnel.todayScheduledTime !== null) {
              // 如果已经是时分秒格式，直接使用
              if (typeof personnel.todayScheduledTime === 'string' && personnel.todayScheduledTime.includes(':')) {
                personnel.dispatchedHoursToday = personnel.todayScheduledTime
                debugLog(`✅ 人员${personnel.personnelName}使用todayScheduledTime时分秒: ${personnel.todayScheduledTime}`)
                foundField = true
              } else {
                // 如果是分钟数，转换为时分秒
                dispatchedMinutes = parseFloat(personnel.todayScheduledTime) || 0
                foundField = true
                debugLog(`✅ 人员${personnel.personnelName}从todayScheduledTime获取: ${dispatchedMinutes}分钟`)
              }
            } else if (personnel.todayScheduledMinutes !== undefined && personnel.todayScheduledMinutes !== null) {
              dispatchedMinutes = parseFloat(personnel.todayScheduledMinutes) || 0
              foundField = true
              debugLog(`✅ 人员${personnel.personnelName}从todayScheduledMinutes获取: ${dispatchedMinutes}分钟`)
            } else if (personnel.todayScheduledWorkMinutes !== undefined && personnel.todayScheduledWorkMinutes !== null) {
              dispatchedMinutes = parseFloat(personnel.todayScheduledWorkMinutes) || 0
              foundField = true
              debugLog(`✅ 人员${personnel.personnelName}从todayScheduledWorkMinutes获取: ${dispatchedMinutes}分钟`)
            } else if (personnel.todayTotalScheduledMinutes !== undefined && personnel.todayTotalScheduledMinutes !== null) {
              dispatchedMinutes = parseFloat(personnel.todayTotalScheduledMinutes) || 0
              foundField = true
              debugLog(`✅ 人员${personnel.personnelName}从todayTotalScheduledMinutes获取: ${dispatchedMinutes}分钟`)
            } else if (personnel.dispatchedMinutes !== undefined && personnel.dispatchedMinutes !== null) {
              dispatchedMinutes = parseFloat(personnel.dispatchedMinutes) || 0
              foundField = true
              debugLog(`✅ 人员${personnel.personnelName}从dispatchedMinutes获取: ${dispatchedMinutes}分钟`)
            } else if (personnel.scheduledWorkHours !== undefined && personnel.scheduledWorkHours !== null) {
              const hours = parseFloat(personnel.scheduledWorkHours) || 0
              dispatchedMinutes = hours * 60
              foundField = true
              debugLog(`✅ 人员${personnel.personnelName}从scheduledWorkHours获取: ${hours}小时`)
            } else if (personnel.dispatchedHours !== undefined && personnel.dispatchedHours !== null) {
              const hours = parseFloat(personnel.dispatchedHours) || 0
              dispatchedMinutes = hours * 60
              foundField = true
              debugLog(`✅ 人员${personnel.personnelName}从dispatchedHours获取: ${hours}小时`)
            } else if (personnel.dispatchedHoursToday && typeof personnel.dispatchedHoursToday === 'number') {
              // 如果原有字段是数字（小时），也要转换
              const hours = personnel.dispatchedHoursToday
              dispatchedMinutes = hours * 60
              foundField = true
              debugLog(`✅ 人员${personnel.personnelName}从dispatchedHoursToday(数字)获取: ${hours}小时`)
            }
            
            // 转换为时分秒格式
            if (!personnel.dispatchedHoursToday || typeof personnel.dispatchedHoursToday !== 'string' || !personnel.dispatchedHoursToday.includes(':')) {
              const hours = Math.floor(dispatchedMinutes / 60)
              const minutes = Math.floor(dispatchedMinutes % 60)
              personnel.dispatchedHoursToday = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:00`
              
              if (!foundField) {
                debugLog(`❌ 人员${personnel.personnelName}没有已排产工时数据，设置为00:00:00`)
              }
            }
          }
          
          // 初始化排班信息（如果API没有返回排班信息）
          if (personnel.hasSchedule === undefined) {
            personnel.hasSchedule = personnel.scheduleStatus !== 'NO_SCHEDULE' && personnel.currentShift != null
            personnel.scheduleDisplay = personnel.scheduleDisplay || '无排班'
            personnel.scheduleStatus = personnel.scheduleStatus || 'NO_SCHEDULE'
          }
          
          // 🔧 计算可用工时（如果API没有返回）
          // 可用工时 = 考勤时长 - 已排产工时
          // 修复：确保重新计算，不依赖原有值
          // 获取考勤时长（分钟）
          let attendanceMinutes = 8 * 60 // 默认8小时
          
          // 尝试从多个字段获取考勤时长
          if (personnel.attendanceDuration) {
            if (typeof personnel.attendanceDuration === 'string' && personnel.attendanceDuration.includes(':')) {
              // 时分秒格式
              const parts = personnel.attendanceDuration.split(':')
              attendanceMinutes = parseInt(parts[0]) * 60 + (parseInt(parts[1]) || 0)
              debugLog(`使用attendanceDuration(时分秒): ${personnel.attendanceDuration}`)
            } else if (typeof personnel.attendanceDuration === 'number') {
              // 如果是小时数
              attendanceMinutes = personnel.attendanceDuration * 60
              debugLog(`使用attendanceDuration(小时): ${personnel.attendanceDuration}`)
            }
          } else if (personnel.scheduleHours) {
            attendanceMinutes = (parseFloat(personnel.scheduleHours) || 8) * 60
            debugLog(`使用scheduleHours: ${personnel.scheduleHours}小时`)
          } else if (personnel.workHours) {
            attendanceMinutes = (parseFloat(personnel.workHours) || 8) * 60
            debugLog(`使用workHours: ${personnel.workHours}小时`)
          } else if (personnel.shiftDuration) {
            // 如果有班次时长
            if (typeof personnel.shiftDuration === 'string' && personnel.shiftDuration.includes(':')) {
              const parts = personnel.shiftDuration.split(':')
              attendanceMinutes = parseInt(parts[0]) * 60 + (parseInt(parts[1]) || 0)
            } else {
              attendanceMinutes = (parseFloat(personnel.shiftDuration) || 8) * 60
            }
            debugLog(`使用shiftDuration: ${personnel.shiftDuration}`)
          }
          
          // 获取已排产工时（分钟） - 从刚才设置的时分秒格式解析
          let dispatchedMinutesForCalc = 0
          if (personnel.dispatchedHoursToday && personnel.dispatchedHoursToday !== '00:00:00') {
            const parts = personnel.dispatchedHoursToday.split(':')
            dispatchedMinutesForCalc = parseInt(parts[0]) * 60 + parseInt(parts[1])
          }
          
          // 计算可用工时（分钟）
          const availableMinutes = Math.max(0, attendanceMinutes - dispatchedMinutesForCalc)
          
          // 转换为时分秒格式
          const availHours = Math.floor(availableMinutes / 60)
          const availMins = Math.floor(availableMinutes % 60)
          
          personnel.availableWorkHours = `${availHours.toString().padStart(2, '0')}:${availMins.toString().padStart(2, '0')}:00`
          
          debugLog(`[工时计算] ${personnel.personnelName}:`, {
            考勤时长: `${Math.floor(attendanceMinutes/60)}小时${attendanceMinutes%60}分钟`,
            已排产: personnel.dispatchedHoursToday,
            可用工时: personnel.availableWorkHours
          })
        })
        
        // 🔧 新增：为有排班的人员自动填充派工时间
        state.allPersonnelList.forEach(personnel => {
          // 检查是否有排班且派工时间为空
          const hasSchedule = personnel.scheduleDisplay && personnel.scheduleDisplay !== '无排班'
          const hasShiftTime = personnel.shiftStartTime && personnel.shiftEndTime
          const needsAutoFill = !personnel.planStartTime || !personnel.planEndTime
          
          if ((hasSchedule || hasShiftTime) && needsAutoFill) {
            debugLog(`[自动填充] 为人员 ${personnel.personnelName || personnel.nickName} 自动填充排班时间`)
            
            // 方法1：从 scheduleDisplay 解析时间
            if (hasSchedule) {
              const timeMatch = personnel.scheduleDisplay.match(/(\d{1,2}:\d{2}(?::\d{2})?)\s*[-~至到]?\s*(\d{1,2}:\d{2}(?::\d{2})?)/);
              if (timeMatch) {
                const [, startTime, endTime] = timeMatch
                const today = new Date().toLocaleDateString('en-CA') // 🔧 修复时区问题：使用本地日期
                
                // 补全时间格式
                const formatTime = (time) => {
                  const parts = time.split(':')
                  if (parts.length === 2) {
                    return `${time}:00`
                  }
                  return time
                }
                
                // 设置计划开始时间
                personnel.planStartTime = `${today} ${formatTime(startTime)}`
                // 设置计划结束时间
                personnel.planEndTime = `${today} ${formatTime(endTime)}`
                
                debugLog(`[自动填充] 从scheduleDisplay解析: ${startTime} - ${endTime}`)
              }
            }
            
            // 方法2：使用 shiftStartTime 和 shiftEndTime
            if (!personnel.planStartTime && hasShiftTime) {
              const today = new Date().toLocaleDateString('en-CA') // 🔧 修复时区问题：使用本地日期
              
              // 处理不同格式的时间
              const formatShiftTime = (time) => {
                if (!time) return null
                // 如果已经是完整的日期时间格式
                if (time.includes(' ') || time.includes('T')) {
                  return time.replace('T', ' ').substring(0, 19)
                }
                // 如果只是时间格式 HH:mm 或 HH:mm:ss
                const timeParts = time.split(':')
                if (timeParts.length === 2) {
                  return `${today} ${time}:00`
                } else if (timeParts.length === 3) {
                  return `${today} ${time}`
                }
                return null
              }
              
              const startTime = formatShiftTime(personnel.shiftStartTime)
              const endTime = formatShiftTime(personnel.shiftEndTime)
              
              if (startTime && endTime) {
                personnel.planStartTime = startTime
                personnel.planEndTime = endTime
                
                debugLog(`[自动填充] 从shiftTime设置: ${startTime} - ${endTime}`)
              }
            }
            
            // 如果成功设置了时间，初始化派工数量（如果未设置）
            if (personnel.planStartTime && personnel.planEndTime) {
              // 设置默认派工数量
              if (!personnel.dispatchQuantity) {
                const defaultQuantity = (taskInfoRef && taskInfoRef.planQuantity) ? taskInfoRef.planQuantity : 0
                personnel.dispatchQuantity = defaultQuantity
                debugLog(`[自动填充] 设置默认派工数量: ${personnel.dispatchQuantity}`)
              }
              
              // 🔧 关键：同时更新 dispatchInfo 对象，确保 WorkHourEditCell 能获取到值
              if (!personnel.dispatchInfo) {
                personnel.dispatchInfo = {}
              }
              
              // 从完整的日期时间格式中提取时间部分
              const extractTime = (dateTimeStr) => {
                if (!dateTimeStr) return ''
                // 格式: "2024-01-01 08:00:00" -> "08:00:00"
                const parts = dateTimeStr.split(' ')
                return parts.length > 1 ? parts[1] : dateTimeStr
              }
              
              personnel.dispatchInfo.startTime = extractTime(personnel.planStartTime)
              personnel.dispatchInfo.endTime = extractTime(personnel.planEndTime)
              personnel.dispatchInfo.quantity = personnel.dispatchQuantity
              
              debugLog(`[自动填充] 更新dispatchInfo: `, {
                startTime: personnel.dispatchInfo.startTime,
                endTime: personnel.dispatchInfo.endTime,
                quantity: personnel.dispatchInfo.quantity
              })
            }
          }
        })
        
        // 构建班组数据（如果API没有直接返回）
        if (state.availableTeams.length === 0 && state.allPersonnelList.length > 0) {
          extractTeamsFromPersonnel()
        }
        
        debugLog('[useDataManagement] 数据加载完成:', {
          人员数量: state.allPersonnelList.length,
          设备数量: state.equipmentList.length,
          班组数量: state.availableTeams.length,
          工位设备数据: Object.keys(state.workstationEquipmentMap).length + '个工位',
          自动填充时间人数: state.allPersonnelList.filter(p => p.planStartTime && p.planEndTime).length
        })
        
      } else {
        debugError('[useDataManagement] API响应异常:', response)
        state.errorMessage = response.msg || 'API响应数据格式错误'
      }

    } catch (error) {
      debugError('[useDataManagement] 数据加载异常:', error)
      handleDataLoadError(error)
    } finally {
      state.dataLoading = false
    }
  }


  /**
   * 初始化人员排班信息
   */
  const initPersonnelScheduleInfo = () => {
    state.allPersonnelList.forEach(personnel => {
      if (personnel.hasSchedule === undefined) {
        personnel.hasSchedule = !!(personnel.teamId && personnel.teamName)
      }
    })
  }

  /**
   * 从人员数据中提取班组信息
   */
  const extractTeamsFromPersonnel = () => {
    const teamsMap = new Map()
    
    state.allPersonnelList.forEach(personnel => {
      if (personnel.teamId && personnel.teamName) {
        teamsMap.set(personnel.teamId, {
          teamId: personnel.teamId,
          teamName: personnel.teamName
        })
      }
    })

    state.availableTeams = Array.from(teamsMap.values())
    debugLog(`[useDataManagement] 从人员数据中提取了 ${state.availableTeams.length} 个班组`)
  }

  /**
   * 预加载人员工位的设备数据
   * @param {Array} personnelList - 可选的人员列表，如果不传则使用state.allPersonnelList
   */
  const preloadPersonnelWorkstationEquipment = async (personnelList = null) => {
    try {
      // 使用传入的人员列表或默认的state.allPersonnelList
      const targetPersonnelList = personnelList || state.allPersonnelList
      
      // 提取所有人员的工位ID
      const workstationIds = [...new Set(
        targetPersonnelList
          .map(personnel => personnel.workstationId)
          .filter(id => id && id > 0)
      )]
      
      if (workstationIds.length === 0) {
        debugLog('[useDataManagement] 没有发现有效的工位ID，跳过设备预加载')
        return
      }
      
      debugLog(`[useDataManagement] 开始预加载${workstationIds.length}个工位的设备数据:`, workstationIds)
      
      // 使用批量加载接口
      await loadBatchWorkstationEquipment(workstationIds)
      
      debugLog('[useDataManagement] ✅ 设备数据预加载完成')
    } catch (error) {
      debugError('[useDataManagement] 设备数据预加载失败:', error)
    }
  }

  /**
   * 处理数据加载错误
   * @param {Error} error 错误对象
   */
  const handleDataLoadError = (error) => {
    debugError('[useDataManagement] 数据加载错误:', error)
    state.errorMessage = error.message || '数据加载失败，请重试'
    
    // 清空可能的部分数据
    state.allPersonnelList = []
    state.equipmentList = []
    state.availableTeams = []
    
    // 新增：清空部分已加载的设备数据（防止数据不一致）
    clearEquipmentCache()
  }

  /**
   * 重试加载数据
   * @param {Object} taskInfo 任务信息
   */
  const retryLoadData = (taskInfo) => {
    debugLog('[useDataManagement] 开始重试数据加载')
    state.errorMessage = ''
    loadAllData(taskInfo)
  }

  // ==================== 设备数据管理方法 ====================
  
  /**
   * 根据工位ID和工序ID加载设备及标准工时数据
   * @param {number} workstationId 工位ID
   * @param {number} processId 工序ID
   * @returns {Promise<Array>} 包含标准工时的设备列表
   */
  const loadWorkstationEquipmentWithStandardTime = async (workstationId, processId) => {
    if (!workstationId || !processId) {
      debugWarn('[useDataManagement] 工位ID或工序ID为空，无法加载设备标准工时数据')
      return []
    }

    const cacheKey = `${workstationId}_${processId}`
    
    // 检查缓存
    if (state.equipmentWithStandardTimeCache && state.equipmentWithStandardTimeCache[cacheKey]) {
      debugLog(`[useDataManagement] 使用缓存的工位${workstationId}工序${processId}设备标准工时数据`)
      return state.equipmentWithStandardTimeCache[cacheKey]
    }

    try {
      debugLog(`[useDataManagement] 开始加载工位${workstationId}工序${processId}的设备标准工时数据`)
      
      const response = await getEquipmentWithStandardTime(workstationId, processId)
      
      if (response.code === 200 && response.data) {
        const equipmentList = response.data || []
        
        // 初始化缓存对象（如果不存在）
        if (!state.equipmentWithStandardTimeCache) {
          Vue.set(state, 'equipmentWithStandardTimeCache', {})
        }
        
        // 缓存设备标准工时数据
        Vue.set(state.equipmentWithStandardTimeCache, cacheKey, equipmentList)
        
        debugLog(`[useDataManagement] 成功加载工位${workstationId}工序${processId}设备标准工时数据:`, equipmentList.length, '个设备')
        return equipmentList
      } else {
        debugWarn(`[useDataManagement] 工位${workstationId}工序${processId}设备标准工时数据加载失败:`, response.msg)
        return []
      }
    } catch (error) {
      debugError(`[useDataManagement] 加载工位${workstationId}工序${processId}设备标准工时数据异常:`, error)
      
      // 降级：返回基础设备数据
      debugLog(`[useDataManagement] 降级使用基础设备数据`)
      return await loadWorkstationEquipment(workstationId)
    }
  }
  
  /**
   * 根据工位ID加载设备数据
   * @param {number} workstationId 工位ID
   * @returns {Promise<Array>} 设备列表
   */
  const loadWorkstationEquipment = async (workstationId) => {
    if (!workstationId) {
      debugWarn('[useDataManagement] 工位ID为空，无法加载设备数据')
      return []
    }

    // 检查缓存
    if (state.workstationEquipmentMap[workstationId]) {
      debugLog(`[useDataManagement] 使用缓存的工位${workstationId}设备数据`)
      return state.workstationEquipmentMap[workstationId]
    }

    // 检查是否正在加载
    if (state.loadingWorkstations.has(workstationId)) {
      debugLog(`[useDataManagement] 工位${workstationId}正在加载设备数据，等待中...`)
      // 等待加载完成，最多等待3秒
      let retryCount = 0
      while (state.loadingWorkstations.has(workstationId) && retryCount < 30) {
        await new Promise(resolve => setTimeout(resolve, 100))
        retryCount++
      }
      return state.workstationEquipmentMap[workstationId] || []
    }

    try {
      state.loadingWorkstations.add(workstationId)
      debugLog(`[useDataManagement] 开始加载工位${workstationId}的设备数据`)
      
      const response = await getEquipmentByWorkstation(workstationId)
      
      if (response.code === 200 && response.data) {
        const equipmentList = response.data || []
        
        // 使用Vue.set缓存设备数据，确保响应式更新
        Vue.set(state.workstationEquipmentMap, workstationId, equipmentList)
        
        // 缓存单个设备信息
        equipmentList.forEach(equipment => {
          state.equipmentCache.set(equipment.machineryId, equipment)
        })
        
        debugLog(`[useDataManagement] ✅ 工位${workstationId}设备加载成功，共${equipmentList.length}台设备`)
        return equipmentList
      } else {
        debugError(`[useDataManagement] 工位${workstationId}设备数据API响应异常:`, response)
        Vue.set(state.workstationEquipmentMap, workstationId, [])
        return []
      }
      
    } catch (error) {
      debugError(`[useDataManagement] 加载工位${workstationId}设备数据失败:`, error)
      Vue.set(state.workstationEquipmentMap, workstationId, [])
      return []
    } finally {
      state.loadingWorkstations.delete(workstationId)
    }
  }

  /**
   * 批量加载多个工位的设备数据
   * @param {Array} workstationIds 工位ID数组
   * @returns {Promise<Object>} 工位设备映射对象
   */
  const loadBatchWorkstationEquipment = async (workstationIds) => {
    if (!workstationIds || workstationIds.length === 0) {
      debugWarn('[useDataManagement] 工位ID列表为空，无法批量加载设备数据')
      return {}
    }

    // 过滤出需要加载的工位
    const needLoadWorkstations = workstationIds.filter(id => 
      !state.workstationEquipmentMap[id] && !state.loadingWorkstations.has(id)
    )

    if (needLoadWorkstations.length === 0) {
      debugLog('[useDataManagement] 所有工位设备数据已缓存或正在加载中')
      return state.workstationEquipmentMap
    }

    try {
      // 标记正在加载
      needLoadWorkstations.forEach(id => state.loadingWorkstations.add(id))
      
      debugLog(`[useDataManagement] 开始批量加载${needLoadWorkstations.length}个工位的设备数据:`, needLoadWorkstations)
      
      // 🔧 修复数据格式处理：getBatchWorkstationEquipment 返回数组格式，需要转换
      const response = await getBatchWorkstationEquipment(needLoadWorkstations)
      debugLog('[useDataManagement] 批量设备数据API原始响应:', response)
      
      // getBatchWorkstationEquipment 返回的是数组格式: 
      // [{ workstationId: 10, equipment: [...] }, ...]
      if (Array.isArray(response) && response.length > 0) {
        let loadedCount = 0
        
        response.forEach(item => {
          const { workstationId, equipment, error } = item
          
          if (error) {
            debugError(`[useDataManagement] 工位${workstationId}设备加载失败:`, error)
            Vue.set(state.workstationEquipmentMap, workstationId, [])
          } else {
            const equipmentList = equipment || []
            Vue.set(state.workstationEquipmentMap, workstationId, equipmentList)
            
            // 缓存单个设备信息
            equipmentList.forEach(equipment => {
              if (equipment.machineryId) {
                state.equipmentCache.set(equipment.machineryId, equipment)
              }
            })
            
            loadedCount++
            debugLog(`[useDataManagement] ✅ 工位${workstationId}设备加载成功，共${equipmentList.length}台设备`)
          }
        })
        
        debugLog(`[useDataManagement] ✅ 批量加载设备数据完成，成功加载${loadedCount}个工位`)
        return state.workstationEquipmentMap
      } else {
        debugError('[useDataManagement] 批量加载设备数据API响应异常:', response)
        return state.workstationEquipmentMap
      }
      
    } catch (error) {
      debugError('[useDataManagement] 批量加载设备数据API响应异常:', error)
      
      // 降级处理：逐个加载工位设备数据
      debugLog('[useDataManagement] 尝试降级到逐个加载设备数据')
      for (const workstationId of needLoadWorkstations) {
        try {
          await loadWorkstationEquipment(workstationId)
        } catch (singleError) {
          debugError(`[useDataManagement] 单独加载工位${workstationId}设备数据失败:`, singleError)
        }
      }
      
      return state.workstationEquipmentMap
    } finally {
      // 清除加载标记
      needLoadWorkstations.forEach(id => state.loadingWorkstations.delete(id))
    }
  }

  /**
   * 获取指定工位的设备列表（同步方法，优先使用缓存）
   * @param {number} workstationId 工位ID
   * @returns {Array} 设备列表
   */
  const getWorkstationEquipmentList = (workstationId) => {
    if (!workstationId) {
      return []
    }
    return state.workstationEquipmentMap[workstationId] || []
  }

  /**
   * 获取设备信息
   * @param {number} machineryId 设备ID
   * @returns {Object|null} 设备信息
   */
  const getEquipmentInfo = (machineryId) => {
    if (!machineryId) {
      return null
    }
    return state.equipmentCache.get(machineryId) || null
  }

  /**
   * 检查工位是否有可用设备
   * @param {number} workstationId 工位ID
   * @returns {boolean} 是否有设备
   */
  const hasWorkstationEquipment = (workstationId) => {
    if (!workstationId) {
      return false
    }
    const equipmentList = state.workstationEquipmentMap[workstationId]
    return equipmentList && equipmentList.length > 0
  }

  /**
   * 获取工位设备统计信息
   * @returns {Object} 统计信息
   */
  const getEquipmentStatistics = () => {
    const totalWorkstations = Object.keys(state.workstationEquipmentMap).length
    const totalEquipment = Object.values(state.workstationEquipmentMap)
      .reduce((total, equipmentList) => total + (equipmentList?.length || 0), 0)
    
    const workstationsWithEquipment = Object.values(state.workstationEquipmentMap)
      .filter(equipmentList => equipmentList && equipmentList.length > 0).length
    
    return {
      totalWorkstations,
      totalEquipment,
      workstationsWithEquipment,
      averageEquipmentPerWorkstation: totalWorkstations > 0 ? (totalEquipment / totalWorkstations).toFixed(2) : 0
    }
  }

  /**
   * 清空设备数据缓存
   */
  const clearEquipmentCache = () => {
    // 使用Vue.delete清空所有键，确保响应式
    Object.keys(state.workstationEquipmentMap).forEach(key => {
      Vue.delete(state.workstationEquipmentMap, key)
    })
    state.equipmentCache.clear()
    state.loadingWorkstations.clear()
    debugLog('[useDataManagement] 设备数据缓存已清空')
  }

  /**
   * 更新人员数据 - 用于批量快捷设置
   * @param {number} personnelId 人员ID  
   * @param {Object} updateData 要更新的数据
   */
  const updatePersonnelData = (personnelId, updateData) => {
    debugLog('[useDataManagement] 开始更新人员数据:', { personnelId, updateData })
    
    // 在allPersonnelList中查找并更新人员数据
    const personnelIndex = state.allPersonnelList.findIndex(p => p.personnelId === personnelId)
    
    if (personnelIndex === -1) {
      debugWarn('[useDataManagement] 未找到人员ID:', personnelId)
      return false
    }
    
    const targetPerson = state.allPersonnelList[personnelIndex]
    
    // 使用Vue.set确保响应式更新
    Object.keys(updateData).forEach(key => {
      if (updateData[key] !== undefined) {
        Vue.set(targetPerson, key, updateData[key])
        debugLog(`[useDataManagement] 已更新 ${targetPerson.personnelName || targetPerson.userName} 的 ${key}:`, updateData[key])
      }
    })
    
    // 🔧 关键修复：同步更新dispatchInfo字段，确保WorkHourEditCell组件能获取到最新数据
    if (updateData.planStartTime || updateData.planEndTime || updateData.dispatchQuantity !== undefined) {
      if (!targetPerson.dispatchInfo) {
        Vue.set(targetPerson, 'dispatchInfo', {})
      }
      
      // 提取时间部分（去掉日期前缀）
      const extractTime = (dateTimeString) => {
        if (!dateTimeString) return ''
        return dateTimeString.includes(' ') ? dateTimeString.split(' ')[1] : dateTimeString
      }
      
      // 更新dispatchInfo中的相关字段
      if (updateData.planStartTime) {
        Vue.set(targetPerson.dispatchInfo, 'startTime', extractTime(updateData.planStartTime))
        debugLog(`[useDataManagement] 📅 同步更新 ${targetPerson.personnelName || targetPerson.userName} 的 dispatchInfo.startTime:`, extractTime(updateData.planStartTime))
      }
      
      if (updateData.planEndTime) {
        Vue.set(targetPerson.dispatchInfo, 'endTime', extractTime(updateData.planEndTime))
        debugLog(`[useDataManagement] 📅 同步更新 ${targetPerson.personnelName || targetPerson.userName} 的 dispatchInfo.endTime:`, extractTime(updateData.planEndTime))
      }
      
      if (updateData.dispatchQuantity !== undefined) {
        // 重要：同时更新 dispatchQuantity 属性（PersonnelTable组件现在绑定这个字段）
        Vue.set(targetPerson, 'dispatchQuantity', updateData.dispatchQuantity)
        
        // 同时更新 dispatchInfo 中的相关字段，保持数据一致性
        Vue.set(targetPerson.dispatchInfo, 'assignedQuantity', updateData.dispatchQuantity)
        Vue.set(targetPerson.dispatchInfo, 'quantity', updateData.dispatchQuantity)
        debugLog(`[useDataManagement] 📊 同步更新 ${targetPerson.personnelName || targetPerson.userName} 的 dispatchQuantity 和 dispatchInfo.assignedQuantity:`, updateData.dispatchQuantity)
      }
      
      // 🔧 新增：实时计算并更新已排产工时
      if (updateData.planStartTime && updateData.planEndTime) {
        try {
          const startTime = new Date(updateData.planStartTime)
          const endTime = new Date(updateData.planEndTime)
          const diffMinutes = (endTime - startTime) / (1000 * 60)
          
          if (diffMinutes > 0) {
            // 更新今日已排产分钟数
            Vue.set(targetPerson, 'todayScheduledMinutes', diffMinutes)
            
            // 格式化为时分秒显示
            const hours = Math.floor(diffMinutes / 60)
            const minutes = Math.floor(diffMinutes % 60)
            const dispatchedHoursDisplay = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00`
            Vue.set(targetPerson, 'dispatchedHoursToday', dispatchedHoursDisplay)
            
            debugLog(`[useDataManagement] ⏱️ 实时计算已排产工时: ${dispatchedHoursDisplay} (${diffMinutes}分钟)`)
          }
        } catch (error) {
          debugWarn('[useDataManagement] 计算已排产工时失败:', error)
        }
      }
    }
    
    // 注意：不要创建新对象，这会破坏Vue的响应式系统
    // 直接使用已经通过Vue.set更新的targetPerson对象即可
    // Vue.set(state.allPersonnelList, personnelIndex, { ...targetPerson }) // 错误的做法
    
    // 强制Vue更新这个数组项（如果需要的话）
    // 使用splice方法替换，触发数组变化检测
    state.allPersonnelList.splice(personnelIndex, 1, targetPerson)
    
    debugLog('[useDataManagement] ✅ 人员数据更新完成:', targetPerson.personnelName || targetPerson.userName)
    return true
  }

  // ==================== 返回公共接口 ====================
  // Vue 2 兼容性：直接返回状态对象和方法，让 Vue 组件直接访问
  return {
    // 直接返回状态对象（Vue 2 会自动监听其变化）
    state,
    
    // 计算属性方法
    getFilteredPersonnelList,
    getShowErrorState,
    getShowEmptyState,
    
    // 基础数据管理方法
    validateTaskInfo,
    enhanceTaskInfoFromExistingData,
    resetDialogState,
    loadAllData,
    retryLoadData,
    handleDataLoadError,
    updatePersonnelData,
    
    // 新增：设备数据管理方法
    loadWorkstationEquipment,
    loadBatchWorkstationEquipment,
    getWorkstationEquipmentList,
    getEquipmentInfo,
    hasWorkstationEquipment,
    getEquipmentStatistics,
    clearEquipmentCache,
    
    // 新增：设备状态访问器
    get workstationEquipmentMap() { return state.workstationEquipmentMap },
    get equipmentLoading() { return state.equipmentLoading },
    
    // 新增：任务信息访问器，用于获取完整的标准工时数据
    get taskInfo() { return state.taskInfo },
    
    // 新增：设备标准工时数据管理
    loadWorkstationEquipmentWithStandardTime,
    get equipmentWithStandardTimeCache() { return state.equipmentWithStandardTimeCache || {} }
  }
}