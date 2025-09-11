// index.js - 派工功能Composables统一导出

// 数据处理相关
export { usePersonnelDataProcessing } from './usePersonnelDataProcessing'

// 设备管理相关  
export { useEquipmentManagement } from './useEquipmentManagement'

// 派工计算相关
export { usePersonnelDispatchCalculation } from './usePersonnelDispatchCalculation'

// 人员选择相关
export { usePersonnelSelection } from './usePersonnelSelection'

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