<template>
  <div class="app-container">
    <el-card class="box-card">
      <div slot="header" class="clearfix">
        <span>多段不连续甘特图测试</span>
        <el-tag type="info" style="float: right;">测试模式</el-tag>
      </div>
      
      <!-- 控制面板 -->
      <div class="control-panel">
        <el-row :gutter="20">
          <el-col :span="24">
            <h3>测试场景控制</h3>
            <el-button-group>
              <el-button 
                type="primary" 
                @click="loadTestScenario1"
                :disabled="loading"
              >
                场景1：单人不连续任务（29小时间隔）
              </el-button>
              <el-button 
                type="success" 
                @click="loadTestScenario2"
                :disabled="loading"
              >
                场景2：多人混合任务
              </el-button>
              <el-button 
                type="warning" 
                @click="loadTestScenario3"
                :disabled="loading"
              >
                场景3：复杂多段任务
              </el-button>
              <el-button 
                type="info" 
                @click="clearGantt"
                :disabled="loading"
              >
                清空甘特图
              </el-button>
            </el-button-group>
          </el-col>
        </el-row>
        
        <el-row :gutter="20" style="margin-top: 20px;">
          <el-col :span="12">
            <div class="info-box">
              <h4>当前数据统计</h4>
              <p>总任务数：{{ currentData.length }}</p>
              <p>人员数量：{{ personnelCount }}</p>
              <p>时间跨度：{{ timeSpan }}</p>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="info-box">
              <h4>测试说明</h4>
              <p>本页面专门测试不连续时间段的甘特图显示效果</p>
              <p>✅ 不连续任务应显示为多个独立时间段</p>
              <p>✅ 每段保持独立的任务信息和颜色</p>
            </div>
          </el-col>
        </el-row>
      </div>
    </el-card>

    <!-- 甘特图容器 -->
    <el-card class="gantt-card" style="margin-top: 20px;">
      <div slot="header" class="clearfix">
        <span>甘特图显示区域</span>
        <div style="float: right;">
          <el-switch
            v-model="displayMode"
            active-text="详细模式"
            inactive-text="合并模式"
            active-value="detailed"
            inactive-value="merged"
            @change="onDisplayModeChange"
          ></el-switch>
        </div>
      </div>
      
      <!-- 甘特图组件 -->
      <PersonnelGanttIntegration
        ref="ganttComponent"
        :task-data="currentData"
        :display-mode="displayMode"
        :loading="loading"
        @gantt-item-click="handleGanttClick"
        style="height: 600px;"
      />
    </el-card>

    <!-- 数据详情面板 -->
    <el-card style="margin-top: 20px;" v-if="selectedInfo">
      <div slot="header">
        <span>选中信息</span>
        <el-button style="float: right;" type="text" @click="selectedInfo = null">关闭</el-button>
      </div>
      <div class="selected-info">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="类型">{{ selectedInfo.type }}</el-descriptions-item>
          <el-descriptions-item label="人员">{{ selectedInfo.personnelName }}</el-descriptions-item>
          <el-descriptions-item label="班组">{{ selectedInfo.teamName }}</el-descriptions-item>
          <el-descriptions-item label="任务数量">{{ selectedInfo.tasks && selectedInfo.tasks.length || 0 }}</el-descriptions-item>
          <el-descriptions-item label="时间段" v-if="selectedInfo.segmentInfo">
            第{{ selectedInfo.segmentInfo.index + 1 }}段 / 共{{ selectedInfo.segmentInfo.total }}段
          </el-descriptions-item>
          <el-descriptions-item label="时间范围" v-if="selectedInfo.segmentInfo">
            {{ selectedInfo.segmentInfo.startTime }} - {{ selectedInfo.segmentInfo.endTime }}
          </el-descriptions-item>
        </el-descriptions>
        
        <div v-if="selectedInfo.tasks && selectedInfo.tasks.length > 0" style="margin-top: 20px;">
          <h4>任务列表</h4>
          <el-table :data="selectedInfo.tasks" size="small" border>
            <el-table-column prop="dispatchCode" label="派工单号" width="120"></el-table-column>
            <el-table-column prop="workorderCode" label="工单号" width="150"></el-table-column>
            <el-table-column prop="processName" label="工序" width="100"></el-table-column>
            <el-table-column prop="planStartTime" label="开始时间" width="150"></el-table-column>
            <el-table-column prop="planEndTime" label="结束时间" width="150"></el-table-column>
            <el-table-column prop="planQuantity" label="数量" width="80"></el-table-column>
            <el-table-column prop="dispatchStatus" label="状态" width="100">
              <template slot-scope="scope">
                <el-tag :type="getStatusTagType(scope.row.dispatchStatus)">
                  {{ getStatusText(scope.row.dispatchStatus) }}
                </el-tag>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script>
import PersonnelGanttIntegration from '@/components/PersonnelTaskIntegrated/PersonnelGanttIntegration'

export default {
  name: 'MultiSegmentGanttTest',
  
  components: {
    PersonnelGanttIntegration
  },
  
  data() {
    return {
      loading: false,
      displayMode: 'merged', // merged 或 detailed
      currentData: [],
      selectedInfo: null
    }
  },
  
  computed: {
    personnelCount() {
      const personnelIds = [...new Set(this.currentData.map(item => item.personnelId))]
      return personnelIds.length
    },
    
    timeSpan() {
      if (this.currentData.length === 0) return '无数据'
      
      const times = this.currentData.map(item => {
        return {
          start: new Date(item.planStartTime),
          end: new Date(item.planEndTime)
        }
      })
      
      const minTime = Math.min(...times.map(t => t.start.getTime()))
      const maxTime = Math.max(...times.map(t => t.end.getTime()))
      
      const minDate = new Date(minTime)
      const maxDate = new Date(maxTime)
      
      const formatDate = (date) => {
        return `${date.getMonth() + 1}月${date.getDate()}日 ${date.getHours()}:${date.getMinutes().toString().padStart(2, '0')}`
      }
      
      return `${formatDate(minDate)} ~ ${formatDate(maxDate)}`
    }
  },
  
  mounted() {
    // 自动加载第一个测试场景
    this.loadTestScenario1()
  },
  
  methods: {
    /**
     * 测试场景1：单人不连续任务（基于测试员的实际数据）
     */
    loadTestScenario1() {
      this.loading = true
      
      // 基于实际测试员数据，模拟29小时间隔的不连续任务
      this.currentData = [
        {
          dispatchId: 1001,
          dispatchCode: 'DISPATCH_TEST001',
          personnelId: 999,
          personnelName: '测试员',
          teamName: '测试组',
          phoneNumber: '15100000001',
          workorderCode: 'MO20250809000003',
          workorderName: '测试工单A',
          processName: '测试工序1',
          planStartTime: '2025-01-07 11:53:00',
          planEndTime: '2025-01-07 14:53:00',
          planQuantity: 1,
          dispatchStatus: 'COMPLETED',
          urgentFlag: 'N'
        },
        {
          dispatchId: 1002,
          dispatchCode: 'DISPATCH_TEST002', 
          personnelId: 999,
          personnelName: '测试员',
          teamName: '测试组',
          phoneNumber: '15100000001',
          workorderCode: 'MO20250809000003',
          workorderName: '测试工单B',
          processName: '测试工序2',
          planStartTime: '2025-01-08 20:00:00', // 29小时间隔
          planEndTime: '2025-01-09 08:00:00',
          planQuantity: 1,
          dispatchStatus: 'IN_PROGRESS',
          urgentFlag: 'Y'
        }
      ]
      
      this.$nextTick(() => {
        this.loading = false
        this.$message.success('加载场景1：单人不连续任务（29小时间隔）')
      })
    },
    
    /**
     * 测试场景2：多人混合任务
     */
    loadTestScenario2() {
      this.loading = true
      
      this.currentData = [
        // 测试员 - 3个不连续段
        {
          dispatchId: 2001,
          dispatchCode: 'DISPATCH_TEST101',
          personnelId: 999,
          personnelName: '测试员',
          teamName: '测试组',
          phoneNumber: '15100000001',
          workorderCode: 'WO001',
          workorderName: '工单1',
          processName: '工序A',
          planStartTime: '2025-01-08 08:00:00',
          planEndTime: '2025-01-08 10:00:00',
          planQuantity: 10,
          dispatchStatus: 'COMPLETED',
          urgentFlag: 'N'
        },
        {
          dispatchId: 2002,
          dispatchCode: 'DISPATCH_TEST102',
          personnelId: 999,
          personnelName: '测试员',
          teamName: '测试组',
          phoneNumber: '15100000001',
          workorderCode: 'WO002',
          workorderName: '工单2',
          processName: '工序B',
          planStartTime: '2025-01-08 14:00:00', // 4小时间隔
          planEndTime: '2025-01-08 16:00:00',
          planQuantity: 15,
          dispatchStatus: 'IN_PROGRESS',
          urgentFlag: 'Y'
        },
        {
          dispatchId: 2003,
          dispatchCode: 'DISPATCH_TEST103',
          personnelId: 999,
          personnelName: '测试员',
          teamName: '测试组',
          phoneNumber: '15100000001',
          workorderCode: 'WO003',
          workorderName: '工单3',
          processName: '工序C',
          planStartTime: '2025-01-09 09:00:00', // 17小时间隔
          planEndTime: '2025-01-09 12:00:00',
          planQuantity: 8,
          dispatchStatus: 'PENDING',
          urgentFlag: 'N'
        },
        
        // 张三 - 连续任务
        {
          dispatchId: 2004,
          dispatchCode: 'DISPATCH_TEST201',
          personnelId: 100,
          personnelName: '张三',
          teamName: '车床1组',
          phoneNumber: '13900000001',
          workorderCode: 'WO101',
          workorderName: '轴承加工',
          processName: '车削',
          planStartTime: '2025-01-08 08:00:00',
          planEndTime: '2025-01-08 12:00:00',
          planQuantity: 50,
          dispatchStatus: 'IN_PROGRESS',
          urgentFlag: 'N'
        },
        {
          dispatchId: 2005,
          dispatchCode: 'DISPATCH_TEST202',
          personnelId: 100,
          personnelName: '张三',
          teamName: '车床1组',
          phoneNumber: '13900000001',
          workorderCode: 'WO102',
          workorderName: '齿轮加工',
          processName: '车削',
          planStartTime: '2025-01-08 12:00:00', // 连续
          planEndTime: '2025-01-08 17:00:00',
          planQuantity: 30,
          dispatchStatus: 'PENDING',
          urgentFlag: 'Y'
        }
      ]
      
      this.$nextTick(() => {
        this.loading = false
        this.$message.success('加载场景2：多人混合任务')
      })
    },
    
    /**
     * 测试场景3：复杂多段任务
     */
    loadTestScenario3() {
      this.loading = true
      
      this.currentData = [
        // 李四 - 5个不连续段（模拟复杂排班）
        {
          dispatchId: 3001,
          dispatchCode: 'DISPATCH_COMPLEX001',
          personnelId: 101,
          personnelName: '李四',
          teamName: '钳工2组',
          phoneNumber: '13800000001',
          workorderCode: 'WO_COMPLEX001',
          workorderName: '复杂装配A',
          processName: '预装配',
          planStartTime: '2025-01-08 07:00:00',
          planEndTime: '2025-01-08 09:00:00',
          planQuantity: 5,
          dispatchStatus: 'COMPLETED',
          urgentFlag: 'N'
        },
        {
          dispatchId: 3002,
          dispatchCode: 'DISPATCH_COMPLEX002',
          personnelId: 101,
          personnelName: '李四',
          teamName: '钳工2组',
          phoneNumber: '13800000001',
          workorderCode: 'WO_COMPLEX002',
          workorderName: '复杂装配B',
          processName: '主装配',
          planStartTime: '2025-01-08 11:00:00', // 2小时间隔
          planEndTime: '2025-01-08 13:30:00',
          planQuantity: 3,
          dispatchStatus: 'IN_PROGRESS',
          urgentFlag: 'Y'
        },
        {
          dispatchId: 3003,
          dispatchCode: 'DISPATCH_COMPLEX003',
          personnelId: 101,
          personnelName: '李四',
          teamName: '钳工2组',
          phoneNumber: '13800000001',
          workorderCode: 'WO_COMPLEX003',
          workorderName: '复杂装配C',
          processName: '精密装配',
          planStartTime: '2025-01-08 16:00:00', // 2.5小时间隔
          planEndTime: '2025-01-08 18:00:00',
          planQuantity: 2,
          dispatchStatus: 'PENDING',
          urgentFlag: 'N'
        },
        {
          dispatchId: 3004,
          dispatchCode: 'DISPATCH_COMPLEX004',
          personnelId: 101,
          personnelName: '李四',
          teamName: '钳工2组',
          phoneNumber: '13800000001',
          workorderCode: 'WO_COMPLEX004',
          workorderName: '复杂装配D',
          processName: '检验装配',
          planStartTime: '2025-01-09 08:00:00', // 14小时间隔
          planEndTime: '2025-01-09 10:00:00',
          planQuantity: 4,
          dispatchStatus: 'PENDING',
          urgentFlag: 'Y'
        },
        {
          dispatchId: 3005,
          dispatchCode: 'DISPATCH_COMPLEX005',
          personnelId: 101,
          personnelName: '李四',
          teamName: '钳工2组',
          phoneNumber: '13800000001',
          workorderCode: 'WO_COMPLEX005',
          workorderName: '复杂装配E',
          processName: '最终装配',
          planStartTime: '2025-01-09 15:00:00', // 5小时间隔
          planEndTime: '2025-01-09 17:00:00',
          planQuantity: 1,
          dispatchStatus: 'PENDING',
          urgentFlag: 'N'
        }
      ]
      
      this.$nextTick(() => {
        this.loading = false
        this.$message.success('加载场景3：复杂多段任务（5个不连续段）')
      })
    },
    
    /**
     * 清空甘特图
     */
    clearGantt() {
      this.currentData = []
      this.selectedInfo = null
      this.$message.info('已清空甘特图数据')
    },
    
    /**
     * 显示模式变更
     */
    onDisplayModeChange(mode) {
      this.$message.info(`切换到${mode === 'detailed' ? '详细' : '合并'}模式`)
    },
    
    /**
     * 处理甘特图点击事件
     */
    handleGanttClick(clickInfo) {
      console.log('甘特图点击事件:', clickInfo)
      this.selectedInfo = clickInfo
      
      if (clickInfo.type === 'reset') {
        this.selectedInfo = null
      }
    },
    
    /**
     * 获取状态标签类型
     */
    getStatusTagType(status) {
      const typeMap = {
        'COMPLETED': 'success',
        'IN_PROGRESS': 'primary', 
        'PENDING': 'warning',
        'CANCELLED': 'danger'
      }
      return typeMap[status] || 'info'
    },
    
    /**
     * 获取状态文本
     */
    getStatusText(status) {
      const textMap = {
        'COMPLETED': '已完成',
        'IN_PROGRESS': '进行中',
        'PENDING': '待执行',
        'CANCELLED': '已取消'
      }
      return textMap[status] || status
    }
  }
}
</script>

<style scoped>
.app-container {
  padding: 20px;
}

.control-panel {
  padding: 20px;
  background: #f8f9fa;
  border-radius: 4px;
  margin-bottom: 20px;
}

.control-panel h3 {
  margin: 0 0 15px 0;
  color: #303133;
}

.info-box {
  background: white;
  padding: 15px;
  border-radius: 4px;
  border: 1px solid #ebeef5;
}

.info-box h4 {
  margin: 0 0 10px 0;
  color: #606266;
  font-size: 14px;
}

.info-box p {
  margin: 5px 0;
  color: #909399;
  font-size: 13px;
}

.gantt-card {
  min-height: 650px;
}

.selected-info {
  padding: 10px 0;
}

.clearfix:before,
.clearfix:after {
  display: table;
  content: "";
}

.clearfix:after {
  clear: both;
}

.el-button-group {
  margin-bottom: 15px;
}

.el-button-group .el-button {
  margin-right: 0;
}
</style>