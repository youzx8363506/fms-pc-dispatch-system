<!-- Vue2-Usage-Example.vue - Vue 2.x中使用Composable的示例 -->

<template>
  <div class="personnel-table-example">
    <h3>人员派工示例 - Vue 2.x</h3>
    
    <!-- 人员选择统计 -->
    <div class="selection-summary">
      <span>已选择: {{ selectionSummary.count }} 人</span>
      <span>总工时: {{ selectionSummary.totalAvailableHours }}h</span>
    </div>
    
    <!-- 人员列表 -->
    <el-table
      ref="personnelTable"
      :data="personnelList"
      @selection-change="handleSelectionChange"
    >
      <el-table-column type="selection" width="55"></el-table-column>
      
      <el-table-column prop="name" label="姓名">
        <template slot-scope="scope">
          <span>{{ scope.row.name }}</span>
          <span class="status-tag" :class="getPersonnelStatusType(scope.row.status)">
            {{ getPersonnelStatusText(scope.row.status) }}
          </span>
        </template>
      </el-table-column>
      
      <el-table-column label="岗位">
        <template slot-scope="scope">
          <el-tag 
            v-for="position in parsePositionInfo(scope.row.positionInfo)" 
            :key="position"
            size="mini"
          >
            {{ position }}
          </el-tag>
        </template>
      </el-table-column>
      
      <el-table-column label="设备">
        <template slot-scope="scope">
          <el-select 
            v-model="selectedEquipment[scope.row.personnelId]"
            placeholder="选择设备"
            @change="handleEquipmentChange(scope.row, $event)"
          >
            <el-option
              v-for="equipment in getWorkstationEquipmentList(scope.row, dataManagement)"
              :key="equipment.machineryId"
              :label="equipment.machineryName"
              :value="equipment.machineryId"
            >
            </el-option>
          </el-select>
        </template>
      </el-table-column>
      
      <el-table-column label="利用率">
        <template slot-scope="scope">
          <span :class="getUtilizationRateClass(scope.row)">
            {{ getUtilizationRate(scope.row) }}
          </span>
        </template>
      </el-table-column>
      
      <el-table-column label="派工工时">
        <template slot-scope="scope">
          {{ getDispatchedHours(scope.row) }}
        </template>
      </el-table-column>
    </el-table>
    
    <!-- 批量操作 -->
    <div class="batch-operations">
      <el-button @click="selectAll">全选</el-button>
      <el-button @click="clearSelection">清除选择</el-button>
      <el-button @click="invertSelection">反选</el-button>
    </div>
  </div>
</template>

<script>
// Vue 2.x 中正确使用 Composable 的方式
import {
  usePersonnelDataProcessing,
  useEquipmentManagement,
  usePersonnelDispatchCalculation,
  usePersonnelSelection
} from '@/composables/dispatch'

export default {
  name: 'PersonnelTableExample',
  
  props: {
    personnelList: {
      type: Array,
      default: () => []
    },
    taskInfo: Object,
    dataManagement: Object
  },
  
  // Vue 2.x 的 data() 函数
  data() {
    // 在 data() 中初始化 Composable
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
      getPersonnelStatusText: dataProcessor.getPersonnelStatusText,
      
      getWorkstationEquipmentList: equipmentManager.getWorkstationEquipmentList,
      getPersonnelSelectedEquipment: equipmentManager.getPersonnelSelectedEquipment,
      setPersonnelEquipment: equipmentManager.setPersonnelEquipment,
      
      getUtilizationRate: calculationHelper.getUtilizationRate,
      getUtilizationRateClass: calculationHelper.getUtilizationRateClass,
      getDispatchedHours: calculationHelper.getDispatchedHours,
      
      // 选择管理相关
      handleSelectionChangeInternal: selectionManager.handleSelectionChange,
      selectAllInternal: selectionManager.selectAll,
      clearSelectionInternal: selectionManager.clearSelection,
      invertSelectionInternal: selectionManager.invertSelection,
      isPersonnelSelected: selectionManager.isPersonnelSelected,
      getSelectionSummaryInternal: selectionManager.getSelectionSummary,
      
      // 存储 Composable 实例以访问响应式状态
      _selectionManager: selectionManager,
      _equipmentManager: equipmentManager
    }
  },
  
  computed: {
    // 通过计算属性访问响应式状态
    selectedPersonnelList() {
      return this._selectionManager.internalSelection
    },
    
    batchStatistics() {
      return this._selectionManager.batchStatistics
    },
    
    selectionSummary() {
      return this.getSelectionSummaryInternal()
    },
    
    // 设备选择状态
    selectedEquipment() {
      return this._equipmentManager.personnelEquipmentMap
    }
  },
  
  methods: {
    // 包装 Composable 方法以正确处理 this 和参数
    handleSelectionChange(selection) {
      this.handleSelectionChangeInternal(selection, (event, data) => {
        console.log('选择变化:', data)
        // 触发父组件事件
        this.$emit('selection-change', data)
      })
    },
    
    selectAll() {
      this.selectAllInternal(this.personnelList, this.$refs.personnelTable)
    },
    
    clearSelection() {
      this.clearSelectionInternal(this.$refs.personnelTable)
    },
    
    invertSelection() {
      this.invertSelectionInternal(this.personnelList, this.$refs.personnelTable)
    },
    
    handleEquipmentChange(personnel, equipmentId) {
      this.setPersonnelEquipment(personnel.personnelId, equipmentId)
      
      // 可以添加其他业务逻辑
      console.log(`人员 ${personnel.name} 选择了设备 ${equipmentId}`)
      
      // 触发重新计算标准工时等
      this.recalculateStandardTime(personnel)
    },
    
    recalculateStandardTime(personnel) {
      // 重新计算标准工时的业务逻辑
      console.log('重新计算标准工时:', personnel.name)
    },
    
    // 其他业务方法
    handleSearch(keyword) {
      this.searchKeyword = keyword
    },
    
    handleRefresh() {
      this.loading = true
      // 模拟数据刷新
      setTimeout(() => {
        this.loading = false
        this.$message.success('数据刷新完成')
      }, 1000)
    }
  },
  
  mounted() {
    console.log('组件挂载完成')
    console.log('选择管理器状态:', this._selectionManager)
    console.log('设备管理器状态:', this._equipmentManager)
  }
}
</script>

<style scoped>
.personnel-table-example {
  padding: 20px;
}

.selection-summary {
  margin: 10px 0;
  padding: 10px;
  background: #f5f7fa;
  border-radius: 4px;
}

.selection-summary span {
  margin-right: 20px;
  font-size: 14px;
  color: #606266;
}

.status-tag {
  margin-left: 10px;
  padding: 2px 6px;
  border-radius: 3px;
  font-size: 12px;
}

.status-tag.success {
  background: #f0f9ff;
  color: #67c23a;
}

.status-tag.warning {
  background: #fdf6ec;
  color: #e6a23c;
}

.status-tag.danger {
  background: #fef0f0;
  color: #f56c6c;
}

.batch-operations {
  margin-top: 15px;
  padding: 10px;
  border-top: 1px solid #ebeef5;
}

.batch-operations .el-button {
  margin-right: 10px;
}

/* 利用率样式 */
.over-utilized {
  color: #f56c6c;
  font-weight: bold;
}

.high-utilized {
  color: #e6a23c;
}

.normal-utilized {
  color: #67c23a;
}

.low-utilized {
  color: #909399;
}
</style>