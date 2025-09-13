<template>
  <div class="batch-setting-panel">
    <el-row :gutter="12">
      <!-- 左侧：快捷设置区域 -->
      <el-col :span="12">
        <el-card class="setting-card" shadow="never">
          <div slot="header" class="card-header">
            <i class="el-icon-setting"></i>
            <span>批量快捷设置</span>
          </div>
          
          <!-- 真实班次选择 -->
          <div class="quick-section">
            <h4>
              班次快选
              <el-tooltip content="基于选中人员的实际排班信息" placement="top">
                <i class="el-icon-info"></i>
              </el-tooltip>
            </h4>
            
            <!-- 当前选中人员班次 -->
            <div v-if="selectedPersonnelShifts.length > 0" class="current-shifts">
              <div class="section-label">
                选中人员班次
                <el-tag type="info" size="mini" style="margin-left: 5px">
                  {{ selectedPersonnelIds.length }}人已选
                </el-tag>
                <el-tooltip content="基于当前选中人员的班次信息，点击可快速设置相同时间段" placement="top">
                  <i class="el-icon-info" style="margin-left: 5px; color: #909399;"></i>
                </el-tooltip>
              </div>
              <div class="shift-buttons">
                <el-button 
                  v-for="shift in selectedPersonnelShifts" 
                  :key="shift.shiftKey"
                  size="small" 
                  @click="setShiftTemplate(shift)"
                  :type="shift.isCommon ? 'primary' : 'default'"
                  class="shift-button"
                >
                  <div class="shift-info">
                    <i class="el-icon-user" style="margin-right: 3px;"></i>
                    <span class="shift-name">{{ shift.shiftName || shift.shiftDisplay }}</span>
                    <span class="shift-time">({{ shift.startTime }}-{{ shift.endTime }})</span>
                    <el-tag 
                      size="mini" 
                      :type="shift.personnelCount > 1 ? 'success' : 'info'" 
                      class="shift-count"
                      style="margin-left: 5px"
                    >
                      {{ shift.personnelCount }}人
                    </el-tag>
                  </div>
                </el-button>
              </div>
            </div>
            
            <!-- 推荐系统班次 -->
            <div v-if="recommendedSystemShifts.length > 0" class="system-shifts">
              <div class="section-label">推荐班次:</div>
              <div class="shift-buttons">
                <el-button 
                  v-for="template in recommendedSystemShifts" 
                  :key="template.shiftId"
                  size="small" 
                  @click="setShiftTemplate(template)"
                  class="shift-button"
                  type="success"
                >
                  <div class="shift-info">
                    <span class="shift-name">{{ template.shiftName }}</span>
                    <span class="shift-time">({{ template.startTime }}-{{ template.endTime }})</span>
                    <el-tag 
                      size="mini" 
                      :type="template.relevanceScore >= 15 ? 'danger' : template.relevanceScore >= 10 ? 'warning' : 'success'"
                      v-if="template.matchReason"
                    >
                      {{ template.matchReason }}
                    </el-tag>
                  </div>
                </el-button>
              </div>
            </div>
            
            <!-- 无班次数据时的提示 -->
            <!-- 无班次可用时的提示 -->
            <div v-if="selectedPersonnelShifts.length === 0 && recommendedSystemShifts.length === 0" class="no-shifts">
              <el-alert
                :title="selectedPersonnelIds.length === 0 ? '请先选择要派工的人员' : '选中人员暂无班次信息'"
                :description="selectedPersonnelIds.length === 0 ? '选择人员后将显示对应的班次信息' : '可以手动输入时间或加载系统班次'"
                type="info"
                :closable="false"
                show-icon
              />
            </div>
          </div>
          
          <!-- 自定义设置表单 -->
          <el-form :model="batchSettings" label-width="75px" size="small" class="time-setting-form">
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
                :max="(taskInfo && taskInfo.remainingQuantity) || 9999"
                :step="1"
                controls-position="right"
                style="width: 100%"
              />
              <div v-if="selectedPersonnelIds.length > 0 && batchSettings.dispatchQuantity > 0" class="quantity-tip">
                <i class="el-icon-info"></i>
                每人约 {{ Math.ceil(batchSettings.dispatchQuantity / selectedPersonnelIds.length) }} 件
              </div>
            </el-form-item>
            
            <el-form-item>
              <div slot="label">
                任务设备
                <el-tooltip content="基于当前任务筛选的相关设备" placement="top">
                  <i class="el-icon-info"></i>
                </el-tooltip>
              </div>
              <el-select 
                v-model="batchSettings.equipmentId" 
                placeholder="选择任务相关设备（可选）"
                clearable
                filterable
                style="width: 100%"
              >
                <!-- 任务匹配设备组 -->
                <el-option-group 
                  v-if="taskRelatedEquipment.filter(eq => eq.isTaskMatched).length > 0"
                  label="🎯 任务匹配设备"
                >
                  <el-option
                    v-for="equipment in taskRelatedEquipment.filter(eq => eq.isTaskMatched)"
                    :key="equipment.machineryId"
                    :label="`${equipment.machineryCode} - ${equipment.machineryName}`"
                    :value="equipment.machineryId"
                    :disabled="equipment.status === 'MAINTENANCE' || equipment.status === 'FAULT'"
                  >
                    <span style="display: flex; justify-content: space-between; align-items: center;">
                      <span style="flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                        <i class="el-icon-star-on" style="color: #f56c6c; margin-right: 3px;"></i>
                        {{ equipment.machineryName }}
                      </span>
                      <el-tag size="mini" :type="getEquipmentStatusType(equipment.status)" style="margin-left: 5px;">
                        {{ getEquipmentStatusText(equipment.status) }}
                      </el-tag>
                    </span>
                  </el-option>
                </el-option-group>
                
                <!-- 推荐设备组 -->
                <el-option-group 
                  v-if="taskRelatedEquipment.filter(eq => eq.isRecommended && !eq.isTaskMatched).length > 0"
                  label="💡 推荐设备"
                >
                  <el-option
                    v-for="equipment in taskRelatedEquipment.filter(eq => eq.isRecommended && !eq.isTaskMatched)"
                    :key="equipment.machineryId"
                    :label="`${equipment.machineryCode} - ${equipment.machineryName}`"
                    :value="equipment.machineryId"
                    :disabled="equipment.status === 'MAINTENANCE' || equipment.status === 'FAULT'"
                  >
                    <span style="display: flex; justify-content: space-between; align-items: center;">
                      <span style="flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                        {{ equipment.machineryName }}
                      </span>
                      <el-tag size="mini" :type="getEquipmentStatusType(equipment.status)" style="margin-left: 5px;">
                        {{ getEquipmentStatusText(equipment.status) }}
                      </el-tag>
                    </span>
                  </el-option>
                </el-option-group>
                
                <!-- 其他可用设备组 -->
                <el-option-group 
                  v-if="taskRelatedEquipment.filter(eq => !eq.isRecommended).length > 0"
                  label="📋 其他设备"
                >
                  <el-option
                    v-for="equipment in taskRelatedEquipment.filter(eq => !eq.isRecommended)"
                    :key="equipment.machineryId"
                    :label="`${equipment.machineryCode} - ${equipment.machineryName}`"
                    :value="equipment.machineryId"
                    :disabled="equipment.status === 'MAINTENANCE' || equipment.status === 'FAULT'"
                  >
                    <span style="display: flex; justify-content: space-between; align-items: center;">
                      <span style="flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                        {{ equipment.machineryName }}
                      </span>
                      <el-tag size="mini" :type="getEquipmentStatusType(equipment.status)" style="margin-left: 5px;">
                        {{ getEquipmentStatusText(equipment.status) }}
                      </el-tag>
                    </span>
                  </el-option>
                </el-option-group>
                
                <!-- 无相关设备提示 -->
                <el-option 
                  v-if="taskRelatedEquipment.length === 0"
                  value=""
                  disabled
                  label="暂无任务相关设备"
                />
              </el-select>
              
              <!-- 设备统计信息 -->
              <div class="equipment-stats">
                <!-- 调试信息 -->
                <div style="font-size: 12px; color: #909399; margin-bottom: 5px">
                  调试: 原始设备{{ equipmentList.length }}个 → 筛选后{{ taskRelatedEquipment.length }}个
                  <span v-if="taskInfo && taskInfo.workcenterId" style="margin-left: 10px">
                    任务工作中心: {{ taskInfo.workcenterId }}
                  </span>
                </div>
                
                <div v-if="taskRelatedEquipment.length > 0">
                  <el-tag size="mini" type="success" style="margin-right: 5px">
                    可用: {{ taskRelatedEquipment.filter(eq => eq.status === 'AVAILABLE' || eq.status === 'IDLE').length }}
                  </el-tag>
                  <el-tag size="mini" type="danger" style="margin-right: 5px">
                    维护: {{ taskRelatedEquipment.filter(eq => eq.status === 'MAINTENANCE' || eq.status === 'FAULT').length }}
                  </el-tag>
                  <el-tag size="mini" type="info">
                    总计: {{ taskRelatedEquipment.length }}
                  </el-tag>
                </div>
                <div v-else-if="equipmentList.length > 0" style="color: #F56C6C; font-size: 12px">
                  当前任务无匹配设备（工作中心: {{ (taskInfo && taskInfo.workcenterId) || '未知' }}）
                </div>
                <div v-else style="color: #909399; font-size: 12px">
                  设备列表为空，请检查数据源
                </div>
              </div>
            </el-form-item>
          </el-form>
          
          <!-- 任务信息提示 -->
          <div class="task-info-tip">
            <el-alert
              :title="`任务剩余: ${taskInfo && taskInfo.remainingQuantity || 0} 件`"
              type="info"
              :closable="false"
              show-icon
            />
          </div>
          
          <!-- 重置按钮 -->
          <div class="reset-section">
            <el-button 
              size="small" 
              icon="el-icon-refresh-left" 
              @click="resetForm"
              style="width: 100%; margin-top: 10px;"
            >
              重置设置
            </el-button>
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
              <el-tooltip content="点击复选框单独选择每个人员，也可使用快捷选择按钮" placement="top">
                <i class="el-icon-question" style="margin-left: 5px; color: #909399;"></i>
              </el-tooltip>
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
          <div class="personnel-list" v-if="filteredPersonnelList.length > 0">
            <el-checkbox-group v-model="selectedPersonnelIds">
              <div
                v-for="person in filteredPersonnelList"
                :key="person.userId || person.personnelId"
                class="person-item"
              >
                <el-checkbox :label="person.userId || person.personnelId">
                  <div class="person-info">
                    <span class="person-name">{{ person.userName || person.personnelName || '未知姓名' }}</span>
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
          
          <!-- 空数据提示 -->
          <div v-else class="empty-personnel">
            <el-empty description="暂无可用人员" :image-size="60">
              <el-button size="mini" type="text">刷新数据</el-button>
            </el-empty>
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
          v-if="selectedPersonnelIds.length > 0"
          @click="clearSelection"
          size="small"
        >
          清空选择
        </el-button>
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
import { listShift } from '@/api/mes/cal/shift'

export default {
  name: 'BatchSettingPanel',
  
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
      applying: false,
      
      // 系统班次模板
      systemShiftTemplates: []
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
    },

    // 选中人员的班次信息（基于任务的主要班次）
    selectedPersonnelShifts() {
      if (this.selectedPersonnelIds.length === 0) {
        return []
      }

      // 获取选中人员和任务信息
      const selectedPersonnel = this.personnelList.filter(p => 
        this.selectedPersonnelIds.includes(p.userId || p.personnelId)
      )
      
      // 选中人员班次分析完成

      const taskInfo = this.taskInfo || {}

      // 提取班次信息并去重
      const shiftMap = new Map()
      
      selectedPersonnel.forEach(person => {
        // 尝试从多个字段提取班次信息
        let shiftData = null
        
        // 方法1：从currentShift对象获取
        if (person.currentShift && typeof person.currentShift === 'object') {
          shiftData = {
            shiftName: person.currentShift.shiftName || '当前班次',
            startTime: this.formatTimeString(person.currentShift.startTime || person.currentShift.shiftStartTime),
            endTime: this.formatTimeString(person.currentShift.endTime || person.currentShift.shiftEndTime),
            shiftId: person.currentShift.shiftId,
            priority: 3 // 最高优先级
          }
        }
        // 方法2：从scheduleDisplay解析
        else if (person.scheduleDisplay && person.scheduleDisplay !== '无排班') {
          const parsed = this.parseScheduleDisplay(person.scheduleDisplay)
          if (parsed.startTime && parsed.endTime) {
            shiftData = {
              shiftName: '当前排班',
              startTime: parsed.startTime,
              endTime: parsed.endTime,
              shiftDisplay: person.scheduleDisplay,
              priority: 2
            }
          }
        }
        // 方法3：从shiftStartTime和shiftEndTime获取
        else if (person.shiftStartTime && person.shiftEndTime) {
          shiftData = {
            shiftName: '基础班次',
            startTime: this.formatTimeString(person.shiftStartTime),
            endTime: this.formatTimeString(person.shiftEndTime),
            priority: 1
          }
        }

        if (shiftData && shiftData.startTime && shiftData.endTime) {
          const shiftKey = `${shiftData.startTime}-${shiftData.endTime}`
          
          if (shiftMap.has(shiftKey)) {
            const existing = shiftMap.get(shiftKey)
            existing.personnelCount++
            // 保留优先级更高的名称
            if (shiftData.priority > existing.priority) {
              existing.shiftName = shiftData.shiftName
              existing.priority = shiftData.priority
            }
          } else {
            shiftMap.set(shiftKey, {
              ...shiftData,
              shiftKey,
              personnelCount: 1,
              isCommon: false
            })
          }
        }
      })

      // 转换为数组，筛选和排序
      const shifts = Array.from(shiftMap.values())
      const totalSelected = selectedPersonnel.length
      
      return shifts
        .map(shift => ({
          ...shift,
          isCommon: shift.personnelCount > 1,
          coverageRate: shift.personnelCount / totalSelected
        }))
        .filter(shift => 
          // 只显示覆盖率>=20%的班次，避免显示太多小众班次
          shift.coverageRate >= 0.2 || shift.personnelCount >= Math.min(3, totalSelected)
        )
        .sort((a, b) => {
          // 按覆盖人数排序，相同时按优先级排序
          if (b.personnelCount !== a.personnelCount) {
            return b.personnelCount - a.personnelCount
          }
          return (b.priority || 0) - (a.priority || 0)
        })
        .slice(0, 3) // 最多显示3个人员班次
    },

    // 任务相关的设备列表
    taskRelatedEquipment() {
      if (this.equipmentList.length === 0) {
        console.warn('BatchSettingPanel - 设备列表为空')
        return []
      }

      // 设备列表数据加载完成

      const taskInfo = this.taskInfo || {}
      
      // 基于任务筛选相关设备
      return this.equipmentList
        .map(equipment => {
          // 统一字段命名 - 同时支持equipment和machinery命名
          const normalizedEquipment = {
            ...equipment,
            machineryId: equipment.machineryId || equipment.equipmentId,
            machineryName: equipment.machineryName || equipment.equipmentName,
            machineryCode: equipment.machineryCode || equipment.equipmentCode,
            workcenterId: equipment.workcenterId || equipment.workCenterId,
            status: equipment.status || 'UNKNOWN'
          }

          let relevanceScore = 0
          
          // 🎯 任务相关性评分
          
          // 1. 工作中心匹配（+20分）
          if (taskInfo.workcenterId && normalizedEquipment.workcenterId === taskInfo.workcenterId) {
            relevanceScore += 20
          }
          
          // 2. 工序要求匹配（+15分）
          if (taskInfo.routingId && normalizedEquipment.routingIds && normalizedEquipment.routingIds.includes(taskInfo.routingId)) {
            relevanceScore += 15
          }
          
          // 3. 设备类型匹配（+10分）
          if (taskInfo.requiredEquipmentType && normalizedEquipment.equipmentType === taskInfo.requiredEquipmentType) {
            relevanceScore += 10
          }
          
          // 4. 设备能力匹配（+8分）
          if (taskInfo.requiredCapacity && normalizedEquipment.capacity >= taskInfo.requiredCapacity) {
            relevanceScore += 8
          }
          
          // 📅 可用性评分
          
          // 5. 设备状态（+5分）
          if (normalizedEquipment.status === 'AVAILABLE' || normalizedEquipment.status === 'IDLE') {
            relevanceScore += 5
          }
          
          // 6. 维护状态（-10分）
          if (normalizedEquipment.status === 'MAINTENANCE' || normalizedEquipment.status === 'FAULT') {
            relevanceScore -= 10
          }

          // 基础分数 - 确保有数据的设备至少能显示
          if (normalizedEquipment.machineryName) {
            relevanceScore += 1
          }
          
          return {
            ...normalizedEquipment,
            relevanceScore,
            isRecommended: relevanceScore >= 15,
            isTaskMatched: relevanceScore >= 20
          }
        })
        .filter(equipment => 
          // 只显示相关性>=1分或任务工作中心的设备
          equipment.relevanceScore >= 1 || 
          (taskInfo.workcenterId && equipment.workcenterId === taskInfo.workcenterId)
        )
        .sort((a, b) => b.relevanceScore - a.relevanceScore)
    },

    // 基于任务的推荐班次（智能筛选）
    recommendedSystemShifts() {
      if (this.systemShiftTemplates.length === 0) {
        return []
      }

      // 获取任务信息
      const taskInfo = this.taskInfo || {}
      const taskPlanDate = taskInfo.planStartDate || taskInfo.planDate
      const taskWorkCenter = taskInfo.workcenterId
      
      const now = new Date()
      const currentHour = now.getHours()
      
      // 基于任务和当前情况推荐合适的班次
      return this.systemShiftTemplates
        .map(shift => {
          const startHour = parseInt(shift.startTime.split(':')[0])
          const endHour = parseInt(shift.endTime.split(':')[0])
          const duration = endHour >= startHour ? endHour - startHour : (24 - startHour + endHour)
          
          let relevanceScore = 0
          
          // 🎯 任务相关性评分（最高优先级）
          
          // 1. 任务计划时间匹配（+15分）
          if (taskPlanDate) {
            const taskDate = new Date(taskPlanDate)
            const taskHour = taskDate.getHours()
            if (Math.abs(startHour - taskHour) <= 1) {
              relevanceScore += 15
            } else if (Math.abs(startHour - taskHour) <= 3) {
              relevanceScore += 8
            }
          }
          
          // 2. 任务标准工时匹配（+10分）
          if (taskInfo.standardTotalTime) {
            const taskStandardHours = taskInfo.standardTotalTime / 3600 // 转换为小时
            if (Math.abs(duration - taskStandardHours) <= 1) {
              relevanceScore += 10
            } else if (Math.abs(duration - taskStandardHours) <= 2) {
              relevanceScore += 5
            }
          }
          
          // 3. 工作中心班次匹配（+8分）
          if (taskWorkCenter && shift.workcenterId && shift.workcenterId === taskWorkCenter) {
            relevanceScore += 8
          }
          
          // 📅 时间相关性评分（中等优先级）
          
          // 4. 当前时间适用性（+6分）
          if (Math.abs(startHour - currentHour) <= 2) {
            relevanceScore += 6
          } else if (Math.abs(startHour - currentHour) <= 4) {
            relevanceScore += 3
          }
          
          // 5. 标准工作时长（8小时左右）（+3分）
          if (duration >= 7 && duration <= 9) {
            relevanceScore += 3
          }
          
          // 6. 常用班次名称（+2分）
          const commonShiftNames = ['早班', '中班', '晚班', '白班', '夜班']
          if (commonShiftNames.some(name => shift.shiftName.includes(name))) {
            relevanceScore += 2
          }
          
          // 📊 任务紧急程度考虑
          if (taskInfo.urgentLevel === 'HIGH' || taskInfo.priority === 'HIGH') {
            // 紧急任务优先推荐当前可用的班次
            if (startHour <= currentHour + 2) {
              relevanceScore += 5
            }
          }
          
          return { 
            ...shift, 
            relevanceScore,
            matchReason: this.getMatchReason(shift, taskInfo, relevanceScore)
          }
        })
        .filter(shift => shift.relevanceScore > 0) // 只显示有相关性的班次
        .sort((a, b) => b.relevanceScore - a.relevanceScore)
        .slice(0, 2) // 最多显示2个推荐班次
    }
  },
  
  created() {
    // 组件创建
  },
  
  mounted() {
    this.loadSystemShiftTemplates()
  },
  
  beforeDestroy() {
    // 组件即将销毁
  },
  
  watch: {
    batchSettings: {
      handler(newVal, oldVal) {
        // batchSettings变化监听
        
        // 如果检测到被重置为初始值，打印调用栈
        // 注意：oldVal 在 immediate: true 时可能为 undefined
        if (oldVal && (!newVal.planStartTime && !newVal.planEndTime && newVal.dispatchQuantity === 0) && 
            (oldVal.planStartTime || oldVal.planEndTime || oldVal.dispatchQuantity > 0)) {
          console.error('[BatchSettingPanel] 检测到设置被重置! 调用栈:', new Error().stack)
        }
      },
      deep: true,
      immediate: true
    },
    
    // 🔧 关键修复：监听人员列表变化，自动过滤不在列表中的选中项
    personnelList: {
      handler(newList, oldList) {
        if (newList && this.selectedPersonnelIds.length > 0) {
          // 获取新列表中的所有人员ID
          const currentIds = newList.map(p => p.userId || p.personnelId)
          
          // 过滤出仍在列表中的选中ID
          const validSelectedIds = this.selectedPersonnelIds.filter(id => 
            currentIds.includes(id)
          )
          
          // 如果有ID被过滤掉了，更新选中列表并给出提示
          if (validSelectedIds.length < this.selectedPersonnelIds.length) {
            const removedCount = this.selectedPersonnelIds.length - validSelectedIds.length
            console.log(`🔧 [BatchSettingPanel] 筛选条件变化，自动移除 ${removedCount} 个不在当前筛选范围的选中人员`)
            
            // 更新选中列表
            this.selectedPersonnelIds = validSelectedIds
            
            // 给出用户反馈
            if (validSelectedIds.length === 0) {
              this.$message.warning('当前筛选条件下没有已选中的人员，请重新选择')
            } else {
              this.$message.info(`筛选条件变化，${removedCount} 个选中人员不在当前范围内已被移除`)
            }
          }
        }
      },
      immediate: false,
      deep: false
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
     * 设置班次模板
     */
    setShiftTemplate(shiftData) {
      if (!shiftData || !shiftData.startTime || !shiftData.endTime) {
        this.$message.warning('班次时间信息不完整')
        return
      }

      // 设置时间（确保格式正确）
      this.batchSettings.planStartTime = this.formatTimeString(shiftData.startTime)
      this.batchSettings.planEndTime = this.formatTimeString(shiftData.endTime)
      
      const shiftName = shiftData.shiftName || shiftData.shiftDisplay || '班次'
      const personnelInfo = shiftData.personnelCount > 1 ? `（${shiftData.personnelCount}人使用）` : ''
      
      this.$message.success(`已应用${shiftName}时间: ${shiftData.startTime}-${shiftData.endTime} ${personnelInfo}`)
      
      // 班次模板应用完成
    },

    /**
     * 解析排班显示字符串提取时间
     */
    parseScheduleDisplay(scheduleDisplay) {
      if (!scheduleDisplay || scheduleDisplay === '无排班') {
        return { startTime: null, endTime: null }
      }

      // 正则匹配各种时间格式
      const timePatterns = [
        /(\d{1,2}:\d{2}:\d{2})\s*[-~至到]\s*(\d{1,2}:\d{2}:\d{2})/,  // HH:mm:ss - HH:mm:ss
        /(\d{1,2}:\d{2})\s*[-~至到]\s*(\d{1,2}:\d{2})/,              // HH:mm - HH:mm
        /(\d{1,2}:\d{2}:\d{2})\s*(\d{1,2}:\d{2}:\d{2})/,            // HH:mm:ss HH:mm:ss
        /(\d{1,2}:\d{2})\s*(\d{1,2}:\d{2})/                         // HH:mm HH:mm
      ]

      for (const pattern of timePatterns) {
        const match = scheduleDisplay.match(pattern)
        if (match) {
          return {
            startTime: this.formatTimeString(match[1]),
            endTime: this.formatTimeString(match[2])
          }
        }
      }

      return { startTime: null, endTime: null }
    },

    /**
     * 格式化时间字符串为HH:mm:ss格式
     */
    formatTimeString(timeStr) {
      if (!timeStr) return ''
      
      // 转换为字符串（处理可能的数字或对象）
      let timeString = String(timeStr).trim()
      
      try {
        // 如果已经是完整的HH:mm:ss格式，直接返回
        if (/^\d{1,2}:\d{2}:\d{2}$/.test(timeString)) {
          const parts = timeString.split(':')
          return `${parts[0].padStart(2, '0')}:${parts[1].padStart(2, '0')}:${parts[2].padStart(2, '0')}`
        }
        
        // 如果是HH:mm格式，补充秒数
        if (/^\d{1,2}:\d{2}$/.test(timeString)) {
          const parts = timeString.split(':')
          return `${parts[0].padStart(2, '0')}:${parts[1].padStart(2, '0')}:00`
        }
        
        // 如果是单独的小时数（如 8, 14, 22）
        if (/^\d{1,2}$/.test(timeString)) {
          const hour = parseInt(timeString)
          if (hour >= 0 && hour <= 23) {
            return `${hour.toString().padStart(2, '0')}:00:00`
          }
        }
        
        // 处理日期时间字符串（如 2023-08-30 08:00:00）
        if (timeString.includes(' ') && timeString.includes('-')) {
          const timePart = timeString.split(' ')[1]
          if (timePart && /\d{1,2}:\d{2}/.test(timePart)) {
            return this.formatTimeString(timePart) // 递归处理时间部分
          }
        }
        
        // 正则匹配通用时间格式（更严格的匹配）
        const match = timeString.match(/(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?/)
        if (match) {
          const hours = parseInt(match[1])
          const minutes = parseInt(match[2])
          const seconds = parseInt(match[3] || '0')
          
          // 验证时间有效性
          if (hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59 && seconds >= 0 && seconds <= 59) {
            return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
          }
        }
        
        // 如果是ISO时间格式或其他复杂格式，尝试用Date解析
        const date = new Date(timeString)
        if (!isNaN(date.getTime())) {
          const hours = date.getHours()
          const minutes = date.getMinutes()
          const seconds = date.getSeconds()
          return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
        }
        
      } catch (e) {
        console.warn('[BatchSettingPanel] 时间格式化出错:', e)
      }
      
      // 如果都无法解析，记录警告并返回空字符串（避免无效时间）
      console.warn('[BatchSettingPanel] 无法格式化时间字符串:', timeString)
      return ''
    },
    
    /**
     * 全选
     */
    selectAll() {
      this.selectedPersonnelIds = this.filteredPersonnelList.map(p => p.userId || p.personnelId)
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
        .map(p => p.userId || p.personnelId)
      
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
      // 开始应用设置
      
      // 验证设置
      if (!this.validateSettings()) {
        return
      }
      
      // 获取选中的人员对象，但只对当前筛选范围内的人员进行操作
      // 1. 先获取当前筛选列表中的所有ID
      const currentFilteredIds = this.personnelList.map(p => p.userId || p.personnelId)
      
      // 2. 找出既被选中又在当前筛选范围内的人员
      const selectedPersonnel = this.personnelList.filter(p => {
        const personId = p.userId || p.personnelId
        return this.selectedPersonnelIds.includes(personId) && currentFilteredIds.includes(personId)
      })
      
      // 3. 检查是否有被选中但不在当前筛选范围的人员
      const selectedButNotInFilter = this.selectedPersonnelIds.filter(id => 
        !currentFilteredIds.includes(id)
      )
      
      if (selectedButNotInFilter.length > 0) {
        this.$message.warning(`注意：${selectedButNotInFilter.length} 个被选中的人员不在当前筛选范围内，将不会被赋值`)
      }
      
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
      
      // 🎯 用户体验优化：保持被操作人员的勾选状态，让用户看到哪些数据被影响
      // 不清空选择，让用户清楚看到批量操作的效果范围
      // this.selectedPersonnelIds = [] // 注释掉自动清空逻辑
      
      // 应用设置完成
      
      // 显示成功提示
      this.$message.success(`已为 ${selectedPersonnel.length} 名人员应用批量设置`)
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
      
      this.$message.info('批量设置已重置')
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
      this.selectedPersonnelIds = personnel.map(p => p.userId || p.personnelId)
    },

    /**
     * 获取设备状态类型
     */
    getEquipmentStatusType(status) {
      const statusMap = {
        'AVAILABLE': 'success',
        'IDLE': 'success', 
        'RUNNING': 'primary',
        'MAINTENANCE': 'warning',
        'FAULT': 'danger',
        'OFFLINE': 'info'
      }
      return statusMap[status] || 'info'
    },

    /**
     * 获取设备状态文本
     */
    getEquipmentStatusText(status) {
      const statusMap = {
        'AVAILABLE': '可用',
        'IDLE': '空闲',
        'RUNNING': '运行中',
        'MAINTENANCE': '维护',
        'FAULT': '故障',
        'OFFLINE': '离线'
      }
      return statusMap[status] || status || '未知'
    },

    /**
     * 获取班次匹配原因
     */
    getMatchReason(shift, taskInfo, score) {
      if (score >= 15) {
        return '任务时间匹配'
      } else if (score >= 10) {
        return '工时匹配'
      } else if (score >= 8) {
        return '工作中心匹配'
      } else if (score >= 6) {
        return '当前可用'
      } else if (score >= 3) {
        return '标准班次'
      } else {
        return '可选班次'
      }
    },

    /**
     * 清空选择
     */
    clearSelection() {
      this.selectedPersonnelIds = []
      this.$message.info('已清空人员选择')
    },

    /**
     * 加载系统班次模板
     */
    async loadSystemShiftTemplates() {
      try {
        // 调试日志已移除
        
        // 调用班次列表API
        const response = await listShift({
          pageNum: 1,
          pageSize: 100,
          status: '0' // 只获取启用的班次
        })

        if (response && response.rows && response.rows.length > 0) {
          this.systemShiftTemplates = response.rows.map(shift => ({
            shiftId: shift.shiftId,
            shiftName: shift.shiftName || shift.shiftCode || `班次${shift.shiftId}`,
            startTime: this.formatTimeString(shift.startTime),
            endTime: this.formatTimeString(shift.endTime),
            shiftCode: shift.shiftCode,
            remark: shift.remark
          })).filter(shift => shift.startTime && shift.endTime)

          // 调试日志已移除
        } else {
          // 调试日志已移除
          this.systemShiftTemplates = []
        }
      } catch (error) {
        console.error('[BatchSettingPanel] 加载系统班次模板失败:', error)
        this.systemShiftTemplates = []
      }
    }
  }
}
</script>

<style lang="scss">
// 引入派工功能样式系统
@import '@/assets/styles/modules/personnel-dispatch/components/batch-setting-panel.scss';
</style>