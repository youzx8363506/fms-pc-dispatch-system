<template>
  <div class="dispatch-test-page">
    <el-card class="test-header-card">
      <div slot="header">
        <span>派工确认功能测试页面</span>
        <el-button type="primary" size="small" @click="clearLogs" style="float: right;">清空日志</el-button>
      </div>
      <div class="test-info">
        <p><strong>测试访问地址:</strong> http://localhost:3000/test/dialog-test</p>
        <p><strong>功能说明:</strong> 用于测试派工确认按钮的增强数据验证、JSON格式组织、后端数据处理逻辑验证</p>
        <p><strong>当前时间:</strong> {{ currentTime }}</p>
        <p><strong>版本信息:</strong> v1.2 增强版 - 支持composable函数和多层验证</p>
      </div>
    </el-card>

    <el-row :gutter="20">
      <!-- 左侧：模拟派工对话框 -->
      <el-col :span="12">
        <el-card class="test-dialog-card">
          <div slot="header">
            <span>模拟派工对话框</span>
          </div>
          
          <!-- 任务信息 -->
          <div class="task-info-section">
            <h4>任务信息</h4>
            <el-form :model="mockTaskData" label-width="100px" size="small">
              <el-form-item label="任务ID:">
                <el-input-number v-model="mockTaskData.taskId" controls-position="right" style="width: 100%;" />
              </el-form-item>
              <el-form-item label="任务名称:">
                <el-input v-model="mockTaskData.taskName" />
              </el-form-item>
              <el-form-item label="工单编码:">
                <el-input v-model="mockTaskData.workorderCode" />
              </el-form-item>
              <el-form-item label="产品名称:">
                <el-input v-model="mockTaskData.productName" />
              </el-form-item>
            </el-form>
          </div>

          <!-- 派工参数 -->
          <div class="dispatch-params-section">
            <h4>派工参数</h4>
            <el-form :model="dispatchForm" :rules="validationRules" ref="dispatchForm" label-width="120px" size="small">
              <el-form-item label="执行人员:" prop="selectedPersonnel">
                <el-select v-model="dispatchForm.selectedPersonnel" multiple placeholder="请选择执行人员" style="width: 100%;">
                  <el-option
                    v-for="person in mockPersonnelList"
                    :key="person.personnelId"
                    :label="person.personnelName"
                    :value="person.personnelId"
                  />
                </el-select>
              </el-form-item>
              
              <el-form-item label="派工方式:" prop="dispatchMode">
                <el-radio-group v-model="dispatchForm.dispatchMode">
                  <el-radio label="SINGLE">单人执行</el-radio>
                  <el-radio label="PARALLEL">并行执行</el-radio>
                  <el-radio label="SEQUENCE">顺序执行</el-radio>
                </el-radio-group>
              </el-form-item>

              <el-form-item label="执行时间:" prop="executeTimeRange">
                <el-date-picker
                  v-model="dispatchForm.executeTimeRange"
                  type="datetimerange"
                  range-separator="至"
                  start-placeholder="开始时间"
                  end-placeholder="结束时间"
                  format="yyyy-MM-dd HH:mm"
                  value-format="yyyy-MM-dd HH:mm:ss"
                  style="width: 100%;"
                />
              </el-form-item>

              <el-form-item label="派工数量:" prop="dispatchQuantity">
                <el-input-number 
                  v-model="dispatchForm.dispatchQuantity" 
                  :min="1" 
                  :max="mockTaskData.quantity"
                  controls-position="right" 
                  style="width: 100%;" 
                  placeholder="请输入派工数量"
                />
                <div style="color: #909399; font-size: 12px; margin-top: 5px;">
                  可派工数量：{{ mockTaskData.quantity - getTotalDispatchedQuantity() }} 
                  （剩余/总量：{{ getTotalDispatchedQuantity() }}/{{ mockTaskData.quantity }}）
                </div>
              </el-form-item>

              <el-form-item label="优先级调整:" prop="priorityAdjust">
                <el-select v-model="dispatchForm.priorityAdjust" style="width: 100%;">
                  <el-option label="保持原优先级" :value="0" />
                  <el-option label="提升为紧急" :value="1" />
                  <el-option label="提升为高优先级" :value="2" />
                  <el-option label="降低为低优先级" :value="-1" />
                </el-select>
              </el-form-item>

              <el-form-item label="派工备注:">
                <el-input
                  v-model="dispatchForm.dispatchRemark"
                  type="textarea"
                  :rows="2"
                  placeholder="请输入派工说明或特殊要求"
                />
              </el-form-item>

              <el-form-item label="自动发放:">
                <el-switch
                  v-model="dispatchForm.autoIssue"
                  active-text="自动发放"
                  inactive-text="手动发放"
                />
              </el-form-item>
            </el-form>
          </div>

          <!-- 测试按钮组 -->
          <div class="test-actions">
            <el-button-group>
              <el-button type="primary" @click="testDataValidation" icon="el-icon-check">
                测试数据验证
              </el-button>
              <el-button type="success" @click="testJsonGeneration" icon="el-icon-document">
                测试JSON生成
              </el-button>
              <el-button type="warning" @click="testDispatchSubmit" icon="el-icon-upload2">
                模拟派工提交
              </el-button>
              <el-button type="danger" @click="simulateError" icon="el-icon-close">
                模拟错误情况
              </el-button>
            </el-button-group>
            
            <!-- 增强功能测试按钮 -->
            <div class="enhanced-test-actions" style="margin-top: 15px;">
              <h5 style="color: #409EFF; margin-bottom: 10px;">🚀 增强功能测试</h5>
              <el-button-group>
                <el-button type="info" @click="testEnhancedValidation" icon="el-icon-s-check" size="small">
                  增强验证测试
                </el-button>
                <el-button type="primary" @click="testEnhancedDataBuilding" icon="el-icon-magic-stick" size="small">
                  数据构建测试
                </el-button>
                <el-button type="success" @click="testEnhancedDispatchFlow" icon="el-icon-connection" size="small">
                  综合流程测试
                </el-button>
              </el-button-group>
            </div>
            
            <!-- 确认派工按钮 -->
            <div class="confirm-dispatch-actions" style="margin-top: 20px;">
              <el-button 
                type="primary" 
                size="medium" 
                @click="confirmDispatch" 
                icon="el-icon-check"
                :disabled="!canConfirmDispatch"
                style="width: 200px;"
              >
                确认派工
              </el-button>
              <div v-if="!canConfirmDispatch" style="color: #F56C6C; font-size: 12px; margin-top: 5px;">
                {{ getDispatchDisabledReason() }}
              </div>
            </div>
          </div>
        </el-card>
      </el-col>

      <!-- 右侧：日志输出 -->
      <el-col :span="12">
        <el-card class="test-logs-card">
          <div slot="header">
            <span>实时日志输出</span>
            <el-button type="text" size="small" @click="exportLogs" style="float: right;">导出日志</el-button>
          </div>
          
          <div class="logs-container" ref="logsContainer">
            <div
              v-for="(log, index) in logs"
              :key="index"
              :class="['log-item', log.type]"
            >
              <div class="log-time">{{ log.timestamp }}</div>
              <div class="log-type">[{{ log.type.toUpperCase() }}]</div>
              <div class="log-content">{{ log.message }}</div>
              <div v-if="log.data" class="log-data">
                <pre>{{ formatJson(log.data) }}</pre>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 数据分析面板 -->
    <el-card class="analysis-panel" style="margin-top: 20px;">
      <div slot="header">
        <span>数据流分析</span>
      </div>
      <el-tabs v-model="activeAnalysisTab">
        <el-tab-pane label="提交前数据检查" name="validation">
          <div class="analysis-content">
            <h4>数据验证规则:</h4>
            <el-table :data="validationResults" size="mini" border>
              <el-table-column prop="field" label="字段名" width="120" />
              <el-table-column prop="rule" label="验证规则" min-width="200" />
              <el-table-column prop="status" label="状态" width="100">
                <template slot-scope="scope">
                  <el-tag 
                    :type="scope.row.status === 'PASS' ? 'success' : scope.row.status === 'WARNING' ? 'warning' : 'danger'" 
                    size="mini"
                  >
                    {{ scope.row.status }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="message" label="验证信息" min-width="200" />
            </el-table>
          </div>
        </el-tab-pane>

        <el-tab-pane label="JSON格式预览" name="json">
          <div class="analysis-content">
            <h4>生成的JSON格式:</h4>
            <el-input
              type="textarea"
              :rows="15"
              :value="formattedJson"
              readonly
              class="json-preview"
            />
          </div>
        </el-tab-pane>

        <el-tab-pane label="后端响应数据" name="response">
          <div class="analysis-content">
            <h4>模拟后端响应:</h4>
            <el-input
              type="textarea"
              :rows="10"
              :value="mockBackendResponse"
              readonly
              class="response-preview"
            />
          </div>
        </el-tab-pane>

        <el-tab-pane label="数据对比分析" name="comparison">
          <div class="analysis-content">
            <h4>前后端数据一致性检查:</h4>
            <el-table :data="dataComparisonResults" size="mini" border>
              <el-table-column prop="field" label="字段" width="150" />
              <el-table-column prop="frontend" label="前端数据" min-width="200" show-overflow-tooltip />
              <el-table-column prop="backend" label="后端数据" min-width="200" show-overflow-tooltip />
              <el-table-column prop="match" label="匹配状态" width="100">
                <template slot-scope="scope">
                  <el-tag :type="scope.row.match ? 'success' : 'warning'" size="mini">
                    {{ scope.row.match ? '一致' : '差异' }}
                  </el-tag>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<script>
import { parseTime } from '@/utils'
import { useDispatchValidation } from '@/composables/useDispatchValidation'
import { useDispatchSubmission } from '@/composables/dispatch/useDispatchSubmission'

export default {
  name: 'DispatchDialogTest',
  data() {
    return {
      currentTime: '',
      activeAnalysisTab: 'validation',
      logs: [],
      
      // 增强功能composable函数实例
      dispatchValidation: null,
      dispatchSubmission: null,
      
      // 模拟任务数据
      mockTaskData: {
        taskId: 211,
        taskCode: 'TASK-20250830001',
        taskName: '螺丝刀【1】PCS',
        workorderCode: 'MO202508090003',
        productName: '螺丝刀',
        productCode: 'P001',
        processName: '组装',
        workstationName: '1#组装工作站',
        quantity: 100,
        unitOfMeasure: 'PCS',
        expectStartTime: '2025-08-30 08:00:00',
        expectEndTime: '2025-08-30 17:00:00',
        priorityLevel: 3
      },
      
      // 模拟人员列表
      mockPersonnelList: [
        { personnelId: 105, personnelName: 'xhran', teamName: '生产组1', skillLevel: 4 },
        { personnelId: 106, personnelName: '张三', teamName: '生产组1', skillLevel: 3 },
        { personnelId: 107, personnelName: '李四', teamName: '生产组2', skillLevel: 5 },
        { personnelId: 108, personnelName: '王五', teamName: '生产组2', skillLevel: 4 }
      ],
      
      // 派工表单
      dispatchForm: {
        selectedPersonnel: [],
        dispatchMode: 'SINGLE',
        executeTimeRange: [],
        dispatchQuantity: 1,
        priorityAdjust: 0,
        dispatchRemark: '',
        autoIssue: true
      },
      
      // 验证规则
      validationRules: {
        selectedPersonnel: [
          { type: 'array', required: true, min: 1, message: '请至少选择一个执行人员', trigger: 'change' }
        ],
        dispatchMode: [
          { required: true, message: '请选择派工方式', trigger: 'change' }
        ],
        executeTimeRange: [
          { type: 'array', required: true, len: 2, message: '请选择执行时间', trigger: 'change' }
        ],
        dispatchQuantity: [
          { type: 'number', required: true, min: 1, message: '派工数量必须大于0', trigger: 'change' }
        ]
      },
      
      validationResults: [],
      formattedJson: '',
      mockBackendResponse: '',
      dataComparisonResults: []
    }
  },
  
  computed: {
    // 是否可以确认派工
    canConfirmDispatch() {
      return this.dispatchForm.selectedPersonnel.length > 0 &&
             this.dispatchForm.dispatchQuantity > 0 &&
             this.dispatchForm.executeTimeRange.length === 2 &&
             this.dispatchForm.dispatchQuantity <= (this.mockTaskData.quantity - this.getTotalDispatchedQuantity())
    }
  },
  
  mounted() {
    this.updateTime()
    this.startTimeUpdate()
    
    // 初始化composable函数
    this.dispatchValidation = useDispatchValidation()
    this.dispatchSubmission = useDispatchSubmission()
    
    this.addLog('info', '测试页面加载完成', {
      url: window.location.href,
      timestamp: new Date().toISOString()
    })
    
    // 初始化默认数据
    this.initializeDefaultData()
  },
  
  methods: {
    updateTime() {
      this.currentTime = parseTime(new Date(), '{y}-{m}-{d} {h}:{i}:{s}')
    },
    
    startTimeUpdate() {
      setInterval(this.updateTime, 1000)
    },
    
    initializeDefaultData() {
      // 初始化执行时间范围为当前时间到8小时后
      const now = new Date()
      const later = new Date(now.getTime() + 8 * 60 * 60 * 1000)
      
      this.dispatchForm.executeTimeRange = [
        parseTime(now, '{y}-{m}-{d} {h}:{i}:{s}'),
        parseTime(later, '{y}-{m}-{d} {h}:{i}:{s}')
      ]
      
      this.addLog('info', '初始化默认数据完成')
    },
    
    // 日志相关方法
    addLog(type, message, data = null) {
      const log = {
        timestamp: parseTime(new Date(), '{h}:{i}:{s}.{S}'),
        type: type,
        message: message,
        data: data
      }
      
      this.logs.unshift(log)
      
      // 限制日志数量
      if (this.logs.length > 100) {
        this.logs = this.logs.slice(0, 100)
      }
      
      // 自动滚动到顶部
      this.$nextTick(() => {
        if (this.$refs.logsContainer) {
          this.$refs.logsContainer.scrollTop = 0
        }
      })
    },
    
    clearLogs() {
      this.logs = []
      this.addLog('info', '日志已清空')
    },
    
    exportLogs() {
      const logsText = this.logs.map(log => {
        let text = `${log.timestamp} [${log.type.toUpperCase()}] ${log.message}`
        if (log.data) {
          text += '\n' + JSON.stringify(log.data, null, 2)
        }
        return text
      }).join('\n\n')
      
      const blob = new Blob([logsText], { type: 'text/plain;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `dispatch-test-logs-${Date.now()}.txt`
      a.click()
      URL.revokeObjectURL(url)
      
      this.addLog('info', '日志导出完成')
    },
    
    formatJson(obj) {
      try {
        return JSON.stringify(obj, null, 2)
      } catch (e) {
        return String(obj)
      }
    },

    // 获取已派工数量（此处为演示，实际项目应从后端获取）
    getTotalDispatchedQuantity() {
      // 演示：假设已派工数量为0，实际应从后端获取已派工的数量
      return 0
    },

    // 获取派工不可用的原因
    getDispatchDisabledReason() {
      if (this.dispatchForm.selectedPersonnel.length === 0) {
        return '请选择执行人员'
      }
      if (this.dispatchForm.dispatchQuantity <= 0) {
        return '派工数量必须大于0'
      }
      if (this.dispatchForm.executeTimeRange.length !== 2) {
        return '请选择执行时间范围'
      }
      if (this.dispatchForm.dispatchQuantity > (this.mockTaskData.quantity - this.getTotalDispatchedQuantity())) {
        return `派工数量超过可用数量（可用：${this.mockTaskData.quantity - this.getTotalDispatchedQuantity()}）`
      }
      return ''
    },

    // 确认派工
    async confirmDispatch() {
      this.addLog('info', '开始确认派工流程')
      
      try {
        // 表单验证
        await this.$refs.dispatchForm.validate()
        
        // 执行综合流程测试（包含验证、构建、提交）
        const success = await this.testEnhancedDispatchFlow()
        
        if (success) {
          this.$message.success('派工确认成功！')
          this.addLog('success', '派工确认流程完成', {
            dispatchQuantity: this.dispatchForm.dispatchQuantity,
            personnelCount: this.dispatchForm.selectedPersonnel.length,
            dispatchMode: this.dispatchForm.dispatchMode
          })
        } else {
          this.$message.error('派工确认失败，请检查日志信息')
          this.addLog('error', '派工确认流程失败')
        }
        
      } catch (error) {
        this.$message.error('表单验证失败：' + error.message)
        this.addLog('error', '派工确认失败', { error: error.message })
      }
    },
    
    // 测试功能方法
    async testDataValidation() {
      this.addLog('info', '开始数据验证测试')
      
      try {
        // 清空之前的验证结果
        this.validationResults = []
        
        // 验证必填字段
        const validations = [
          {
            field: 'selectedPersonnel',
            rule: '至少选择一个执行人员',
            status: this.dispatchForm.selectedPersonnel.length > 0 ? 'PASS' : 'FAIL',
            message: this.dispatchForm.selectedPersonnel.length > 0 ? '验证通过' : '请选择执行人员'
          },
          {
            field: 'dispatchMode',
            rule: '必须选择派工方式',
            status: this.dispatchForm.dispatchMode ? 'PASS' : 'FAIL',
            message: this.dispatchForm.dispatchMode ? '验证通过' : '请选择派工方式'
          },
          {
            field: 'executeTimeRange',
            rule: '必须设置执行时间范围',
            status: this.dispatchForm.executeTimeRange && this.dispatchForm.executeTimeRange.length === 2 ? 'PASS' : 'FAIL',
            message: this.dispatchForm.executeTimeRange && this.dispatchForm.executeTimeRange.length === 2 ? '验证通过' : '请设置执行时间'
          }
        ]
        
        // 业务逻辑验证（已移除单人模式人员数量限制）
        // 注：单人执行模式现在允许选择多个人员，系统将按顺序或其他逻辑处理
        
        // 时间逻辑验证
        if (this.dispatchForm.executeTimeRange.length === 2) {
          const startTime = new Date(this.dispatchForm.executeTimeRange[0])
          const endTime = new Date(this.dispatchForm.executeTimeRange[1])
          const now = new Date()
          
          // 开始时间检查改为提示信息，不阻塞提交
          validations.push({
            field: 'timeLogic',
            rule: '开始时间不能早于当前时间（提示）',
            status: startTime >= now ? 'PASS' : 'WARNING',
            message: startTime >= now ? '时间验证通过' : '提示：开始时间早于当前时间，请确认是否正确'
          })
          
          validations.push({
            field: 'timeRange',
            rule: '结束时间必须晚于开始时间',
            status: endTime > startTime ? 'PASS' : 'FAIL',
            message: endTime > startTime ? '时间范围验证通过' : '结束时间必须晚于开始时间'
          })
        }
        
        this.validationResults = validations
        
        const failedCount = validations.filter(v => v.status === 'FAIL').length
        const warningCount = validations.filter(v => v.status === 'WARNING').length
        const passedCount = validations.filter(v => v.status === 'PASS').length
        
        if (failedCount === 0) {
          if (warningCount > 0) {
            this.addLog('warning', `数据验证完成：${warningCount}个警告`, {
              totalChecks: validations.length,
              passedCount: passedCount,
              warningCount: warningCount,
              result: 'PASS_WITH_WARNINGS',
              warnings: validations.filter(v => v.status === 'WARNING')
            })
          } else {
            this.addLog('success', '数据验证通过', {
              totalChecks: validations.length,
              passedCount: passedCount,
              result: 'PASS'
            })
          }
        } else {
          this.addLog('error', `数据验证失败：${failedCount}个错误${warningCount > 0 ? `, ${warningCount}个警告` : ''}`, {
            totalChecks: validations.length,
            failedCount: failedCount,
            warningCount: warningCount,
            passedCount: passedCount,
            errors: validations.filter(v => v.status === 'FAIL'),
            warnings: validations.filter(v => v.status === 'WARNING')
          })
        }
        
        // 切换到验证结果页签
        this.activeAnalysisTab = 'validation'
        
      } catch (error) {
        this.addLog('error', '数据验证测试异常', { error: error.message })
      }
    },
    
    async testJsonGeneration() {
      this.addLog('info', '开始JSON生成测试')
      
      try {
        // 构建派工数据
        const dispatchData = this.buildDispatchData()
        
        this.formattedJson = this.formatJson(dispatchData)
        
        this.addLog('success', 'JSON生成成功', {
          dataSize: JSON.stringify(dispatchData).length,
          personnelCount: dispatchData.personnelList.length
        })
        
        // 切换到JSON预览页签
        this.activeAnalysisTab = 'json'
        
      } catch (error) {
        this.addLog('error', 'JSON生成失败', { error: error.message })
      }
    },
    
    async testDispatchSubmit() {
      this.addLog('info', '开始派工提交测试')
      
      try {
        // 先进行数据验证
        await this.testDataValidation()
        
        // 只检查FAIL状态，WARNING状态允许提交
        const hasErrors = this.validationResults.some(v => v.status === 'FAIL')
        const hasWarnings = this.validationResults.some(v => v.status === 'WARNING')
        
        if (hasErrors) {
          this.addLog('error', '数据验证失败，无法提交')
          return
        }
        
        if (hasWarnings) {
          this.addLog('warning', '存在警告信息，但允许提交', {
            warnings: this.validationResults.filter(v => v.status === 'WARNING')
          })
        }
        
        // 构建提交数据
        const dispatchData = this.buildDispatchData()
        
        this.addLog('info', '构建提交数据完成', dispatchData)
        
        // 模拟API请求
        this.addLog('info', '发送API请求', {
          url: '/mes/dispatch',
          method: 'POST',
          data: dispatchData
        })
        
        // 模拟网络延迟
        await new Promise(resolve => setTimeout(resolve, 1000))
        
        // 模拟后端响应
        const mockResponse = {
          code: 200,
          msg: '派工成功',
          data: {
            dispatchId: 1001,
            dispatchCode: 'DS' + Date.now(),
            workTickets: dispatchData.personnelList.map((person, index) => ({
              ticketId: 2001 + index,
              ticketCode: 'WT' + Date.now() + (index + 1).toString().padStart(3, '0'),
              personnelId: person.personnelId,
              personnelName: person.personnelName,
              status: 'ISSUED'
            }))
          }
        }
        
        this.mockBackendResponse = this.formatJson(mockResponse)
        
        this.addLog('success', '派工提交成功', mockResponse)
        
        // 数据对比分析
        this.performDataComparison(dispatchData, mockResponse.data)
        
        // 切换到响应数据页签
        this.activeAnalysisTab = 'response'
        
      } catch (error) {
        this.addLog('error', '派工提交失败', { error: error.message })
      }
    },
    
    simulateError() {
      this.addLog('info', '开始错误场景模拟')
      
      const errorScenarios = [
        {
          type: 'validation',
          message: '人员不可用',
          details: '所选人员当前正在执行其他任务，无法分配新任务'
        },
        {
          type: 'business',
          message: '时间冲突',
          details: '所选时间段与现有派工存在冲突'
        },
        {
          type: 'system',
          message: '系统异常',
          details: 'java.sql.SQLException: Connection timeout'
        },
        {
          type: 'permission',
          message: '权限不足',
          details: '当前用户没有派工权限'
        }
      ]
      
      const randomError = errorScenarios[Math.floor(Math.random() * errorScenarios.length)]
      
      const errorResponse = {
        code: 500,
        msg: randomError.message,
        data: null,
        error: randomError.details
      }
      
      this.mockBackendResponse = this.formatJson(errorResponse)
      
      this.addLog('error', `模拟${randomError.type}错误`, errorResponse)
      
      // 切换到响应数据页签
      this.activeAnalysisTab = 'response'
    },
    
    // 测试增强验证功能
    async testEnhancedValidation() {
      this.addLog('info', '开始增强验证功能测试')
      
      try {
        // 使用我们的composable函数进行验证
        const dispatchValidation = this.dispatchValidation
        
        if (!dispatchValidation) {
          this.addLog('error', 'composable函数未加载，无法执行增强验证测试')
          return false
        }
        
        const validationData = {
          selectedPersonnelList: this.mockPersonnelList.filter(p => 
            this.dispatchForm.selectedPersonnel.includes(p.personnelId)
          ),
          dispatchForm: this.dispatchForm,
          taskInfo: this.mockTaskData
        }
        
        this.addLog('info', '构建验证数据', validationData)
        
        // 执行综合验证
        const {
          validateBasicData,
          validateBusinessLogic,
          validateDataConsistency,
          performCompleteValidation
        } = dispatchValidation
        
        // 分步验证测试
        this.addLog('info', '执行基础数据验证...')
        const basicResult = validateBasicData(validationData)
        this.addLog(basicResult.isValid ? 'success' : 'warn', '基础数据验证结果', basicResult)
        
        if (basicResult.isValid) {
          this.addLog('info', '执行业务逻辑验证...')
          const businessResult = validateBusinessLogic(validationData)
          this.addLog(businessResult.isValid ? 'success' : 'warn', '业务逻辑验证结果', businessResult)
          
          if (businessResult.isValid) {
            this.addLog('info', '执行数据一致性验证...')
            const consistencyResult = validateDataConsistency(validationData)
            this.addLog(consistencyResult.isValid ? 'success' : 'warn', '数据一致性验证结果', consistencyResult)
          }
        }
        
        // 综合验证测试
        this.addLog('info', '执行综合验证测试...')
        const completeResult = performCompleteValidation(validationData)
        this.addLog(completeResult.isValid ? 'success' : 'error', '综合验证结果', completeResult)
        
        return completeResult.isValid
        
      } catch (error) {
        this.addLog('error', '增强验证功能测试失败', { error: error.message, stack: error.stack })
        return false
      }
    },
    
    // 测试增强数据构建功能
    async testEnhancedDataBuilding() {
      this.addLog('info', '开始增强数据构建功能测试')
      
      try {
        // 使用我们的composable函数构建数据
        const dispatchSubmission = this.dispatchSubmission
        
        if (!dispatchSubmission) {
          this.addLog('error', 'composable函数未加载，无法执行数据构建测试')
          return null
        }
        
        const formData = {
          taskInfo: this.mockTaskData,
          dispatchForm: this.dispatchForm,
          selectedPersonnelList: this.mockPersonnelList.filter(p => 
            this.dispatchForm.selectedPersonnel.includes(p.personnelId)
          )
        }
        
        const { validateDispatchData, formatSubmissionPreview } = dispatchSubmission
        
        // 验证派工数据
        this.addLog('info', '验证派工数据...')
        const validationResult = validateDispatchData(formData.selectedPersonnelList, formData.taskInfo)
        
        if (!validationResult.isValid) {
          this.addLog('error', '派工数据验证失败', validationResult)
          return null
        }
        
        // 构建标准化数据
        this.addLog('info', '构建标准化派工数据...')
        const standardData = {
          requestId: `REQ-${Date.now()}`,
          dataVersion: '2.0',
          timestamp: new Date().toISOString(),
          taskInfo: formData.taskInfo,
          executionPersonnel: formData.selectedPersonnelList.map(person => ({
            personnelId: person.personnelId,
            personnelName: person.personnelName,
            teamName: person.teamName,
            skillLevel: person.skillLevel,
            allocatedQuantity: this.dispatchForm.dispatchQuantity
          })),
          dispatchConfig: {
            dispatchMode: this.dispatchForm.dispatchMode,
            executeStartTime: this.dispatchForm.executeTimeRange[0],
            executeEndTime: this.dispatchForm.executeTimeRange[1],
            planQuantity: this.dispatchForm.dispatchQuantity
          }
        }
        
        this.addLog('success', '标准化数据构建完成', {
          requestId: standardData.requestId,
          dataSize: JSON.stringify(standardData).length,
          structure: Object.keys(standardData)
        })
        
        // 更新界面显示的JSON
        this.formattedJson = this.formatJson(standardData)
        
        return standardData
        
      } catch (error) {
        this.addLog('error', '增强数据构建功能测试失败', { error: error.message, stack: error.stack })
        return null
      }
    },
    
    // 综合测试方法 - 集成增强功能
    async testEnhancedDispatchFlow() {
      this.addLog('info', '=== 开始增强派工流程综合测试 ===')
      
      try {
        // 第一步：执行增强验证
        const validationPassed = await this.testEnhancedValidation()
        
        if (!validationPassed) {
          this.addLog('error', '增强验证未通过，停止后续流程')
          return false
        }
        
        // 第二步：构建增强数据
        const enhancedData = await this.testEnhancedDataBuilding()
        
        if (!enhancedData) {
          this.addLog('error', '增强数据构建失败，停止后续流程')
          return false
        }
        
        // 第三步：模拟后端处理
        this.addLog('info', '模拟发送增强数据到后端...')
        
        const apiData = {
          url: '/mes/dispatch',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Request-ID': enhancedData.requestId,
            'X-Data-Version': enhancedData.dataVersion
          },
          data: enhancedData
        }
        
        this.addLog('info', 'API请求详情', apiData)
        
        // 模拟网络延迟
        await new Promise(resolve => setTimeout(resolve, 1500))
        
        // 模拟增强的后端响应
        const enhancedResponse = {
          code: 200,
          msg: '人员派工确认成功',
          data: {
            dispatchId: 1001,
            requestId: enhancedData.requestId,
            processTime: new Date().toISOString(),
            dispatchResult: {
              taskId: enhancedData.taskInfo.taskId,
              personnelId: enhancedData.executionPersonnel[0]?.personnelId,
              status: 'ASSIGNED'
            },
            processStats: {
              dataVersion: enhancedData.dataVersion,
              hasEnhancedData: true,
              validationPassed: true,
              businessValidationPassed: true
            },
            workTickets: enhancedData.executionPersonnel.map((person, index) => ({
              ticketId: 2001 + index,
              ticketCode: `WT${Date.now()}${(index + 1).toString().padStart(3, '0')}`,
              personnelId: person.personnelId,
              personnelName: person.personnelName,
              status: 'ISSUED',
              requestId: enhancedData.requestId
            }))
          }
        }
        
        this.mockBackendResponse = this.formatJson(enhancedResponse)
        
        this.addLog('success', '增强派工流程测试完成', enhancedResponse)
        
        // 执行响应数据验证
        this.performEnhancedResponseValidation(enhancedData, enhancedResponse.data)
        
        // 切换到响应数据页签
        this.activeAnalysisTab = 'response'
        
        this.addLog('info', '=== 增强派工流程综合测试结束 ===')
        return true
        
      } catch (error) {
        this.addLog('error', '增强派工流程测试失败', { error: error.message, stack: error.stack })
        return false
      }
    },
    
    // 增强响应验证
    performEnhancedResponseValidation(requestData, responseData) {
      this.addLog('info', '开始增强响应数据验证')
      
      const validations = [
        {
          field: 'requestId匹配',
          expected: requestData.requestId,
          actual: responseData.requestId,
          status: requestData.requestId === responseData.requestId ? 'PASS' : 'FAIL'
        },
        {
          field: '任务ID一致性',
          expected: requestData.taskInfo.taskId,
          actual: responseData.dispatchResult.taskId,
          status: requestData.taskInfo.taskId === responseData.dispatchResult.taskId ? 'PASS' : 'FAIL'
        },
        {
          field: '人员数量匹配',
          expected: requestData.executionPersonnel.length,
          actual: responseData.workTickets.length,
          status: requestData.executionPersonnel.length === responseData.workTickets.length ? 'PASS' : 'FAIL'
        },
        {
          field: '响应状态正确',
          expected: 'ASSIGNED',
          actual: responseData.dispatchResult.status,
          status: responseData.dispatchResult.status === 'ASSIGNED' ? 'PASS' : 'FAIL'
        }
      ]
      
      this.dataComparisonResults = validations
      
      const failedValidations = validations.filter(v => v.status === 'FAIL')
      if (failedValidations.length === 0) {
        this.addLog('success', '增强响应数据验证通过', { totalChecks: validations.length })
      } else {
        this.addLog('warn', '增强响应数据验证部分失败', { 
          totalChecks: validations.length, 
          failedChecks: failedValidations.length,
          failedItems: failedValidations 
        })
      }
    },
    
    buildDispatchData() {
      const selectedPersonnelDetails = this.dispatchForm.selectedPersonnel.map(id => {
        const person = this.mockPersonnelList.find(p => p.personnelId === id)
        return {
          personnelId: person.personnelId,
          personnelName: person.personnelName,
          teamName: person.teamName,
          skillLevel: person.skillLevel
        }
      })
      
      return {
        taskId: this.mockTaskData.taskId,
        taskCode: this.mockTaskData.taskCode,
        taskName: this.mockTaskData.taskName,
        workorderCode: this.mockTaskData.workorderCode,
        productCode: this.mockTaskData.productCode,
        processCode: 'PROC001',
        workstationId: 10,
        
        // 派工参数
        dispatchMode: this.dispatchForm.dispatchMode,
        executeStartTime: this.dispatchForm.executeTimeRange[0],
        executeEndTime: this.dispatchForm.executeTimeRange[1],
        dispatchQuantity: this.dispatchForm.dispatchQuantity,
        priorityAdjust: this.dispatchForm.priorityAdjust,
        dispatchRemark: this.dispatchForm.dispatchRemark,
        autoIssue: this.dispatchForm.autoIssue,
        
        // 执行人员
        personnelList: selectedPersonnelDetails,
        
        // 系统信息
        dispatchTime: parseTime(new Date(), '{y}-{m}-{d} {h}:{i}:{s}'),
        dispatchUser: 'admin',
        clientInfo: {
          userAgent: navigator.userAgent,
          timestamp: Date.now()
        }
      }
    },
    
    performDataComparison(frontendData, backendData) {
      this.dataComparisonResults = [
        {
          field: 'taskId',
          frontend: String(frontendData.taskId),
          backend: backendData.dispatchCode ? '已转换为派工单号' : '未处理',
          match: !!backendData.dispatchCode
        },
        {
          field: 'personnelList',
          frontend: `${frontendData.personnelList.length}个人员`,
          backend: `${backendData.workTickets ? backendData.workTickets.length : 0}个工票`,
          match: frontendData.personnelList.length === (backendData.workTickets ? backendData.workTickets.length : 0)
        },
        {
          field: 'dispatchMode',
          frontend: frontendData.dispatchMode,
          backend: '已记录',
          match: true
        },
        {
          field: 'executeTime',
          frontend: `${frontendData.executeStartTime} ~ ${frontendData.executeEndTime}`,
          backend: '已记录到工票',
          match: true
        }
      ]
      
      // 切换到数据对比页签
      this.activeAnalysisTab = 'comparison'
    }
  }
}
</script>

<style lang="scss" scoped>
.dispatch-test-page {
  padding: 20px;
  
  .test-header-card {
    margin-bottom: 20px;
    
    .test-info {
      color: #606266;
      line-height: 1.6;
      
      p {
        margin: 5px 0;
      }
    }
  }
  
  .task-info-section, .dispatch-params-section {
    margin-bottom: 20px;
    
    h4 {
      margin: 10px 0;
      color: #303133;
      border-bottom: 1px solid #ebeef5;
      padding-bottom: 5px;
    }
  }
  
  .test-actions {
    text-align: center;
    padding: 20px 0;
    border-top: 1px solid #ebeef5;
  }
  
  .logs-container {
    height: 400px;
    overflow-y: auto;
    border: 1px solid #ebeef5;
    border-radius: 4px;
    padding: 10px;
    background-color: #f8f9fa;
    
    .log-item {
      display: flex;
      align-items: flex-start;
      margin-bottom: 8px;
      padding: 6px;
      border-radius: 4px;
      font-size: 12px;
      
      &.info {
        background-color: #e1f3d8;
        border-left: 3px solid #67c23a;
      }
      
      &.success {
        background-color: #f0f9ff;
        border-left: 3px solid #409eff;
      }
      
      &.warning {
        background-color: #fdf6ec;
        border-left: 3px solid #e6a23c;
      }
      
      &.error {
        background-color: #fef0f0;
        border-left: 3px solid #f56c6c;
      }
      
      .log-time {
        min-width: 80px;
        font-weight: bold;
        color: #909399;
      }
      
      .log-type {
        min-width: 60px;
        font-weight: bold;
        margin: 0 8px;
      }
      
      .log-content {
        flex: 1;
        word-break: break-word;
      }
      
      .log-data {
        width: 100%;
        margin-top: 5px;
        
        pre {
          font-size: 11px;
          background-color: rgba(0, 0, 0, 0.05);
          padding: 5px;
          border-radius: 2px;
          margin: 0;
          white-space: pre-wrap;
          word-break: break-word;
        }
      }
    }
  }
  
  .analysis-panel {
    .analysis-content {
      h4 {
        margin: 0 0 15px 0;
        color: #303133;
      }
    }
    
    .json-preview,
    .response-preview {
      font-family: 'Courier New', monospace;
      font-size: 12px;
    }
  }
  
  :deep(.el-card__body) {
    padding: 15px;
  }
  
  :deep(.el-form-item) {
    margin-bottom: 15px;
  }
}
</style>