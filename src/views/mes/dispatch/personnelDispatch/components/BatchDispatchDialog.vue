<template>
  <el-dialog 
    title="批量派工" 
    :visible.sync="visible" 
    width="800px" 
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    @close="handleClose"
  >
    <div class="batch-dispatch-dialog">
      <!-- 选中任务列表 -->
      <el-card class="selected-tasks-card" shadow="never">
        <div slot="header">
          <span class="card-title">选中任务（{{ selectedTasks.length }}个）</span>
        </div>
        <el-table :data="selectedTasks" size="small" max-height="300">
          <el-table-column label="工单编码" prop="workorderCode" min-width="120" />
          <el-table-column label="物料编码" prop="itemCode" min-width="120" />
          <el-table-column label="物料名称" prop="itemName" min-width="150" show-overflow-tooltip />
          <el-table-column label="工序" prop="processName" min-width="100" />
          <el-table-column label="计划数量" align="center" min-width="100">
            <template slot-scope="scope">
              {{ scope.row.planQuantity }} {{ scope.row.unitOfMeasure }}
            </template>
          </el-table-column>
          <el-table-column label="计划开始时间" align="center" width="150">
            <template slot-scope="scope">
              <span>{{ parseTime(scope.row.planStartTime, '{y}-{m}-{d} {h}:{i}') }}</span>
            </template>
          </el-table-column>
          <el-table-column label="紧急标志" align="center" width="80">
            <template slot-scope="scope">
              <el-tag v-if="scope.row.urgentFlag === 'Y'" type="danger" size="mini">紧急</el-tag>
              <el-tag v-else type="info" size="mini">普通</el-tag>
            </template>
          </el-table-column>
        </el-table>
      </el-card>

      <!-- 批量派工表单 -->
      <el-card class="batch-form-card" shadow="never">
        <div slot="header">
          <span class="card-title">派工信息</span>
        </div>
        <el-form :model="form" :rules="rules" ref="batchForm" label-width="120px">
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="派工策略" prop="dispatchStrategy">
                <el-select v-model="form.dispatchStrategy" placeholder="请选择派工策略" @change="onStrategyChange" style="width: 100%">
                  <el-option label="指定人员" value="ASSIGN_PERSON" />
                  <el-option label="智能推荐" value="INTELLIGENT_RECOMMEND" />
                  <el-option label="负荷均衡" value="LOAD_BALANCE" />
                  <el-option label="技能匹配" value="SKILL_MATCH" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12" v-if="form.dispatchStrategy === 'ASSIGN_PERSON'">
              <el-form-item label="指派人员" prop="assignedPersonnelId">
                <el-select 
                  v-model="form.assignedPersonnelId" 
                  placeholder="请选择指派人员" 
                  clearable 
                  filterable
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
                      <span class="skill">技能: {{ person.skillLevel }}级</span>
                      <span class="workload">负荷: {{ person.currentWorkload }}/{{ person.maxConcurrentTasks }}</span>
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
            <el-col :span="12">
              <el-form-item label="计划开始时间" prop="planStartTime">
                <el-date-picker
                  v-model="form.planStartTime"
                  type="datetime"
                  placeholder="请选择计划开始时间"
                  value-format="yyyy-MM-dd HH:mm:ss"
                  style="width: 100%"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="计划结束时间" prop="planEndTime">
                <el-date-picker
                  v-model="form.planEndTime"
                  type="datetime"
                  placeholder="请选择计划结束时间"
                  value-format="yyyy-MM-dd HH:mm:ss"
                  style="width: 100%"
                />
              </el-form-item>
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
                <el-checkbox v-model="form.autoAssignFlag">自动分配标志</el-checkbox>
              </el-form-item>
            </el-col>
          </el-row>
        </el-form>
      </el-card>

      <!-- 智能推荐结果 -->
      <el-card v-if="form.dispatchStrategy === 'INTELLIGENT_RECOMMEND' && recommendResults.length > 0" class="recommend-results-card" shadow="never">
        <div slot="header">
          <span class="card-title">智能推荐结果</span>
        </div>
        <el-table :data="recommendResults" size="small">
          <el-table-column label="任务" min-width="200">
            <template slot-scope="scope">
              <div>{{ scope.row.workorderCode }} - {{ scope.row.processName }}</div>
            </template>
          </el-table-column>
          <el-table-column label="推荐人员" min-width="150">
            <template slot-scope="scope">
              <div v-if="scope.row.recommendedPersonnel">
                <span>{{ scope.row.recommendedPersonnel.personnelName }}</span>
                <el-tag 
                  :type="getRecommendationTagType(scope.row.recommendedPersonnel.recommendationLevel)"
                  size="mini"
                  style="margin-left: 8px"
                >
                  {{ getRecommendationText(scope.row.recommendedPersonnel.recommendationLevel) }}
                </el-tag>
              </div>
              <span v-else style="color: #F56C6C;">无推荐</span>
            </template>
          </el-table-column>
          <el-table-column label="匹配度" align="center" width="100">
            <template slot-scope="scope">
              <span v-if="scope.row.recommendedPersonnel">{{ scope.row.recommendedPersonnel.matchScore }}分</span>
              <span v-else>-</span>
            </template>
          </el-table-column>
          <el-table-column label="推荐原因" min-width="200">
            <template slot-scope="scope">
              <span v-if="scope.row.recommendedPersonnel">{{ scope.row.recommendedPersonnel.recommendationReason }}</span>
              <span v-else style="color: #F56C6C;">无合适人员</span>
            </template>
          </el-table-column>
          <el-table-column label="操作" align="center" width="100">
            <template slot-scope="scope">
              <el-button 
                v-if="scope.row.recommendedPersonnel" 
                type="text" 
                size="mini" 
                @click="adjustRecommendation(scope.row)"
              >
                调整
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card>

      <!-- 派工结果预览 -->
      <el-card v-if="dispatchPreview.length > 0" class="preview-card" shadow="never">
        <div slot="header">
          <span class="card-title">派工结果预览</span>
        </div>
        <el-table :data="dispatchPreview" size="small">
          <el-table-column label="任务" min-width="200">
            <template slot-scope="scope">
              <div>{{ scope.row.workorderCode }} - {{ scope.row.processName }}</div>
            </template>
          </el-table-column>
          <el-table-column label="派工人员" min-width="120">
            <template slot-scope="scope">
              <span>{{ scope.row.assignedPersonnelName }}</span>
            </template>
          </el-table-column>
          <el-table-column label="计划开始时间" align="center" width="150">
            <template slot-scope="scope">
              <span>{{ parseTime(scope.row.planStartTime, '{y}-{m}-{d} {h}:{i}') }}</span>
            </template>
          </el-table-column>
          <el-table-column label="计划结束时间" align="center" width="150">
            <template slot-scope="scope">
              <span>{{ parseTime(scope.row.planEndTime, '{y}-{m}-{d} {h}:{i}') }}</span>
            </template>
          </el-table-column>
          <el-table-column label="状态" align="center" width="100">
            <template slot-scope="scope">
              <el-tag v-if="scope.row.canDispatch" type="success" size="mini">可派工</el-tag>
              <el-tag v-else type="danger" size="mini">不可派工</el-tag>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </div>

    <div slot="footer" class="dialog-footer">
      <el-button @click="handleClose">取 消</el-button>
      <el-button 
        type="primary" 
        @click="handlePreview" 
        :loading="previewLoading"
        v-if="!dispatchPreview.length"
      >
        预 览
      </el-button>
      <el-button 
        type="primary" 
        @click="handleSubmit" 
        :loading="submitLoading"
        v-if="dispatchPreview.length"
      >
        确认派工
      </el-button>
    </div>
    
    <!-- 批量操作进度条 -->
    <el-dialog
      title="批量派工进度"
      :visible.sync="progressVisible"
      width="500px"
      :close-on-click-modal="false"
      :close-on-press-escape="false"
      :show-close="false"
      center
    >
      <div class="progress-container">
        <el-progress 
          :percentage="progressPercentage" 
          :status="progressPercentage === 100 ? 'success' : ''"
          :stroke-width="20"
        />
        <div class="progress-info">
          <p class="progress-text">{{ progressText }}</p>
          <p class="current-task" v-if="currentProcessingTask">
            当前处理：{{ currentProcessingTask }}
          </p>
        </div>
      </div>
    </el-dialog>
    
    <!-- 批量操作结果反馈 -->
    <el-dialog
      title="批量派工结果"
      :visible.sync="resultDialogVisible"
      width="700px"
      @close="handleResultClose"
    >
      <div class="result-summary">
        <el-row :gutter="20">
          <el-col :span="8">
            <div class="result-item">
              <div class="result-value total">{{ batchResults.total }}</div>
              <div class="result-label">任务总数</div>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="result-item">
              <div class="result-value success">{{ batchResults.success }}</div>
              <div class="result-label">成功派工</div>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="result-item">
              <div class="result-value failed">{{ batchResults.failed }}</div>
              <div class="result-label">失败数量</div>
            </div>
          </el-col>
        </el-row>
      </div>
      
      <el-tabs v-model="activeTab" style="margin-top: 20px;">
        <el-tab-pane label="成功列表" name="success" v-if="batchResults.successList.length > 0">
          <el-table :data="batchResults.successList" size="small" max-height="300">
            <el-table-column label="工单编码" prop="workorderCode" />
            <el-table-column label="物料名称" prop="itemName" />
            <el-table-column label="派工人员" prop="personnelName" />
            <el-table-column label="派工数量" prop="dispatchQuantity" />
          </el-table>
        </el-tab-pane>
        
        <el-tab-pane label="失败列表" name="failed" v-if="batchResults.failedList.length > 0">
          <el-table :data="batchResults.failedList" size="small" max-height="300">
            <el-table-column label="工单编码" prop="workorderCode" />
            <el-table-column label="物料名称" prop="itemName" />
            <el-table-column label="失败原因" prop="errorMessage" show-overflow-tooltip />
          </el-table>
        </el-tab-pane>
      </el-tabs>
      
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" @click="handleResultClose">确 定</el-button>
        <el-button @click="exportResults" v-if="batchResults.total > 0">导出结果</el-button>
      </div>
    </el-dialog>
  </el-dialog>
</template>

<script>
import { 
  batchCreateDispatch, 
  getRecommendedPersonnel, 
  listPersonnelCapacity
} from "@/api/mes/dispatch/personnelDispatch";

import IntelligentDistributor from '@/utils/IntelligentDistributor'
import { fullApiMixin } from '@/mixins/api'

export default {
  name: "BatchDispatchDialog",
  mixins: [fullApiMixin],
  data() {
    return {
      visible: false,
      submitLoading: false,
      previewLoading: false,
      selectedTasks: [],
      // 进度相关
      progressVisible: false,
      progressPercentage: 0,
      progressText: '',
      currentProcessingTask: '',
      // 结果反馈
      resultDialogVisible: false,
      batchResults: {
        total: 0,
        success: 0,
        failed: 0,
        successList: [],
        failedList: []
      },
      form: {
        dispatchStrategy: 'ASSIGN_PERSON',
        assignedPersonnelId: null,
        planStartTime: '',
        planEndTime: '',
        priorityLevel: 'NORMAL',
        specialRequirements: '',
        autoGenerateTicket: true,
        autoAssignFlag: false
      },
      rules: {
        dispatchStrategy: [
          { required: true, message: '请选择派工策略', trigger: 'change' }
        ],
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
      recommendResults: [],
      dispatchPreview: []
    };
  },
  methods: {
    // 打开弹窗
    open(selectedTasks) {
      this.visible = true;
      this.selectedTasks = [...selectedTasks];
      this.resetForm();
      
      // 加载人员列表
      this.loadPersonnelList();
    },

    // 关闭弹窗
    handleClose() {
      this.visible = false;
      this.resetForm();
    },

    // 重置表单
    resetForm() {
      this.form = {
        dispatchStrategy: 'ASSIGN_PERSON',
        assignedPersonnelId: null,
        planStartTime: '',
        planEndTime: '',
        priorityLevel: 'NORMAL',
        specialRequirements: '',
        autoGenerateTicket: true,
        autoAssignFlag: false
      };
      this.recommendResults = [];
      this.dispatchPreview = [];
      this.$refs.batchForm && this.$refs.batchForm.resetFields();
    },

    // 策略变化
    onStrategyChange() {
      this.recommendResults = [];
      this.dispatchPreview = [];
      
      // 如果选择智能推荐，加载推荐结果
      if (this.form.dispatchStrategy === 'INTELLIGENT_RECOMMEND') {
        this.loadRecommendationResults();
      }
      
      // 更新验证规则
      this.updateValidationRules();
    },

    // 更新验证规则
    updateValidationRules() {
      if (this.form.dispatchStrategy === 'ASSIGN_PERSON') {
        this.rules.assignedPersonnelId[0].required = true;
      } else {
        this.rules.assignedPersonnelId[0].required = false;
      }
    },

    // 加载人员列表
    loadPersonnelList() {
      listPersonnelCapacity({ enableFlag: 'Y' }).then(response => {
        this.personnelList = (response.rows || []).map(person => ({
          personnelId: person.personnelId,
          personnelName: person.personnelId, // 需要关联用户表获取姓名
          skillLevel: person.skillLevel,
          workEfficiency: person.workEfficiency,
          currentWorkload: person.currentWorkload,
          maxConcurrentTasks: person.maxConcurrentTasks
        }));
      });
    },

    // 加载智能推荐结果
    loadRecommendationResults() {
      this.previewLoading = true;
      
      const promises = this.selectedTasks.map(task => 
        getRecommendedPersonnel(task.taskId).then(response => ({
          ...task,
          recommendedPersonnel: response.data && response.data.length > 0 ? response.data[0] : null
        })).catch(() => ({
          ...task,
          recommendedPersonnel: null
        }))
      );
      
      Promise.all(promises).then(results => {
        this.recommendResults = results;
      }).finally(() => {
        this.previewLoading = false;
      });
    },

    // 调整推荐
    adjustRecommendation(taskResult) {
      // 可以打开一个子弹窗进行人员调整
      this.$message.info('调整功能开发中...');
    },

    // 预览派工结果
    handlePreview() {
      this.$refs.batchForm.validate((valid) => {
        if (valid) {
          this.generateDispatchPreview();
        }
      });
    },

    // 生成派工预览
    generateDispatchPreview() {
      this.previewLoading = true;
      
      let preview = [];
      
      if (this.form.dispatchStrategy === 'ASSIGN_PERSON') {
        // 指定人员派工
        const selectedPersonnel = this.personnelList.find(p => p.personnelId === this.form.assignedPersonnelId);
        preview = this.selectedTasks.map(task => ({
          ...task,
          assignedPersonnelId: this.form.assignedPersonnelId,
          assignedPersonnelName: (selectedPersonnel && selectedPersonnel.personnelName) || '未知',
          planStartTime: this.form.planStartTime,
          planEndTime: this.form.planEndTime,
          priorityLevel: this.form.priorityLevel,
          canDispatch: true
        }));
      } else if (this.form.dispatchStrategy === 'INTELLIGENT_RECOMMEND') {
        // 智能推荐派工
        preview = this.recommendResults.map(result => ({
          ...result,
          assignedPersonnelId: result.recommendedPersonnel && result.recommendedPersonnel.personnelId,
          assignedPersonnelName: (result.recommendedPersonnel && result.recommendedPersonnel.personnelName) || '无推荐',
          planStartTime: this.form.planStartTime,
          planEndTime: this.form.planEndTime,
          priorityLevel: this.form.priorityLevel,
          canDispatch: !!result.recommendedPersonnel
        }));
      } else if (this.form.dispatchStrategy === 'LOAD_BALANCE') {
        // 负荷均衡派工 - 简化实现
        preview = this.selectedTasks.map((task, index) => {
          const person = this.personnelList[index % this.personnelList.length];
          return {
            ...task,
            assignedPersonnelId: person && person.personnelId,
            assignedPersonnelName: (person && person.personnelName) || '未知',
            planStartTime: this.form.planStartTime,
            planEndTime: this.form.planEndTime,
            priorityLevel: this.form.priorityLevel,
            canDispatch: !!person
          };
        });
      }
      
      this.dispatchPreview = preview;
      this.previewLoading = false;
    },

    // 提交批量派工
    handleSubmit() {
      const validDispatchList = this.dispatchPreview.filter(item => item.canDispatch);
      
      if (validDispatchList.length === 0) {
        this.$message.warning('没有可派工的任务');
        return;
      }

      this.submitLoading = true;
      
      // 获取选中人员的电话信息
      const selectedPersonnel = this.personnelList.find(p => p.personnelId === this.form.assignedPersonnelId);
      const personnelPhone = selectedPersonnel ? selectedPersonnel.phoneNumber : null;
      
      const request = {
        taskIds: validDispatchList.map(item => item.taskId),
        assignedPersonnelId: this.form.assignedPersonnelId,
        personnelPhone: personnelPhone, // 添加人员电话信息
        planStartTime: this.form.planStartTime,
        planEndTime: this.form.planEndTime,
        priorityLevel: this.form.priorityLevel,
        specialRequirements: this.form.specialRequirements,
        autoGenerateTicket: this.form.autoGenerateTicket ? 'Y' : 'N',
        autoAssignFlag: this.form.autoAssignFlag ? 'Y' : 'N'
      };

      batchCreateDispatch(request).then(response => {
        const successCount = (response.data || []).filter(result => !result.errorMessage).length;
        const failCount = (response.data || []).length - successCount;
        
        if (failCount > 0) {
          this.$modal.msgWarning(`批量派工完成，成功${successCount}个，失败${failCount}个`);
        } else {
          this.$modal.msgSuccess(`批量派工成功，共派工${successCount}个任务`);
        }
        
        this.$emit('success');
        this.handleClose();
      }).finally(() => {
        this.submitLoading = false;
      });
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
    }
  }
};
</script>

<style lang="scss" scoped>
.batch-dispatch-dialog {
  .selected-tasks-card,
  .batch-form-card,
  .recommend-results-card,
  .preview-card {
    margin-bottom: 20px;
    
    .card-title {
      font-weight: bold;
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
}

.dialog-footer {
  text-align: right;
}
</style>