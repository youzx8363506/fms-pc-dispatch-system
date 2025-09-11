<template>
  <el-dialog
    :title="dialogTitle"
    :visible.sync="dialogVisible"
    width="1100px"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    @close="handleClose"
    append-to-body
  >
    <div class="dispatch-dialog-content">
      <!-- 任务信息区域 -->
      <el-card class="task-info-card" shadow="never">
        <div slot="header">
          <span>任务信息</span>
        </div>
        <div class="task-info-content">
          <el-descriptions :column="3" border size="small">
            <el-descriptions-item label="任务编码">
              {{ taskInfo.taskCode }}
            </el-descriptions-item>
            <el-descriptions-item label="任务名称">
              {{ taskInfo.taskName }}
            </el-descriptions-item>
            <el-descriptions-item label="工单编码">
              {{ taskInfo.workorderCode }}
            </el-descriptions-item>
            <el-descriptions-item label="产品名称">
              {{ taskInfo.productName }} ({{ taskInfo.productCode }})
            </el-descriptions-item>
            <el-descriptions-item label="工序名称">
              {{ taskInfo.processName }}
            </el-descriptions-item>
            <el-descriptions-item label="计划数量">
              {{ taskInfo.quantity }} {{ taskInfo.unitOfMeasure }}
            </el-descriptions-item>
            <el-descriptions-item label="工位">
              {{ taskInfo.workstationName }}
            </el-descriptions-item>
            <el-descriptions-item label="计划时间">
              {{ formatDateTime(taskInfo.expectStartTime) }} ~ {{ formatDateTime(taskInfo.expectEndTime) }}
            </el-descriptions-item>
            <el-descriptions-item label="优先级">
              <el-tag :type="getPriorityType(taskInfo.priorityLevel)" size="small">
                {{ getPriorityText(taskInfo.priorityLevel) }}
              </el-tag>
            </el-descriptions-item>
          </el-descriptions>
        </div>
      </el-card>

      <!-- 人员选择区域 -->
      <el-row :gutter="20" style="margin-top: 20px;">
        <!-- 可选人员列表 -->
        <el-col :span="12">
          <el-card class="personnel-select-card" shadow="never">
            <div slot="header">
              <span>可选人员 ({{ filteredPersonnelList.length }}人)</span>
              <div class="card-actions">
                <el-input
                  v-model="personnelSearchKey"
                  placeholder="搜索人员"
                  size="mini"
                  prefix-icon="el-icon-search"
                  style="width: 150px;"
                  clearable
                />
              </div>
            </div>
            <div class="personnel-list">
              <div 
                v-for="personnel in filteredPersonnelList" 
                :key="personnel.personnelId"
                class="personnel-item"
                :class="{ 
                  'selected': isPersonnelSelected(personnel),
                  'unavailable': !personnel.availableForDispatch 
                }"
                @click="togglePersonnelSelection(personnel)"
              >
                <div class="personnel-info">
                  <div class="personnel-header">
                    <span class="personnel-name">{{ personnel.personnelName }}</span>
                    <el-tag 
                      :type="getPersonnelStatusType(personnel.personnelStatus)" 
                      size="mini"
                    >
                      {{ getPersonnelStatusText(personnel.personnelStatus) }}
                    </el-tag>
                  </div>
                  <div class="personnel-details">
                    <span class="detail-item">班组: {{ personnel.teamName || '未分组' }}</span>
                    <span class="detail-item">负荷: {{ personnel.workloadRate }}%</span>
                    <span class="detail-item">技能: 
                      <el-rate v-model="personnel.skillLevel" disabled :max="5" size="mini" />
                    </span>
                  </div>
                  <div class="personnel-tasks" v-if="personnel.currentTaskCount > 0">
                    <el-tag type="info" size="mini">
                      当前任务: {{ personnel.currentTaskCount }}个
                    </el-tag>
                  </div>
                </div>
                <div class="personnel-actions">
                  <el-checkbox 
                    :value="isPersonnelSelected(personnel)"
                    :disabled="!personnel.availableForDispatch"
                    @change="togglePersonnelSelection(personnel)"
                  />
                </div>
              </div>
            </div>
          </el-card>
        </el-col>

        <!-- 已选人员和派工设置 -->
        <el-col :span="12">
          <el-card class="dispatch-setting-card" shadow="never">
            <div slot="header">
              <span>派工设置 (已选{{ selectedPersonnelList.length }}人)</span>
            </div>
            <div class="dispatch-settings">
              <!-- 已选人员列表 -->
              <div class="selected-personnel-list">
                <h5>已选人员:</h5>
                <div v-if="selectedPersonnelList.length === 0" class="empty-selection">
                  <el-empty description="请选择执行人员" :image-size="60"></el-empty>
                </div>
                <div v-else class="selected-items">
                  <el-tag
                    v-for="personnel in selectedPersonnelList"
                    :key="personnel.personnelId"
                    closable
                    @close="removePersonnelSelection(personnel)"
                    style="margin: 4px;"
                  >
                    {{ personnel.personnelName }}
                  </el-tag>
                </div>
              </div>

              <!-- 派工参数设置 -->
              <div class="dispatch-params">
                <h5>派工参数:</h5>
                <el-form :model="dispatchForm" ref="dispatchForm" label-width="100px" size="small">
                  <el-form-item label="派工方式" prop="dispatchMode">
                    <el-radio-group v-model="dispatchForm.dispatchMode">
                      <el-radio label="SINGLE">单人执行</el-radio>
                      <el-radio label="PARALLEL">并行执行</el-radio>
                      <el-radio label="SEQUENCE">顺序执行</el-radio>
                    </el-radio-group>
                  </el-form-item>

                  <el-form-item label="执行时间" prop="executeTimeRange">
                    <el-date-picker
                      v-model="dispatchForm.executeTimeRange"
                      type="datetimerange"
                      range-separator="至"
                      start-placeholder="开始时间"
                      end-placeholder="结束时间"
                      format="yyyy-MM-dd HH:mm"
                      value-format="yyyy-MM-dd HH:mm:ss"
                      style="width: 100%;"
                      @change="onTimeRangeChange"
                    />
                  </el-form-item>

                  <el-form-item label="优先级调整" prop="priorityAdjust">
                    <el-select v-model="dispatchForm.priorityAdjust" style="width: 100%;">
                      <el-option label="保持原优先级" :value="0" />
                      <el-option label="提升为紧急" :value="1" />
                      <el-option label="提升为高优先级" :value="2" />
                      <el-option label="降低为低优先级" :value="-1" />
                    </el-select>
                  </el-form-item>

                  <el-form-item label="派工备注" prop="dispatchRemark">
                    <el-input
                      v-model="dispatchForm.dispatchRemark"
                      type="textarea"
                      :rows="3"
                      placeholder="请输入派工说明或特殊要求"
                      maxlength="200"
                      show-word-limit
                    />
                  </el-form-item>

                  <el-form-item label="自动发放" prop="autoIssue">
                    <el-switch
                      v-model="dispatchForm.autoIssue"
                      active-text="派工后自动发放"
                      inactive-text="派工后手动发放"
                    />
                  </el-form-item>
                </el-form>
              </div>

              <!-- 工票预览 -->
              <div class="ticket-preview">
                <h5>工票预览:</h5>
                <div v-if="selectedPersonnelList.length === 0" class="preview-empty">
                  请先选择执行人员
                </div>
                <div v-else class="preview-list">
                  <div 
                    v-for="(personnel, index) in selectedPersonnelList" 
                    :key="personnel.personnelId"
                    class="preview-item"
                  >
                    <div class="preview-header">
                      <span class="ticket-code">工票-{{ String(index + 1).padStart(3, '0') }}</span>
                      <span class="personnel-name">{{ personnel.personnelName }}</span>
                    </div>
                    <div class="preview-content">
                      <span class="preview-detail">执行时间: {{ getExecuteTimeText() }}</span>
                      <span class="preview-detail">执行方式: {{ getDispatchModeText() }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>

    <!-- 对话框底部按钮 -->
    <div slot="footer" class="dialog-footer">
      <el-button @click="handleClose">取消</el-button>
      <el-button type="primary" @click="handleConfirm" :loading="submitLoading">
        确认派工
      </el-button>
    </div>
  </el-dialog>
</template>

<script>
import { parseTime } from '@/utils'

export default {
  name: 'DispatchDialog',
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    taskInfo: {
      type: Object,
      default: () => ({})
    },
    personnelList: {
      type: Array,
      default: () => []
    }
  },
  
  data() {
    return {
      dialogVisible: false,
      personnelSearchKey: '',
      selectedPersonnelList: [],
      submitLoading: false,
      
      // 派工表单
      dispatchForm: {
        dispatchMode: 'SINGLE',
        executeTimeRange: [],
        priorityAdjust: 0,
        dispatchRemark: '',
        autoIssue: true
      }
    }
  },
  
  computed: {
    dialogTitle() {
      return `任务派工 - ${this.taskInfo.taskName || '未知任务'}`
    },
    
    /**
     * 过滤后的人员列表
     */
    filteredPersonnelList() {
      if (!this.personnelSearchKey) {
        return this.personnelList
      }
      
      const keyword = this.personnelSearchKey.toLowerCase()
      return this.personnelList.filter(personnel => 
        personnel.personnelName.toLowerCase().includes(keyword) ||
        (personnel.teamName && personnel.teamName.toLowerCase().includes(keyword)) ||
        (personnel.phoneNumber && personnel.phoneNumber.includes(keyword))
      )
    }
  },
  
  watch: {
    visible: {
      handler(val) {
        this.dialogVisible = val
        if (val) {
          this.initDialog()
        }
      },
      immediate: true
    },
    
    dialogVisible(val) {
      this.$emit('update:visible', val)
    }
  },
  
  methods: {
    /**
     * 初始化对话框
     */
    initDialog() {
      this.selectedPersonnelList = []
      this.personnelSearchKey = ''
      this.submitLoading = false
      
      // 初始化派工时间为任务计划时间
      if (this.taskInfo.expectStartTime && this.taskInfo.expectEndTime) {
        this.dispatchForm.executeTimeRange = [
          this.taskInfo.expectStartTime,
          this.taskInfo.expectEndTime
        ]
      }
      
      // 重置表单
      this.dispatchForm = {
        dispatchMode: 'SINGLE',
        executeTimeRange: this.dispatchForm.executeTimeRange,
        priorityAdjust: 0,
        dispatchRemark: '',
        autoIssue: true
      }
    },
    
    /**
     * 格式化日期时间
     */
    formatDateTime(dateTime) {
      return dateTime ? parseTime(dateTime, '{y}-{m}-{d} {h}:{i}') : '-'
    },
    
    /**
     * 获取优先级类型
     */
    getPriorityType(priority) {
      const typeMap = {
        1: 'danger',   // 紧急
        2: 'warning',  // 高
        3: 'primary',  // 中
        4: 'info',     // 低
        5: 'success'   // 最低
      }
      return typeMap[priority] || 'info'
    },
    
    /**
     * 获取优先级文本
     */
    getPriorityText(priority) {
      const textMap = {
        1: '紧急',
        2: '高',
        3: '中',
        4: '低',
        5: '最低'
      }
      return textMap[priority] || priority
    },
    
    /**
     * 获取人员状态类型
     */
    getPersonnelStatusType(status) {
      const statusMap = {
        'AVAILABLE': 'success',
        'BUSY': 'warning', 
        'OFFLINE': 'info',
        'LEAVE': 'danger'
      }
      return statusMap[status] || 'info'
    },
    
    /**
     * 获取人员状态文本
     */
    getPersonnelStatusText(status) {
      const statusMap = {
        'AVAILABLE': '可用',
        'BUSY': '忙碌',
        'OFFLINE': '离线',
        'LEAVE': '请假'
      }
      return statusMap[status] || status
    },
    
    /**
     * 判断人员是否已选择
     */
    isPersonnelSelected(personnel) {
      return this.selectedPersonnelList.some(p => p.personnelId === personnel.personnelId)
    },
    
    /**
     * 切换人员选择状态
     */
    togglePersonnelSelection(personnel) {
      if (!personnel.availableForDispatch) {
        this.$modal.msgWarning(`${personnel.personnelName}当前不可派工：${personnel.unavailableReason}`)
        return
      }
      
      if (this.isPersonnelSelected(personnel)) {
        this.removePersonnelSelection(personnel)
      } else {
        // 派工方式限制已移除 - 单人执行模式现在允许选择多个人员
        // 系统将根据具体业务逻辑处理多人员的派工方式
        
        this.selectedPersonnelList.push({ ...personnel })
      }
    },
    
    /**
     * 移除人员选择
     */
    removePersonnelSelection(personnel) {
      const index = this.selectedPersonnelList.findIndex(p => p.personnelId === personnel.personnelId)
      if (index !== -1) {
        this.selectedPersonnelList.splice(index, 1)
      }
    },
    
    /**
     * 获取执行时间文本
     */
    getExecuteTimeText() {
      if (this.dispatchForm.executeTimeRange && this.dispatchForm.executeTimeRange.length === 2) {
        const start = parseTime(this.dispatchForm.executeTimeRange[0], '{m}-{d} {h}:{i}')
        const end = parseTime(this.dispatchForm.executeTimeRange[1], '{m}-{d} {h}:{i}')
        return `${start} ~ ${end}`
      }
      return '未设置'
    },
    
    /**
     * 获取派工方式文本
     */
    getDispatchModeText() {
      const modeMap = {
        'SINGLE': '单人执行',
        'PARALLEL': '并行执行',
        'SEQUENCE': '顺序执行'
      }
      return modeMap[this.dispatchForm.dispatchMode] || '未设置'
    },
    
    /**
     * 时间范围变化处理
     */
    onTimeRangeChange(value) {
      console.log('=== 执行时间范围变化 (DispatchDialog) ===')
      console.log('新的时间范围值:', value)
      if (value && value.length === 2) {
        console.log('开始时间:', value[0])
        console.log('结束时间:', value[1])
        
        // 检查是否跨天
        const start = new Date(value[0])
        const end = new Date(value[1])
        const isCrossDay = end.getDate() !== start.getDate()
        console.log('是否跨天:', isCrossDay)
        console.log('时长(小时):', (end - start) / (1000 * 60 * 60))
      }
    },
    
    /**
     * 处理确认派工 - 增强版本
     */
    async handleConfirm() {
      console.log('=== 派工确认开始 (DispatchDialog) ===')
      // console.log('当前组件状态:', {
      //   selectedPersonnelCount: this.selectedPersonnelList.length,
      //   dispatchForm: this.dispatchForm,
      //   taskInfo: this.taskInfo
      // })
      // console.log('执行时间范围 executeTimeRange:', this.dispatchForm.executeTimeRange)
      // console.log('开始时间:', this.dispatchForm.executeTimeRange[0])
      // console.log('结束时间:', this.dispatchForm.executeTimeRange[1])
      
      try {
        // 第一层：基础数据验证
        const basicValidation = this.validateBasicData()
        if (!basicValidation.isValid) {
          console.warn('基础数据验证失败:', basicValidation.message)
          this.$modal.msgWarning(basicValidation.message)
          return
        }
        
        // 第二层：业务逻辑验证
        const businessValidation = this.validateBusinessLogic()
        if (!businessValidation.isValid) {
          console.warn('业务逻辑验证失败:', businessValidation.message)
          this.$modal.msgWarning(businessValidation.message)
          return
        }
        
        // 第三层：数据一致性验证
        const consistencyValidation = this.validateDataConsistency()
        if (!consistencyValidation.isValid) {
          console.warn('数据一致性验证失败:', consistencyValidation.message)
          this.$modal.msgWarning(consistencyValidation.message)
          return
        }
        
        // 构建标准化JSON数据
        const dispatchData = this.buildStandardDispatchData()
        console.log('构建的派工数据:', JSON.stringify(dispatchData, null, 2))
        
        // 数据完整性最终检查
        const finalCheck = this.performFinalDataCheck(dispatchData)
        if (!finalCheck.isValid) {
          console.error('最终数据检查失败:', finalCheck.message)
          this.$modal.msgError(finalCheck.message)
          return
        }
        
        this.submitLoading = true
        // console.log('开始提交数据到后端...')
        
        // 发送数据到父组件
        const result = await this.$emit('confirm', dispatchData)
        
        console.log('派工提交成功:', result)
        this.$modal.msgSuccess('派工确认成功')
        this.handleClose()
        
      } catch (error) {
        console.error('派工确认过程中发生错误:', error)
        
        // 分类错误处理
        const errorMessage = this.categorizeError(error)
        this.$modal.msgError(`派工确认失败: ${errorMessage}`)
        
        // 错误上报（可选）
        this.reportError(error, 'handleConfirm')
        
      } finally {
        this.submitLoading = false
        console.log('=== 派工确认结束 ===')
      }
    },
    
    /**
     * 基础数据验证
     */
    validateBasicData() {
      // 必填字段验证
      if (!this.selectedPersonnelList || this.selectedPersonnelList.length === 0) {
        return { isValid: false, message: '请至少选择一个执行人员' }
      }
      
      if (!this.dispatchForm.executeTimeRange || this.dispatchForm.executeTimeRange.length !== 2) {
        return { isValid: false, message: '请设置完整的执行时间范围' }
      }
      
      if (!this.taskInfo || !this.taskInfo.taskId) {
        return { isValid: false, message: '任务信息不完整，无法执行派工' }
      }
      
      return { isValid: true, message: '基础数据验证通过' }
    },
    
    /**
     * 业务逻辑验证
     */
    validateBusinessLogic() {
      // 时间逻辑验证
      const startTime = new Date(this.dispatchForm.executeTimeRange[0])
      const endTime = new Date(this.dispatchForm.executeTimeRange[1])
      const now = new Date()
      
      if (startTime >= endTime) {
        return { isValid: false, message: '执行开始时间必须早于结束时间' }
      }
      
      if (endTime <= now) {
        return { isValid: false, message: '执行结束时间必须晚于当前时间' }
      }
      
      // 人员可用性验证（基础检查）
      const invalidPersonnel = this.selectedPersonnelList.filter(p => 
        !p.personnelId || !p.personnelName
      )
      
      if (invalidPersonnel.length > 0) {
        return { isValid: false, message: '存在无效的人员选择，请重新选择' }
      }
      
      return { isValid: true, message: '业务逻辑验证通过' }
    },
    
    /**
     * 数据一致性验证
     */
    validateDataConsistency() {
      // 任务信息完整性检查
      const requiredTaskFields = ['taskId', 'taskCode', 'workorderCode']
      const missingFields = requiredTaskFields.filter(field => !this.taskInfo[field])
      
      if (missingFields.length > 0) {
        return { 
          isValid: false, 
          message: `任务信息缺失必要字段: ${missingFields.join(', ')}` 
        }
      }
      
      return { isValid: true, message: '数据一致性验证通过' }
    },
    
    /**
     * 构建标准化派工数据
     */
    buildStandardDispatchData() {
      const currentTime = new Date().toISOString()
      
      return {
        // 业务标识信息
        requestId: `DISPATCH_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        requestTime: currentTime,
        
        // 任务基础信息
        taskInfo: {
          taskId: this.taskInfo.taskId,
          taskCode: this.taskInfo.taskCode || '',
          taskName: this.taskInfo.taskName || '',
          workorderCode: this.taskInfo.workorderCode || '',
          productCode: this.taskInfo.productCode || '',
          processCode: this.taskInfo.processCode || '',
          workstationId: this.taskInfo.workstationId || null,
          workstationName: this.taskInfo.workstationName || ''
        },
        
        // 派工配置参数
        dispatchConfig: {
          dispatchMode: this.dispatchForm.dispatchMode || '1',
          executeStartTime: this.dispatchForm.executeTimeRange[0],
          executeEndTime: this.dispatchForm.executeTimeRange[1],
          priorityLevel: this.dispatchForm.priorityAdjust || 0,
          autoIssue: this.dispatchForm.autoIssue || false,
          dispatchRemark: this.dispatchForm.dispatchRemark || ''
        },
        
        // 执行人员信息
        executionPersonnel: this.selectedPersonnelList.map((person, index) => ({
          sequenceNo: index + 1,
          personnelId: person.personnelId,
          personnelName: person.personnelName || '',
          personnelCode: person.personnelCode || '',
          teamId: person.teamId || null,
          teamName: person.teamName || '',
          roleType: person.roleType || 'OPERATOR'
        })),
        
        // 元数据信息
        metadata: {
          submitCount: 1,
          clientInfo: {
            userAgent: navigator.userAgent,
            timestamp: currentTime
          },
          validationPassed: true,
          dataVersion: 'v1.0'
        }
      }
    },
    
    /**
     * 最终数据检查
     */
    performFinalDataCheck(dispatchData) {
      try {
        // JSON序列化测试
        const jsonString = JSON.stringify(dispatchData)
        if (!jsonString || jsonString === '{}') {
          return { isValid: false, message: '数据序列化失败' }
        }
        
        // 数据大小检查（限制在1MB以内）
        if (jsonString.length > 1024 * 1024) {
          return { isValid: false, message: '数据包过大，请减少选择的人员数量' }
        }
        
        // 关键字段最终验证
        if (!dispatchData.taskInfo.taskId || !dispatchData.executionPersonnel.length) {
          return { isValid: false, message: '关键数据字段缺失' }
        }
        
        return { isValid: true, message: '最终数据检查通过' }
        
      } catch (error) {
        return { isValid: false, message: `数据检查异常: ${error.message}` }
      }
    },
    
    /**
     * 错误分类处理
     */
    categorizeError(error) {
      if (error.code === 'NETWORK_ERROR') {
        return '网络连接异常，请检查网络后重试'
      }
      
      if (error.code === 'VALIDATION_ERROR') {
        return `数据验证失败: ${error.message}`
      }
      
      if (error.code === 'BUSINESS_ERROR') {
        return `业务处理失败: ${error.message}`
      }
      
      if (error.message && error.message.includes('timeout')) {
        return '请求超时，请稍后重试'
      }
      
      return error.message || '系统异常，请联系管理员'
    },
    
    /**
     * 错误上报
     */
    reportError(error, context) {
      // 生产环境可以接入错误监控系统
      console.error(`[${context}] 错误详情:`, {
        message: error.message,
        stack: error.stack,
        timestamp: new Date().toISOString(),
        context: context,
        userInfo: {
          // 可以添加用户信息用于错误追踪
        }
      })
    },
    
    /**
     * 处理关闭
     */
    handleClose() {
      this.dialogVisible = false
      this.$emit('close')
    }
  }
}
</script>

<style lang="scss" scoped>
.dispatch-dialog-content {
  .task-info-card {
    margin-bottom: 0;
    
    .task-info-content {
      padding: 0;
    }
  }
  
  .personnel-select-card,
  .dispatch-setting-card {
    height: 600px;
    
    :deep(.el-card__header) {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 15px 20px;
      
      .card-actions {
        margin-left: 10px;
      }
    }
    
    :deep(.el-card__body) {
      padding: 0 20px 20px;
      height: calc(100% - 56px);
      overflow-y: auto;
    }
  }
  
  .personnel-list {
    height: 100%;
    overflow-y: auto;
    
    .personnel-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px;
      border: 1px solid #e6ebf5;
      border-radius: 6px;
      margin-bottom: 8px;
      cursor: pointer;
      transition: all 0.3s;
      
      &:hover {
        border-color: #409eff;
        background-color: #f0f9ff;
      }
      
      &.selected {
        border-color: #409eff;
        background-color: #ecf5ff;
      }
      
      &.unavailable {
        opacity: 0.6;
        cursor: not-allowed;
        background-color: #f5f5f5;
        
        &:hover {
          border-color: #e6ebf5;
          background-color: #f5f5f5;
        }
      }
      
      .personnel-info {
        flex: 1;
        
        .personnel-header {
          display: flex;
          align-items: center;
          margin-bottom: 8px;
          
          .personnel-name {
            font-weight: 600;
            color: #303133;
            margin-right: 10px;
          }
        }
        
        .personnel-details {
          display: flex;
          align-items: center;
          font-size: 12px;
          color: #909399;
          margin-bottom: 6px;
          
          .detail-item {
            margin-right: 15px;
            display: flex;
            align-items: center;
          }
        }
        
        .personnel-tasks {
          margin-top: 4px;
        }
      }
      
      .personnel-actions {
        margin-left: 10px;
      }
    }
  }
  
  .dispatch-settings {
    height: 100%;
    
    .selected-personnel-list {
      margin-bottom: 20px;
      
      h5 {
        margin: 0 0 10px 0;
        color: #303133;
        font-size: 14px;
      }
      
      .empty-selection {
        text-align: center;
        padding: 20px 0;
      }
      
      .selected-items {
        min-height: 40px;
        padding: 8px;
        border: 1px dashed #e6ebf5;
        border-radius: 4px;
        background-color: #fafafa;
      }
    }
    
    .dispatch-params {
      margin-bottom: 20px;
      
      h5 {
        margin: 0 0 15px 0;
        color: #303133;
        font-size: 14px;
      }
    }
    
    .ticket-preview {
      h5 {
        margin: 0 0 10px 0;
        color: #303133;
        font-size: 14px;
      }
      
      .preview-empty {
        text-align: center;
        color: #909399;
        font-size: 12px;
        padding: 20px 0;
      }
      
      .preview-list {
        max-height: 120px;
        overflow-y: auto;
        
        .preview-item {
          padding: 8px;
          border: 1px solid #e6ebf5;
          border-radius: 4px;
          margin-bottom: 6px;
          background-color: #f8f9fa;
          
          .preview-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 4px;
            
            .ticket-code {
              font-weight: 600;
              color: #409eff;
              font-size: 12px;
            }
            
            .personnel-name {
              color: #303133;
              font-size: 12px;
            }
          }
          
          .preview-content {
            display: flex;
            flex-direction: column;
            
            .preview-detail {
              color: #606266;
              font-size: 11px;
              margin-bottom: 2px;
            }
          }
        }
      }
    }
  }
}

.dialog-footer {
  text-align: right;
  
  .el-button {
    margin-left: 10px;
  }
}
</style>