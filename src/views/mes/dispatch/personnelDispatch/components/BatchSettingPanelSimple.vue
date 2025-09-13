<template>
  <div class="batch-setting-panel">
    <el-row :gutter="20">
      <!-- 左侧：快捷设置区域 -->
      <el-col :span="12">
        <el-card class="setting-card" shadow="never">
          <div slot="header" class="card-header">
            <i class="el-icon-setting"></i>
            <span>批量快捷设置</span>
          </div>
          
          <!-- 时间快捷选择 -->
          <div class="quick-section">
            <h4>班次模板</h4>
            <el-button-group class="template-buttons">
              <el-button size="small" @click="setTimeTemplate('morning')">
                早班 (08:00-17:00)
              </el-button>
              <el-button size="small" @click="setTimeTemplate('afternoon')">
                中班 (14:00-22:00)
              </el-button>
              <el-button size="small" @click="setTimeTemplate('night')">
                晚班 (22:00-06:00)
              </el-button>
            </el-button-group>
          </div>
          
          <!-- 自定义设置表单 -->
          <el-form :model="batchSettings" label-width="70px" size="small" class="time-form">
            <el-form-item>
              <div slot="label">
                开始时间
                <el-tooltip content="选择开始时间后，自动设置结束时间为+8小时" placement="top">
                  <i class="el-icon-info"></i>
                </el-tooltip>
              </div>
              <el-time-picker
                v-model="batchSettings.planStartTime"
                @change="handleStartTimeChange"
                format="HH:mm:ss"
                value-format="HH:mm:ss"
                placeholder="选择开始时间"
                style="width: 100%"
              />
            </el-form-item>
            
            <el-form-item label="结束时间">
              <el-time-picker
                v-model="batchSettings.planEndTime"
                format="HH:mm:ss"
                value-format="HH:mm:ss"
                placeholder="选择结束时间"
                style="width: 100%"
              />
            </el-form-item>
            
            <el-form-item label="派工数量">
              <el-input-number
                v-model="batchSettings.dispatchQuantity"
                :min="0"
                :max="taskInfo.remainingQuantity || 9999"
                :step="1"
                controls-position="right"
                style="width: 100%"
              />
              <div v-if="selectedPersonnelIds.length > 0 && batchSettings.dispatchQuantity > 0" class="quantity-tip">
                <i class="el-icon-info"></i>
                每人约 {{ Math.ceil(batchSettings.dispatchQuantity / selectedPersonnelIds.length) }} 件
              </div>
            </el-form-item>
            
            <el-form-item label="默认设备">
              <el-select 
                v-model="batchSettings.equipmentId" 
                placeholder="选择设备（可选）"
                clearable
                filterable
                style="width: 100%"
              >
                <el-option
                  v-for="equipment in equipmentList"
                  :key="equipment.machineryId"
                  :label="equipment.machineryName"
                  :value="equipment.machineryId"
                >
                  <span style="float: left">{{ equipment.machineryName }}</span>
                  <span style="float: right; color: #8492a6; font-size: 12px">
                    {{ equipment.machineryCode }}
                  </span>
                </el-option>
              </el-select>
            </el-form-item>
          </el-form>
          
          <!-- 任务信息提示 -->
          <div class="task-info-tip">
            <el-alert
              :title="`任务剩余: ${taskInfo.remainingQuantity || 0} 件`"
              type="info"
              :closable="false"
              show-icon
            />
          </div>
        </el-card>
      </el-col>
      
      <!-- 右侧：人员选择区域 -->
      <el-col :span="12">
        <el-card class="personnel-card" shadow="never">
          <div slot="header" class="card-header">
            <div class="header-left">
              <i class="el-icon-user"></i>
              <span>选择人员</span>
              <el-tag type="primary" size="small" style="margin-left: 10px">
                {{ selectedPersonnelIds.length }} / {{ personnelList.length }}
              </el-tag>
            </div>
            <el-button-group size="mini">
              <el-button @click="selectAll">全选</el-button>
              <el-button @click="selectNone">清空</el-button>
              <el-button @click="selectAvailable">选可用</el-button>
            </el-button-group>
          </div>
          
          <!-- 搜索框 -->
          <el-input
            v-model="searchKeyword"
            placeholder="搜索人员姓名或班组"
            prefix-icon="el-icon-search"
            size="small"
            clearable
            style="margin-bottom: 10px"
          />
          
          <!-- 人员列表 -->
          <div class="personnel-list">
            <el-checkbox-group v-model="selectedPersonnelIds">
              <div
                v-for="person in filteredPersonnelList"
                :key="person.userId"
                class="person-item"
              >
                <el-checkbox :label="person.userId">
                  <div class="person-info">
                    <span class="person-name">{{ person.userName || person.personnelName }}</span>
                    <el-tag size="mini" type="info">{{ person.teamName || '未分组' }}</el-tag>
                    <span class="available-hours" :class="getAvailableHoursClass(person)">
                      可用: {{ formatHours(person.availableWorkHours) }}h
                    </span>
                    <el-tag
                      v-if="person.dispatchQuantity > 0"
                      size="mini"
                      type="warning"
                    >
                      已派 {{ person.dispatchQuantity }} 件
                    </el-tag>
                  </div>
                </el-checkbox>
              </div>
            </el-checkbox-group>
          </div>
        </el-card>
      </el-col>
    </el-row>
    
    <!-- 底部操作栏 -->
    <div class="footer-actions">
      <div class="action-summary">
        <span v-if="selectedPersonnelIds.length > 0">
          将为 <strong>{{ selectedPersonnelIds.length }}</strong> 名人员设置派工
        </span>
        <span v-else style="color: #909399">
          请选择要批量设置的人员
        </span>
      </div>
      <div class="action-buttons">
        <el-button @click="handleCancel">取消</el-button>
        <el-button 
          type="primary" 
          @click="applySettings"
          :disabled="!canApply"
          :loading="applying"
        >
          应用设置
        </el-button>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'BatchSettingPanelSimple',
  
  props: {
    taskInfo: {
      type: Object,
      default: () => ({})
    },
    equipmentList: {
      type: Array,
      default: () => []
    },
    personnelList: {
      type: Array,
      default: () => []
    }
  },
  
  data() {
    return {
      // 批量设置表单
      batchSettings: {
        planStartTime: '',
        planEndTime: '',
        dispatchQuantity: 0,
        equipmentId: null
      },
      
      // 选中的人员ID列表
      selectedPersonnelIds: [],
      
      // 搜索关键词
      searchKeyword: '',
      
      // 应用中标志
      applying: false
    }
  },
  
  computed: {
    // 过滤后的人员列表
    filteredPersonnelList() {
      if (!this.searchKeyword) {
        return this.personnelList
      }
      
      const keyword = this.searchKeyword.toLowerCase()
      return this.personnelList.filter(person => {
        const name = (person.userName || person.personnelName || '').toLowerCase()
        const team = (person.teamName || '').toLowerCase()
        return name.includes(keyword) || team.includes(keyword)
      })
    },
    
    // 是否可以应用设置
    canApply() {
      return this.selectedPersonnelIds.length > 0 && 
             this.batchSettings.planStartTime && 
             this.batchSettings.planEndTime &&
             this.batchSettings.dispatchQuantity > 0
    }
  },
  
  methods: {
    /**
     * 处理开始时间变化 - 自动设置结束时间为开始时间+8小时
     */
    handleStartTimeChange(value) {
      if (!value) return
      
      // 解析开始时间
      const timeParts = value.split(':')
      const hours = parseInt(timeParts[0])
      const minutes = parseInt(timeParts[1])
      const seconds = parseInt(timeParts[2] || 0)
      
      // 计算结束时间（+8小时）
      let endHours = hours + 8
      
      // 处理跨天情况
      if (endHours >= 24) {
        endHours = endHours - 24
      }
      
      // 格式化结束时间
      const endTime = `${String(endHours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
      
      // 自动设置结束时间
      this.batchSettings.planEndTime = endTime
      
      // 提示用户
      this.$message.success(`已自动设置结束时间为 ${endTime}（开始时间+8小时）`)
    },
    
    /**
     * 设置时间模板
     */
    setTimeTemplate(type) {
      const templates = {
        morning: { 
          start: '08:00:00', 
          end: '17:00:00' 
        },
        afternoon: { 
          start: '14:00:00', 
          end: '22:00:00' 
        },
        night: { 
          start: '22:00:00', 
          end: '06:00:00' 
        }
      }
      
      const template = templates[type]
      if (template) {
        this.batchSettings.planStartTime = template.start
        this.batchSettings.planEndTime = template.end
        
        this.$message.success(`已选择${type === 'morning' ? '早班' : type === 'afternoon' ? '中班' : '晚班'}模板`)
      }
    },
    
    /**
     * 全选
     */
    selectAll() {
      this.selectedPersonnelIds = this.filteredPersonnelList.map(p => p.userId)
    },
    
    /**
     * 清空选择
     */
    selectNone() {
      this.selectedPersonnelIds = []
    },
    
    /**
     * 选择可用人员（可用工时>=4小时）
     */
    selectAvailable() {
      this.selectedPersonnelIds = this.filteredPersonnelList
        .filter(p => {
          const hours = parseFloat(p.availableWorkHours) || 0
          return hours >= 4
        })
        .map(p => p.userId)
      
      this.$message.success(`已选择 ${this.selectedPersonnelIds.length} 名可用人员`)
    },
    
    /**
     * 格式化工时显示
     */
    formatHours(hours) {
      return parseFloat(hours || 0).toFixed(1)
    },
    
    /**
     * 获取可用工时的样式类
     */
    getAvailableHoursClass(person) {
      const hours = parseFloat(person.availableWorkHours) || 0
      if (hours >= 8) return 'hours-high'
      if (hours >= 4) return 'hours-medium'
      return 'hours-low'
    },
    
    /**
     * 应用批量设置
     */
    applySettings() {
      // 验证设置
      if (!this.validateSettings()) {
        return
      }
      
      // 获取选中的人员对象
      const selectedPersonnel = this.personnelList.filter(p => 
        this.selectedPersonnelIds.includes(p.userId)
      )
      
      // 计算每人的数量（平均分配）
      const quantityPerPerson = Math.ceil(
        this.batchSettings.dispatchQuantity / selectedPersonnel.length
      )
      
      // 构建完整的时间（添加日期部分）
      const today = new Date().toLocaleDateString('en-CA') // 🔧 修复时区问题：使用本地日期
      const planStartTime = `${today} ${this.batchSettings.planStartTime}`
      const planEndTime = `${today} ${this.batchSettings.planEndTime}`
      
      // 发送批量应用事件
      this.$emit('batch-apply', {
        selectedPersonnel,
        settings: {
          planStartTime,
          planEndTime,
          dispatchQuantity: quantityPerPerson,
          equipmentId: this.batchSettings.equipmentId
        }
      })
      
      // 重置表单
      this.resetForm()
    },
    
    /**
     * 验证设置
     */
    validateSettings() {
      if (this.selectedPersonnelIds.length === 0) {
        this.$message.warning('请选择要设置的人员')
        return false
      }
      
      if (!this.batchSettings.planStartTime || !this.batchSettings.planEndTime) {
        this.$message.warning('请设置派工时间')
        return false
      }
      
      if (this.batchSettings.dispatchQuantity <= 0) {
        this.$message.warning('请设置派工数量')
        return false
      }
      
      // 验证时间逻辑
      const start = new Date(`2000-01-01 ${this.batchSettings.planStartTime}`)
      const end = new Date(`2000-01-01 ${this.batchSettings.planEndTime}`)
      
      if (end <= start) {
        this.$message.warning('结束时间必须晚于开始时间')
        return false
      }
      
      return true
    },
    
    /**
     * 重置表单
     */
    resetForm() {
      this.batchSettings = {
        planStartTime: '',
        planEndTime: '',
        dispatchQuantity: 0,
        equipmentId: null
      }
      this.selectedPersonnelIds = []
      this.searchKeyword = ''
    },
    
    /**
     * 取消操作
     */
    handleCancel() {
      this.$emit('cancel')
    },
    
    /**
     * 设置选中的人员（供外部调用）
     */
    setSelectedPersonnel(personnel) {
      this.selectedPersonnelIds = personnel.map(p => p.userId)
    }
  }
}
</script>

<style lang="scss" scoped>
.batch-setting-panel {
  padding: 10px;
  
  .setting-card, .personnel-card {
    height: 500px;
    
    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      
      .header-left {
        display: flex;
        align-items: center;
        
        i {
          margin-right: 5px;
          color: #409EFF;
        }
      }
    }
  }
  
  .quick-section {
    margin-bottom: 20px;
    
    h4 {
      margin: 0 0 10px 0;
      font-size: 14px;
      color: #606266;
    }
    
    .template-buttons {
      display: flex;
      width: 100%;
      
      .el-button {
        flex: 1;
      }
    }
  }
  
  .time-form {
    .el-time-picker {
      min-width: 180px !important;
      width: 100% !important;
      
      .el-input__inner {
        min-width: 180px !important;
        font-family: 'Consolas', 'Monaco', monospace;
        text-align: center;
        padding-left: 8px;
        padding-right: 8px;
      }
    }
    
    .el-input-number {
      min-width: 120px !important;
    }
    
    .el-select {
      min-width: 160px !important;
    }
  }
  
  .quantity-tip {
    margin-top: 5px;
    color: #67C23A;
    font-size: 12px;
    
    i {
      margin-right: 3px;
    }
  }
  
  .task-info-tip {
    margin-top: 20px;
  }
  
  .personnel-list {
    height: 380px;
    overflow-y: auto;
    border: 1px solid #EBEEF5;
    border-radius: 4px;
    padding: 10px;
    
    .person-item {
      padding: 8px 0;
      border-bottom: 1px solid #F2F6FC;
      
      &:last-child {
        border-bottom: none;
      }
      
      .person-info {
        display: flex;
        align-items: center;
        gap: 10px;
        
        .person-name {
          font-weight: 500;
          color: #303133;
        }
        
        .available-hours {
          font-size: 12px;
          
          &.hours-high {
            color: #67C23A;
          }
          
          &.hours-medium {
            color: #E6A23C;
          }
          
          &.hours-low {
            color: #F56C6C;
          }
        }
      }
    }
  }
  
  .footer-actions {
    margin-top: 20px;
    padding: 15px;
    background: #F5F7FA;
    border-radius: 4px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    
    .action-summary {
      color: #606266;
      font-size: 14px;
      
      strong {
        color: #409EFF;
        font-size: 16px;
      }
    }
    
    .action-buttons {
      display: flex;
      gap: 10px;
    }
  }
}
</style>