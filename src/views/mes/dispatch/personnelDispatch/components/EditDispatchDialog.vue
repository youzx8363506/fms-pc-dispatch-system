<template>
  <el-dialog
    title="编辑派工单"
    :visible.sync="visible"
    width="800px"
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <div class="edit-dispatch-container" v-loading="loading">
      <el-form
        ref="editForm"
        :model="formData"
        :rules="formRules"
        label-width="120px"
        size="medium"
      >
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="派工单号" prop="dispatchCode">
              <el-input v-model="formData.dispatchCode" disabled />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="任务编码" prop="taskCode">
              <el-input v-model="formData.taskCode" disabled />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="产品名称" prop="productName">
              <el-input v-model="formData.productName" disabled />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="工序名称" prop="processName">
              <el-input v-model="formData.processName" disabled />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="执行人员" prop="personnelName">
              <el-input v-model="formData.personnelName" disabled />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="计划数量" prop="planQuantity">
              <el-input-number
                v-model="formData.planQuantity"
                :min="0.01"
                :precision="2"
                controls-position="right"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-form-item label="计划开始时间" prop="planStartTime">
            <el-date-picker
              v-model="formData.planStartTime"
              type="datetime"
              placeholder="选择开始时间"
              format="yyyy-MM-dd HH:mm:ss"
              value-format="yyyy-MM-dd HH:mm:ss"
              style="width: 100%"
              :editable="false"
              :clearable="true"
              @change="handleStartTimeChange"
            />
          </el-form-item>
        </el-row>

        <el-row :gutter="20">
          <el-form-item label="计划结束时间" prop="planEndTime">
            <el-date-picker
              v-model="formData.planEndTime"
              type="datetime"
              placeholder="选择结束时间"
              format="yyyy-MM-dd HH:mm:ss"
              value-format="yyyy-MM-dd HH:mm:ss"
              style="width: 100%"
              :editable="false"
              :clearable="true"
              @change="handleEndTimeChange"
            />
          </el-form-item>
        </el-row>

        <!-- 派工工时显示 -->
        <el-row :gutter="20" v-if="calculatedWorkHours">
          <el-col :span="24">
            <div class="work-hours-display">
              <el-alert
                :title="`派工工时: ${calculatedWorkHours}`"
                type="info"
                :closable="false"
                show-icon
              >
                <div slot="title">
                  <i class="el-icon-time"></i> 
                  派工工时: <strong>{{ calculatedWorkHours }}</strong>
                  <span style="margin-left: 10px; font-size: 12px; color: #909399;">
                    ({{ formatWorkHoursDescription() }})
                  </span>
                </div>
              </el-alert>
            </div>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-form-item label="绑定设备" prop="machineryName">
            <el-input v-model="formData.machineryName" disabled>
              <template slot="append">
                <el-button size="small" @click="selectMachinery">选择</el-button>
              </template>
            </el-input>
          </el-form-item>
        </el-row>

        <el-row :gutter="20">
          <el-form-item label="派工备注" prop="dispatchRemark">
            <el-input
              v-model="formData.dispatchRemark"
              type="textarea"
              :rows="3"
              maxlength="500"
              show-word-limit
              placeholder="请输入派工备注信息"
            />
          </el-form-item>
        </el-row>

        <!-- 时间冲突提示 -->
        <div v-if="conflictWarning" class="conflict-warning">
          <el-alert
            :title="conflictWarning"
            type="warning"
            :closable="false"
            show-icon
          />
        </div>

        <!-- 基本信息展示 -->
        <el-divider content-position="left">创建信息</el-divider>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="创建人">
              <el-input v-model="formData.creatorName" disabled />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="创建时间">
              <el-input :value="formatDateTime(formData.createTime)" disabled />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </div>

    <span slot="footer" class="dialog-footer">
      <el-button @click="handleClose">取 消</el-button>
      <el-button type="primary" @click="handleSubmit" :loading="submitting">
        确 定
      </el-button>
    </span>
  </el-dialog>
</template>

<script>
import { getDispatchOrderDetail, editDispatchOrder } from '@/api/mes/dispatch/personnelDispatch'
import { normalizeDateTime, calculateWorkHours } from './WorkHourDispatchDialog/utils/timeUtils'

export default {
  name: 'EditDispatchDialog',
  data() {
    // 自定义验证规则
    const validateTimeRange = (rule, value, callback) => {
      if (!value) {
        callback(new Error('请选择时间'))
        return
      }
      
      if (this.formData.planStartTime && this.formData.planEndTime) {
        const startTime = new Date(this.formData.planStartTime)
        const endTime = new Date(this.formData.planEndTime)
        
        if (startTime >= endTime) {
          callback(new Error('结束时间必须晚于开始时间'))
          return
        }
        
        const duration = (endTime - startTime) / (1000 * 60) // 分钟
        if (duration < 15) {
          callback(new Error('派工时间不能少于15分钟'))
          return
        }
      }
      
      callback()
    }

    return {
      visible: false,
      loading: false,
      submitting: false,
      conflictWarning: '',
      formData: {
        dispatchId: null,
        dispatchCode: '',
        taskCode: '',
        productName: '',
        processName: '',
        personnelId: null,
        personnelName: '',
        planQuantity: 0,
        planStartTime: '',
        planEndTime: '',
        machineryId: null,
        machineryName: '',
        dispatchRemark: '',
        createTime: '',
        creatorName: ''
      },
      formRules: {
        planQuantity: [
          { required: true, message: '请输入计划数量', trigger: 'blur' },
          { type: 'number', min: 0.01, message: '计划数量必须大于0', trigger: 'blur' }
        ],
        planStartTime: [
          { required: true, message: '请选择开始时间', trigger: 'change' },
          { validator: validateTimeRange, trigger: 'change' }
        ],
        planEndTime: [
          { required: true, message: '请选择结束时间', trigger: 'change' },
          { validator: validateTimeRange, trigger: 'change' }
        ]
      }
    }
  },
  
  computed: {
    // 计算派工工时
    calculatedWorkHours() {
      if (!this.formData.planStartTime || !this.formData.planEndTime) {
        return null
      }
      
      // 使用统一的时间工具函数计算工时
      const result = calculateWorkHours(this.formData.planStartTime, this.formData.planEndTime)
      return result === '-' ? null : result
    }
  },
  
  methods: {
    // 打开对话框
    async open(dispatchData) {
      console.log('=== [派工编辑] 编辑对话框 - 打开 ===')
      console.log('[派工编辑] 接收到的数据:', dispatchData)
      
      this.visible = true
      this.loading = true
      this.conflictWarning = ''
      
      try {
        // 如果传入完整数据，直接使用；否则通过API获取详情
        if (dispatchData && dispatchData.dispatchCode) {
          console.log('[派工编辑] 数据包含dispatchCode，直接使用传入数据')
          console.log('[派工编辑] dispatchCode:', dispatchData.dispatchCode)
          this.setFormData(dispatchData)
        } else if (dispatchData && dispatchData.dispatchId) {
          console.log('[派工编辑] 仅有dispatchId，需要获取详细数据')
          console.log('[派工编辑] dispatchId:', dispatchData.dispatchId)
          console.log('[派工编辑] 调用API获取派工单详情...')
          
          const res = await getDispatchOrderDetail(dispatchData.dispatchId)
          console.log('[派工编辑] API响应:', res)
          
          if (res.code === 200 && res.data) {
            console.log('[派工编辑] 获取详情成功，设置表单数据')
            console.log('[派工编辑] 详情数据:', res.data)
            this.setFormData(res.data)
          } else {
            console.error('[派工编辑] 获取详情失败:', res.msg || '未知错误')
            this.$message.error(res.msg || '获取派工单详情失败')
            this.handleClose()
            return
          }
        } else {
          console.error('[派工编辑] 数据格式错误，缺少必要字段')
          console.error('[派工编辑] dispatchData:', dispatchData)
          this.$message.error('派工单数据格式错误')
          this.handleClose()
          return
        }
        
        // 清除验证状态
        this.$nextTick(() => {
          this.$refs.editForm && this.$refs.editForm.clearValidate()
        })
        
      } catch (error) {
        console.error('加载派工单详情失败:', error)
        this.$message.error('加载派工单详情失败')
        this.handleClose()
      } finally {
        this.loading = false
      }
    },
    
    // 设置表单数据
    setFormData(data) {
      console.log('[派工编辑] 设置表单数据 - 开始')
      console.log('[派工编辑] 原始数据:', data)
      
      this.formData = {
        dispatchId: data.dispatchId,
        dispatchCode: data.dispatchCode || '',
        taskCode: data.taskCode || '',
        productName: data.productName || '',
        processName: data.processName || '',
        personnelId: data.personnelId,
        personnelName: data.personnelName || '',
        planQuantity: data.planQuantity || 0,
        planStartTime: normalizeDateTime(data.planStartTime),
        planEndTime: normalizeDateTime(data.planEndTime),
        machineryId: data.machineryId,
        machineryName: data.machineryName || '',
        dispatchRemark: data.dispatchRemark || '',
        createTime: data.createTime || '',
        creatorName: data.creatorName || ''
      }
      
      console.log('[派工编辑] 表单数据设置完成:', this.formData)
      console.log('[派工编辑] 时间字段标准化结果:')
      console.log('  - planStartTime:', this.formData.planStartTime)
      console.log('  - planEndTime:', this.formData.planEndTime)
    },
    
    // 格式化日期时间
    formatDateTime(time) {
      if (!time) return '-'
      const date = new Date(time)
      const year = date.getFullYear()
      const month = (date.getMonth() + 1).toString().padStart(2, '0')
      const day = date.getDate().toString().padStart(2, '0')
      const hours = date.getHours().toString().padStart(2, '0')
      const minutes = date.getMinutes().toString().padStart(2, '0')
      return `${year}-${month}-${day} ${hours}:${minutes}`
    },
    
    // 选择设备
    selectMachinery() {
      // 这里可以集成设备选择组件
      this.$message.info('设备选择功能待实现')
    },
    
    // 检查时间冲突
    checkTimeConflict() {
      // 简单的前端验证
      this.conflictWarning = ''
      
      if (!this.formData.planStartTime || !this.formData.planEndTime) {
        return
      }
      
      const startTime = new Date(this.formData.planStartTime)
      const endTime = new Date(this.formData.planEndTime)
      
      if (startTime >= endTime) {
        this.conflictWarning = '结束时间必须晚于开始时间'
        return
      }
      
      const duration = (endTime - startTime) / (1000 * 60) // 分钟
      if (duration < 15) {
        this.conflictWarning = '派工时间不能少于15分钟'
        return
      }
      
      // 这里可以调用后端API进行真正的冲突检测
      // 由于时间关系，暂时只做前端基础验证
    },
    
    // 提交表单
    async handleSubmit() {
      try {
        // 表单验证
        await this.$refs.editForm.validate()
        
        if (this.conflictWarning) {
          this.$message.error('请解决时间冲突问题')
          return
        }
        
        this.submitting = true
        
        // 处理时间格式 - 转换为后端期望的格式
        const formatTimeForBackend = (timeStr) => {
          if (!timeStr) return null
          // 如果是ISO格式，转换为 yyyy-MM-dd HH:mm:ss 格式
          const date = new Date(timeStr)
          if (isNaN(date.getTime())) return null
          
          const year = date.getFullYear()
          const month = (date.getMonth() + 1).toString().padStart(2, '0')
          const day = date.getDate().toString().padStart(2, '0')
          const hours = date.getHours().toString().padStart(2, '0')
          const minutes = date.getMinutes().toString().padStart(2, '0')
          const seconds = date.getSeconds().toString().padStart(2, '0')
          
          return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
        }

        const submitData = {
          dispatchId: this.formData.dispatchId,
          personnelId: this.formData.personnelId,
          planQuantity: this.formData.planQuantity,
          planStartTime: formatTimeForBackend(this.formData.planStartTime),
          planEndTime: formatTimeForBackend(this.formData.planEndTime),
          machineryId: this.formData.machineryId,
          dispatchRemark: this.formData.dispatchRemark
        }
        
        console.log('=== [派工编辑] 准备提交数据 ===')
        console.log('[派工编辑] 提交数据详情:', submitData)
        console.log('[派工编辑] 字段验证:')
        console.log('  - dispatchId:', submitData.dispatchId)
        console.log('  - personnelId:', submitData.personnelId)
        console.log('  - planQuantity:', submitData.planQuantity)
        console.log('  - planStartTime:', submitData.planStartTime)
        console.log('  - planEndTime:', submitData.planEndTime)
        console.log('  - machineryId:', submitData.machineryId)
        console.log('  - dispatchRemark:', submitData.dispatchRemark)
        
        const res = await editDispatchOrder(submitData)
        
        console.log('=== [派工编辑] API响应 ===')
        console.log('[派工编辑] 响应状态:', res.code)
        console.log('[派工编辑] 响应消息:', res.msg)
        console.log('[派工编辑] 响应数据:', res.data)
        
        if (res.code === 200) {
          this.$message.success('编辑成功')
          this.$emit('success')
          this.handleClose()
        } else {
          this.$message.error(res.msg || '编辑失败')
        }
        
      } catch (error) {
        if (error !== 'cancel') {
          console.error('编辑派工单失败:', error)
          this.$message.error('编辑失败：' + (error.message || '未知错误'))
        }
      } finally {
        this.submitting = false
      }
    },
    
    // 处理开始时间变化
    handleStartTimeChange(value) {
      console.log('开始时间变化:', value)
      this.formData.planStartTime = value
      this.checkTimeConflict()
    },
    
    // 处理结束时间变化
    handleEndTimeChange(value) {
      console.log('结束时间变化:', value)
      this.formData.planEndTime = value
      this.checkTimeConflict()
    },
    
    // 处理时间变化（保留作为通用方法）
    handleTimeChange() {
      this.checkTimeConflict()
    },
    
    // 格式化工时描述
    formatWorkHoursDescription() {
      if (!this.calculatedWorkHours) {
        return ''
      }
      
      try {
        const [hours, minutes, seconds] = this.calculatedWorkHours.split(':').map(Number)
        const parts = []
        
        if (hours > 0) {
          parts.push(`${hours}小时`)
        }
        if (minutes > 0) {
          parts.push(`${minutes}分钟`)
        }
        if (seconds > 0 && hours === 0) {
          parts.push(`${seconds}秒`)
        }
        
        return parts.join('') || '0秒'
      } catch (error) {
        return ''
      }
    },
    
    // 关闭对话框
    handleClose() {
      this.visible = false
      this.conflictWarning = ''
      // 重置表单
      this.$nextTick(() => {
        this.$refs.editForm && this.$refs.editForm.resetFields()
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.work-hours-display {
  margin: 10px 0;
  
  .el-alert {
    background-color: #f4f8ff;
    border-color: #d9ecff;
    
    :deep(.el-alert__title) {
      color: #409eff;
      font-size: 14px;
      font-weight: 600;
    }
  }
}
.edit-dispatch-container {
  .conflict-warning {
    margin-bottom: 20px;
  }
}

::v-deep .el-form-item__label {
  font-weight: 500;
}

::v-deep .el-divider__text {
  background-color: #f5f7fa;
  padding: 0 15px;
  font-size: 14px;
  color: #909399;
}
</style>