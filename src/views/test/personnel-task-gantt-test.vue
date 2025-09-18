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
      // 使用数据库真实数据，工单号MO202508090003的派工信息
      this.ganttTaskData = [
        {
          dispatchId: 89,
          dispatchCode: 'DIS202509131639',
          personnelId: 100,
          personnelName: '测试员',
          teamName: '生产一组',
          phoneNumber: '',
          workorderCode: 'MO202508090003',
          workorderName: '11111111',
          processName: '生产加工',
          planStartTime: '2025-09-13 20:00:00',
          planEndTime: '2025-09-14 08:00:00',
          planQuantity: 2.0,
          dispatchStatus: 'DISPATCHED',
          urgentFlag: 'N'
        },
        {
          dispatchId: 90,
          dispatchCode: 'DIS202509135079',
          personnelId: 105,
          personnelName: 'xhran',
          teamName: '生产二组',
          phoneNumber: '',
          workorderCode: 'MO202508090003',
          workorderName: '11111111',
          processName: '生产加工',
          planStartTime: '2025-09-13 20:00:00',
          planEndTime: '2025-09-14 09:00:00',
          planQuantity: 2.0,
          dispatchStatus: 'DISPATCHED',
          urgentFlag: 'N'
        },
        {
          dispatchId: 91,
          dispatchCode: 'DIS202509157246',
          personnelId: 100,
          personnelName: '测试员',
          teamName: '生产一组',
          phoneNumber: '',
          workorderCode: 'MO202508090003',
          workorderName: '11111111',
          processName: '质检验收',
          planStartTime: '2025-09-15 11:00:00',
          planEndTime: '2025-09-16 08:00:00',
          planQuantity: 1.0,
          dispatchStatus: 'TICKET_GENERATED',
          urgentFlag: 'N'
        },
        {
          dispatchId: 95,
          dispatchCode: 'DIS202509151020',
          personnelId: 100,
          personnelName: '测试员',
          teamName: '生产一组',
          phoneNumber: '',
          workorderCode: 'MO202508090003',
          workorderName: '11111111',
          processName: '包装入库',
          planStartTime: '2025-09-15 19:06:00',
          planEndTime: '2025-09-16 08:00:00',
          planQuantity: 2.0,
          dispatchStatus: 'TICKET_GENERATED',
          urgentFlag: 'N'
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
          personnelId: 103,
          personnelName: '赵六',
          teamName: '装配组',
          phoneNumber: '13712345678',
          workorderCode: 'MO202508090003i',
          workorderName: '特殊精密加工工单',
          processName: '最终装配',
          planStartTime: '2025-01-09 14:00:00',
          planEndTime: '2025-01-09 18:00:00',
          planQuantity: 150,
          dispatchStatus: 'PENDING',
          urgentFlag: 'Y'
        },
        {
          dispatchId: 6,
          dispatchCode: 'DISPATCH006',
          personnelId: 104,
          personnelName: '孙七',
          teamName: '包装组',
          phoneNumber: '13612345670',
          workorderCode: 'MO202508090003i',
          workorderName: '特殊精密加工工单',
          processName: '包装入库',
          planStartTime: '2025-01-10 08:00:00',
          planEndTime: '2025-01-10 10:00:00',
          planQuantity: 150,
          dispatchStatus: 'ISSUED',
          urgentFlag: 'N'
        }
      ]
      
      this.$message.success('已加载模拟数据')
    },
    
    addMoreTasks() {
      // 添加更多MO202508090003i工单的延续任务数据，测试横向滚动
      const newTasks = [
        {
          dispatchId: Date.now(),
          dispatchCode: `DISPATCH${Date.now()}`,
          personnelId: 105,
          personnelName: '周八',
          teamName: '抛光组',
          phoneNumber: '13712345679',
          workorderCode: 'MO202508090003i',
          workorderName: '特殊精密加工工单',
          processName: '表面抛光',
          planStartTime: '2025-01-10 14:00:00',
          planEndTime: '2025-01-10 18:00:00',
          planQuantity: 150,
          dispatchStatus: 'PENDING',
          urgentFlag: 'Y'
        },
        {
          dispatchId: Date.now() + 1,
          dispatchCode: `DISPATCH${Date.now() + 1}`,
          personnelId: 106,
          personnelName: '吴九',
          teamName: '喷涂组',
          phoneNumber: '13812345680',
          workorderCode: 'MO202508090003i',
          workorderName: '特殊精密加工工单',
          processName: '防护喷涂',
          planStartTime: '2025-01-11 08:00:00',
          planEndTime: '2025-01-11 16:00:00',
          planQuantity: 150,
          dispatchStatus: 'PENDING',
          urgentFlag: 'N'
        },
        {
          dispatchId: Date.now() + 2,
          dispatchCode: `DISPATCH${Date.now() + 2}`,
          personnelId: 107,
          personnelName: '郑十',
          teamName: '终检组',
          phoneNumber: '13912345681',
          workorderCode: 'MO202508090003i',
          workorderName: '特殊精密加工工单',
          processName: '最终检验',
          planStartTime: '2025-01-12 08:00:00',
          planEndTime: '2025-01-12 12:00:00',
          planQuantity: 150,
          dispatchStatus: 'PENDING',
          urgentFlag: 'Y'
        }
      ]

      this.ganttTaskData = [...this.ganttTaskData, ...newTasks]
      this.$message.success(`已添加${newTasks.length}个新任务`)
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