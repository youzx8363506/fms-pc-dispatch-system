<template>
  <div class="app-container">
    <h2>WorkHourDispatchDialog 组件测试页面 [版本:2025-09-08-新工程修改版]</h2>
    
    <div class="test-controls" style="margin-bottom: 20px;">
      <el-button 
        type="primary" 
        size="medium"
        @click="showDialog"
        :loading="testButtonLoading"
      >
        显示派工对话框
      </el-button>
      
      <el-button 
        type="success" 
        size="medium"
        @click="showDialogWithData"
        :loading="testButtonLoading"
      >
        显示派工对话框（真实数据）
      </el-button>
      
      <el-button 
        type="info" 
        size="medium"
        @click="resetTest"
      >
        重置测试
      </el-button>
      
      <el-button 
        type="warning" 
        size="medium"
        @click="checkDialogState"
      >
        检查对话框状态
      </el-button>
      
      <el-button 
        type="danger" 
        size="medium"
        @click="testScheduleDetail"
      >
        测试排班明细
      </el-button>
      
      <el-button 
        type="success" 
        size="medium"
        @click="showPersonnelTaskIntegrated"
        :loading="personnelTaskLoading"
      >
        测试人员任务一体化表格
      </el-button>
    </div>
    
    <!-- 状态显示区域 -->
    <div class="test-status" style="margin-bottom: 20px;">
      <el-card header="测试状态">
        <p><strong>对话框可见性:</strong> {{ dialogVisible ? '显示' : '隐藏' }}</p>
        <p><strong>测试任务数据:</strong> {{ testTask ? JSON.stringify(testTask) : '无' }}</p>
        <p><strong>最后操作:</strong> {{ lastOperation }}</p>
        <p><strong>当前时间:</strong> {{ currentTime }}</p>
      </el-card>
    </div>
    
    <!-- 独立测试的WorkHourDispatchDialog组件 -->
    <WorkHourDispatchDialog 
      :visible.sync="dialogVisible"
      :task-info="testTask"
      @success="handleDialogSuccess"
      @close="handleDialogClose"
      @show-schedule-detail="handleShowScheduleDetail"
    />
    
    <!-- 调试信息显示 -->
    <div class="debug-info" style="margin-top: 20px;">
      <el-card header="调试信息">
        <pre>{{ debugInfo }}</pre>
      </el-card>
    </div>
    
    <!-- 新的排班详情对话框组件 -->
    <ScheduleDetailDialog 
      ref="scheduleDetailDialog"
      @edit-dispatch="handleEditDispatch"
    />
    
    <!-- 派工编辑对话框组件 -->
    <EditDispatchDialog 
      ref="editDispatchDialog"
      @success="handleEditDispatchSuccess"
    />
    
    <!-- 旧的排班详情弹窗（保留用于对比） -->
    <el-dialog 
      v-if="false"
      title="员工排班详情"
      :visible.sync="scheduleDetailDialogVisible"
      width="800px"
      :close-on-click-modal="false"
      append-to-body
    >
      <div v-if="currentPersonnelScheduleDetail" class="schedule-detail-content">
        <h3>人员信息</h3>
        <p>姓名：{{ currentPersonnelScheduleDetail.personnelName || '未知' }}</p>
        <p>ID：{{ currentPersonnelScheduleDetail.personnelId || '未知' }}</p>
        <p>排班状态：{{ currentPersonnelScheduleDetail.scheduleStatus || '未知' }}</p>
        <p>排班信息：{{ currentPersonnelScheduleDetail.scheduleDisplay || '无排班' }}</p>
        
        <h3>排班详情</h3>
        <p>这是一个测试的排班详情对话框</p>
      </div>
      
      <div slot="footer" class="dialog-footer">
        <el-button @click="scheduleDetailDialogVisible = false">关闭</el-button>
      </div>
    </el-dialog>
    
    <!-- 测试人员任务一体化表格组件 -->
    <div v-if="showPersonnelTaskComponent" class="test-section">
      <el-card header="人员任务一体化表格测试">
        
        <!-- 人员任务一体化表格组件测试 -->
        <PersonnelTaskIntegratedTable
          @personnel-selected="handlePersonnelSelected"
          @task-clicked="handleTaskClicked"
          @task-double-clicked="handleTaskDoubleClicked"
          @edit-task="handleEditTask"
          @delete-task="handleDeleteTask"
          @issue-task="handleIssueTask"
          @recover-task="handleRecoverTask"
          @report-work="handleReportWork"
          @status-message="handleStatusMessage"
        />
        
        <div class="test-controls" style="margin-top: 20px; text-align: center;">
          <el-button @click="hidePersonnelTaskComponent">关闭测试组件</el-button>
          <el-button type="info" @click="logComponentData">查看组件数据</el-button>
        </div>
      </el-card>
    </div>
  </div>
</template>

<script>
// 导入WorkHourDispatchDialog组件
import WorkHourDispatchDialog from '@/views/mes/dispatch/personnelDispatch/components/WorkHourDispatchDialog'
// 导入ScheduleDetailDialog组件
import ScheduleDetailDialog from '@/views/mes/dispatch/personnelDispatch/components/ScheduleDetailDialog'
// 导入EditDispatchDialog组件
import EditDispatchDialog from '@/views/mes/dispatch/personnelDispatch/components/EditDispatchDialog'
// 导入新开发的人员任务一体化表格组件
import PersonnelTaskIntegratedTable from '@/components/PersonnelTaskIntegrated/PersonnelTaskIntegratedTable'

export default {
  name: 'WorkHourDispatchDialogTest',
  components: {
    WorkHourDispatchDialog,
    ScheduleDetailDialog,
    EditDispatchDialog,
    PersonnelTaskIntegratedTable
  },
  data() {
    return {
      // 对话框显示状态
      dialogVisible: false,
      
      // 测试按钮加载状态
      testButtonLoading: false,
      
      // 测试任务数据
      testTask: null,
      
      // 最后操作记录
      lastOperation: '页面已加载',
      
      // 当前时间
      currentTime: new Date().toLocaleString(),
      
      // 调试信息
      debugInfo: '等待用户操作...',
      
      // 排班详情弹窗
      scheduleDetailDialogVisible: false,
      currentPersonnelScheduleDetail: null,
      
      // 人员任务组件相关
      showPersonnelTaskComponent: false,
      personnelTaskLoading: false,
      
      // 人员任务区域数据
      selectedPersonnel: []
    }
  },
  mounted() {
    // 页面挂载时的初始化
    this.updateTime()
    this.logDebug('页面已挂载，WorkHourDispatchDialog组件已加载')
    
    // 定时更新时间
    this.timeInterval = setInterval(this.updateTime, 1000)
  },
  beforeDestroy() {
    // 清理定时器
    if (this.timeInterval) {
      clearInterval(this.timeInterval)
    }
  },
  methods: {
    /**
     * 显示对话框（无数据）
     */
    showDialog() {
      this.logDebug('点击了"显示派工对话框"按钮')
      this.testButtonLoading = true
      this.lastOperation = '尝试显示对话框（无数据）'
      
      try {
        // 清空任务数据
        this.testTask = null
        
        // 延迟设置可见性，模拟真实场景
        setTimeout(() => {
          this.dialogVisible = true
          this.testButtonLoading = false
          this.logDebug('已设置 dialogVisible = true')
          this.lastOperation = '对话框应该已显示（无数据）'
        }, 100)
      } catch (error) {
        this.logDebug('显示对话框时出错: ' + error.message)
        this.testButtonLoading = false
        this.lastOperation = '显示对话框失败: ' + error.message
      }
    },
    
    /**
     * 显示对话框（使用真实任务数据）
     */
    showDialogWithData() {
      this.logDebug('点击了"显示派工对话框（真实数据）"按钮')
      this.testButtonLoading = true
      this.lastOperation = '尝试显示对话框（真实数据）'
      
      try {
        // 使用真实的任务ID，让API从数据库获取完整任务信息
        this.testTask = {
          taskId: 211  // 使用数据库中真实存在的任务ID
          // 其他字段将由API从数据库查询返回
        }
        
        // 延迟设置可见性
        setTimeout(() => {
          this.dialogVisible = true
          this.testButtonLoading = false
          this.logDebug('已设置 dialogVisible = true，使用真实数据')
          this.lastOperation = '对话框应该已显示（真实数据）'
        }, 100)
      } catch (error) {
        this.logDebug('显示对话框（真实数据）时出错: ' + error.message)
        this.testButtonLoading = false
        this.lastOperation = '显示对话框失败: ' + error.message
      }
    },
    
    /**
     * 重置测试
     */
    resetTest() {
      this.logDebug('点击了"重置测试"按钮')
      this.dialogVisible = false
      this.testTask = null
      this.testButtonLoading = false
      this.lastOperation = '测试已重置'
      this.logDebug('测试状态已重置')
    },
    
    /**
     * 检查对话框状态
     */
    checkDialogState() {
      this.logDebug('点击了"检查对话框状态"按钮')
      
      const state = {
        dialogVisible: this.dialogVisible,
        hasTaskData: !!this.testTask,
        taskId: this.testTask ? this.testTask.taskId : null,
        componentExists: !!this.$refs.workHourDialog || !!this.$children.find(c => c.$options.name === 'WorkHourDispatchDialog'),
        timestamp: new Date().toLocaleString()
      }
      
      this.logDebug('对话框状态检查结果: ' + JSON.stringify(state, null, 2))
      this.lastOperation = '状态检查完成，请查看调试信息'
    },
    
    /**
     * 对话框成功事件处理
     */
    handleDialogSuccess(result) {
      this.logDebug('对话框成功事件: ' + JSON.stringify(result))
      this.lastOperation = '对话框操作成功'
      this.$message.success('派工操作成功！')
    },
    
    /**
     * 对话框关闭事件处理
     */
    handleDialogClose() {
      this.logDebug('对话框关闭事件触发')
      this.lastOperation = '对话框已关闭'
      this.dialogVisible = false
      this.$message.info('对话框已关闭')
    },
    
    /**
     * 显示排产详情事件处理
     */
    handleShowScheduleDetail(personnel) {
      this.logDebug('显示排班详情事件: ' + JSON.stringify(personnel))
      this.lastOperation = '显示排班详情对话框'
      
      // 使用新的ScheduleDetailDialog组件
      if (this.$refs.scheduleDetailDialog) {
        this.$refs.scheduleDetailDialog.open(personnel)
        this.$message.success('新的排班详情对话框已打开')
      } else {
        // 备用方案：使用旧的对话框
        this.currentPersonnelScheduleDetail = personnel
        this.scheduleDetailDialogVisible = true
        this.$message.warning('使用旧的排班详情对话框')
      }
    },
    
    /**
     * 测试排班明细功能
     */
    testScheduleDetail() {
      this.logDebug('测试排班明细功能')
      this.lastOperation = '测试排班明细'
      
      // 创建测试数据
      const testPersonnel = {
        personnelId: 100,
        userId: 100,
        ID: 100,
        '姓名': '测试员',
        personnelName: '测试员',
        userName: '测试员',
        userCode: 'TEST001',
        '排班信息': '夜班(20:00-8:00) - 喷砂1组',
        teamName: '喷砂1组',
        postName: '操作工',
        workcenterName: '加工中心',
        phone: '13800138000',
        scheduleStatus: 'BEFORE_SHIFT',
        scheduleDisplay: '夜班(20:00-8:00) - 喷砂1组',
        shiftName: '夜班',
        startTime: '20:00',
        endTime: '08:00',
        scheduleDate: new Date().toISOString().split('T')[0]
      }
      
      // 打开排班明细对话框
      if (this.$refs.scheduleDetailDialog) {
        this.$refs.scheduleDetailDialog.open(testPersonnel)
        this.$message.success('排班明细对话框已打开')
      } else {
        this.$message.error('排班明细对话框组件未找到')
      }
    },
    
    /**
     * 更新当前时间
     */
    updateTime() {
      this.currentTime = new Date().toLocaleString()
    },
    
    /**
     * 记录调试信息
     */
    logDebug(message) {
      const timestamp = new Date().toLocaleString()
      const logEntry = `[${timestamp}] ${message}`
      // console.log(logEntry) // 注释掉控制台输出，减少token消耗
      
      // 保持最近20条调试信息
      if (!this.debugLogs) {
        this.debugLogs = []
      }
      this.debugLogs.push(logEntry)
      if (this.debugLogs.length > 20) {
        this.debugLogs.shift()
      }
      
      this.debugInfo = this.debugLogs.join('\n')
    },
    
    /**
     * 处理排班明细中的派工编辑请求
     */
    handleEditDispatch(dispatchData) {
      console.log('=== [测试页面] 接收到编辑派工事件 ===')
      console.log('[测试页面] 派工单数据:', dispatchData)
      console.log('[测试页面] 派工单ID:', dispatchData.dispatchId)
      console.log('[测试页面] 派工单号:', dispatchData.dispatchCode)
      
      this.logDebug(`接收到编辑派工请求: ${dispatchData.dispatchCode}`)
      this.lastOperation = `编辑派工: ${dispatchData.dispatchCode}`
      
      // 打开真正的编辑窗体
      if (this.$refs.editDispatchDialog) {
        console.log('[测试页面] 打开编辑对话框')
        this.$refs.editDispatchDialog.open(dispatchData)
      } else {
        console.error('[测试页面] 编辑对话框组件未找到')
        this.$message.error('编辑对话框组件未找到')
      }
      
      console.log('[测试页面] handleEditDispatch方法执行完成')
    },
    
    /**
     * 处理编辑派工成功
     */
    handleEditDispatchSuccess() {
      console.log('[测试页面] 编辑派工成功')
      this.logDebug('派工编辑成功')
      this.lastOperation = '派工编辑成功'
      
      // 刷新排班详情对话框中的数据
      if (this.$refs.scheduleDetailDialog) {
        this.$refs.scheduleDetailDialog.handleRefresh()
      }
    },
    
    // ===== 人员任务一体化组件测试方法 =====
    
    /**
     * 显示人员任务一体化组件
     */
    showPersonnelTaskIntegrated() {
      this.logDebug('点击了"测试人员任务一体化组件"按钮')
      this.personnelTaskLoading = true
      this.lastOperation = '正在加载人员任务一体化组件...'
      
      try {
        setTimeout(() => {
          this.showPersonnelTaskComponent = true
          this.personnelTaskLoading = false
          this.lastOperation = '人员任务一体化组件已显示'
          this.logDebug('人员任务一体化组件已成功加载和显示')
        }, 300)
      } catch (error) {
        this.logDebug('显示人员任务组件时出错: ' + error.message)
        this.personnelTaskLoading = false
        this.lastOperation = '显示人员任务组件失败: ' + error.message
      }
    },
    
    /**
     * 隐藏人员任务三层架构组件
     */
    hidePersonnelTaskComponent() {
      this.showPersonnelTaskComponent = false
      this.mockPendingTasks = []
      this.selectedTasks = []
      this.selectedPersonnel = []
      this.lastOperation = '人员任务三层架构组件已关闭'
      this.logDebug('人员任务三层架构组件已关闭')
    },
    
    /**
     * 处理人员点击事件
     */
    handlePersonnelClicked(personnel) {
      this.logDebug('人员点击事件: ' + JSON.stringify(personnel))
      this.lastOperation = `点击人员: ${personnel.personnelName}`
      this.$message.info(`点击人员: ${personnel.personnelName}`)
    },
    
    /**
     * 处理人员选择事件
     */
    handlePersonnelSelected(selectedPersonnel) {
      this.selectedPersonnel = selectedPersonnel
      this.logDebug(`人员选择变化: 选中了 ${selectedPersonnel.length} 个人员`)
      this.lastOperation = `选中了 ${selectedPersonnel.length} 个人员`
    },
    
    /**
     * 处理分配任务事件
     */
    handleAssignTask(personnel) {
      this.logDebug('分配任务事件: ' + JSON.stringify(personnel))
      this.lastOperation = `分配任务给人员: ${personnel.personnelName}`
      this.$message.info(`分配任务给人员: ${personnel.personnelName}`)
    },
    
    /**
     * 处理显示排班详情事件
     */
    handleShowScheduleDetail(personnel) {
      this.logDebug('显示排班详情事件: ' + JSON.stringify(personnel))
      this.lastOperation = `查看人员排班详情: ${personnel.personnelName}`
      
      // 调用现有的排班详情处理逻辑
      if (this.$refs.scheduleDetailDialog) {
        this.$refs.scheduleDetailDialog.open(personnel)
        this.$message.success('排班详情对话框已打开')
      } else {
        this.$message.info(`查看人员排班详情: ${personnel.personnelName}`)
      }
    },
    
    /**
     * 处理甘特图任务点击事件
     */
    handleGanttTaskClicked(taskId, e) {
      this.logDebug(`甘特图任务点击: 任务ID ${taskId}`)
      this.lastOperation = `甘特图任务点击: 任务ID ${taskId}`
      this.$message.info(`甘特图任务点击: 任务ID ${taskId}`)
    },
    
    /**
     * 处理甘特图任务双击事件
     */
    handleGanttTaskDoubleClicked(taskId, e) {
      this.logDebug(`甘特图任务双击: 任务ID ${taskId}`)
      this.lastOperation = `甘特图任务双击: 任务ID ${taskId}`
      this.$message.info(`甘特图任务双击: 任务ID ${taskId}`)
    },
    
    /**
     * 处理甘特图日期变化事件
     */
    handleGanttDateChanged(date) {
      this.logDebug('甘特图日期变化: ' + JSON.stringify(date))
      this.lastOperation = `甘特图日期变化`
    },
    
    /**
     * 处理数据刷新事件
     */
    handleDataRefreshed() {
      this.logDebug('人员任务区域数据已刷新')
      this.lastOperation = `人员任务区域数据已刷新`
      this.$message.success('人员任务区域数据已刷新')
    },
    
    /**
     * 查看组件数据
     */
    logComponentData() {
      const data = {
        selectedPersonnel: this.selectedPersonnel,
        showPersonnelTaskComponent: this.showPersonnelTaskComponent
      }
      this.logDebug('当前组件数据: ' + JSON.stringify(data, null, 2))
      this.lastOperation = '组件数据已输出到调试信息'
    },
    
    // ===== PersonnelTaskIntegratedTable 组件事件处理方法 =====
    
    /**
     * 处理任务点击事件
     */
    handleTaskClicked(task) {
      this.logDebug('任务点击事件: ' + JSON.stringify(task))
      this.lastOperation = `任务点击: ${task.taskName}`
      this.$message.info(`点击任务: ${task.taskName}`)
    },
    
    /**
     * 处理任务双击事件
     */
    handleTaskDoubleClicked(task) {
      this.logDebug('任务双击事件: ' + JSON.stringify(task))
      this.lastOperation = `任务双击: ${task.taskName}`
      this.$message.info(`双击任务: ${task.taskName} - 可以打开任务详情`)
    },
    
    /**
     * 处理编辑任务事件
     */
    handleEditTask(task) {
      this.logDebug('编辑任务事件: ' + JSON.stringify(task))
      this.lastOperation = `编辑任务: ${task.taskName}`
      this.$message.info(`编辑任务: ${task.taskName}`)
    },
    
    /**
     * 处理删除任务事件
     */
    handleDeleteTask(task) {
      this.logDebug('删除任务事件: ' + JSON.stringify(task))
      this.lastOperation = `删除任务: ${task.taskName}`
      this.$message.warning(`删除任务: ${task.taskName}`)
    },
    
    /**
     * 处理发放任务事件
     */
    handleIssueTask(task) {
      this.logDebug('发放任务事件: ' + JSON.stringify(task))
      this.lastOperation = `发放任务: ${task.taskName}`
      this.$message.success(`发放任务: ${task.taskName}`)
    },
    
    /**
     * 处理回收任务事件
     */
    handleRecoverTask(task) {
      this.logDebug('回收任务事件: ' + JSON.stringify(task))
      this.lastOperation = `回收任务: ${task.taskName}`
      this.$message.info(`回收任务: ${task.taskName}`)
    },
    
    /**
     * 处理报工事件
     */
    handleReportWork(task) {
      this.logDebug('报工事件: ' + JSON.stringify(task))
      this.lastOperation = `报工: ${task.taskName}`
      this.$message.success(`报工: ${task.taskName}`)
    },

    /**
     * 处理状态消息事件（测试环境用）
     */
    handleStatusMessage(messageData) {
      this.logDebug('收到状态消息: ' + JSON.stringify(messageData))
      this.lastOperation = `状态消息: ${messageData.text}`

      // 在测试环境中，将状态消息转换为普通的Element UI消息显示
      const messageType = messageData.type === 'error' ? 'error' :
                         messageData.type === 'success' ? 'success' :
                         messageData.type === 'warning' ? 'warning' : 'info'

      this.$message({
        message: messageData.text,
        type: messageType,
        duration: messageData.autoRemove ? 5000 : 0
      })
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
  margin-bottom: 10px;
}

.test-status .el-card {
  margin-bottom: 20px;
}

.debug-info {
  max-height: 300px;
  overflow-y: auto;
}

.debug-info pre {
  margin: 0;
  white-space: pre-wrap;
  word-wrap: break-word;
  font-size: 12px;
  line-height: 1.4;
}

/* 人员任务一体化组件测试布局 */
.component-test-layout {
  display: flex;
  gap: 20px;
  min-height: 600px;
}

.left-panel {
  flex: 1.2;
  min-width: 60%;
}

.right-panel {
  flex: 0.8;
  min-width: 40%;
}

.personnel-task-test {
  border: 2px solid #67C23A;
  border-radius: 4px;
}

.personnel-task-test .el-card {
  border: none;
}

/* 响应式布局 */
@media (max-width: 1400px) {
  .component-test-layout {
    flex-direction: column;
    min-height: auto;
  }
  
  .left-panel,
  .right-panel {
    flex: none;
    min-width: auto;
  }
}
</style>