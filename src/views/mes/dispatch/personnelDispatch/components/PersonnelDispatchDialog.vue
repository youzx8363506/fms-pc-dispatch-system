<template>
  <el-dialog 
    title="人员派工" 
    :visible.sync="visible" 
    width="1100px" 
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    @close="handleClose"
  >
    <div class="dispatch-dialog">
      <!-- 任务信息区域 -->
      <el-card class="task-info-card" shadow="never">
        <div slot="header">
          <span class="card-title">任务信息</span>
        </div>
        <el-row :gutter="20">
          <el-col :span="8">
            <div class="info-item">
              <label>工单编码：</label>
              <span>{{ taskInfo.workorderCode }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>工单名称：</label>
              <span>{{ taskInfo.workorderName }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>物料编码：</label>
              <span>{{ taskInfo.itemCode }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>物料名称：</label>
              <span>{{ taskInfo.itemName }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>工序名称：</label>
              <span>{{ taskInfo.processName }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>工作站：</label>
              <span>{{ taskInfo.workstationName }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>计划数量：</label>
              <span>{{ taskInfo.planQuantity }} {{ taskInfo.unitOfMeasure }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>计划开始时间：</label>
              <span>{{ parseTime(taskInfo.planStartTime, '{y}-{m}-{d} {h}:{i}') }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>计划结束时间：</label>
              <span>{{ parseTime(taskInfo.planEndTime, '{y}-{m}-{d} {h}:{i}') }}</span>
            </div>
          </el-col>
        </el-row>
      </el-card>

      <!-- 派工表单区域 -->
      <el-card class="dispatch-form-card" shadow="never">
        <div slot="header">
          <span class="card-title">派工信息</span>
        </div>
        <el-form :model="form" :rules="rules" ref="dispatchForm" label-width="120px">
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="指派人员" prop="assignedPersonnelId">
                <el-select 
                  v-model="form.assignedPersonnelId" 
                  placeholder="请选择指派人员" 
                  clearable 
                  filterable
                  @change="onPersonnelChange"
                  style="width: 100%"
                >
                  <el-option
                    v-for="person in personnelList"
                    :key="person.personnelId"
                    :label="person.personnelName"
                    :value="person.personnelId"
                  >
                    <div class="personnel-option">
                      <span class="name">{{ person.personnelName }}</span>
                      <span class="skill">技能等级: {{ person.skillLevel }}</span>
                      <span class="workload">负荷: {{ person.currentWorkload }}/{{ person.maxConcurrentTasks }}</span>
                      <el-tag 
                        v-if="person.recommendationLevel" 
                        :type="getRecommendationTagType(person.recommendationLevel)"
                        size="mini"
                      >
                        {{ getRecommendationText(person.recommendationLevel) }}
                      </el-tag>
                    </div>
                  </el-option>
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="优先级" prop="priorityLevel">
                <el-select v-model="form.priorityLevel" placeholder="请选择优先级" style="width: 100%">
                  <el-option label="低" value="LOW" />
                  <el-option label="普通" value="NORMAL" />
                  <el-option label="高" value="HIGH" />
                  <el-option label="紧急" value="URGENT" />
                </el-select>
              </el-form-item>
            </el-col>
            <!-- 使用DispatchTimeManager组件进行时间管理 -->
            <el-col :span="24">
              <DispatchTimeManager
                :model-start-time="form.planStartTime"
                :model-end-time="form.planEndTime"
                :personnel-id="form.assignedPersonnelId"
                :task-info="taskInfo"
                :conflict-status="conflictStatus"
                @time-conflict-check="handleTimeConflictCheck"
                @update:modelStartTime="handleStartTimeChange"
                @update:modelEndTime="handleEndTimeChange"
                @time-change="handleTimeChange"
              />
            </el-col>
            <!-- 冲突检测结果显示 -->
            <el-col :span="24" v-if="conflictStatus !== 'idle'">
              <div class="conflict-detection-result">
                <!-- 检测中 -->
                <div v-if="conflictStatus === 'checking'" class="conflict-checking">
                  <i class="el-icon-loading"></i>
                  <span>正在检测时间冲突...</span>
                </div>
                
                <!-- 无冲突 -->
                <div v-if="conflictStatus === 'success'" class="conflict-success">
                  <i class="el-icon-success"></i>
                  <span>时间段可用，无冲突</span>
                </div>
                
                <!-- 有冲突 -->
                <div v-if="conflictStatus === 'conflict'" class="conflict-error">
                  <div class="conflict-summary">
                    <i class="el-icon-warning"></i>
                    <span>检测到 {{ conflictData.conflictCount || 0 }} 个时间冲突</span>
                    <el-link type="primary" @click="showConflictDetails" style="margin-left: 10px">
                      查看详情
                    </el-link>
                  </div>
                  
                  <!-- 冲突简要信息 -->
                  <div class="conflict-brief" v-if="conflictData.conflicts && conflictData.conflicts.length > 0">
                    <div 
                      v-for="(conflict, index) in conflictData.conflicts.slice(0, 2)"
                      :key="index"
                      class="brief-item"
                    >
                      <el-tag type="danger" size="small">
                        {{ formatConflictTime(conflict) }}
                      </el-tag>
                      <span class="conflict-person">
                        {{ conflict.personnelName || '未知人员' }}
                      </span>
                    </div>
                    <div v-if="conflictData.conflicts.length > 2" class="more-conflicts">
                      还有 {{ conflictData.conflicts.length - 2 }} 个冲突...
                    </div>
                  </div>
                  
                  <!-- 快速操作 -->
                  <div class="quick-actions">
                    <el-button 
                      type="text" 
                      size="small"
                      @click="autoAdjustTime"
                      icon="el-icon-magic-stick"
                    >
                      自动调整到可用时间
                    </el-button>
                  </div>
                </div>
                
                <!-- 错误状态 -->
                <div v-if="conflictStatus === 'error'" class="conflict-error">
                  <i class="el-icon-error"></i>
                  <span>检测失败，请重试</span>
                </div>
              </div>
            </el-col>
            <el-col :span="24">
              <el-form-item label="特殊要求">
                <el-input 
                  v-model="form.specialRequirements" 
                  type="textarea" 
                  :rows="3"
                  placeholder="请输入特殊要求"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item>
                <el-checkbox v-model="form.autoGenerateTicket">自动生成工票</el-checkbox>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item>
                <el-checkbox v-model="form.autoAssignFlag">自动分配</el-checkbox>
              </el-form-item>
            </el-col>
          </el-row>
        </el-form>
      </el-card>

      <!-- 推荐人员区域 -->
      <el-card v-if="recommendedPersonnel.length > 0" class="recommended-card" shadow="never">
        <div slot="header">
          <span class="card-title">智能推荐人员</span>
          <el-button 
            type="text" 
            size="small" 
            @click="refreshRecommendations" 
            :loading="recommendationLoading"
          >
            刷新推荐
          </el-button>
        </div>
        <div class="recommended-list">
          <div 
            v-for="person in recommendedPersonnel" 
            :key="person.personnelId"
            class="recommended-item"
            :class="{ 'selected': form.assignedPersonnelId === person.personnelId }"
            @click="selectRecommendedPersonnel(person)"
          >
            <div class="person-info">
              <div class="name">{{ person.personnelName }}</div>
              <div class="details">
                <span>技能: {{ person.skillLevel }}级</span>
                <span>效率: {{ person.workEfficiency }}%</span>
                <span>负荷: {{ person.currentWorkload }}/{{ person.maxConcurrentTasks }}</span>
              </div>
            </div>
            <div class="score-info">
              <div class="match-score">{{ person.matchScore }}分</div>
              <el-tag 
                :type="getRecommendationTagType(person.recommendationLevel)"
                size="mini"
              >
                {{ getRecommendationText(person.recommendationLevel) }}
              </el-tag>
            </div>
            <div class="recommendation-reason">{{ person.recommendationReason }}</div>
          </div>
        </div>
      </el-card>

      <!-- 人员能力详情 -->
      <el-card v-if="selectedPersonnelCapacity" class="capacity-card" shadow="never">
        <div slot="header">
          <span class="card-title">人员能力详情</span>
        </div>
        <el-row :gutter="20">
          <el-col :span="6">
            <div class="capacity-item">
              <label>技能等级：</label>
              <el-rate v-model="selectedPersonnelCapacity.skillLevel" disabled show-score />
            </div>
          </el-col>
          <el-col :span="6">
            <div class="capacity-item">
              <label>工作效率：</label>
              <span>{{ selectedPersonnelCapacity.workEfficiency }}%</span>
            </div>
          </el-col>
          <el-col :span="6">
            <div class="capacity-item">
              <label>质量评分：</label>
              <el-rate v-model="selectedPersonnelCapacity.qualityRating" disabled show-score />
            </div>
          </el-col>
          <el-col :span="6">
            <div class="capacity-item">
              <label>当前负荷：</label>
              <span>{{ selectedPersonnelCapacity.currentWorkload }}/{{ selectedPersonnelCapacity.maxConcurrentTasks }}</span>
            </div>
          </el-col>
        </el-row>
      </el-card>
    </div>

    <div slot="footer" class="dialog-footer">
      <el-button @click="handleClose">取 消</el-button>
      <el-button type="primary" @click="handleSubmit" :loading="submitLoading">确 定</el-button>
    </div>
  </el-dialog>
</template>

<script>
import { 
  createPersonnelDispatch, 
  getRecommendedPersonnel, 
  getPersonnelCapacity,
  evaluatePersonnelCapacity 
} from "@/api/mes/dispatch/personnelDispatch";
import conflictDetectionService from '@/services/conflictDetectionService';
import { checkTimeConflict } from '@/api/mes/dispatch/conflictCheck';
import DispatchTimeManager from './WorkHourDispatchDialog/components/DispatchTimeManager.vue';

export default {
  name: "PersonnelDispatchDialog",
  components: {
    DispatchTimeManager
  },
  data() {
    return {
      visible: false,
      submitLoading: false,
      recommendationLoading: false,
      taskInfo: {},
      form: {
        taskId: null,
        workorderId: null,
        assignedPersonnelId: null,
        planStartTime: '',
        planEndTime: '',
        priorityLevel: 'NORMAL',
        specialRequirements: '',
        autoGenerateTicket: true,
        autoAssignFlag: false
      },
      rules: {
        assignedPersonnelId: [
          { required: true, message: '请选择指派人员', trigger: 'change' }
        ],
        planStartTime: [
          { required: true, message: '请选择计划开始时间', trigger: 'change' }
        ],
        planEndTime: [
          { required: true, message: '请选择计划结束时间', trigger: 'change' }
        ],
        priorityLevel: [
          { required: true, message: '请选择优先级', trigger: 'change' }
        ]
      },
      personnelList: [],
      recommendedPersonnel: [],
      selectedPersonnelCapacity: null,
      
      // 冲突检测相关
      conflictStatus: 'idle', // idle, checking, success, conflict, error
      conflictData: {},
      hasConflict: false,
      conflictCheckTimer: null
    };
  },
  computed: {
    // 时间输入框样式类
    timeInputClass() {
      if (this.conflictStatus === 'checking') return 'time-checking'
      if (this.conflictStatus === 'conflict') return 'time-conflict'
      if (this.conflictStatus === 'success') return 'time-available'
      return ''
    }
  },
  
  methods: {
    // 打开弹窗
    open(task) {
      console.log('=== PersonnelDispatchDialog 打开 ===');
      console.log('任务信息:', task);
      console.log('任务原始时间数据:', {
        planStartTime: task.planStartTime,
        planEndTime: task.planEndTime,
        planStartTimeType: typeof task.planStartTime,
        planEndTimeType: typeof task.planEndTime
      });

      this.visible = true;
      this.taskInfo = { ...task };

      // 🔧 处理时间字段，确保正确格式
      let startTime = task.planStartTime;
      let endTime = task.planEndTime;

      // 如果时间为空，使用当前时间作为默认值
      if (!startTime || startTime === '' || startTime === null) {
        const now = new Date();
        startTime = this.formatDateTime(now);
        console.log('🔧 开始时间为空，使用当前时间作为默认值:', startTime);
      }

      if (!endTime || endTime === '' || endTime === null) {
        const now = new Date();
        const defaultEnd = new Date(now.getTime() + 8 * 60 * 60 * 1000); // 默认8小时后
        endTime = this.formatDateTime(defaultEnd);
        console.log('🔧 结束时间为空，使用8小时后作为默认值:', endTime);
      }

      this.form = {
        taskId: task.taskId,
        workorderId: task.workorderId,
        assignedPersonnelId: null,
        planStartTime: startTime,
        planEndTime: endTime,
        priorityLevel: task.priorityLevel || 'NORMAL',
        specialRequirements: '',
        autoGenerateTicket: true,
        autoAssignFlag: false
      };

      console.log('🔧 修复后的表单数据:', this.form);
      console.log('🔧 最终时间字段:', {
        planStartTime: this.form.planStartTime,
        planEndTime: this.form.planEndTime,
        startTimeType: typeof this.form.planStartTime,
        endTimeType: typeof this.form.planEndTime
      });

      // 加载推荐人员
      this.loadRecommendedPersonnel();
    },

    // 关闭弹窗
    handleClose() {
      this.visible = false;
      this.resetForm();
    },

    // 重置表单
    resetForm() {
      this.form = {
        taskId: null,
        workorderId: null,
        assignedPersonnelId: null,
        planStartTime: '',
        planEndTime: '',
        priorityLevel: 'NORMAL',
        specialRequirements: '',
        autoGenerateTicket: true,
        autoAssignFlag: false
      };
      this.taskInfo = {};
      this.recommendedPersonnel = [];
      this.selectedPersonnelCapacity = null;
      this.resetConflictStatus();
      this.$refs.dispatchForm && this.$refs.dispatchForm.resetFields();
    },

    // 提交表单 - 增强版本（带冲突检测）
    async handleSubmit() {
      console.log('=== handleSubmit 方法被调用 ===');
      console.log('当前表单数据:', JSON.parse(JSON.stringify(this.form)));
      console.log('冲突状态:', this.conflictStatus);
      console.log('是否有冲突:', this.hasConflict);
      
      // 如果有未完成的冲突检测，等待完成
      if (this.conflictStatus === 'checking') {
        console.log('冲突检测中，退出提交');
        this.$message.warning('正在检测时间冲突，请稍候...');
        return;
      }
      
      // 如果有冲突，提示用户
      if (this.hasConflict) {
        try {
          await this.$confirm(
            `检测到${this.conflictData.conflictCount}个时间冲突，是否继续提交？`,
            '时间冲突提醒',
            {
              confirmButtonText: '继续提交',
              cancelButtonText: '调整时间',
              type: 'warning'
            }
          );
        } catch {
          // 用户选择调整时间
          this.showConflictDetails();
          return;
        }
      }
      
      console.log('=== 人员派工确认开始 ===')
      console.log('当前组件状态:', {
        form: this.form,
        taskInfo: this.taskInfo,
        selectedPersonnelCapacity: this.selectedPersonnelCapacity
      })
      
      this.$refs.dispatchForm.validate(async (valid) => {
        console.log('表单验证结果:', valid);
        if (!valid) {
          console.warn('表单验证失败')
          this.$modal.msgWarning('请完善必填信息后再提交')
          return
        }
        console.log('表单验证通过，继续提交流程');
        
        try {
          // 使用组合式函数进行增强验证
          const validationResult = this.performEnhancedValidation()
          if (!validationResult.isValid) {
            console.warn('增强验证失败:', validationResult.message)
            this.$modal.msgWarning(validationResult.message)
            return
          }
          
          this.submitLoading = true
          
          // 添加提交前的时间日志
          console.log('=== 提交前时间检查 ===');
          console.log('表单中的开始时间:', this.form.planStartTime);
          console.log('表单中的结束时间:', this.form.planEndTime);
          
          // 构建增强的提交数据
          const enhancedData = this.buildEnhancedSubmissionData()
          console.log('构建的增强提交数据:', JSON.stringify(enhancedData, null, 2))
          console.log('提交数据中的开始时间:', enhancedData.planStartTime);
          console.log('提交数据中的结束时间:', enhancedData.planEndTime);
          
          // 执行提交
          const response = await createPersonnelDispatch(enhancedData)
          
          console.log('人员派工提交成功:', response)
          this.$modal.msgSuccess("人员派工确认成功")
          this.$emit('success', response)
          this.handleClose()
          
        } catch (error) {
          console.error('人员派工提交失败:', error)
          
          // 分类错误处理
          const errorMessage = this.categorizeSubmissionError(error)
          this.$modal.msgError(`人员派工确认失败: ${errorMessage}`)
          
          // 错误上报
          this.reportSubmissionError(error, 'handleSubmit')
          
        } finally {
          this.submitLoading = false
          console.log('=== 人员派工确认结束 ===')
        }
      })
    },
    
    /**
     * 执行增强验证
     */
    performEnhancedValidation() {
      // 基础必填字段验证
      if (!this.form.assignedPersonnelId) {
        return { isValid: false, message: '请选择执行人员' }
      }
      
      if (!this.form.planStartTime || !this.form.planEndTime) {
        console.error('🚨 [验证失败] 时间字段为空:', {
          planStartTime: this.form.planStartTime,
          planEndTime: this.form.planEndTime,
          startTimeType: typeof this.form.planStartTime,
          endTimeType: typeof this.form.planEndTime
        });
        return { isValid: false, message: '请设置完整的计划时间' }
      }

      // 🔧 额外验证：检查时间字符串是否有效
      if (this.form.planStartTime === '' || this.form.planStartTime === 'undefined' || this.form.planStartTime === 'null') {
        console.error('🚨 [验证失败] 开始时间为无效字符串:', this.form.planStartTime);
        return { isValid: false, message: '开始时间格式无效，请重新设置' }
      }

      if (this.form.planEndTime === '' || this.form.planEndTime === 'undefined' || this.form.planEndTime === 'null') {
        console.error('🚨 [验证失败] 结束时间为无效字符串:', this.form.planEndTime);
        return { isValid: false, message: '结束时间格式无效，请重新设置' }
      }
      
      if (!this.taskInfo.taskId) {
        return { isValid: false, message: '任务信息不完整' }
      }
      
      // 时间逻辑验证
      const startTime = new Date(this.form.planStartTime)
      const endTime = new Date(this.form.planEndTime)
      const now = new Date()
      
      if (startTime >= endTime) {
        return { isValid: false, message: '计划开始时间必须早于结束时间' }
      }
      
      if (endTime <= now) {
        return { isValid: false, message: '计划结束时间不能早于当前时间' }
      }
      
      // 人员能力验证（如果有能力数据）
      if (this.selectedPersonnelCapacity) {
        const capacity = this.selectedPersonnelCapacity
        if (capacity.currentWorkload >= capacity.maxConcurrentTasks) {
          return { 
            isValid: false, 
            message: `所选人员工作负载已满 (${capacity.currentWorkload}/${capacity.maxConcurrentTasks})` 
          }
        }
        
        // 技能匹配度检查
        if (capacity.skillMatchRate < 60) {
          return { 
            isValid: false, 
            message: `所选人员技能匹配度较低 (${capacity.skillMatchRate}%)，建议选择其他人员` 
          }
        }
      }
      
      return { isValid: true, message: '增强验证通过' }
    },
    
    /**
     * 构建增强的提交数据
     */
    buildEnhancedSubmissionData() {
      const currentTime = new Date().toISOString()
      const requestId = `PERSONNEL_DISPATCH_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      
      return {
        // 请求标识信息
        requestId,
        requestTime: currentTime,
        dataVersion: 'v1.1',
        
        // 基础表单数据（保持向后兼容）
        ...this.form,
        autoGenerateTicket: this.form.autoGenerateTicket ? 'Y' : 'N',
        autoAssignFlag: this.form.autoAssignFlag ? 'Y' : 'N',
        
        // 增强的任务信息
        taskInfo: {
          taskId: this.taskInfo.taskId,
          taskCode: this.taskInfo.taskCode || '',
          taskName: this.taskInfo.taskName || '',
          workorderCode: this.taskInfo.workorderCode || '',
          productCode: this.taskInfo.productCode || '',
          processCode: this.taskInfo.processCode || '',
          workstationId: this.taskInfo.workstationId,
          planQuantity: this.taskInfo.planQuantity || 0,
          unitOfMeasure: this.taskInfo.unitOfMeasure || 'PCS'
        },
        
        // 人员详细信息
        personnelDetails: this.selectedPersonnelCapacity ? {
          personnelId: this.form.assignedPersonnelId,
          currentWorkload: this.selectedPersonnelCapacity.currentWorkload,
          maxConcurrentTasks: this.selectedPersonnelCapacity.maxConcurrentTasks,
          skillLevel: this.selectedPersonnelCapacity.skillLevel,
          skillMatchRate: this.selectedPersonnelCapacity.skillMatchRate,
          workEfficiency: this.selectedPersonnelCapacity.workEfficiency,
          recommendationLevel: this.selectedPersonnelCapacity.recommendationLevel
        } : null,
        
        // 派工配置
        dispatchConfig: {
          priorityLevel: this.form.priorityLevel,
          specialRequirements: this.form.specialRequirements || '',
          executionMode: 'SINGLE_PERSONNEL',
          planDuration: this.calculatePlanDuration(),
          autoOptions: {
            generateTicket: this.form.autoGenerateTicket,
            assignFlag: this.form.autoAssignFlag
          }
        },
        
        // 时间信息
        timeInfo: {
          planStartTime: this.form.planStartTime,
          planEndTime: this.form.planEndTime,
          estimatedDuration: this.calculatePlanDuration(),
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
        },
        
        // 元数据
        metadata: {
          submitSource: 'PERSONNEL_DISPATCH_DIALOG',
          clientInfo: {
            userAgent: navigator.userAgent,
            timestamp: currentTime,
            sessionId: sessionStorage.getItem('sessionId') || 'ANONYMOUS'
          },
          validationPassed: true,
          dataChecksum: this.generateSimpleChecksum(requestId + currentTime)
        }
      }
    },
    
    /**
     * 计算计划执行时长（小时）
     */
    calculatePlanDuration() {
      if (!this.form.planStartTime || !this.form.planEndTime) return 0
      
      const start = new Date(this.form.planStartTime)
      const end = new Date(this.form.planEndTime)
      
      if (isNaN(start.getTime()) || isNaN(end.getTime())) return 0
      
      const durationMs = end.getTime() - start.getTime()
      return Math.round((durationMs / (1000 * 60 * 60)) * 100) / 100
    },
    
    /**
     * 生成简单校验和
     */
    generateSimpleChecksum(data) {
      let hash = 0
      for (let i = 0; i < data.length; i++) {
        const char = data.charCodeAt(i)
        hash = ((hash << 5) - hash) + char
        hash = hash & hash
      }
      return Math.abs(hash).toString(16)
    },
    
    /**
     * 提交错误分类处理
     */
    categorizeSubmissionError(error) {
      if (error.code === 'NETWORK_ERROR' || error.message.includes('network')) {
        return '网络连接异常，请检查网络后重试'
      }
      
      if (error.code === 'VALIDATION_ERROR' || error.message.includes('validation')) {
        return `数据验证失败: ${error.message}`
      }
      
      if (error.code === 'BUSINESS_ERROR' || error.message.includes('business')) {
        return `业务处理失败: ${error.message}`
      }
      
      if (error.message.includes('timeout')) {
        return '请求超时，请稍后重试'
      }
      
      if (error.message.includes('personnel') || error.message.includes('人员')) {
        return `人员信息处理失败: ${error.message}`
      }
      
      return error.message || '系统异常，请联系管理员'
    },
    
    /**
     * 提交错误上报
     */
    reportSubmissionError(error, context) {
      console.error(`[${context}] 人员派工提交错误:`, {
        message: error.message,
        code: error.code,
        stack: error.stack,
        timestamp: new Date().toISOString(),
        context: context,
        formData: this.form,
        taskInfo: this.taskInfo,
        personnelCapacity: this.selectedPersonnelCapacity
      })
    },

    // 加载推荐人员
    loadRecommendedPersonnel() {
      if (!this.taskInfo.taskId) return;
      
      this.recommendationLoading = true;
      getRecommendedPersonnel(this.taskInfo.taskId).then(response => {
        this.recommendedPersonnel = response.data || [];
        this.personnelList = this.recommendedPersonnel.map(person => ({
          personnelId: person.personnelId,
          personnelName: person.personnelName,
          skillLevel: person.skillLevel,
          workEfficiency: person.workEfficiency,
          currentWorkload: person.currentWorkload,
          maxConcurrentTasks: person.maxConcurrentTasks,
          recommendationLevel: person.recommendationLevel
        }));
      }).finally(() => {
        this.recommendationLoading = false;
      });
    },

    // 刷新推荐
    refreshRecommendations() {
      this.loadRecommendedPersonnel();
    },

    // 选择推荐人员
    selectRecommendedPersonnel(person) {
      this.form.assignedPersonnelId = person.personnelId;
      this.onPersonnelChange();
    },

    // 人员选择变化
    onPersonnelChange() {
      if (this.form.assignedPersonnelId) {
        // 加载人员能力详情
        getPersonnelCapacity(this.form.assignedPersonnelId).then(response => {
          this.selectedPersonnelCapacity = response.data;
        });
        
        // 如果时间已选择，重新检测冲突
        if (this.form.planStartTime && this.form.planEndTime) {
          this.checkTimeConflict();
        }
      } else {
        this.selectedPersonnelCapacity = null;
        this.resetConflictStatus();
      }
    },
    
    // 时间变化处理
    onTimeChange() {
      // 添加详细的时间日志
      console.log('=== 时间选择器变化 ===');
      console.log('开始时间 (form.planStartTime):', this.form.planStartTime);
      console.log('结束时间 (form.planEndTime):', this.form.planEndTime);
      
      // 检查是否跨天
      if (this.form.planStartTime && this.form.planEndTime) {
        const start = new Date(this.form.planStartTime);
        const end = new Date(this.form.planEndTime);
        const startHour = start.getHours();
        const endHour = end.getHours();
        const isCrossDay = end.getDate() > start.getDate() || end.getMonth() > start.getMonth();
        
        console.log('开始时间小时:', startHour, '结束时间小时:', endHour);
        console.log('是否跨天:', isCrossDay);
        console.log('时间差(小时):', (end - start) / (1000 * 60 * 60));
      }
      
      if (!this.form.planStartTime || !this.form.planEndTime) {
        this.resetConflictStatus();
        return;
      }
      
      if (!this.form.assignedPersonnelId) {
        return;
      }
      
      // 执行冲突检测
      this.checkTimeConflict();
    },

    // DispatchTimeManager组件事件处理方法
    
    /**
     * 处理DispatchTimeManager的时间冲突检查事件
     * @param {Object} params - 冲突检查参数
     */
    handleTimeConflictCheck(params) {
      console.log('=== DispatchTimeManager 触发冲突检查 ===');
      console.log('检查参数:', params);
      
      // 使用现有的冲突检测逻辑
      this.checkTimeConflict();
    },
    
    /**
     * 处理开始时间变化（来自DispatchTimeManager的update:modelStartTime事件）
     * @param {string} startTime - 新的开始时间
     */
    handleStartTimeChange(startTime) {
      console.log('=== DispatchTimeManager开始时间变化 ===');
      console.log('新开始时间:', startTime);
      
      // 更新表单数据
      this.form.planStartTime = startTime;
      
      // 触发现有的时间变化处理
      this.onTimeChange();
    },
    
    /**
     * 处理结束时间变化（来自DispatchTimeManager的update:modelEndTime事件）
     * @param {string} endTime - 新的结束时间
     */
    handleEndTimeChange(endTime) {
      console.log('=== DispatchTimeManager结束时间变化 ===');
      console.log('新结束时间:', endTime);
      
      // 更新表单数据
      this.form.planEndTime = endTime;
      
      // 触发现有的时间变化处理
      this.onTimeChange();
    },

    /**
     * 处理通用时间变化事件（来自DispatchTimeManager的time-change事件）
     * @param {Object} timeData - 包含startTime和endTime的对象
     */
    handleTimeChange(timeData) {
      console.log('=== DispatchTimeManager通用时间变化 ===');
      console.log('时间数据:', timeData);
      
      // 更新表单数据
      if (timeData.startTime !== undefined) {
        this.form.planStartTime = timeData.startTime;
      }
      if (timeData.endTime !== undefined) {
        this.form.planEndTime = timeData.endTime;
      }
      
      // 触发现有的时间变化处理
      this.onTimeChange();
    },
    
    // 检测时间冲突
    async checkTimeConflict() {
      // 清除之前的定时器
      if (this.conflictCheckTimer) {
        clearTimeout(this.conflictCheckTimer);
      }
      
      // 参数验证
      if (!this.form.assignedPersonnelId || !this.taskInfo.taskId ||
          !this.form.planStartTime || !this.form.planEndTime) {
        return;
      }
      
      this.conflictStatus = 'checking';
      
      try {
        // 添加冲突检测请求日志
        console.log('=== 冲突检测请求参数 ===');
        console.log('开始时间:', this.form.planStartTime);
        console.log('结束时间:', this.form.planEndTime);
        console.log('人员ID:', this.form.assignedPersonnelId);
        console.log('任务ID:', this.taskInfo.taskId);
        
        const result = await conflictDetectionService.checkConflict({
          personnelId: this.form.assignedPersonnelId,
          taskId: this.taskInfo.taskId,
          machineryId: this.taskInfo.machineryId || '',
          planStartTime: this.form.planStartTime,
          planEndTime: this.form.planEndTime,
          excludeDispatchId: this.form.dispatchId || null
        });
        
        this.conflictData = result;
        this.hasConflict = result.hasConflict;
        
        if (result.hasConflict) {
          this.conflictStatus = 'conflict';
          this.$message.warning(`检测到${result.conflictCount}个时间冲突`);
        } else {
          this.conflictStatus = 'success';
        }
      } catch (error) {
        this.conflictStatus = 'error';
        console.error('冲突检测失败:', error);
      }
    },
    
    // 重置冲突状态
    resetConflictStatus() {
      this.conflictStatus = 'idle';
      this.conflictData = {};
      this.hasConflict = false;
      if (this.conflictCheckTimer) {
        clearTimeout(this.conflictCheckTimer);
        this.conflictCheckTimer = null;
      }
    },
    
    // 显示冲突详情
    showConflictDetails() {
      if (!this.conflictData.conflicts || this.conflictData.conflicts.length === 0) {
        return;
      }
      
      let detailsHtml = '<div class="conflict-details-dialog">';
      detailsHtml += '<h4>冲突详情：</h4>';
      
      this.conflictData.conflicts.forEach((conflict, index) => {
        detailsHtml += `
          <div class="conflict-item" style="margin-bottom: 15px; padding: 10px; border: 1px solid #e4e7ed; border-radius: 4px;">
            <p style="margin: 5px 0;"><strong>冲突 ${index + 1}：</strong></p>
            <ul style="margin: 5px 0; padding-left: 20px;">
              <li>派工单号：${conflict.dispatchCode || '未知'}</li>
              <li>人员：${conflict.personnelName || '未知'}</li>
              <li>任务：${conflict.taskName || '未知'}</li>
              <li>设备：${conflict.machineryName || '手工作业'}</li>
              <li>时间：${this.parseTime(conflict.planStartTime, '{y}-{m}-{d} {h}:{i}')} ~ ${this.parseTime(conflict.planEndTime, '{h}:{i}')}</li>
            </ul>
          </div>
        `;
      });
      
      if (this.conflictData.suggestions && this.conflictData.suggestions.length > 0) {
        detailsHtml += '<h4 style="margin-top: 15px;">建议：</h4>';
        detailsHtml += '<ul style="padding-left: 20px;">';
        this.conflictData.suggestions.forEach(suggestion => {
          detailsHtml += `<li>${suggestion}</li>`;
        });
        detailsHtml += '</ul>';
      }
      
      detailsHtml += '</div>';
      
      this.$alert(detailsHtml, '时间冲突详情', {
        dangerouslyUseHTMLString: true,
        confirmButtonText: '确定',
        customClass: 'conflict-dialog'
      });
    },
    
    // 自动调整时间
    async autoAdjustTime() {
      try {
        const slots = await conflictDetectionService.getAvailableTimeSlots({
          personnelId: this.form.assignedPersonnelId,
          taskId: this.taskInfo.taskId,
          machineryId: this.taskInfo.machineryId || '',
          targetDate: this.form.planStartTime ? this.form.planStartTime.split(' ')[0] : new Date().toLocaleDateString('en-CA'), // 🔧 修复时区问题：使用本地日期
          duration: this.calculatePlanDuration() * 60 // 转换为分钟
        });
        
        if (slots && slots.length > 0) {
          // 选择第一个可用时间段
          const slot = slots[0];
          this.form.planStartTime = slot.startTime;
          this.form.planEndTime = slot.endTime;
          
          // 重新检测（应该无冲突）
          await this.checkTimeConflict();
          
          this.$message.success('已自动调整到可用时间段');
        } else {
          this.$message.warning('未找到合适的可用时间段，请手动调整');
        }
      } catch (error) {
        console.error('获取可用时间段失败:', error);
        this.$message.error('自动调整失败，请手动选择时间');
      }
    },
    
    // 格式化冲突时间显示
    formatConflictTime(conflict) {
      if (!conflict.planStartTime || !conflict.planEndTime) return '未知时间';
      const start = this.parseTime(conflict.planStartTime, '{h}:{i}');
      const end = this.parseTime(conflict.planEndTime, '{h}:{i}');
      return `${start}-${end}`;
    },

    // 获取推荐等级标签类型
    getRecommendationTagType(level) {
      const typeMap = {
        'EXCELLENT': 'success',
        'GOOD': 'primary', 
        'AVERAGE': 'warning',
        'POOR': 'danger'
      };
      return typeMap[level] || 'info';
    },

    // 获取推荐等级文本
    getRecommendationText(level) {
      const textMap = {
        'EXCELLENT': '优秀',
        'GOOD': '良好',
        'AVERAGE': '一般',
        'POOR': '较差'
      };
      return textMap[level] || '未知';
    },

    // 🔧 格式化日期时间为字符串
    formatDateTime(date) {
      if (!date) return '';

      const d = new Date(date);
      if (isNaN(d.getTime())) return '';

      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const hours = String(d.getHours()).padStart(2, '0');
      const minutes = String(d.getMinutes()).padStart(2, '0');
      const seconds = String(d.getSeconds()).padStart(2, '0');

      return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
    }
  }
};
</script>

<style lang="scss" scoped>
.dispatch-dialog {
  .task-info-card,
  .dispatch-form-card,
  .recommended-card,
  .capacity-card {
    margin-bottom: 20px;
    
    .card-title {
      font-weight: bold;
      color: #303133;
    }
  }

  .info-item {
    margin-bottom: 12px;
    
    label {
      font-weight: 500;
      color: #606266;
      margin-right: 8px;
    }
    
    span {
      color: #303133;
    }
  }

  .personnel-option {
    display: flex;
    justify-content: space-between;
    align-items: center;
    
    .name {
      font-weight: 500;
    }
    
    .skill,
    .workload {
      font-size: 12px;
      color: #909399;
      margin-left: 8px;
    }
  }

  .recommended-list {
    .recommended-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px;
      margin-bottom: 8px;
      border: 1px solid #EBEEF5;
      border-radius: 4px;
      cursor: pointer;
      transition: all 0.3s;

      &:hover {
        border-color: #C0C4CC;
        background-color: #F5F7FA;
      }

      &.selected {
        border-color: #409EFF;
        background-color: #ECF5FF;
      }

      .person-info {
        flex: 1;
        
        .name {
          font-weight: 500;
          margin-bottom: 4px;
        }
        
        .details {
          font-size: 12px;
          color: #909399;
          
          span {
            margin-right: 12px;
          }
        }
      }

      .score-info {
        text-align: right;
        margin-right: 16px;
        
        .match-score {
          font-size: 18px;
          font-weight: bold;
          color: #409EFF;
          margin-bottom: 4px;
        }
      }

      .recommendation-reason {
        flex: 1;
        font-size: 12px;
        color: #606266;
        text-align: right;
        max-width: 200px;
      }
    }
  }

  .capacity-card {
    .capacity-item {
      margin-bottom: 12px;
      
      label {
        font-weight: 500;
        color: #606266;
        margin-right: 8px;
        display: block;
        margin-bottom: 4px;
      }
    }
  }
}

.dialog-footer {
  text-align: right;
}

// 冲突检测样式
.conflict-detection-result {
  margin-top: 10px;
  padding: 12px;
  border-radius: 4px;
  
  .conflict-checking {
    color: #909399;
    
    i {
      margin-right: 8px;
      animation: spin 1s linear infinite;
    }
  }
  
  .conflict-success {
    background-color: #f0f9ff;
    border: 1px solid #b3e5fc;
    color: #67c23a;
    padding: 8px 12px;
    border-radius: 4px;
    
    i {
      margin-right: 8px;
    }
  }
  
  .conflict-error {
    background-color: #fef0f0;
    border: 1px solid #fbc4c4;
    padding: 8px 12px;
    border-radius: 4px;
    
    .conflict-summary {
      color: #f56c6c;
      margin-bottom: 10px;
      
      i {
        margin-right: 8px;
      }
    }
    
    .conflict-brief {
      margin-top: 10px;
      
      .brief-item {
        margin-bottom: 8px;
        display: flex;
        align-items: center;
        gap: 10px;
        
        .conflict-person {
          color: #606266;
          font-size: 13px;
        }
      }
      
      .more-conflicts {
        color: #909399;
        font-size: 12px;
        font-style: italic;
        margin-top: 5px;
      }
    }
    
    .quick-actions {
      margin-top: 10px;
      padding-top: 10px;
      border-top: 1px solid #e4e7ed;
    }
  }
}

// 时间输入框状态样式
::v-deep .el-date-editor {
  &.time-checking {
    .el-input__inner {
      border-color: #909399 !important;
      position: relative;
    }
    
    &::after {
      content: '';
      position: absolute;
      right: 40px;
      top: 50%;
      transform: translateY(-50%);
      width: 14px;
      height: 14px;
      border: 2px solid #409eff;
      border-radius: 50%;
      border-top-color: transparent;
      animation: spin 1s linear infinite;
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

// 表单项冲突状态
.el-form-item.has-conflict {
  ::v-deep .el-form-item__label {
    color: #f56c6c;
    
    &::before {
      color: #f56c6c;
    }
  }
}

// 动画定义
@keyframes spin {
  to { 
    transform: translateY(-50%) rotate(360deg); 
  }
}
</style>