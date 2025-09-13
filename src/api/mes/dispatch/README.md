# 派工相关API接口说明

## 人员已派工时接口统一说明

### 统一后的接口结构

#### 主接口：`/mes/dispatch/personnel/dispatched-hours`
```javascript
import { getPersonnelDispatchedHours } from '@/api/mes/dispatch/personnel'

// 使用示例
const params = {
  personnelIds: '100,101,102', // 人员ID列表，逗号分隔
  date: '2025-09-12',          // 可选，默认当日
  excludeTaskId: 123           // 可选，排除的任务ID
}

const result = await getPersonnelDispatchedHours(params)
```

#### 便捷函数：当日已派工时查询
```javascript
import { getPersonnelDispatchedHoursToday } from '@/api/mes/dispatch/personnel'

// 使用示例
const result = await getPersonnelDispatchedHoursToday([100, 101, 102], excludeTaskId)
// 或
const result = await getPersonnelDispatchedHoursToday('100,101,102')
```

### 接口返回格式
```json
{
  "code": 200,
  "msg": "操作成功",
  "data": {
    "100": {
      "totalHours": 4.0,
      "displayTime": "04:00:00"
    },
    "101": {
      "totalHours": 6.5,
      "displayTime": "06:30:00"
    }
  }
}
```

### 历史变更

#### v2.0 (2025-09-12)
- ✅ 统一API接口，删除重复的 `dispatched-hours-today` 接口
- ✅ 保留功能更完整的 `dispatched-hours` 接口
- ✅ 新增便捷函数 `getPersonnelDispatchedHoursToday` 用于当日查询
- ✅ 完善接口文档和参数说明

#### v1.0 (历史版本)
- ❌ 存在两个重复接口：`dispatched-hours` 和 `dispatched-hours-today`
- ❌ 功能重复，维护困难

### 使用建议

1. **通用场景**：使用 `getPersonnelDispatchedHours(params)`
2. **当日查询**：使用 `getPersonnelDispatchedHoursToday(personnelIds, excludeTaskId)`
3. **统计计算**：在 `useReactiveStatistics.js` 中已集成，建议复用

### 注意事项

- 所有日期参数使用 `YYYY-MM-DD` 格式
- 人员ID列表支持数组或逗号分隔字符串
- `excludeTaskId` 用于排除当前正在编辑的任务，避免重复计算