<template>
  <div class="conflict-test-container">
    <h2>派工时间冲突检测测试</h2>
    
    <!-- 测试表单 -->
    <el-card class="test-form-card">
      <div slot="header">
        <span>测试参数配置</span>
      </div>
      
      <el-form ref="testForm" :model="testForm" label-width="120px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="人员ID">
              <el-input-number 
                v-model="testForm.personnelId" 
                :min="1"
                placeholder="输入人员ID"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="任务ID">
              <el-input-number 
                v-model="testForm.taskId" 
                :min="1"
                placeholder="输入任务ID"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="设备ID">
              <el-input 
                v-model="testForm.machineryId" 
                placeholder="输入设备ID（可选）"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="排除派工ID">
              <el-input-number 
                v-model="testForm.excludeDispatchId" 
                :min="1"
                placeholder="编辑模式时的派工ID"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item 
              label="开始时间"
              :class="{ 'has-conflict': conflictStatus === 'conflict' }"
            >
              <el-date-picker
                v-model="testForm.planStartTime"
                type="datetime"
                placeholder="选择开始时间"
                value-format="yyyy-MM-dd HH:mm:ss"
                style="width: 100%"
                :class="timeInputClass"
                @change="onTimeChange"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item 
              label="结束时间"
              :class="{ 'has-conflict': conflictStatus === 'conflict' }"
            >
              <el-date-picker
                v-model="testForm.planEndTime"
                type="datetime"
                placeholder="选择结束时间"
                value-format="yyyy-MM-dd HH:mm:ss"
                style="width: 100%"
                :class="timeInputClass"
                @change="onTimeChange"
              />
            </el-form-item>
          </el-col>
        </el-row>
        
        <!-- 快速测试按钮 -->
        <el-row>
          <el-col :span="24">
            <div class="quick-test-buttons">
              <el-button 
                type="primary" 
                @click="testConflict"
                :loading="testing"
                icon="el-icon-search"
              >
                检测冲突
              </el-button>
              <el-button 
                @click="loadTestCase1"
                icon="el-icon-document"
              >
                加载测试用例1
              </el-button>
              <el-button 
                @click="loadTestCase2"
                icon="el-icon-document"
              >
                加载测试用例2
              </el-button>
              <el-button 
                @click="resetForm"
                icon="el-icon-refresh"
              >
                重置
              </el-button>
            </div>
          </el-col>
        </el-row>
      </el-form>
    </el-card>
    
    <!-- 检测结果 -->
    <el-card class="result-card" v-if="resultVisible">
      <div slot="header">
        <span>检测结果</span>
      </div>
      
      <div class="conflict-detection-result">
        <!-- 无冲突 -->
        <el-alert
          v-if="!hasConflict"
          title="无时间冲突"
          type="success"
          :description="`选定的时间段可以安排派工（${testForm.planStartTime} ~ ${testForm.planEndTime}）`"
          show-icon
          :closable="false"
        />
        
        <!-- 有冲突 -->
        <div v-else>
          <el-alert
            :title="`检测到 ${conflictData.conflictCount || 0} 个时间冲突`"
            type="warning"
            show-icon
            :closable="false"
          />
          
          <div class="conflict-list" v-if="conflictData.conflicts">
            <h4>冲突详情：</h4>
            <el-table 
              :data="conflictData.conflicts" 
              style="width: 100%"
              max-height="400"
            >
              <el-table-column prop="dispatchCode" label="派工单号" width="150" />
              <el-table-column prop="personnelName" label="人员" width="100" />
              <el-table-column prop="taskName" label="任务" width="150" />
              <el-table-column prop="machineryName" label="设备" width="120">
                <template slot-scope="scope">
                  {{ scope.row.machineryName || '手工作业' }}
                </template>
              </el-table-column>
              <el-table-column label="派工时间" width="200">
                <template slot-scope="scope">
                  <div>
                    <div>开始：{{ parseTime(scope.row.planStartTime, '{y}-{m}-{d} {h}:{i}') }}</div>
                    <div>结束：{{ parseTime(scope.row.planEndTime, '{y}-{m}-{d} {h}:{i}') }}</div>
                  </div>
                </template>
              </el-table-column>
              <el-table-column label="冲突类型" width="100">
                <template slot-scope="scope">
                  <el-tag :type="getConflictTagType(scope.row)" size="small">
                    {{ getConflictTypeText(scope.row) }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column label="重叠时长" width="100">
                <template slot-scope="scope">
                  <span v-if="scope.row.overlapDetails">
                    {{ scope.row.overlapDetails.overlapDuration }} 分钟
                  </span>
                  <span v-else>-</span>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </div>
      </div>
      
      <!-- API响应原始数据 -->
      <el-collapse class="raw-data-collapse">
        <el-collapse-item title="查看原始响应数据" name="raw">
          <pre>{{ JSON.stringify(conflictData, null, 2) }}</pre>
        </el-collapse-item>
      </el-collapse>
    </el-card>
    
    <!-- 测试日志 -->
    <el-card class="log-card" v-if="logs.length > 0">
      <div slot="header">
        <span>测试日志</span>
        <el-button 
          type="text" 
          @click="clearLogs" 
          style="float: right"
          icon="el-icon-delete"
        >
          清空
        </el-button>
      </div>
      
      <div class="log-list">
        <div 
          v-for="(log, index) in logs" 
          :key="index"
          :class="['log-item', `log-${log.type}`]"
        >
          <span class="log-time">{{ log.time }}</span>
          <span class="log-message">{{ log.message }}</span>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script>
import conflictDetectionService from '@/services/conflictDetectionService'
import { checkTimeConflict } from '@/api/mes/dispatch/conflictCheck'

export default {
  name: 'ConflictDetectionTest',
  
  data() {
    return {
      testForm: {
        personnelId: 100,
        taskId: 211,
        machineryId: '',
        planStartTime: '',
        planEndTime: '',
        excludeDispatchId: null
      },
      
      conflictStatus: 'idle',
      conflictData: {},
      hasConflict: false,
      resultVisible: false,
      testing: false,
      
      logs: []
    }
  },
  
  computed: {
    timeInputClass() {
      if (this.conflictStatus === 'checking') return 'time-checking'
      if (this.conflictStatus === 'conflict') return 'time-conflict'
      if (this.conflictStatus === 'success') return 'time-available'
      return ''
    }
  },
  
  methods: {
    // 测试冲突检测
    async testConflict() {
      this.addLog('info', '开始冲突检测测试...')
      
      // 参数验证
      if (!this.testForm.personnelId || !this.testForm.taskId) {
        this.$message.warning('请填写人员ID和任务ID')
        this.addLog('error', '参数验证失败：缺少必填参数')
        return
      }
      
      if (!this.testForm.planStartTime || !this.testForm.planEndTime) {
        this.$message.warning('请选择开始和结束时间')
        this.addLog('error', '参数验证失败：缺少时间参数')
        return
      }
      
      this.testing = true
      this.conflictStatus = 'checking'
      
      try {
        this.addLog('info', `请求参数：${JSON.stringify(this.testForm)}`)
        
        // 使用服务进行检测
        const result = await conflictDetectionService.checkConflict({
          personnelId: this.testForm.personnelId,
          taskId: this.testForm.taskId,
          machineryId: this.testForm.machineryId || '',
          planStartTime: this.testForm.planStartTime,
          planEndTime: this.testForm.planEndTime,
          excludeDispatchId: this.testForm.excludeDispatchId
        }, true) // immediate = true
        
        this.conflictData = result
        this.hasConflict = result.hasConflict
        this.resultVisible = true
        
        if (result.hasConflict) {
          this.conflictStatus = 'conflict'
          this.addLog('warning', `检测到${result.conflictCount}个时间冲突`)
        } else {
          this.conflictStatus = 'success'
          this.addLog('success', '无时间冲突，时间段可用')
        }
        
        this.addLog('success', '冲突检测完成')
      } catch (error) {
        this.conflictStatus = 'error'
        this.addLog('error', `检测失败：${error.message}`)
        this.$message.error('冲突检测失败')
        console.error('冲突检测错误:', error)
      } finally {
        this.testing = false
      }
    },
    
    // 时间变化处理
    onTimeChange() {
      if (this.testForm.planStartTime && this.testForm.planEndTime) {
        this.addLog('info', '时间已更改，可以进行冲突检测')
      }
    },
    
    // 加载测试用例1 - 有冲突的情况
    loadTestCase1() {
      this.testForm = {
        personnelId: 100,
        taskId: 211,
        machineryId: '',
        planStartTime: '2025-09-05 09:00:00',
        planEndTime: '2025-09-05 11:00:00',
        excludeDispatchId: null
      }
      this.addLog('info', '已加载测试用例1：预期有冲突')
      this.$message.success('已加载测试用例1')
    },
    
    // 加载测试用例2 - 无冲突的情况
    loadTestCase2() {
      this.testForm = {
        personnelId: 100,
        taskId: 211,
        machineryId: '',
        planStartTime: '2025-09-06 14:00:00',
        planEndTime: '2025-09-06 16:00:00',
        excludeDispatchId: null
      }
      this.addLog('info', '已加载测试用例2：预期无冲突')
      this.$message.success('已加载测试用例2')
    },
    
    // 重置表单
    resetForm() {
      this.testForm = {
        personnelId: 100,
        taskId: 211,
        machineryId: '',
        planStartTime: '',
        planEndTime: '',
        excludeDispatchId: null
      }
      this.conflictStatus = 'idle'
      this.conflictData = {}
      this.hasConflict = false
      this.resultVisible = false
      this.addLog('info', '表单已重置')
    },
    
    // 添加日志
    addLog(type, message) {
      this.logs.unshift({
        time: new Date().toLocaleTimeString(),
        type,
        message
      })
      
      // 限制日志数量
      if (this.logs.length > 50) {
        this.logs.pop()
      }
    },
    
    // 清空日志
    clearLogs() {
      this.logs = []
    },
    
    // 获取冲突类型文本
    getConflictTypeText(conflict) {
      if (conflict.conflictType === 'FULL') {
        return '完全冲突'
      } else if (conflict.conflictType === 'PERSONNEL_TASK') {
        return '人员任务'
      } else if (conflict.conflictType === 'PERSONNEL_EQUIPMENT') {
        return '人员设备'
      }
      return '时间冲突'
    },
    
    // 获取冲突标签类型
    getConflictTagType(conflict) {
      if (conflict.overlapDetails) {
        const duration = conflict.overlapDetails.overlapDuration
        if (duration >= 120) return 'danger'
        if (duration >= 30) return 'warning'
      }
      return 'info'
    }
  },
  
  mounted() {
    this.addLog('info', '冲突检测测试页面已加载')
    
    // 显示缓存统计
    const stats = conflictDetectionService.getCacheStats()
    this.addLog('info', `缓存状态：${stats.size}个缓存项，超时时间${stats.timeout}ms`)
  }
}
</script>

<style lang="scss" scoped>
.conflict-test-container {
  padding: 20px;
  
  h2 {
    margin-bottom: 20px;
    color: #303133;
  }
  
  .test-form-card,
  .result-card,
  .log-card {
    margin-bottom: 20px;
  }
  
  .quick-test-buttons {
    text-align: center;
    padding-top: 10px;
    border-top: 1px solid #e4e7ed;
    margin-top: 10px;
  }
  
  .conflict-detection-result {
    margin-bottom: 20px;
    
    .conflict-list {
      margin-top: 20px;
      
      h4 {
        margin-bottom: 10px;
        color: #303133;
      }
    }
  }
  
  .raw-data-collapse {
    margin-top: 20px;
    
    pre {
      background-color: #f5f7fa;
      padding: 10px;
      border-radius: 4px;
      overflow-x: auto;
      font-size: 12px;
    }
  }
  
  .log-list {
    max-height: 300px;
    overflow-y: auto;
    
    .log-item {
      padding: 5px 10px;
      margin-bottom: 5px;
      border-radius: 4px;
      font-size: 13px;
      
      &.log-info {
        background-color: #f0f9ff;
        color: #409eff;
      }
      
      &.log-success {
        background-color: #f0f9ff;
        color: #67c23a;
      }
      
      &.log-warning {
        background-color: #fdf6ec;
        color: #e6a23c;
      }
      
      &.log-error {
        background-color: #fef0f0;
        color: #f56c6c;
      }
      
      .log-time {
        font-weight: bold;
        margin-right: 10px;
      }
    }
  }
}

// 时间输入框样式
::v-deep .el-date-editor {
  &.time-checking {
    .el-input__inner {
      border-color: #909399 !important;
    }
  }
  
  &.time-conflict {
    .el-input__inner {
      border-color: #f56c6c !important;
      background-color: #fef0f0;
    }
  }
  
  &.time-available {
    .el-input__inner {
      border-color: #67c23a !important;
      background-color: #f0f9ff;
    }
  }
}

.el-form-item.has-conflict {
  ::v-deep .el-form-item__label {
    color: #f56c6c;
  }
}
</style>