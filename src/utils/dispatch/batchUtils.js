/**
 * 批量设置业务逻辑工具函数
 * @author: Claude Code Assistant  
 * @created: 2025-09-01
 * @description: 处理人员派工批量设置相关的业务逻辑
 * @version: v1.0
 */

/**
 * 应用批量快捷设置到目标人员
 * @param {Object} options - 设置选项
 * @param {Array} options.targetPersonnelList - 目标人员列表
 * @param {Object} options.settings - 设置参数
 * @param {string} options.settings.planStartTime - 计划开始时间
 * @param {string} options.settings.planEndTime - 计划结束时间  
 * @param {number} options.settings.dispatchQuantity - 派工数量
 * @param {string} options.settings.equipmentId - 设备ID
 * @param {Object} options.dataManagement - 数据管理实例
 * @param {Array} options.filteredPersonnelList - 过滤后的人员列表
 * @param {Function} options.updatePersonnelData - 更新人员数据的方法
 * @param {Function} options.updatePersonnelDispatchData - 触发派工工时重新计算的方法
 * @param {Object} options.eventDelegation - 事件委托实例，处理数量变化的完整业务逻辑
 * @param {Function} options.createCommonContext - 创建通用上下文的方法
 * @param {Object} options.eventHandlers - 事件处理器对象
 * @returns {Object} 应用结果 { successCount, failedCount, updatedPersonnel }
 */
export function applyBatchQuickSettings(options) {
  const {
    targetPersonnelList,
    settings,
    dataManagement,
    filteredPersonnelList,
    updatePersonnelData,
    updatePersonnelDispatchData,
    personnelEquipmentMap,
    personnelStandardTimeMap,
    calculateStandardTimeForPersonnel,
    getWorkstationEquipmentList,
    eventDelegation,
    createCommonContext,
    eventHandlers,
    $set,
    $delete
  } = options

  let successCount = 0
  let failedCount = 0
  const updatedPersonnel = []

  // 应用到目标人员
  targetPersonnelList.forEach(person => {
    try {
      // 🔧 关键修复：确保dispatchInfo对象存在
      if (!person.dispatchInfo) {
        // 创建一个空对象，但不使用Vue.set避免破坏响应式
        person.dispatchInfo = {}
      }
      
      // 🔧 关键修复：优先通过dataManagement更新原始数据，而不是计算属性返回的数据
      if (dataManagement && dataManagement.updatePersonnelData) {
        // 使用dataManagement的方法更新原始数据
        dataManagement.updatePersonnelData(person.personnelId, {
          planStartTime: settings.planStartTime,
          planEndTime: settings.planEndTime,
          dispatchQuantity: settings.dispatchQuantity,
          equipmentId: settings.equipmentId
        })
        
        // 🔧 关键修复：直接更新dispatchInfo字段，然后触发强制更新
        if (settings.planStartTime && settings.planEndTime) {
          // 提取时间部分（HH:mm:ss）
          const startTime = settings.planStartTime.split(' ')[1] || settings.planStartTime
          const endTime = settings.planEndTime.split(' ')[1] || settings.planEndTime
          
          // 直接更新属性
          person.dispatchInfo.startTime = startTime
          person.dispatchInfo.endTime = endTime
          
          console.log(`[快捷设置] 更新人员${person.personnelName}的派工时间:`, {
            planStartTime: settings.planStartTime,
            planEndTime: settings.planEndTime,
            dispatchStartTime: startTime,
            dispatchEndTime: endTime,
            dispatchInfo: person.dispatchInfo
          })
        }
        
        // 🔧 关键修复：同步更新personnelEquipmentMap，确保UI正确显示设备选择
        if (personnelEquipmentMap && $set) {
          if (settings.equipmentId) {
            $set(personnelEquipmentMap, person.personnelId, settings.equipmentId)
            console.log(`[快捷设置] 为人员${person.personnelName}设置设备ID: ${settings.equipmentId}，已同步到personnelEquipmentMap`)
            
            // 🔧 新增：触发标准工时重新计算
            if (calculateStandardTimeForPersonnel && getWorkstationEquipmentList) {
              try {
                // 尝试多种方式获取工作站ID
                const workstationId = person.workstationId || person.teamId || person.workStation || person.stationId
                console.log(`[快捷设置] 人员${person.personnelName}工作站信息:`, {
                  workstationId: person.workstationId,
                  teamId: person.teamId,
                  workStation: person.workStation,
                  stationId: person.stationId,
                  finalWorkstationId: workstationId
                })
                
                if (workstationId) {
                  const equipmentList = getWorkstationEquipmentList(workstationId)
                  console.log(`[快捷设置] 工作站${workstationId}的设备列表:`, equipmentList)
                  
                  const selectedEquipment = equipmentList.find(eq => eq.machineryId === settings.equipmentId)
                  console.log(`[快捷设置] 查找设备ID ${settings.equipmentId}，找到设备:`, selectedEquipment)
                  
                  if (selectedEquipment) {
                    console.log(`[快捷设置] 开始为人员${person.personnelName}计算标准工时，设备:`, selectedEquipment.machineryName)
                    
                    // 🔧 修复：检查函数是否为function类型
                    if (typeof calculateStandardTimeForPersonnel === 'function') {
                      try {
                        // 异步计算标准工时
                        const calculationPromise = calculateStandardTimeForPersonnel(person, selectedEquipment)
                        
                        // 如果返回Promise，添加错误处理
                        if (calculationPromise && typeof calculationPromise.then === 'function') {
                          calculationPromise
                            .then(() => {
                              console.log(`[快捷设置] ✅ 已完成人员${person.personnelName}的标准工时重新计算`)
                            })
                            .catch((error) => {
                              console.error(`[快捷设置] ❌ 人员${person.personnelName}标准工时计算失败:`, error)
                            })
                        } else {
                          console.log(`[快捷设置] ✅ 已完成人员${person.personnelName}的标准工时重新计算`)
                        }
                      } catch (error) {
                        console.error(`[快捷设置] ❌ 人员${person.personnelName}标准工时计算失败:`, error)
                      }
                    } else {
                      console.error(`[快捷设置] ❌ calculateStandardTimeForPersonnel 不是有效函数:`, typeof calculateStandardTimeForPersonnel)
                    }
                  } else {
                    console.warn(`[快捷设置] 未在工作站${workstationId}中找到设备ID: ${settings.equipmentId}`)
                  }
                } else {
                  console.warn(`[快捷设置] 人员${person.personnelName}没有工作站信息，无法获取设备列表`)
                }
              } catch (error) {
                console.warn(`[快捷设置] 标准工时计算失败:`, error)
              }
            } else {
              console.warn(`[快捷设置] 缺少标准工时计算函数:`, {
                hasCalculateFunc: !!calculateStandardTimeForPersonnel,
                hasGetEquipmentFunc: !!getWorkstationEquipmentList
              })
            }
          } else if (settings.equipmentId === null) {
            $set(personnelEquipmentMap, person.personnelId, null)
            // 清空标准工时数据
            if (personnelStandardTimeMap && $delete) {
              $delete(personnelStandardTimeMap, person.personnelId)
            }
            console.log(`[快捷设置] 清空人员${person.personnelName}的设备设置，已同步清空personnelEquipmentMap和标准工时`)
          }
        }
        
        // 🔧 关键修复：触发完整的业务处理链（自动选择+派工工时计算）
        if (settings.dispatchQuantity > 0 && eventDelegation && createCommonContext && eventHandlers) {
          try {
            // 模拟正常数量变化的完整处理流程
            console.log(`[快捷设置] 🔄 开始为人员${person.personnelName}触发数量变化的完整业务逻辑，数量: ${settings.dispatchQuantity}`)
            
            // 1. 触发事件委托处理（包含自动选择、统计更新等）
            const commonContext = createCommonContext({ eventHandlers })
            eventDelegation.handleQuantityChange(person, settings.dispatchQuantity, commonContext)
            console.log(`[快捷设置] ✅ 已触发人员${person.personnelName}的事件委托处理（自动选择+统计更新）`)
            
            // 2. 触发派工工时重新计算
            if (updatePersonnelDispatchData && person.personnelId) {
              updatePersonnelDispatchData(person.personnelId, person)
              console.log(`[快捷设置] ✅ 已触发人员${person.personnelName}的派工工时重新计算`)
            }
          } catch (error) {
            console.warn(`[快捷设置] ⚠️ 人员${person.personnelName}完整业务逻辑处理失败:`, error)
            
            // 兜底：至少保证派工工时计算
            if (updatePersonnelDispatchData && person.personnelId) {
              try {
                updatePersonnelDispatchData(person.personnelId, person)
                console.log(`[快捷设置] ✅ (兜底) 已触发人员${person.personnelName}的派工工时重新计算`)
              } catch (fallbackError) {
                console.warn(`[快捷设置] ⚠️ (兜底) 人员${person.personnelName}派工工时重新计算失败:`, fallbackError)
              }
            }
          }
        } else if (updatePersonnelDispatchData && person.personnelId) {
          // 兜底方案：如果没有事件委托，至少触发派工工时重新计算
          try {
            updatePersonnelDispatchData(person.personnelId, person)
            console.log(`[快捷设置] ✅ (兜底) 已触发人员${person.personnelName}的派工工时重新计算`)
          } catch (error) {
            console.warn(`[快捷设置] ⚠️ (兜底) 人员${person.personnelName}派工工时重新计算失败:`, error)
          }
        }
        
        successCount++
        updatedPersonnel.push(person)
        
        if (settings.equipmentId) {
          console.log(`[快捷设置] 为人员${person.personnelName}设置设备ID: ${settings.equipmentId}`)
        } else if (settings.equipmentId === null) {
          console.log(`[快捷设置] 清空人员${person.personnelName}的设备设置`)
        }
        
      } else {
        // 兜底方案：直接在filteredPersonnelList上修改（但这可能不会持久化）
        const personId = person.userId || person.personnelId
        const targetPersonIndex = filteredPersonnelList.findIndex(p => 
          (p.userId || p.personnelId) === personId
        )
        
        if (targetPersonIndex === -1) {
          failedCount++
          console.warn(`[快捷设置] 未找到人员 ID: ${personId}`)
          return
        }
        
        const targetPerson = filteredPersonnelList[targetPersonIndex]
        
        // 🔧 关键修复：确保dispatchInfo对象存在
        if (!targetPerson.dispatchInfo) {
          targetPerson.dispatchInfo = {}
        }

        // 应用时间设置
        if (settings.planStartTime && settings.planEndTime) {
          if (updatePersonnelData) {
            updatePersonnelData(targetPerson, 'planStartTime', settings.planStartTime)
            updatePersonnelData(targetPerson, 'planEndTime', settings.planEndTime)
          } else {
            targetPerson.planStartTime = settings.planStartTime
            targetPerson.planEndTime = settings.planEndTime
          }
          
          // 🔧 关键修复：同时更新dispatchInfo中的时间字段（用于界面显示）
          const startTime = settings.planStartTime.split(' ')[1] || settings.planStartTime
          const endTime = settings.planEndTime.split(' ')[1] || settings.planEndTime
          
          targetPerson.dispatchInfo.startTime = startTime
          targetPerson.dispatchInfo.endTime = endTime
          
          console.log(`[快捷设置] (兜底) 更新人员${targetPerson.personnelName}的派工时间:`, {
            dispatchStartTime: startTime,
            dispatchEndTime: endTime
          })
        }

        // 应用数量设置
        if (settings.dispatchQuantity > 0) {
          if (updatePersonnelData) {
            updatePersonnelData(targetPerson, 'dispatchQuantity', settings.dispatchQuantity)
          } else {
            targetPerson.dispatchQuantity = settings.dispatchQuantity
          }
          console.log(`[快捷设置] 为人员${targetPerson.personnelName}设置数量: ${settings.dispatchQuantity}`)
        }

        // 应用设备设置 - 支持设备设置和清空
        if (settings.equipmentId !== undefined) {
          if (updatePersonnelData) {
            // 设置machineryId字段（PersonnelTable使用此字段）
            updatePersonnelData(targetPerson, 'machineryId', settings.equipmentId)
            // 兼容性：同时设置equipmentId字段
            updatePersonnelData(targetPerson, 'equipmentId', settings.equipmentId)
          } else {
            targetPerson.machineryId = settings.equipmentId
            targetPerson.equipmentId = settings.equipmentId
          }
          
          // 🔧 兜底方案中也同步更新personnelEquipmentMap
          if (personnelEquipmentMap && $set) {
            const personId = targetPerson.personnelId || targetPerson.userId
            if (settings.equipmentId) {
              $set(personnelEquipmentMap, personId, settings.equipmentId)
              console.log(`[快捷设置] (兜底) 为人员${targetPerson.personnelName}设置设备ID: ${settings.equipmentId}，已同步到personnelEquipmentMap`)
              
              // 🔧 新增：兜底方案中也触发标准工时重新计算
              if (calculateStandardTimeForPersonnel && getWorkstationEquipmentList) {
                try {
                  const workstationId = targetPerson.workstationId || targetPerson.teamId || targetPerson.workStation || targetPerson.stationId
                  console.log(`[快捷设置] (兜底) 人员${targetPerson.personnelName}工作站信息:`, {
                    workstationId: targetPerson.workstationId,
                    teamId: targetPerson.teamId,
                    finalWorkstationId: workstationId
                  })
                  
                  if (workstationId) {
                    const equipmentList = getWorkstationEquipmentList(workstationId)
                    console.log(`[快捷设置] (兜底) 工作站${workstationId}的设备列表:`, equipmentList)
                    
                    const selectedEquipment = equipmentList.find(eq => eq.machineryId === settings.equipmentId)
                    if (selectedEquipment) {
                      console.log(`[快捷设置] (兜底) 开始为人员${targetPerson.personnelName}计算标准工时，设备:`, selectedEquipment.machineryName)
                      calculateStandardTimeForPersonnel(targetPerson, selectedEquipment)
                      console.log(`[快捷设置] (兜底) 已触发人员${targetPerson.personnelName}的标准工时重新计算`)
                    } else {
                      console.warn(`[快捷设置] (兜底) 未在工作站${workstationId}中找到设备ID: ${settings.equipmentId}`)
                    }
                  } else {
                    console.warn(`[快捷设置] (兜底) 人员${targetPerson.personnelName}没有工作站信息`)
                  }
                } catch (error) {
                  console.warn(`[快捷设置] (兜底) 标准工时计算失败:`, error)
                }
              }
            } else if (settings.equipmentId === null) {
              $set(personnelEquipmentMap, personId, null)
              // 清空标准工时数据
              if (personnelStandardTimeMap && $delete) {
                $delete(personnelStandardTimeMap, personId)
              }
              console.log(`[快捷设置] (兜底) 清空人员${targetPerson.personnelName}的设备设置，已同步清空personnelEquipmentMap和标准工时`)
            }
          }
          
          if (settings.equipmentId) {
            console.log(`[快捷设置] 为人员${targetPerson.personnelName}设置设备ID: ${settings.equipmentId}`)
          } else {
            console.log(`[快捷设置] 清空人员${targetPerson.personnelName}的设备设置`)
          }
        }

        console.warn('[批量快捷设置] 使用兜底方案修改数据，可能不会持久化到原始数据源')
        
        // 🔧 关键修复：兜底方案中也要触发完整的业务处理链
        if (settings.dispatchQuantity > 0 && eventDelegation && createCommonContext && eventHandlers) {
          try {
            // 模拟正常数量变化的完整处理流程
            console.log(`[快捷设置] (兜底) 🔄 开始为人员${targetPerson.personnelName}触发数量变化的完整业务逻辑，数量: ${settings.dispatchQuantity}`)
            
            // 1. 触发事件委托处理（包含自动选择、统计更新等）
            const commonContext = createCommonContext({ eventHandlers })
            eventDelegation.handleQuantityChange(targetPerson, settings.dispatchQuantity, commonContext)
            console.log(`[快捷设置] (兜底) ✅ 已触发人员${targetPerson.personnelName}的事件委托处理（自动选择+统计更新）`)
            
            // 2. 触发派工工时重新计算
            if (updatePersonnelDispatchData && targetPerson.personnelId) {
              updatePersonnelDispatchData(targetPerson.personnelId, targetPerson)
              console.log(`[快捷设置] (兜底) ✅ 已触发人员${targetPerson.personnelName}的派工工时重新计算`)
            }
          } catch (error) {
            console.warn(`[快捷设置] (兜底) ⚠️ 人员${targetPerson.personnelName}完整业务逻辑处理失败:`, error)
            
            // 兜底的兜底：至少保证派工工时计算
            if (updatePersonnelDispatchData && targetPerson.personnelId) {
              try {
                updatePersonnelDispatchData(targetPerson.personnelId, targetPerson)
                console.log(`[快捷设置] (兜底²) ✅ 已触发人员${targetPerson.personnelName}的派工工时重新计算`)
              } catch (fallbackError) {
                console.warn(`[快捷设置] (兜底²) ⚠️ 人员${targetPerson.personnelName}派工工时重新计算失败:`, fallbackError)
              }
            }
          }
        } else if (updatePersonnelDispatchData && targetPerson.personnelId) {
          // 兜底方案：如果没有事件委托，至少触发派工工时重新计算
          try {
            updatePersonnelDispatchData(targetPerson.personnelId, targetPerson)
            console.log(`[快捷设置] (兜底) ✅ 已触发人员${targetPerson.personnelName}的派工工时重新计算`)
          } catch (error) {
            console.warn(`[快捷设置] (兜底) ⚠️ 人员${targetPerson.personnelName}派工工时重新计算失败:`, error)
          }
        }
        
        successCount++
        updatedPersonnel.push(targetPerson)
      }
      
    } catch (error) {
      console.error(`[批量快捷设置] 处理人员时出错:`, error)
      failedCount++
    }
  })

  return {
    successCount,
    failedCount,
    updatedPersonnel,
    totalProcessed: successCount + failedCount
  }
}

/**
 * 根据应用模式选择目标人员
 * @param {string} applyMode - 应用模式: 'all' | 'selected'
 * @param {Array} filteredPersonnelList - 过滤后的人员列表
 * @param {Array} selectedPersonnelList - 选中的人员列表
 * @returns {Array} 目标人员列表
 */
export function selectTargetPersonnel(applyMode, filteredPersonnelList, selectedPersonnelList) {
  if (applyMode === 'all') {
    // 'all' 模式：返回所有筛选后的人员
    console.log('[selectTargetPersonnel] all模式，返回所有筛选后的人员:', filteredPersonnelList.length)
    return [...filteredPersonnelList]
  } else {
    // 'selected' 模式：只返回被选中的人员
    // 🔧 修复：同时检查 personnelId 和 userId，因为不同场景可能使用不同的ID字段
    const selectedIds = new Set(
      selectedPersonnelList.map(p => p.personnelId || p.userId).filter(Boolean)
    )
    
    const result = filteredPersonnelList.filter(p => {
      const personId = p.personnelId || p.userId
      return personId && selectedIds.has(personId)
    })
    
    console.log('[selectTargetPersonnel] selected模式，筛选结果:', {
      筛选后列表长度: filteredPersonnelList.length,
      选中列表长度: selectedPersonnelList.length,
      最终目标人员: result.length,
      模式: applyMode
    })
    
    return result
  }
}

/**
 * 构建批量设置参数
 * @param {Object} quickSettings - 快捷设置数据
 * @param {string} quickSettings.quickStartTime - 快速开始时间
 * @param {string} quickSettings.quickEndTime - 快速结束时间
 * @param {number} quickSettings.quickBatchQuantity - 快速批量数量
 * @param {string} quickSettings.quickEquipmentId - 快速设备ID
 * @param {string} quickSettings.quickDistributionMode - 分配模式: 'each' | 'total'
 * @param {Array} targetPersonnelList - 目标人员列表
 * @returns {Object} 设置参数对象
 */
export function buildBatchSettings(quickSettings, targetPersonnelList) {
  const {
    quickStartTime,
    quickEndTime,
    quickBatchQuantity,
    quickEquipmentId,
    quickDistributionMode
  } = quickSettings

  const settings = {}
  
  // 处理时间设置
  if (quickStartTime && quickEndTime) {
    const today = new Date().toLocaleDateString('en-CA') // 🔧 修复时区问题：使用本地日期
    settings.planStartTime = `${today} ${quickStartTime}`
    settings.planEndTime = `${today} ${quickEndTime}`
    console.log('[快捷设置] 时间设置:', {
      quickStartTime,
      quickEndTime,
      planStartTime: settings.planStartTime,
      planEndTime: settings.planEndTime
    })
  }
  
  // 处理数量设置 - 根据分配模式计算
  if (quickBatchQuantity > 0) {
    if (quickDistributionMode === 'each') {
      // 每人分配模式：每个人都分配输入的完整数量
      settings.dispatchQuantity = quickBatchQuantity
      console.log('[快捷设置] 每人分配模式: 每人分配', quickBatchQuantity, '个')
    } else {
      // 总数分配模式：总数量平均分配给所有人
      settings.dispatchQuantity = Math.ceil(quickBatchQuantity / targetPersonnelList.length)
      console.log('[快捷设置] 总数分配模式: 总数', quickBatchQuantity, '分给', targetPersonnelList.length, '人，每人', settings.dispatchQuantity, '个')
    }
  }
  
  // 处理设备设置
  if (quickEquipmentId) {
    settings.equipmentId = quickEquipmentId
    console.log('[快捷设置] 设备设置:', { quickEquipmentId, equipmentId: settings.equipmentId })
  } else {
    // 如果没有选择设备，清空设备设置
    settings.equipmentId = null
    console.log('[快捷设置] 清空设备设置')
  }

  return settings
}

/**
 * 过滤可选择的人员（有排班信息的人员）
 * @param {Array} targetPersonnelList - 目标人员列表
 * @returns {Array} 可选择的人员列表
 */
export function filterSelectablePersonnel(targetPersonnelList) {
  return targetPersonnelList.filter(person => {
    // 检查是否有排班信息
    const hasSchedule = person.scheduleDisplay && person.scheduleDisplay !== '无排班'
    return hasSchedule
  })
}

/**
 * 创建强制更新的key
 * @returns {number} 时间戳key
 */
export function createForceUpdateKey() {
  return Date.now()
}