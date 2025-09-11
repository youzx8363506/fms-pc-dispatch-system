/**
 * 派工功能Composables统一导出模块
 * @description 提供人员派工相关的所有组合式函数
 * @author FMS Team
 * @since 2025-09-11
 */

// ===== 核心功能模块 =====

// 数据处理相关
export { usePersonnelDataProcessing } from './usePersonnelDataProcessing'

// 设备管理相关  
export { useEquipmentManagement } from './useEquipmentManagement'

// 派工计算相关
export { usePersonnelDispatchCalculation } from './usePersonnelDispatchCalculation'

// 人员选择相关
export { usePersonnelSelection } from './usePersonnelSelection'

// ===== 扩展功能模块 =====

// 批量操作相关
export { useBatchApplyHandler } from './useBatchApplyHandler'

// 缓存管理相关
export { useCacheManagement } from './useCacheManagement'

// API优化相关
export { useApiOptimization } from './useApiOptimization'

// 工时计算相关
export { useWorkHourCalculation } from './useWorkHourCalculation'
export { useStandardTimeCalculation } from './useStandardTimeCalculation'

// 统计分析相关
export { usePersonnelStatistics } from './usePersonnelStatistics'
export { useReactiveStatistics } from './useReactiveStatistics'

// 视图管理相关
export { usePersonnelViewManagement } from './usePersonnelViewManagement'

/**
 * 派工功能组合式Hook集合
 * 
 * 使用示例：
 * ```javascript
 * import { 
 *   usePersonnelDataProcessing, 
 *   useEquipmentManagement, 
 *   usePersonnelDispatchCalculation,
 *   usePersonnelSelection 
 * } from '@/composables/dispatch'
 * 
 * export default {
 *   setup() {
 *     const dataProcessor = usePersonnelDataProcessing()
 *     const equipmentManager = useEquipmentManagement()
 *     const calculationHelper = usePersonnelDispatchCalculation()
 *     const selectionManager = usePersonnelSelection()
 *     
 *     return {
 *       ...dataProcessor,
 *       ...equipmentManager,
 *       ...calculationHelper,
 *       ...selectionManager
 *     }
 *   }
 * }
 * ```
 */