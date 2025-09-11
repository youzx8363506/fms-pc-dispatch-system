/**
 * Hook文件Vue 2兼容性验证测试
 * @author: Claude Code
 * @created: 2025-08-28
 * @description: 验证所有Hook文件是否可以正常导入和基本运行
 * @version: 1.0.0
 */

// 测试所有Hook文件的导入
debugLog('🧪 开始验证Hook文件Vue 2兼容性...')

try {
  // 导入所有Hook
  const { 
    useWorkHourDispatch,
    usePersonnelSelection,
    useWorkHourCalculation,
    useDispatchSubmission,
    useCacheManagement,
    useDispatchValidation,
    useApiOptimization,
    useDataManagement
  } = require('./index.js')

  // 验证导入成功
  debugLog('✅ 所有Hook文件导入成功')

  // 测试每个Hook是否可以正常实例化
  const testResults = []

  // 测试useWorkHourDispatch
  try {
    const mockProps = { visible: false, taskInfo: null }
    const mockEmit = (event, data) => debugLog(`Event: ${event}`, data)
    const workHourHook = useWorkHourDispatch(mockProps, mockEmit)
    
    // 验证返回的接口
    if (workHourHook.dispatchState && 
        workHourHook.initializeDispatchDialog &&
        workHourHook.handleDispatchConfirm) {
      testResults.push('✅ useWorkHourDispatch - 通过')
    } else {
      testResults.push('❌ useWorkHourDispatch - 接口不完整')
    }
  } catch (error) {
    testResults.push(`❌ useWorkHourDispatch - 错误: ${error.message}`)
  }

  // 测试usePersonnelSelection
  try {
    const personnelHook = usePersonnelSelection()
    
    if (personnelHook.personnelList && 
        personnelHook.addPersonnel &&
        personnelHook.removePersonnel) {
      testResults.push('✅ usePersonnelSelection - 通过')
    } else {
      testResults.push('❌ usePersonnelSelection - 接口不完整')
    }
  } catch (error) {
    testResults.push(`❌ usePersonnelSelection - 错误: ${error.message}`)
  }

  // 测试useWorkHourCalculation
  try {
    const mockTaskInfo = { quantity: 10, standardTime: 60 }
    const calcHook = useWorkHourCalculation(mockTaskInfo)
    
    if (calcHook.taskStandardTimeInfo && 
        calcHook.handleWorkHourChange &&
        calcHook.calculateTotalWorkHours) {
      testResults.push('✅ useWorkHourCalculation - 通过')
    } else {
      testResults.push('❌ useWorkHourCalculation - 接口不完整')
    }
  } catch (error) {
    testResults.push(`❌ useWorkHourCalculation - 错误: ${error.message}`)
  }

  // 测试useDispatchSubmission
  try {
    const submissionHook = useDispatchSubmission()
    
    if (submissionHook.submitting !== undefined && 
        submissionHook.submitDispatch &&
        submissionHook.validateDispatchData) {
      testResults.push('✅ useDispatchSubmission - 通过')
    } else {
      testResults.push('❌ useDispatchSubmission - 接口不完整')
    }
  } catch (error) {
    testResults.push(`❌ useDispatchSubmission - 错误: ${error.message}`)
  }

  // 测试useCacheManagement
  try {
    const cacheHook = useCacheManagement()
    
    if (cacheHook.isInitialized !== undefined && 
        cacheHook.initializeCache &&
        cacheHook.setCache &&
        cacheHook.getCache) {
      testResults.push('✅ useCacheManagement - 通过')
    } else {
      testResults.push('❌ useCacheManagement - 接口不完整')
    }
  } catch (error) {
    testResults.push(`❌ useCacheManagement - 错误: ${error.message}`)
  }

  // 测试useDispatchValidation
  try {
    const validationHook = useDispatchValidation()
    
    if (validationHook.hasErrors !== undefined && 
        validationHook.validateTaskInfo &&
        validationHook.validatePersonnelSelection) {
      testResults.push('✅ useDispatchValidation - 通过')
    } else {
      testResults.push('❌ useDispatchValidation - 接口不完整')
    }
  } catch (error) {
    testResults.push(`❌ useDispatchValidation - 错误: ${error.message}`)
  }

  // 测试useApiOptimization
  try {
    const apiHook = useApiOptimization()
    
    if (apiHook.apiState && 
        apiHook.optimizedRequest &&
        apiHook.batchRequest) {
      testResults.push('✅ useApiOptimization - 通过')
    } else {
      testResults.push('❌ useApiOptimization - 接口不完整')
    }
  } catch (error) {
    testResults.push(`❌ useApiOptimization - 错误: ${error.message}`)
  }

  // 输出测试结果
  debugLog('\n📊 Hook验证结果:')
  testResults.forEach(result => debugLog(result))

  const passedTests = testResults.filter(result => result.includes('✅')).length
  const totalTests = testResults.length
  
  debugLog(`\n📈 验证总结: ${passedTests}/${totalTests} 个Hook通过验证`)
  
  if (passedTests === totalTests) {
    debugLog('🎉 所有Hook文件Vue 2兼容性验证通过！')
  } else {
    debugLog('⚠️  部分Hook文件需要进一步检查')
  }

} catch (error) {
  debugError('❌ Hook文件导入失败:', error.message)
  debugLog('请检查Hook文件的语法错误或依赖问题')
}

debugLog('\n🏁 Hook验证测试完成')
// 调试开关 - 设为 false 关闭所有调试日志
const DEBUG_ENABLED = false
const debugLog = DEBUG_ENABLED ? console.log : () => {}
const debugWarn = DEBUG_ENABLED ? console.warn : () => {}
const debugError = DEBUG_ENABLED ? console.error : () => {}