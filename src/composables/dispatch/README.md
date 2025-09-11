# 派工功能Composable使用指南

## 概述

本目录包含派工功能相关的组合式API（Composables），用于Vue 2.x项目的逻辑重构和代码复用。这些Composables将原本在组件中的复杂业务逻辑提取出来，形成独立、可测试、可复用的功能模块。

## 目录结构

```
src/composables/dispatch/
├── usePersonnelDataProcessing.js    # 人员数据处理
├── useEquipmentManagement.js        # 设备管理
├── usePersonnelDispatchCalculation.js # 派工计算
├── usePersonnelSelection.js         # 人员选择管理
├── index.js                         # 统一导出
└── README.md                        # 使用指南
```

## Composables详细说明

### 1. usePersonnelDataProcessing.js - 人员数据处理

负责处理人员相关的数据解析、格式化和转换。

**主要功能：**
- 岗位信息解析 (`parsePositionInfo`)
- 排班信息解析 (`parseScheduleInfo`)
- 时间格式转换 (`timeToMinutes`, `formatAttendanceToHMS`)
- 状态映射 (`getPersonnelStatusType`, `getScheduleIcon`)

**使用示例：**
```javascript
import { usePersonnelDataProcessing } from '@/composables/dispatch'

export default {
  setup() {
    const {
      parsePositionInfo,
      formatAttendanceToHMS,
      getPersonnelStatusType
    } = usePersonnelDataProcessing()
    
    return {
      parsePositionInfo,
      formatAttendanceToHMS,
      getPersonnelStatusType
    }
  }
}
```

### 2. useEquipmentManagement.js - 设备管理

管理设备选择、标准工时计算和设备状态。

**主要功能：**
- 获取工位设备列表 (`getWorkstationEquipmentList`)
- 设备选择管理 (`getPersonnelSelectedEquipment`, `setPersonnelEquipment`)
- 标准工时计算 (`getPersonnelDynamicStandardTime`)
- 计算状态管理 (`isCalculatingEquipment`, `setEquipmentCalculatingState`)

**使用示例：**
```javascript
import { useEquipmentManagement } from '@/composables/dispatch'

export default {
  setup() {
    const {
      personnelEquipmentMap,
      getPersonnelSelectedEquipment,
      setPersonnelEquipment,
      getPersonnelDynamicStandardTime
    } = useEquipmentManagement()
    
    return {
      personnelEquipmentMap,
      getPersonnelSelectedEquipment,
      setPersonnelEquipment,
      getPersonnelDynamicStandardTime
    }
  }
}
```

### 3. usePersonnelDispatchCalculation.js - 派工计算

处理派工相关的时间计算、利用率分析和数量管理。

**主要功能：**
- 工时计算 (`getDispatchedHours`, `getAvailableWorkHoursNumeric`)
- 利用率计算 (`getUtilizationRate`, `getUtilizationRateClass`)
- 派工信息生成 (`generateDefaultDispatchInfo`)
- 时间冲突检测 (`hasTimeConflict`)

**使用示例：**
```javascript
import { usePersonnelDispatchCalculation } from '@/composables/dispatch'

export default {
  setup() {
    const {
      getDispatchedHours,
      getUtilizationRate,
      generateDefaultDispatchInfo,
      hasTimeConflict
    } = usePersonnelDispatchCalculation()
    
    return {
      getDispatchedHours,
      getUtilizationRate,
      generateDefaultDispatchInfo,
      hasTimeConflict
    }
  }
}
```

### 4. usePersonnelSelection.js - 人员选择管理

管理人员选择状态、批量操作和统计信息。

**主要功能：**
- 选择状态管理 (`internalSelection`, `selectedPersonnelIds`)
- 选择操作 (`selectAll`, `invertSelection`, `clearSelection`)
- 批量统计 (`batchStatistics`, `getSelectionSummary`)
- 条件选择 (`selectByCondition`)

**使用示例：**
```javascript
import { usePersonnelSelection } from '@/composables/dispatch'

export default {
  setup() {
    const {
      internalSelection,
      batchStatistics,
      handleSelectionChange,
      selectAll,
      clearSelection,
      getSelectionSummary
    } = usePersonnelSelection()
    
    return {
      internalSelection,
      batchStatistics,
      handleSelectionChange,
      selectAll,
      clearSelection,
      getSelectionSummary
    }
  }
}
```

## Vue 2.x 正确使用方式

**重要提醒：这些Composables是专为Vue 2.x设计的，不能使用setup()函数！**

### 正确的使用方式

在Vue 2.x中，应该在`data()`函数中初始化Composables，而不是使用`setup()`：

```javascript
// PersonnelTable.vue - Vue 2.x 正确用法
<template>
  <div class="personnel-table-wrapper">
    <el-table 
      ref="personnelTable"
      :data="personnelList"
      @selection-change="handleSelectionChange"
    >
      <!-- 表格列定义 -->
    </el-table>
  </div>
</template>

<script>
import {
  usePersonnelDataProcessing,
  useEquipmentManagement,
  usePersonnelDispatchCalculation,
  usePersonnelSelection
} from '@/composables/dispatch'

export default {
  name: 'PersonnelTable',
  props: {
    personnelList: Array,
    taskInfo: Object,
    dataManagement: Object
  },
  
  // ✅ 正确：在 data() 中初始化 Composables
  data() {
    // 初始化各个 Composable
    const dataProcessor = usePersonnelDataProcessing()
    const equipmentManager = useEquipmentManagement()
    const calculationHelper = usePersonnelDispatchCalculation()
    const selectionManager = usePersonnelSelection()
    
    return {
      // 组件自有数据
      loading: false,
      searchKeyword: '',
      
      // Composable 方法 - 直接赋值给 data
      parsePositionInfo: dataProcessor.parsePositionInfo,
      getPersonnelStatusType: dataProcessor.getPersonnelStatusType,
      getUtilizationRate: calculationHelper.getUtilizationRate,
      getDispatchedHours: calculationHelper.getDispatchedHours,
      
      // 选择管理方法
      handleSelectionChangeInternal: selectionManager.handleSelectionChange,
      selectAllInternal: selectionManager.selectAll,
      
      // 保存 Composable 实例以访问响应式状态
      _selectionManager: selectionManager,
      _equipmentManager: equipmentManager
    }
  },
  
  // ✅ 正确：通过计算属性访问响应式状态
  computed: {
    selectedPersonnelList() {
      return this._selectionManager.internalSelection
    },
    
    batchStatistics() {
      return this._selectionManager.batchStatistics
    },
    
    selectedEquipment() {
      return this._equipmentManager.personnelEquipmentMap
    }
  },
  
  methods: {
    // ✅ 正确：包装 Composable 方法
    handleSelectionChange(selection) {
      this.handleSelectionChangeInternal(selection, (event, data) => {
        this.$emit('selection-change', data)
      })
    },
    
    selectAll() {
      this.selectAllInternal(this.personnelList, this.$refs.personnelTable)
    },
    
    handleEquipmentChange(personnel, equipmentId) {
      this._equipmentManager.setPersonnelEquipment(personnel.personnelId, equipmentId)
    }
  }
}
</script>
```

### ❌ 错误用法 - 不要这样做

```javascript
// ❌ 错误：Vue 2.x 不支持 setup()
export default {
  setup() {  // ❌ Vue 2.x 没有 setup() 函数
    const composable = useComposable()
    return { ...composable }
  }
}

// ❌ 错误：直接在 methods 中调用
export default {
  methods: {
    someMethod() {
      const composable = useComposable()  // ❌ 每次调用都会创建新实例
    }
  }
}
```

## Vue 2.x 兼容性说明

这些Composables专为Vue 2.x项目设计，使用了以下技术确保兼容性：

1. **Vue.observable()**: 用于创建响应式状态
2. **Vue.set()**: 确保响应式更新
3. **普通函数**: 不依赖Vue 3的Composition API

## 迁移指南

### 从原始组件迁移到Composable

**迁移前（Options API）:**
```javascript
export default {
  data() {
    return {
      selectedPersonnelList: [],
      equipmentCalculatingMap: {}
    }
  },
  methods: {
    handleSelectionChange(selection) {
      this.selectedPersonnelList = selection
    },
    calculateStandardTime(personnel) {
      // 复杂计算逻辑
    }
  }
}
```

**迁移后（使用Composable）:**
```javascript
import { usePersonnelSelection, useEquipmentManagement } from '@/composables/dispatch'

export default {
  setup() {
    const selectionManager = usePersonnelSelection()
    const equipmentManager = useEquipmentManagement()
    
    return {
      selectedPersonnelList: selectionManager.internalSelection,
      handleSelectionChange: selectionManager.handleSelectionChange,
      calculateStandardTime: equipmentManager.calculateStandardTimeForPersonnel
    }
  }
}
```

## 测试建议

### 单元测试示例

```javascript
// __tests__/usePersonnelDataProcessing.test.js
import { usePersonnelDataProcessing } from '@/composables/dispatch/usePersonnelDataProcessing'

describe('usePersonnelDataProcessing', () => {
  test('parsePositionInfo should parse position string correctly', () => {
    const { parsePositionInfo } = usePersonnelDataProcessing()
    
    const result = parsePositionInfo('操作工,质检员,班长')
    expect(result).toEqual(['操作工', '质检员', '班长'])
  })
  
  test('formatAttendanceToHMS should format hours to HMS', () => {
    const { formatAttendanceToHMS } = usePersonnelDataProcessing()
    
    const result = formatAttendanceToHMS('8.5h')
    expect(result).toBe('08:30:00')
  })
})
```

## 性能优化建议

1. **按需引入**: 只导入需要的Composable
2. **避免重复计算**: 使用Vue的计算属性缓存结果
3. **批量更新**: 使用Vue.nextTick()处理批量状态更新
4. **内存管理**: 在组件销毁时清理相关状态

## 扩展开发

如需添加新的Composable：

1. 创建新的文件，如 `useNewFeature.js`
2. 按照现有模式编写代码
3. 在 `index.js` 中添加导出
4. 更新本README文档
5. 添加对应的单元测试

## 注意事项

1. **Vue 2.x限制**: 无法使用Vue 3的响应式API
2. **响应式更新**: 必须使用Vue.set()进行数组和对象的响应式更新
3. **this指向**: 在setup()中无法访问this，需要通过参数传递
4. **生命周期**: 可能需要在mounted()等生命周期中初始化某些状态

## 版本历史

- **v1.0.0**: 初始版本，包含4个基础Composable
- **v1.1.0**: 优化响应式状态管理，提升性能
- **v1.2.0**: 添加更多工具函数，完善错误处理

## 贡献指南

1. 遵循现有代码风格
2. 添加完整的JSDoc注释
3. 编写单元测试
4. 更新相关文档