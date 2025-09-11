<template>
  <div class="recall-test-container">
    <h2>已回收行样式测试</h2>
    
    <el-table 
      :data="testData" 
      border 
      stripe
      size="small"
      :row-class-name="tableRowClassName"
      style="width: 100%">
      <el-table-column prop="dispatchCode" label="派工单号" width="150" />
      <el-table-column prop="workorderCode" label="工单编号" width="120" />
      <el-table-column prop="taskName" label="任务名称" width="150" />
      <el-table-column prop="personnelName" label="人员" width="100" />
      <el-table-column prop="dispatchStatus" label="状态" width="100" align="center">
        <template slot-scope="scope">
          <span 
            :style="{
              color: '#fff',
              padding: '2px 8px',
              borderRadius: '3px',
              fontSize: '12px',
              backgroundColor: getStatusColor(scope.row.dispatchStatus)
            }">
            {{ getStatusText(scope.row.dispatchStatus) }}
          </span>
        </template>
      </el-table-column>
      <el-table-column prop="planQuantity" label="数量" width="80" />
    </el-table>
    
    <div style="margin-top: 20px;">
      <el-button @click="addRecalledRow" type="warning">添加已回收行</el-button>
      <el-button @click="addNormalRow" type="primary">添加正常行</el-button>
      <el-button @click="clearData" type="danger">清空数据</el-button>
    </div>
  </div>
</template>

<script>
export default {
  name: 'RecallRowTest',
  
  data() {
    return {
      testData: [
        {
          dispatchCode: 'DIS202509080001',
          workorderCode: 'WO2025090001',
          taskName: '加工任务A',
          personnelName: '张三',
          dispatchStatus: 'PENDING',
          planQuantity: 100
        },
        {
          dispatchCode: 'DIS202509080002',
          workorderCode: 'WO2025090002',
          taskName: '加工任务B',
          personnelName: '李四',
          dispatchStatus: 'DISPATCHED',
          planQuantity: 200
        },
        {
          dispatchCode: 'DIS202509080003',
          workorderCode: 'WO2025090003',
          taskName: '加工任务C',
          personnelName: '王五',
          dispatchStatus: 'RECALLED',
          planQuantity: 150
        },
        {
          dispatchCode: 'DIS202509080004',
          workorderCode: 'WO2025090004',
          taskName: '加工任务D',
          personnelName: '赵六',
          dispatchStatus: 'COMPLETED',
          planQuantity: 300
        },
        {
          dispatchCode: 'DIS202509080005',
          workorderCode: 'WO2025090005',
          taskName: '加工任务E - 已回收',
          personnelName: '钱七',
          dispatchStatus: 'RECALLED',
          planQuantity: 250
        }
      ]
    }
  },
  
  methods: {
    tableRowClassName({ row }) {
      const status = row.dispatchStatus
      // 只有已回收状态才改变整行颜色
      if (status === 'RECALLED') {
        return 'recalled-row'
      }
      return ''
    },
    
    getStatusColor(status) {
      const statusColors = {
        'PENDING': '#FFA500',       // 橙色 - 待派工
        'DISPATCHED': '#4169E1',    // 蓝色 - 已派工
        'ISSUED': '#E6A23C',        // 橙黄色 - 已发放
        'IN_PROGRESS': '#1E90FF',   // 亮蓝色 - 执行中
        'COMPLETED': '#32CD32',     // 绿色 - 已完成
        'RECALLED': '#F56C6C',      // 浅红色 - 已回收
        'CANCELLED': '#DC143C'      // 深红色 - 已取消
      }
      return statusColors[status] || '#909399'
    },
    
    getStatusText(status) {
      const statusTexts = {
        'PENDING': '待派工',
        'DISPATCHED': '已派工',
        'ISSUED': '已发放',
        'IN_PROGRESS': '执行中',
        'COMPLETED': '已完成',
        'RECALLED': '已回收',
        'CANCELLED': '已取消'
      }
      return statusTexts[status] || '未知'
    },
    
    addRecalledRow() {
      const newRow = {
        dispatchCode: 'DIS' + Date.now(),
        workorderCode: 'WO' + Date.now(),
        taskName: '测试任务 - 已回收',
        personnelName: '测试员',
        dispatchStatus: 'RECALLED',
        planQuantity: Math.floor(Math.random() * 500)
      }
      this.testData.push(newRow)
      this.$message.success('已添加一条已回收状态的记录')
    },
    
    addNormalRow() {
      const statuses = ['PENDING', 'DISPATCHED', 'IN_PROGRESS', 'COMPLETED']
      const randomStatus = statuses[Math.floor(Math.random() * statuses.length)]
      const newRow = {
        dispatchCode: 'DIS' + Date.now(),
        workorderCode: 'WO' + Date.now(),
        taskName: '测试任务',
        personnelName: '测试员',
        dispatchStatus: randomStatus,
        planQuantity: Math.floor(Math.random() * 500)
      }
      this.testData.push(newRow)
      this.$message.success(`已添加一条${this.getStatusText(randomStatus)}状态的记录`)
    },
    
    clearData() {
      this.testData = []
      this.$message.info('数据已清空')
    }
  }
}
</script>

<style lang="scss" scoped>
.recall-test-container {
  padding: 20px;
  
  h2 {
    margin-bottom: 20px;
    color: #303133;
  }
}

// 已回收行样式 - 整行变色
:deep(.el-table) {
  .recalled-row,
  .el-table__row.recalled-row {
    td,
    .el-table__cell {
      background-color: #fef0f0 !important;
      color: #909399 !important;
      text-decoration: line-through;
    }
    
    &:hover td,
    &:hover .el-table__cell {
      background-color: #fde2e2 !important;
    }
    
    // 状态列不需要删除线
    td:nth-child(5) {
      text-decoration: none !important;
    }
  }
  
  // 处理斑马纹
  .el-table__row--striped.recalled-row {
    td,
    .el-table__cell {
      background-color: #fef0f0 !important;
    }
  }
}
</style>