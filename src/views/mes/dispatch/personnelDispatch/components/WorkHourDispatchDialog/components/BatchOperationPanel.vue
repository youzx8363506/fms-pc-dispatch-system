<template>
  <div class="batch-operation-panel">
    <!-- 面板标题 -->
    <div class="panel-header">
      <h4 class="panel-title">
        <i class="el-icon-s-operation"></i>
        批量派工设置
      </h4>
      <div class="panel-stats">
        <el-tag size="small" type="info">
          总人员 {{ totalPersonnelCount }}
        </el-tag>
        <el-tag v-if="selectedPersonnelCount > 0" size="small" type="primary">
          已选 {{ selectedPersonnelCount }}
        </el-tag>
      </div>
    </div>
    
    <!-- 人员选择区域 -->
    <div class="personnel-selection">
      <div class="selection-header">
        <h5>人员选择</h5>
        <div class="selection-actions">
          <el-button-group size="mini">
            <el-button @click="selectAll" icon="el-icon-check">全选</el-button>
            <el-button @click="selectNone" icon="el-icon-close">清空</el-button>
            <el-button @click="selectScheduled" icon="el-icon-user">有排班</el-button>
            <el-button @click="selectDispatched" icon="el-icon-finished">已派工</el-button>
          </el-button-group>
        </div>
      </div>
      
      <!-- 人员选择表格 -->
      <div class="personnel-table-container">
        <el-table
          ref="personnelTable"
          :data="personnelList"
          @selection-change="handleSelectionChange"
          size="mini"
          height="200"
          border
        >
          <el-table-column type="selection" width="40" align="center" />
          <el-table-column prop="personnelName" label="姓名" width="80" />
          <el-table-column prop="personnelCode" label="工号" width="80" />
          <el-table-column label="排班状态" width="80">
            <template slot-scope="scope">
              <el-tag :type="getScheduleTagType(scope.row)" size="mini">
                {{ getScheduleDisplay(scope.row) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="考勤时长" width="80">
            <template slot-scope="scope">
              <span class="attendance-time">{{ scope.row.attendanceDuration || '00:00:00' }}</span>
            </template>
          </el-table-column>
          <el-table-column label="当前状态" width="80">
            <template slot-scope="scope">
              <el-tag :type="getDispatchTagType(scope.row)" size="mini">
                {{ getDispatchStatus(scope.row) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="派工时间" min-width="120">
            <template slot-scope="scope">
              <span v-if="scope.row.planStartTime && scope.row.planEndTime" class="time-range">
                {{ formatTimeRange(scope.row.planStartTime, scope.row.planEndTime) }}
              </span>
              <span v-else class="no-time">未设置</span>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </div>
    
    <!-- 批量设置表单 -->
    <div class="batch-settings">
      <div class="settings-header">
        <h5>批量设置</h5>
        <el-switch
          v-model="enableBatchSettings"
          active-text="启用批量设置"
          inactive-text="禁用批量设置"
          size="mini"
        />
      </div>
      
      <el-form
        v-if="enableBatchSettings"
        ref="batchForm"
        :model="batchForm"
        :rules="batchFormRules"
        label-width="100px"
        size="small"
      >
        <!-- 时间设置 -->
        <div class="setting-group">
          <div class="group-title">
            <i class="el-icon-time"></i>
            时间设置
          </div>
          <div class="group-content">
            <el-row :gutter="16">
              <el-col :span="11">
                <el-form-item label="开始时间" prop="planStartTime">
                  <el-time-picker
                    v-model="batchForm.planStartTime"
                    placeholder="选择开始时间"
                    format="HH:mm:ss"
                    value-format="HH:mm:ss"
                    style="width: 100%"
                  />
                </el-form-item>
              </el-col>
              <el-col :span="2" class="time-separator">
                <span>至</span>
              </el-col>
              <el-col :span="11">
                <el-form-item label="结束时间" prop="planEndTime">
                  <el-time-picker
                    v-model="batchForm.planEndTime"
                    placeholder="选择结束时间"
                    format="HH:mm:ss"
                    value-format="HH:mm:ss"
                    style="width: 100%"
                  />
                </el-form-item>
              </el-col>
            </el-row>
            
            <!-- 快捷时间按钮 -->
            <div class="quick-time-actions">
              <el-button-group size="mini">
                <el-button @click="setQuickTime('morning')">早班(8-12)</el-button>
                <el-button @click="setQuickTime('afternoon')">午班(13-17)</el-button>
                <el-button @click="setQuickTime('night')">晚班(18-22)</el-button>
                <el-button @click="setQuickTime('now')">当前时间</el-button>
              </el-button-group>
            </div>
          </div>
        </div>
        
        <!-- 数量设置 -->
        <div class="setting-group">
          <div class="group-title">
            <i class="el-icon-goods"></i>
            数量设置
          </div>
          <div class="group-content">
            <el-row :gutter="16">
              <el-col :span="12">
                <el-form-item label="派工数量" prop="dispatchQuantity">
                  <el-input-number
                    v-model="batchForm.dispatchQuantity"
                    :min="0"
                    :precision="0"
                    placeholder="请输入数量"
                    style="width: 100%"
                  />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="分配模式">
                  <el-radio-group v-model="batchForm.distributionMode">
                    <el-radio label="each">每人分配</el-radio>
                    <el-radio label="total">总量分配</el-radio>
                  </el-radio-group>
                </el-form-item>
              </el-col>
            </el-row>
          </div>
        </div>
        
        <!-- 设备设置 -->
        <div class="setting-group">
          <div class="group-title">
            <i class="el-icon-monitor"></i>
            设备设置
          </div>
          <div class="group-content">
            <el-form-item label="指定设备">
              <el-select
                v-model="batchForm.equipmentId"
                placeholder="请选择设备（可选）"
                clearable
                style="width: 100%"
              >
                <el-option
                  v-for="equipment in equipmentList"
                  :key="equipment.machineryId"
                  :label="equipment.machineryName"
                  :value="equipment.machineryId"
                />
              </el-select>
            </el-form-item>
          </div>
        </div>
        
        <!-- 备注设置 -->
        <div class="setting-group">
          <div class="group-title">
            <i class="el-icon-edit"></i>
            备注设置
          </div>
          <div class="group-content">
            <el-form-item label="批量备注">
              <el-input
                v-model="batchForm.remark"
                type="textarea"
                :rows="2"
                placeholder="请输入批量备注（可选）"
                style="width: 100%"
              />
            </el-form-item>
          </div>
        </div>
      </el-form>
    </div>
    
    <!-- 预览和统计 -->
    <div v-if="enableBatchSettings && selectedPersonnelCount > 0" class="batch-preview">
      <div class="preview-header">
        <h5>
          <i class="el-icon-view"></i>
          批量预览
        </h5>
      </div>
      
      <div class="preview-stats">
        <div class="stat-item">
          <label>影响人员：</label>
          <span class="stat-value">{{ selectedPersonnelCount }} 人</span>
        </div>
        <div class="stat-item">
          <label>预计工时：</label>
          <span class="stat-value time">{{ previewTotalWorkHours }}</span>
        </div>
        <div class="stat-item">
          <label>预计产量：</label>
          <span class="stat-value quantity">{{ previewTotalQuantity }}</span>
        </div>
      </div>
    </div>
    
    <!-- 操作按钮 -->
    <div class="panel-actions">
      <el-button @click="resetForm" size="small">重置</el-button>
      <el-button @click="previewChanges" size="small" type="info">预览</el-button>
      <el-button 
        @click="applyBatchSettings" 
        size="small" 
        type="primary"
        :disabled="!canApplyBatch"
        :loading="applying"
      >
        应用设置 ({{ selectedPersonnelCount }})
      </el-button>
    </div>
    
    <!-- 预览对话框 -->
    <el-dialog
      title="批量设置预览"
      :visible.sync="previewDialogVisible"
      width="800px"
      append-to-body
    >
      <div class="preview-content">
        <el-table :data="previewData" border size="mini" max-height="400">
          <el-table-column prop="personnelName" label="姓名" width="80" />
          <el-table-column prop="personnelCode" label="工号" width="80" />
          <el-table-column label="变更内容" min-width="200">
            <template slot-scope="scope">
              <div class="change-item" v-for="change in scope.row.changes" :key="change.field">
                <span class="change-field">{{ change.label }}:</span>
                <span class="change-old">{{ change.oldValue }}</span>
                <i class="el-icon-right"></i>
                <span class="change-new">{{ change.newValue }}</span>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>
      
      <div slot="footer">
        <el-button @click="previewDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmApplyFromPreview">确认应用</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
/**
 * 批量操作面板组件
 * 从WorkHourDispatchDialog.vue优化拆分而来，专门负责批量派工操作
 * @author Claude Code Assistant
 * @date 2025-09-01
 */

// 导入工具函数
import { formatTimeOnly } from '../utils/timeUtils'
import { getScheduleStatusDisplay } from '../utils/dispatchUtils'

export default {
  name: 'BatchOperationPanel',
  
  props: {
    // 人员列表
    personnelList: {
      type: Array,
      default: () => []
    },
    
    // 任务信息
    taskInfo: {
      type: Object,
      default: () => ({})
    },
    
    // 设备列表
    equipmentList: {
      type: Array,
      default: () => []
    },
    
    // 标准工时信息
    standardTime: {
      type: Object,
      default: () => ({
        manual: 0,
        machine: 0,
        total: 0,
        totalTimeDisplay: '00:00:00'
      })
    }
  },
  
  data() {
    return {
      // 选中的人员ID列表
      selectedPersonnelIds: [],
      
      // 批量设置开关
      enableBatchSettings: true,
      
      // 批量表单数据
      batchForm: {
        planStartTime: '',
        planEndTime: '',
        dispatchQuantity: 0,
        distributionMode: 'each', // each | total
        equipmentId: null,
        remark: ''
      },
      
      // 表单验证规则
      batchFormRules: {
        planStartTime: [
          { required: true, message: '请选择开始时间', trigger: 'change' }
        ],
        planEndTime: [
          { required: true, message: '请选择结束时间', trigger: 'change' }
        ],
        dispatchQuantity: [
          { required: true, message: '请输入派工数量', trigger: 'blur' },
          { type: 'number', min: 1, message: '数量必须大于0', trigger: 'blur' }
        ]
      },
      
      // 操作状态
      applying: false,
      
      // 预览对话框
      previewDialogVisible: false,
      previewData: []
    }
  },
  
  computed: {
    /**
     * 总人员数量
     */
    totalPersonnelCount() {
      return this.personnelList.length
    },
    
    /**
     * 选中人员数量
     */
    selectedPersonnelCount() {
      return this.selectedPersonnelIds.length
    },
    
    /**
     * 选中的人员对象列表
     */
    selectedPersonnelList() {
      return this.personnelList.filter(person => 
        this.selectedPersonnelIds.includes(person.userId || person.personnelId)
      )
    },
    
    /**
     * 是否可以应用批量设置
     */
    canApplyBatch() {
      if (!this.enableBatchSettings) return false
      if (this.selectedPersonnelCount === 0) return false
      if (!this.batchForm.planStartTime || !this.batchForm.planEndTime) return false
      if (this.batchForm.dispatchQuantity <= 0) return false
      return true
    },
    
    /**
     * 预览总工时
     */
    previewTotalWorkHours() {
      if (!this.batchForm.planStartTime || !this.batchForm.planEndTime) return '00:00:00'
      
      // 简单计算：结束时间 - 开始时间
      const start = new Date(`2000-01-01 ${this.batchForm.planStartTime}`)
      const end = new Date(`2000-01-01 ${this.batchForm.planEndTime}`)
      const diffMs = end - start
      
      if (diffMs <= 0) return '00:00:00'
      
      const hours = Math.floor(diffMs / (1000 * 60 * 60))
      const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60))
      const totalHours = hours * this.selectedPersonnelCount
      const totalMinutes = minutes * this.selectedPersonnelCount
      
      const finalHours = totalHours + Math.floor(totalMinutes / 60)
      const finalMinutes = totalMinutes % 60
      
      return `${finalHours.toString().padStart(2, '0')}:${finalMinutes.toString().padStart(2, '0')}:00`
    },
    
    /**
     * 预览总数量
     */
    previewTotalQuantity() {
      if (this.batchForm.dispatchQuantity <= 0) return '0'
      
      if (this.batchForm.distributionMode === 'each') {
        return (this.batchForm.dispatchQuantity * this.selectedPersonnelCount).toLocaleString()
      } else {
        return this.batchForm.dispatchQuantity.toLocaleString()
      }
    }
  },
  
  methods: {
    /**
     * 获取排班状态标签类型
     */
    getScheduleTagType(personnel) {
      if (personnel.hasSchedule === true || personnel.hasSchedule === 1) {
        return 'success'
      } else if (personnel.hasSchedule === false || personnel.hasSchedule === 0) {
        return 'info'
      }
      return 'warning'
    },
    
    /**
     * 获取排班状态显示
     */
    getScheduleDisplay(personnel) {
      return getScheduleStatusDisplay(personnel)
    },
    
    /**
     * 获取派工状态标签类型
     */
    getDispatchTagType(personnel) {
      if (personnel.planStartTime && personnel.planEndTime && personnel.dispatchQuantity > 0) {
        return 'success'
      }
      return 'info'
    },
    
    /**
     * 获取派工状态
     */
    getDispatchStatus(personnel) {
      if (personnel.planStartTime && personnel.planEndTime && personnel.dispatchQuantity > 0) {
        return '已派工'
      }
      return '未派工'
    },
    
    /**
     * 格式化时间范围
     */
    formatTimeRange(startTime, endTime) {
      if (!startTime || !endTime) return ''
      
      // 如果是完整的日期时间格式，只取时间部分
      const start = startTime.includes(' ') ? startTime.split(' ')[1] : startTime
      const end = endTime.includes(' ') ? endTime.split(' ')[1] : endTime
      
      return `${start} - ${end}`
    },
    
    /**
     * 处理人员选择变化
     */
    handleSelectionChange(selection) {
      this.selectedPersonnelIds = selection.map(person => person.userId || person.personnelId)
      this.$emit('selection-change', selection)
    },
    
    /**
     * 全选人员
     */
    selectAll() {
      this.$refs.personnelTable.toggleAllSelection()
    },
    
    /**
     * 清空选择
     */
    selectNone() {
      this.$refs.personnelTable.clearSelection()
    },
    
    /**
     * 选择有排班的人员
     */
    selectScheduled() {
      this.$refs.personnelTable.clearSelection()
      this.personnelList.forEach(person => {
        if (person.hasSchedule === true || person.hasSchedule === 1) {
          this.$refs.personnelTable.toggleRowSelection(person, true)
        }
      })
    },
    
    /**
     * 选择已派工的人员
     */
    selectDispatched() {
      this.$refs.personnelTable.clearSelection()
      this.personnelList.forEach(person => {
        if (person.planStartTime && person.planEndTime && person.dispatchQuantity > 0) {
          this.$refs.personnelTable.toggleRowSelection(person, true)
        }
      })
    },
    
    /**
     * 设置快捷时间
     */
    setQuickTime(type) {
      const presets = {
        morning: { start: '08:00:00', end: '12:00:00' },
        afternoon: { start: '13:00:00', end: '17:00:00' },
        night: { start: '18:00:00', end: '22:00:00' },
        now: this.getCurrentTimeRange()
      }
      
      const selected = presets[type]
      if (selected) {
        this.batchForm.planStartTime = selected.start
        this.batchForm.planEndTime = selected.end
      }
    },
    
    /**
     * 获取当前时间范围
     */
    getCurrentTimeRange() {
      const now = new Date()
      const end = new Date(now.getTime() + 8 * 60 * 60 * 1000) // +8小时
      
      return {
        start: formatTimeOnly(now),
        end: formatTimeOnly(end)
      }
    },
    
    /**
     * 预览变更
     */
    previewChanges() {
      if (!this.canApplyBatch) {
        this.$message.warning('请先完善批量设置')
        return
      }
      
      this.previewData = this.selectedPersonnelList.map(person => ({
        personnelName: person.personnelName,
        personnelCode: person.personnelCode,
        changes: this.getPersonnelChanges(person)
      }))
      
      this.previewDialogVisible = true
    },
    
    /**
     * 获取人员变更内容
     */
    getPersonnelChanges(personnel) {
      const changes = []
      
      // 时间变更
      const oldTimeRange = personnel.planStartTime && personnel.planEndTime 
        ? `${personnel.planStartTime} - ${personnel.planEndTime}`
        : '未设置'
      const newTimeRange = `${this.batchForm.planStartTime} - ${this.batchForm.planEndTime}`
      
      if (oldTimeRange !== newTimeRange) {
        changes.push({
          field: 'time',
          label: '派工时间',
          oldValue: oldTimeRange,
          newValue: newTimeRange
        })
      }
      
      // 数量变更
      const oldQuantity = personnel.dispatchQuantity || 0
      let newQuantity = this.batchForm.dispatchQuantity
      
      if (this.batchForm.distributionMode === 'total') {
        newQuantity = Math.ceil(this.batchForm.dispatchQuantity / this.selectedPersonnelCount)
      }
      
      if (oldQuantity !== newQuantity) {
        changes.push({
          field: 'quantity',
          label: '派工数量',
          oldValue: oldQuantity.toString(),
          newValue: newQuantity.toString()
        })
      }
      
      // 设备变更
      if (this.batchForm.equipmentId) {
        const equipment = this.equipmentList.find(e => e.machineryId === this.batchForm.equipmentId)
        const oldEquipment = personnel.machineryId 
          ? this.equipmentList.find(e => e.machineryId === personnel.machineryId)?.machineryName || '未知设备'
          : '未分配'
        
        if (equipment && oldEquipment !== equipment.machineryName) {
          changes.push({
            field: 'equipment',
            label: '设备分配',
            oldValue: oldEquipment,
            newValue: equipment.machineryName
          })
        }
      }
      
      return changes
    },
    
    /**
     * 从预览确认应用
     */
    confirmApplyFromPreview() {
      this.previewDialogVisible = false
      this.applyBatchSettings()
    },
    
    /**
     * 应用批量设置
     */
    async applyBatchSettings() {
      if (!this.canApplyBatch) {
        this.$message.warning('请先完善批量设置')
        return
      }
      
      // 表单验证
      try {
        await this.$refs.batchForm.validate()
      } catch (error) {
        this.$message.error('请检查表单设置')
        return
      }
      
      this.applying = true
      
      try {
        // 计算实际分配数量
        let actualQuantity = this.batchForm.dispatchQuantity
        if (this.batchForm.distributionMode === 'total') {
          actualQuantity = Math.ceil(this.batchForm.dispatchQuantity / this.selectedPersonnelCount)
        }
        
        const batchData = {
          selectedPersonnel: this.selectedPersonnelList,
          settings: {
            planStartTime: this.batchForm.planStartTime,
            planEndTime: this.batchForm.planEndTime,
            dispatchQuantity: actualQuantity,
            equipmentId: this.batchForm.equipmentId,
            remark: this.batchForm.remark,
            distributionMode: this.batchForm.distributionMode
          }
        }
        
        // 发出批量应用事件
        this.$emit('batch-apply', batchData)
        
        this.$message.success(`成功为 ${this.selectedPersonnelCount} 名人员应用批量设置`)
        
      } catch (error) {
        console.error('[BatchOperationPanel] 应用批量设置失败:', error)
        this.$message.error('批量设置应用失败，请重试')
      } finally {
        this.applying = false
      }
    },
    
    /**
     * 重置表单
     */
    resetForm() {
      this.batchForm = {
        planStartTime: '',
        planEndTime: '',
        dispatchQuantity: 0,
        distributionMode: 'each',
        equipmentId: null,
        remark: ''
      }
      
      this.$refs.batchForm && this.$refs.batchForm.clearValidate()
      this.$message.info('已重置批量设置')
    },
    
    /**
     * 设置选中人员（外部调用）
     */
    setSelectedPersonnel(personnelList) {
      if (!personnelList || !Array.isArray(personnelList)) return
      
      this.$nextTick(() => {
        this.$refs.personnelTable.clearSelection()
        personnelList.forEach(person => {
          this.$refs.personnelTable.toggleRowSelection(person, true)
        })
      })
    }
  }
}
</script>

<style scoped>
.batch-operation-panel {
  padding: 16px;
  background: white;
  border-radius: 6px;
}

/* 面板标题 */
.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 12px;
  border-bottom: 1px solid #e9ecef;
}

.panel-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #2c3e50;
  display: flex;
  align-items: center;
  gap: 8px;
}

.panel-title i {
  color: #409eff;
}

.panel-stats {
  display: flex;
  gap: 8px;
}

/* 人员选择 */
.personnel-selection {
  margin-bottom: 24px;
}

.selection-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.selection-header h5 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: #606266;
}

.personnel-table-container {
  border: 1px solid #e9ecef;
  border-radius: 4px;
}

.attendance-time {
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-size: 12px;
}

.time-range {
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-size: 12px;
  color: #67c23a;
}

.no-time {
  color: #c0c4cc;
  font-size: 12px;
}

/* 批量设置 */
.batch-settings {
  margin-bottom: 24px;
}

.settings-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.settings-header h5 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: #606266;
}

.setting-group {
  margin-bottom: 20px;
  border: 1px solid #f0f0f0;
  border-radius: 4px;
  padding: 16px;
}

.group-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  color: #409eff;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid #f0f0f0;
}

.group-content {
  margin-bottom: 0;
}

.time-separator {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: #909399;
  margin-top: 30px;
}

.quick-time-actions {
  margin-top: 12px;
}

/* 批量预览 */
.batch-preview {
  background: #f8f9fa;
  border: 1px solid #e9ecef;
  border-radius: 4px;
  padding: 16px;
  margin-bottom: 20px;
}

.preview-header h5 {
  margin: 0 0 12px 0;
  font-size: 14px;
  font-weight: 600;
  color: #606266;
  display: flex;
  align-items: center;
  gap: 6px;
}

.preview-stats {
  display: flex;
  gap: 24px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.stat-item label {
  font-size: 12px;
  color: #606266;
}

.stat-value {
  font-size: 13px;
  font-weight: 600;
  color: #303133;
}

.stat-value.time {
  color: #67c23a;
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
}

.stat-value.quantity {
  color: #409eff;
}

/* 操作按钮 */
.panel-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding-top: 16px;
  border-top: 1px solid #e9ecef;
}

/* 预览对话框 */
.preview-content {
  max-height: 500px;
  overflow-y: auto;
}

.change-item {
  margin-bottom: 4px;
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 4px;
}

.change-field {
  font-weight: 600;
  color: #606266;
}

.change-old {
  color: #f56c6c;
  text-decoration: line-through;
}

.change-new {
  color: #67c23a;
  font-weight: 600;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .panel-header {
    flex-direction: column;
    gap: 12px;
    align-items: stretch;
  }
  
  .selection-header {
    flex-direction: column;
    gap: 12px;
    align-items: stretch;
  }
  
  .settings-header {
    flex-direction: column;
    gap: 12px;
    align-items: stretch;
  }
  
  .preview-stats {
    flex-direction: column;
    gap: 8px;
  }
  
  .panel-actions {
    flex-direction: column;
  }
}
</style>