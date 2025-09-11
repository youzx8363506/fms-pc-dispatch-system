<template>
  <el-dialog
    :title="dialogTitle"
    :visible.sync="dialogVisible"
    :width="dialogWidth"
    :top="dialogTop"
    :modal="true"
    :modal-append-to-body="false"
    :append-to-body="true"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    :before-close="handleDialogClose"
    class="work-hour-dispatch-dialog"
  >
    <div
      v-loading="dispatchState.loading"
      :element-loading-text="loadingText"
      element-loading-spinner="el-icon-loading"
      element-loading-background="rgba(0, 0, 0, 0.8)"
      class="dialog-content"
    >
      <!-- 任务信息头部 -->
      <TaskInfoHeader
        :task-info="dispatchState.taskInfo"
        :task-standard-time-display="taskStandardTimeDisplay"
      />

      <!-- 班组选择区域 -->
      <TeamSelector
        :selected-team="dispatchState.selectedTeam"
        :available-teams="dispatchState.availableTeams"
        :loading="dispatchState.teamLoading"
        @change="handleTeamChange"
        @refresh="handleTeamRefresh"
        @filter-change="handleTeamFilter"
        @collapse-change="handleTeamCollapseChange"
      />

      <!-- 人员表格区域 -->
      <PersonnelTable
        :personnel-list="dispatchState.personnelList"
        :selected-personnel-list="dispatchState.selectedPersonnel"
        :loading="dispatchState.personnelLoading"
        :table-height="personnelTableHeight"
        :task-info="dispatchState.taskInfo"
        @selection-change="handlePersonnelSelectionChange"
        @select-all-available="handleSelectAllAvailable"
        @clear-selection="handleClearSelection"
        @invert-selection="handleInvertSelection"
        @remove-selection="handleRemoveSelection"
        @view-personnel="handleViewPersonnel"
        @set-work-hour="handleSetWorkHour"
        @view-schedule="handleViewSchedule"
        @export-personnel="handleExportPersonnel"
        @refresh-personnel="handleRefreshPersonnel"
        @table-settings="handleTableSettings"
      />

      <!-- 派工配置区域 -->
      <div class="dispatch-config-section">
        <el-card shadow="never" class="config-card">
          <div class="config-header">
            <i class="el-icon-setting"></i>
            <span class="config-title">派工配置</span>
            <div class="config-actions">
              <el-tooltip content="重置为默认配置" placement="top">
                <el-button
                  size="mini"
                  type="text"
                  icon="el-icon-refresh"
                  @click="handleResetConfig"
                />
              </el-tooltip>
              
              <el-tooltip content="保存为模板" placement="top">
                <el-button
                  size="mini"
                  type="text"
                  icon="el-icon-collection-tag"
                  @click="handleSaveTemplate"
                />
              </el-tooltip>
            </div>
          </div>

          <div class="config-content">
            <el-row :gutter="16">
              <!-- 时间配置 -->
              <el-col :span="8">
                <div class="config-group">
                  <div class="group-title">时间配置</div>
                  <div class="config-items">
                    <div class="config-item">
                      <label class="config-label">计划开始时间</label>
                      <el-time-picker
                        v-model="dispatchState.dispatchConfig.planStartTime"
                        format="HH:mm:ss"
                        value-format="HH:mm:ss"
                        placeholder="选择开始时间"
                        size="small"
                        style="width: 100%"
                        @change="handleTimeConfigChange"
                      />
                    </div>
                    
                    <div class="config-item">
                      <label class="config-label">计划结束时间</label>
                      <el-time-picker
                        v-model="dispatchState.dispatchConfig.planEndTime"
                        format="HH:mm:ss"
                        value-format="HH:mm:ss"
                        placeholder="选择结束时间"
                        size="small"
                        style="width: 100%"
                        @change="handleTimeConfigChange"
                      />
                    </div>
                  </div>
                </div>
              </el-col>

              <!-- 优先级配置 -->
              <el-col :span="8">
                <div class="config-group">
                  <div class="group-title">优先级配置</div>
                  <div class="config-items">
                    <div class="config-item">
                      <label class="config-label">任务优先级</label>
                      <el-select
                        v-model="dispatchState.dispatchConfig.priority"
                        placeholder="选择优先级"
                        size="small"
                        style="width: 100%"
                        @change="handlePriorityChange"
                      >
                        <el-option label="低" value="LOW" />
                        <el-option label="正常" value="NORMAL" />
                        <el-option label="高" value="HIGH" />
                        <el-option label="紧急" value="URGENT" />
                      </el-select>
                    </div>
                    
                    <div class="config-item">
                      <label class="config-label">
                        <el-checkbox
                          v-model="dispatchState.dispatchConfig.urgentFlag"
                          @change="handleUrgentFlagChange"
                        >
                          紧急任务
                        </el-checkbox>
                      </label>
                    </div>
                  </div>
                </div>
              </el-col>

              <!-- 工时配置 -->
              <el-col :span="8">
                <div class="config-group">
                  <div class="group-title">工时配置</div>
                  <div class="config-items">
                    <div class="config-item">
                      <label class="config-label">工时分配方式</label>
                      <el-radio-group
                        v-model="dispatchState.dispatchConfig.hourDistribution"
                        size="small"
                        @change="handleHourDistributionChange"
                      >
                        <el-radio label="equal">平均分配</el-radio>
                        <el-radio label="manual">手动设置</el-radio>
                        <el-radio label="auto">智能分配</el-radio>
                      </el-radio-group>
                    </div>
                  </div>
                </div>
              </el-col>
            </el-row>
          </div>
        </el-card>
      </div>

      <!-- 工时分配详情 -->
      <div 
        v-if="dispatchState.selectedPersonnel.length > 0"
        class="work-hour-detail-section"
      >
        <el-card shadow="never" class="detail-card">
          <div class="detail-header">
            <i class="el-icon-time"></i>
            <span class="detail-title">工时分配详情</span>
            <div class="detail-summary">
              <span class="summary-item">
                已选人员: {{ dispatchState.selectedPersonnel.length }}人
              </span>
              <span class="summary-item">
                总计工时: {{ getTotalAllocatedHours() }}小时
              </span>
              <span class="summary-item">
                平均工时: {{ getAverageAllocatedHours() }}小时/人
              </span>
            </div>
          </div>

          <div class="detail-content">
            <el-table
              :data="dispatchState.selectedPersonnel"
              size="small"
              border
              stripe
              max-height="300"
            >
              <el-table-column
                type="index"
                label="序号"
                width="60"
                align="center"
              />
              
              <el-table-column
                label="人员信息"
                min-width="150"
              >
                <template slot-scope="{ row }">
                  <div class="personnel-cell">
                    <div class="personnel-name">{{ row.personnelName }}</div>
                    <div class="personnel-code">{{ row.personnelCode }}</div>
                  </div>
                </template>
              </el-table-column>
              
              <el-table-column
                label="技能等级"
                width="100"
                align="center"
              >
                <template slot-scope="{ row }">
                  <el-rate
                    :value="row.skillLevel || 1"
                    disabled
                    :max="5"
                    :colors="['#99A9BF', '#F7BA2A', '#FF9900']"
                  />
                </template>
              </el-table-column>
              
              <el-table-column
                label="分配工时"
                width="180"
                align="center"
              >
                <template slot-scope="{ row }">
                  <WorkHourEditCell
                    :value="row.allocatedHours"
                    :personnel-info="row"
                    :task-info="dispatchState.taskInfo"
                    :readonly="dispatchState.dispatchConfig.hourDistribution !== 'manual'"
                    @change="handleWorkHourChange(row, $event)"
                    @auto-calculated="handleAutoCalculated(row, $event)"
                  />
                </template>
              </el-table-column>
              
              <el-table-column
                label="预计完成时间"
                width="140"
                align="center"
              >
                <template slot-scope="{ row }">
                  <div class="time-cell">
                    {{ getEstimatedCompletionTime(row) }}
                  </div>
                </template>
              </el-table-column>
              
              <el-table-column
                label="操作"
                width="100"
                align="center"
              >
                <template slot-scope="{ row }">
                  <el-tooltip content="从选择中移除" placement="top">
                    <el-button
                      size="mini"
                      type="text"
                      icon="el-icon-delete"
                      @click="handleRemoveFromSelection(row)"
                    />
                  </el-tooltip>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </el-card>
      </div>
    </div>

    <!-- 对话框底部按钮 -->
    <div slot="footer" class="dialog-footer">
      <div class="footer-left">
        <el-tooltip content="验证派工设置" placement="top">
          <el-button
            size="small"
            icon="el-icon-check"
            :loading="validationState.validating"
            @click="handleValidateDispatch"
          >
            验证设置
          </el-button>
        </el-tooltip>
        
        <el-tooltip content="预览派工结果" placement="top">
          <el-button
            size="small"
            icon="el-icon-view"
            @click="handlePreviewDispatch"
          >
            预览结果
          </el-button>
        </el-tooltip>
      </div>
      
      <div class="footer-right">
        <el-button
          size="small"
          @click="handleCancel"
        >
          取消
        </el-button>
        
        <el-button
          size="small"
          type="primary"
          icon="el-icon-check"
          :loading="dispatchState.submitting"
          :disabled="!canConfirmDispatch"
          @click="handleConfirmDispatch"
        >
          确认派工
        </el-button>
      </div>
    </div>

    <!-- 验证结果弹窗 -->
    <el-dialog
      title="派工验证结果"
      :visible.sync="validationResultVisible"
      width="600px"
      append-to-body
    >
      <div class="validation-result">
        <div
          v-for="(result, index) in validationResults"
          :key="index"
          class="validation-item"
        >
          <div class="validation-icon">
            <i
              :class="result.level === 'error' ? 'el-icon-circle-close' : result.level === 'warning' ? 'el-icon-warning' : 'el-icon-circle-check'"
              :style="{ color: result.level === 'error' ? '#f56c6c' : result.level === 'warning' ? '#e6a23c' : '#67c23a' }"
            />
          </div>
          <div class="validation-content">
            <div class="validation-message">{{ result.message }}</div>
            <div v-if="result.suggestion" class="validation-suggestion">
              {{ result.suggestion }}
            </div>
          </div>
        </div>
      </div>
      
      <div slot="footer">
        <el-button size="small" @click="validationResultVisible = false">关闭</el-button>
      </div>
    </el-dialog>
  </el-dialog>
</template>

<script>
// 导入子组件
import TaskInfoHeader from './TaskInfoHeader.vue'
import TeamSelector from './TeamSelector.vue'
import PersonnelTable from './PersonnelTable.vue'
import WorkHourEditCell from './WorkHourEditCell.vue'

// 导入Composable Hooks
import { useWorkHourDispatch } from '@/composables/dispatch/useWorkHourDispatch'
import { usePersonnelSelection } from '@/composables/dispatch/usePersonnelSelection'
import { useDispatchValidation } from '@/composables/dispatch/useDispatchValidation'
import { useApiOptimization } from '@/composables/dispatch/useApiOptimization'

export default {
  name: 'WorkHourDispatch',
  components: {
    TaskInfoHeader,
    TeamSelector,
    PersonnelTable,
    WorkHourEditCell
  },
  
  props: {
    // 对话框显示状态
    visible: {
      type: Boolean,
      default: false
    },
    
    // 任务信息
    taskInfo: {
      type: Object,
      default: () => ({})
    },
    
    // 对话框配置
    dialogConfig: {
      type: Object,
      default: () => ({
        width: '1200px',
        top: '5vh'
      })
    }
  },
  
  setup(props, { emit }) {
    // 使用核心业务逻辑Hook
    const workHourDispatch = useWorkHourDispatch(props, emit)
    
    // 使用人员选择Hook
    const personnelSelection = usePersonnelSelection()
    
    // 使用验证Hook
    const dispatchValidation = useDispatchValidation()
    
    // 使用API优化Hook
    const apiOptimization = useApiOptimization()
    
    return {
      // 核心状态和方法
      ...workHourDispatch,
      
      // 人员选择相关
      ...personnelSelection,
      
      // 验证相关
      ...dispatchValidation,
      
      // API优化相关
      ...apiOptimization
    }
  },
  
  data() {
    return {
      // 验证结果弹窗
      validationResultVisible: false,
      validationResults: []
    }
  },
  
  computed: {
    /**
     * 对话框显示状态
     */
    dialogVisible: {
      get() {
        return this.visible
      },
      set(value) {
        this.$emit('update:visible', value)
      }
    },
    
    /**
     * 对话框标题
     */
    dialogTitle() {
      const taskName = this.dispatchState.taskInfo?.taskName || '任务'
      return `工时派工 - ${taskName}`
    },
    
    /**
     * 对话框宽度
     */
    dialogWidth() {
      return this.dialogConfig.width || '1200px'
    },
    
    /**
     * 对话框顶部距离
     */
    dialogTop() {
      return this.dialogConfig.top || '5vh'
    },
    
    /**
     * 加载文本
     */
    loadingText() {
      if (this.dispatchState.submitting) return '正在提交派工...'
      if (this.dispatchState.dataLoading) return '正在加载数据...'
      if (this.validationState.validating) return '正在验证设置...'
      return '加载中...'
    },
    
    /**
     * 人员表格高度
     */
    personnelTableHeight() {
      return this.dispatchState.selectedPersonnel.length > 0 ? 300 : 400
    },
    
    /**
     * 任务标准工时显示
     */
    taskStandardTimeDisplay() {
      const taskInfo = this.dispatchState.taskInfo
      if (!taskInfo.standardTime) return '--'
      
      const hours = Math.floor(taskInfo.standardTime)
      const minutes = Math.round((taskInfo.standardTime - hours) * 60)
      
      return `${hours}:${minutes.toString().padStart(2, '0')}`
    },
    
    /**
     * 是否可以确认派工
     */
    canConfirmDispatch() {
      return this.dispatchState.selectedPersonnel.length > 0 &&
             !this.dispatchState.submitting &&
             !this.validationState.hasErrors
    }
  },
  
  watch: {
    visible: {
      handler(newVisible) {
        if (newVisible) {
          this.initializeDialog()
        } else {
          this.resetDialog()
        }
      },
      immediate: true
    },
    
    taskInfo: {
      handler(newTaskInfo) {
        if (newTaskInfo && Object.keys(newTaskInfo).length > 0) {
          this.loadTaskData(newTaskInfo)
        }
      },
      deep: true,
      immediate: true
    }
  },
  
  methods: {
    /**
     * 初始化对话框
     */
    async initializeDialog() {
      if (!this.visible || !this.taskInfo) return
      
      try {
        await this.initializeDispatchDialog(this.taskInfo)
      } catch (error) {
        console.error('初始化派工对话框失败:', error)
        this.$message.error('初始化失败，请稍后重试')
      }
    },
    
    /**
     * 重置对话框
     */
    resetDialog() {
      // 重置所有状态
      this.resetDispatchState()
      this.validationResultVisible = false
      this.validationResults = []
    },
    
    /**
     * 处理对话框关闭
     */
    handleDialogClose(done) {
      if (this.dispatchState.submitting) {
        this.$message.warning('正在提交中，请稍候...')
        return
      }
      
      if (this.hasUnsavedChanges()) {
        this.$confirm('有未保存的更改，确定要关闭吗？', '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        }).then(() => {
          this.resetDialog()
          done()
        }).catch(() => {
          // 用户取消
        })
      } else {
        this.resetDialog()
        done()
      }
    },
    
    /**
     * 检查是否有未保存的更改
     */
    hasUnsavedChanges() {
      return this.dispatchState.selectedPersonnel.length > 0 ||
             Object.keys(this.dispatchState.dispatchConfig).some(key => 
               this.dispatchState.dispatchConfig[key] !== this.getDefaultConfig()[key]
             )
    },
    
    /**
     * 获取默认配置
     */
    getDefaultConfig() {
      return {
        planStartTime: '08:00:00',
        planEndTime: '17:00:00',
        priority: 'NORMAL',
        urgentFlag: false,
        hourDistribution: 'equal'
      }
    },
    
    /**
     * 处理班组变化
     */
    handleTeamChange(team) {
      this.setSelectedTeam(team)
      this.loadTeamPersonnel(team)
    },
    
    /**
     * 处理班组刷新
     */
    async handleTeamRefresh() {
      try {
        await this.refreshTeamData()
      } catch (error) {
        console.error('刷新班组数据失败:', error)
      }
    },
    
    /**
     * 处理班组过滤
     */
    handleTeamFilter(filterOptions) {
      this.filterTeams(filterOptions)
    },
    
    /**
     * 处理班组折叠变化
     */
    handleTeamCollapseChange(collapsed) {
      // 可以根据需要保存用户的折叠偏好
      // 班组选择器折叠状态变化
    },
    
    /**
     * 处理人员选择变化
     */
    handlePersonnelSelectionChange(selectedRows) {
      this.setSelectedPersonnel(selectedRows)
      this.distributeWorkHours()
    },
    
    /**
     * 处理全选可用人员
     */
    handleSelectAllAvailable(availablePersonnel) {
      this.selectAllPersonnel(availablePersonnel)
      this.distributeWorkHours()
    },
    
    /**
     * 处理清空选择
     */
    handleClearSelection() {
      this.clearPersonnelSelection()
    },
    
    /**
     * 处理反选
     */
    handleInvertSelection(invertedPersonnel) {
      this.setSelectedPersonnel(invertedPersonnel)
      this.distributeWorkHours()
    },
    
    /**
     * 处理移除单个选择
     */
    handleRemoveSelection(person) {
      this.removePersonnelFromSelection(person)
      this.distributeWorkHours()
    },
    
    /**
     * 处理工时分配方式变化
     */
    handleHourDistributionChange(distributionType) {
      this.distributeWorkHours(distributionType)
    },
    
    /**
     * 分配工时
     */
    distributeWorkHours(distributionType = null) {
      const type = distributionType || this.dispatchState.dispatchConfig.hourDistribution
      const totalStandardTime = this.dispatchState.taskInfo.standardTime || 8
      const personnelCount = this.dispatchState.selectedPersonnel.length
      
      if (personnelCount === 0) return
      
      this.dispatchState.selectedPersonnel.forEach(person => {
        if (type === 'equal') {
          // 平均分配
          person.allocatedHours = Math.round((totalStandardTime / personnelCount) * 100) / 100
        } else if (type === 'auto') {
          // 智能分配（基于技能和效率）
          const efficiency = (person.workEfficiency || 100) / 100
          const skillFactor = (person.skillLevel || 1) / 5
          const factor = efficiency * skillFactor
          person.allocatedHours = Math.round((totalStandardTime * factor / personnelCount) * 100) / 100
        }
        // manual 模式不自动设置，由用户手动编辑
      })
    },
    
    /**
     * 处理工时变化
     */
    handleWorkHourChange(person, changeInfo) {
      person.allocatedHours = changeInfo.value
      this.$forceUpdate() // 强制更新视图
    },
    
    /**
     * 处理自动计算
     */
    handleAutoCalculated(person, calcInfo) {
      person.allocatedHours = calcInfo.value
      this.$message.success(`已为 ${person.personnelName} 自动计算工时: ${calcInfo.value}小时`)
    },
    
    /**
     * 获取总分配工时
     */
    getTotalAllocatedHours() {
      return this.dispatchState.selectedPersonnel.reduce((total, person) => 
        total + (person.allocatedHours || 0), 0
      ).toFixed(2)
    },
    
    /**
     * 获取平均分配工时
     */
    getAverageAllocatedHours() {
      const count = this.dispatchState.selectedPersonnel.length
      if (count === 0) return '0.00'
      
      const total = this.getTotalAllocatedHours()
      return (total / count).toFixed(2)
    },
    
    /**
     * 获取预计完成时间
     */
    getEstimatedCompletionTime(person) {
      const allocatedHours = person.allocatedHours || 0
      const efficiency = (person.workEfficiency || 100) / 100
      const actualHours = allocatedHours / efficiency
      
      // 简单计算，实际可能需要考虑工作时间、休息时间等
      const startTime = new Date()
      startTime.setHours(8, 0, 0, 0) // 假设8点开始工作
      
      const endTime = new Date(startTime.getTime() + actualHours * 60 * 60 * 1000)
      
      return `${endTime.getHours()}:${endTime.getMinutes().toString().padStart(2, '0')}`
    },
    
    /**
     * 处理验证派工
     */
    async handleValidateDispatch() {
      try {
        const results = await this.validateFullDispatch({
          taskInfo: this.dispatchState.taskInfo,
          selectedPersonnel: this.dispatchState.selectedPersonnel,
          dispatchConfig: this.dispatchState.dispatchConfig
        })
        
        this.validationResults = results
        this.validationResultVisible = true
      } catch (error) {
        console.error('验证派工失败:', error)
        this.$message.error('验证失败，请稍后重试')
      }
    },
    
    /**
     * 处理预览派工
     */
    handlePreviewDispatch() {
      // 打开预览弹窗或页面
      this.$emit('preview-dispatch', {
        taskInfo: this.dispatchState.taskInfo,
        selectedPersonnel: this.dispatchState.selectedPersonnel,
        dispatchConfig: this.dispatchState.dispatchConfig
      })
    },
    
    /**
     * 处理确认派工
     */
    async handleConfirmDispatch() {
      try {
        const dispatchData = {
          taskInfo: this.dispatchState.taskInfo,
          selectedPersonnel: this.dispatchState.selectedPersonnel,
          dispatchConfig: this.dispatchState.dispatchConfig
        }
        
        await this.confirmDispatch(dispatchData)
        
        this.$message.success('派工成功')
        this.$emit('dispatch-success', dispatchData)
        this.dialogVisible = false
      } catch (error) {
        console.error('派工失败:', error)
        this.$message.error('派工失败，请稍后重试')
      }
    },
    
    /**
     * 处理取消
     */
    handleCancel() {
      this.dialogVisible = false
    },
    
    /**
     * 处理重置配置
     */
    handleResetConfig() {
      this.$confirm('确定要重置为默认配置吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        this.dispatchState.dispatchConfig = { ...this.getDefaultConfig() }
        this.distributeWorkHours()
        this.$message.success('配置已重置')
      })
    },
    
    /**
     * 处理保存模板
     */
    handleSaveTemplate() {
      this.$prompt('请输入模板名称', '保存为模板', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        inputPattern: /^.{1,50}$/,
        inputErrorMessage: '模板名称不能为空且不超过50个字符'
      }).then(({ value }) => {
        const template = {
          name: value,
          config: { ...this.dispatchState.dispatchConfig },
          createTime: new Date()
        }
        
        this.saveDispatchTemplate(template)
        this.$message.success('模板保存成功')
      })
    },
    
    // 其他事件处理方法...
    handleViewPersonnel(person) {
      this.$emit('view-personnel', person)
    },
    
    handleSetWorkHour(person) {
      this.$emit('set-work-hour', person)
    },
    
    handleViewSchedule(person) {
      this.$emit('view-schedule', person)
    },
    
    handleExportPersonnel(personnelList) {
      this.$emit('export-personnel', personnelList)
    },
    
    handleRefreshPersonnel() {
      this.refreshPersonnelData()
    },
    
    handleTableSettings() {
      this.$emit('table-settings')
    },
    
    handleRemoveFromSelection(person) {
      this.removePersonnelFromSelection(person)
      this.distributeWorkHours()
    },
    
    handleTimeConfigChange() {
      // 时间配置变化处理
      this.validateTimeConfig()
    },
    
    handlePriorityChange() {
      // 优先级变化处理
    },
    
    handleUrgentFlagChange() {
      // 紧急标志变化处理
    }
  }
}
</script>

<style lang="scss" scoped>
.work-hour-dispatch-dialog {
  :deep(.el-dialog) {
    border-radius: 8px;
    
    .el-dialog__header {
      padding: 20px 24px 10px;
      border-bottom: 1px solid #e6ebf5;
      
      .el-dialog__title {
        font-size: 18px;
        font-weight: 600;
        color: #303133;
      }
    }
    
    .el-dialog__body {
      padding: 20px 24px;
      max-height: 80vh;
      overflow-y: auto;
    }
    
    .el-dialog__footer {
      padding: 10px 24px 20px;
      border-top: 1px solid #e6ebf5;
    }
  }
}

.dialog-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

// 派工配置区域
.dispatch-config-section {
  .config-card {
    border: 1px solid #e6ebf5;
    border-radius: 6px;
    
    :deep(.el-card__body) {
      padding: 16px;
    }
  }
  
  .config-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 16px;
    padding-bottom: 12px;
    border-bottom: 1px solid #f0f2f7;
    
    i {
      color: #409EFF;
      font-size: 16px;
      margin-right: 8px;
    }
    
    .config-title {
      flex: 1;
      font-size: 16px;
      font-weight: 600;
      color: #303133;
    }
    
    .config-actions {
      display: flex;
      gap: 8px;
    }
  }
  
  .config-content {
    .config-group {
      .group-title {
        font-size: 14px;
        font-weight: 500;
        color: #606266;
        margin-bottom: 12px;
        padding-left: 8px;
        border-left: 3px solid #409EFF;
      }
      
      .config-items {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      
      .config-item {
        .config-label {
          display: block;
          font-size: 13px;
          color: #606266;
          margin-bottom: 4px;
        }
      }
    }
  }
}

// 工时分配详情
.work-hour-detail-section {
  .detail-card {
    border: 1px solid #e6ebf5;
    border-radius: 6px;
    
    :deep(.el-card__body) {
      padding: 16px;
    }
  }
  
  .detail-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 16px;
    padding-bottom: 12px;
    border-bottom: 1px solid #f0f2f7;
    
    i {
      color: #409EFF;
      font-size: 16px;
      margin-right: 8px;
    }
    
    .detail-title {
      font-size: 16px;
      font-weight: 600;
      color: #303133;
      margin-right: 20px;
    }
    
    .detail-summary {
      display: flex;
      gap: 16px;
      
      .summary-item {
        font-size: 13px;
        color: #606266;
        
        &:not(:last-child)::after {
          content: '|';
          margin-left: 16px;
          color: #dcdfe6;
        }
      }
    }
  }
}

// 表格单元格样式
.personnel-cell {
  .personnel-name {
    font-weight: 500;
    margin-bottom: 2px;
  }
  
  .personnel-code {
    font-size: 12px;
    color: #909399;
  }
}

.time-cell {
  font-size: 13px;
  color: #606266;
}

// 对话框底部
.dialog-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  
  .footer-left,
  .footer-right {
    display: flex;
    gap: 8px;
  }
}

// 验证结果
.validation-result {
  max-height: 400px;
  overflow-y: auto;
  
  .validation-item {
    display: flex;
    align-items: flex-start;
    padding: 12px;
    margin-bottom: 8px;
    border-radius: 4px;
    background-color: #fafbfc;
    
    .validation-icon {
      margin-right: 12px;
      margin-top: 2px;
      
      i {
        font-size: 16px;
      }
    }
    
    .validation-content {
      flex: 1;
      
      .validation-message {
        font-size: 14px;
        color: #303133;
        margin-bottom: 4px;
      }
      
      .validation-suggestion {
        font-size: 12px;
        color: #909399;
      }
    }
  }
}

// 响应式设计
@media (max-width: 1024px) {
  .work-hour-dispatch-dialog {
    :deep(.el-dialog) {
      width: 95% !important;
      margin: 0 auto;
    }
  }
  
  .config-content {
    .el-row {
      .el-col {
        margin-bottom: 16px;
      }
    }
  }
  
  .detail-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
  
  .dialog-footer {
    flex-direction: column;
    gap: 12px;
    align-items: stretch;
  }
}
</style>