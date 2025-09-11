<template>
  <div class="app-container">
    <h2>人员任务一体化完整功能测试</h2>
    
    <el-tabs v-model="activeTab" type="card">
      <!-- 完整视图测试 -->
      <el-tab-pane label="完整视图（表格+甘特图）" name="complete">
        <PersonnelTaskCompleteView />
      </el-tab-pane>
      
      <!-- 单独甘特图测试 -->
      <el-tab-pane label="甘特图组件测试" name="gantt">
        <div class="test-controls" style="margin-bottom: 20px;">
          <el-button 
            type="primary" 
            size="medium"
            @click="showGanttWithMockData"
          >
            加载模拟数据
          </el-button>
          
          <el-button 
            type="success" 
            size="medium"
            @click="addMoreTasks"
          >
            添加更多任务
          </el-button>
          
          <el-button 
            type="info" 
            size="medium"
            @click="clearData"
          >
            清空数据
          </el-button>
        </div>
        
        <!-- 人员任务一体化甘特图组件 -->
        <PersonnelGanttIntegration 
          :task-data="ganttTaskData" 
        />
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script>
import PersonnelGanttIntegration from '@/components/PersonnelTaskIntegrated/PersonnelGanttIntegration'
import PersonnelTaskCompleteView from '@/components/PersonnelTaskIntegrated/PersonnelTaskCompleteView'

export default {
  name: 'PersonnelTaskGanttTest',
  
  components: {
    PersonnelGanttIntegration,
    PersonnelTaskCompleteView
  },
  
  data() {
    return {
      activeTab: 'complete',
      ganttTaskData: []
    }
  },
  
  mounted() {
    // 页面加载后自动显示模拟数据
    this.showGanttWithMockData()
  },
  
  methods: {
    showGanttWithMockData() {
      // 使用模拟数据
      this.ganttTaskData = [
        {
          dispatchId: 1,
          dispatchCode: 'DISPATCH001',
          personnelId: 100,
          personnelName: '张三',
          teamName: '车床1组',
          phoneNumber: '15106382231',
          workorderCode: 'WO202501001',
          workorderName: '轴承加工工单',
          processName: '车削',
          planStartTime: '2025-01-08 08:00:00',
          planEndTime: '2025-01-08 12:00:00',
          planQuantity: 100,
          dispatchStatus: 'IN_PROGRESS',
          urgentFlag: 'N'
        },
        {
          dispatchId: 2,
          dispatchCode: 'DISPATCH002',
          personnelId: 100,
          personnelName: '张三',
          teamName: '车床1组',
          phoneNumber: '15106382231',
          workorderCode: 'WO202501002',
          workorderName: '齿轮加工工单',
          processName: '铣削',
          planStartTime: '2025-01-08 13:00:00',
          planEndTime: '2025-01-08 17:00:00',
          planQuantity: 50,
          dispatchStatus: 'PENDING',
          urgentFlag: 'Y'
        },
        {
          dispatchId: 3,
          dispatchCode: 'DISPATCH003',
          personnelId: 101,
          personnelName: '李四',
          teamName: '钳工2组',
          phoneNumber: '13912345678',
          workorderCode: 'WO202501003',
          workorderName: '装配工单',
          processName: '装配',
          planStartTime: '2025-01-08 09:00:00',
          planEndTime: '2025-01-08 15:00:00',
          planQuantity: 30,
          dispatchStatus: 'ISSUED',
          urgentFlag: 'N'
        },
        {
          dispatchId: 4,
          dispatchCode: 'DISPATCH004',
          personnelId: 102,
          personnelName: '王五',
          teamName: '焊接3组',
          phoneNumber: '13612345678',
          workorderCode: 'WO202501004',
          workorderName: '焊接工单',
          processName: '焊接',
          planStartTime: '2025-01-08 10:00:00',
          planEndTime: '2025-01-08 16:00:00',
          planQuantity: 20,
          dispatchStatus: 'COMPLETED',
          urgentFlag: 'N'
        },
        {
          dispatchId: 5,
          dispatchCode: 'DISPATCH005',
          personnelId: 101,
          personnelName: '李四',
          teamName: '钳工2组',
          phoneNumber: '13912345678',
          workorderCode: 'WO202501005',
          workorderName: '精密装配工单',
          processName: '精密装配',
          planStartTime: '2025-01-09 08:00:00',
          planEndTime: '2025-01-09 11:00:00',
          planQuantity: 15,
          dispatchStatus: 'PENDING',
          urgentFlag: 'N'
        }
      ]
      
      this.$message.success('已加载模拟数据')
    },
    
    addMoreTasks() {
      // 添加更多任务数据
      const newTasks = [
        {
          dispatchId: Date.now(),
          dispatchCode: `DISPATCH${Date.now()}`,
          personnelId: 103,
          personnelName: '赵六',
          teamName: '铣床4组',
          phoneNumber: '13812345678',
          workorderCode: `WO${Date.now()}`,
          workorderName: '新增测试工单',
          processName: '铣削加工',
          planStartTime: '2025-01-09 14:00:00',
          planEndTime: '2025-01-09 18:00:00',
          planQuantity: 80,
          dispatchStatus: 'PENDING',
          urgentFlag: 'Y'
        }
      ]
      
      this.ganttTaskData = [...this.ganttTaskData, ...newTasks]
      this.$message.success('已添加新任务')
    },
    
    clearData() {
      this.ganttTaskData = []
      this.$message.info('已清空数据')
    }
  }
}
</script>

<style scoped>
.app-container {
  padding: 20px;
}

.test-controls {
  padding: 20px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  background-color: #f5f7fa;
}

.test-controls .el-button {
  margin-right: 10px;
}
</style>