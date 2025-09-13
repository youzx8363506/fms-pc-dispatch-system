<template>
  <div class="personnel-card" :class="{ 'card-selected': isSelected }">
    <!-- 卡片头部：人员信息和状态 -->
    <div class="card-header">
      <div class="header-left">
        <el-checkbox 
          :value="isSelected"
          :disabled="!isPersonnelSelectable()"
          @change="handleSelectionChange"
          class="card-checkbox"
        />
        <el-avatar 
          :src="personnel.avatar" 
          size="medium"
          class="personnel-avatar"
          :style="{ background: getAvatarColor(personnel.personnelName || personnel.userName) }"
        >
          {{ getAvatarText(personnel.personnelName || personnel.userName) }}
        </el-avatar>
        <div class="personnel-basic-info">
          <div class="personnel-name">{{ personnel.userName || personnel.name || personnel.personnelName }}</div>
          <div class="personnel-meta">
            <span class="personnel-phone">{{ formatContactInfo() }}</span>
            <span class="personnel-team">{{ personnel.teamName || '未分组' }}</span>
          </div>
          <!-- 岗位信息 -->
          <div class="personnel-positions" v-if="personnel.positionInfo">
            <el-tag 
              v-for="(position, index) in parsePositionInfo(personnel.positionInfo)" 
              :key="index"
              type="info" 
              size="mini"
              class="position-tag"
            >
              {{ position.name }}
            </el-tag>
          </div>
        </div>
      </div>
      <div class="header-right">
        <el-tag 
          :type="getPersonnelStatusType(personnel)"
          size="small"
          class="status-tag"
        >
          {{ getPersonnelStatusText(personnel) }}
        </el-tag>
      </div>
    </div>

    <!-- 卡片主体：紧凑的信息和操作区 -->
    <div class="card-body">
      <!-- 上半部分：关键信息 -->
      <div class="info-section">
        <!-- 排班和工时信息 -->
        <div class="info-grid">
          <div class="info-cell">
            <div class="info-label">排班</div>
            <div class="info-value shift-info">{{ formatShiftInfo(personnel) }}</div>
          </div>
          <div class="info-cell">
            <div class="info-label">可用工时</div>
            <div class="info-value available-hours">{{ formatWorkTime(personnel.availableWorkHours) }}</div>
          </div>
          <div class="info-cell">
            <div class="info-label">已派工时</div>
            <div class="info-value assigned-hours">{{ correctAssignedWorkHours }}</div>
          </div>
        </div>
      </div>

      <!-- 下半部分：派工操作区 -->
      <div class="dispatch-section">
        <!-- 设备选择（全宽） -->
        <div class="dispatch-item-full equipment-item">
          <label class="dispatch-label">
            <i class="el-icon-s-tools"></i>
            设备选择
          </label>
          <div class="equipment-row">
            <el-select
              :value="selectedEquipmentId"
              @change="handleEquipmentChange"
              placeholder="选择设备"
              size="small"
              class="equipment-select"
              clearable
              :loading="isCalculatingEquipment"
            >
              <el-option
                v-for="equipment in availableEquipment"
                :key="equipment.machineryId || equipment.id"
                :label="`${equipment.machineryCode || equipment.code || ''} - ${equipment.machineryName || equipment.name}`"
                :value="equipment.machineryId || equipment.id"
              />
            </el-select>
            <div class="standard-time-inline" v-if="standardTimeDisplay !== '0h'">
              <span class="time-display">{{ standardTimeDisplay }}</span>
              <span class="time-source-mini">{{ standardTimeSource }}</span>
            </div>
          </div>
        </div>

        <!-- 数量和时间段（两列） -->
        <div class="dispatch-row">
          <div class="dispatch-item quantity-item">
            <label class="dispatch-label">
              <i class="el-icon-s-data"></i>
              数量
            </label>
            <el-input-number
              v-model="localQuantity"
              @change="handleQuantityChange"
              :min="0"
              :max="9999"
              size="small"
              class="quantity-input"
              controls-position="right"
            />
          </div>
          
          <div class="dispatch-item time-range-item">
            <label class="dispatch-label">
              <i class="el-icon-clock"></i>
              时间段
            </label>
            <div class="time-range">
              <el-time-picker
                v-model="localStartTime"
                @change="handleStartTimeChange"
                format="HH:mm:ss"
                value-format="HH:mm:ss"
                placeholder="开始"
                size="small"
                class="time-picker-compact"
                :popper-class="'time-picker-popper-constrained'"
                popper-append-to-body
                :picker-options="{
                  selectableRange: '00:00:00 - 23:59:59'
                }"
              />
              <span class="time-separator">-</span>
              <el-time-picker
                v-model="localEndTime"
                @change="handleEndTimeChange"
                format="HH:mm:ss"
                value-format="HH:mm:ss"
                placeholder="结束"
                size="small"
                class="time-picker-compact"
                :popper-class="'time-picker-popper-constrained'"
                popper-append-to-body
                :picker-options="{
                  selectableRange: '00:00:00 - 23:59:59'
                }"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- 底部：精简状态信息 -->
      <div class="stats-mini">
        <div class="stat-mini">
          <i class="el-icon-time stat-icon available"></i>
          <span class="stat-text">{{ formatDispatchDuration() }}</span>
        </div>
        <div class="stat-mini">
          <i class="el-icon-circle-check stat-icon utilization"></i>
          <span class="stat-text">{{ getUtilizationRate() }}</span>
        </div>
        <div class="stat-mini">
          <i class="el-icon-user stat-icon status"></i>
          <span class="stat-text">{{ getWorkStatus() }}</span>
        </div>
        
        <!-- 快捷操作按钮 -->
        <div class="quick-actions">
          <el-button size="mini" type="primary" icon="el-icon-s-promotion" @click="handleDispatch" circle />
          <el-button size="mini" icon="el-icon-view" @click="handleViewDetails" circle />
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { dispatchLog } from '@/utils/dispatch/monitoringSystem'

export default {
  name: 'PersonnelCard',
  props: {
    // 人员数据
    personnel: {
      type: Object,
      required: true
    },
    // 是否选中
    isSelected: {
      type: Boolean,
      default: false
    },
    // 可用设备列表
    availableEquipment: {
      type: Array,
      default: () => []
    },
    
    // 人员设备映射
    personnelEquipmentMap: {
      type: Object,
      default: () => ({})
    },
    
    // 人员标准工时映射
    personnelStandardTimeMap: {
      type: Object,
      default: () => ({})
    },
    
    // 任务信息（用于获取任务默认标准工时）
    taskInfo: {
      type: Object,
      default: () => ({})
    },
    
    // 是否显示操作按钮
    showActions: {
      type: Boolean,
      default: true
    },
    // 是否可编辑
    editable: {
      type: Boolean,
      default: true
    }
  },
  data() {
    return {
      // 本地时间值，用于双向绑定
      localStartTime: '',
      localEndTime: '',
      // 本地数量值，用于双向绑定
      localQuantity: 0
    };
  },
  computed: {
    // 计算正确的已派工时（与表格模式保持完全一致）
    correctAssignedWorkHours() {
      const row = this.personnel;
      if (!row) return '00:00:00';
      
      // 🎯 优先使用API返回的正确派工工时数据（与表格模式getDispatchedHoursToday保持一致）
      if (row.dispatchedHours && typeof row.dispatchedHours === 'string' && row.dispatchedHours.includes(':')) {
        console.log('✅ [PersonnelCard] 使用API返回的正确派工工时', {
          personnelName: row.personnelName || row.userName,
          personnelId: row.personnelId || row.userId,
          apiDispatchedHours: row.dispatchedHours
        });
        return row.dispatchedHours;
      }
      
      try {
        // 获取设备ID并查找设备对象（与表格模式getDispatchedHoursToday保持一致）
        const equipmentId = this.$parent.personnelEquipmentMap && this.$parent.personnelEquipmentMap[row.personnelId || row.userId];
        let equipmentObj = null;
        if (equipmentId && this.$parent && this.$parent.equipmentList) {
          equipmentObj = this.$parent.equipmentList.find(eq => 
            eq.machineryId === equipmentId || 
            eq.equipmentId === equipmentId ||
            eq.id === equipmentId
          );
        }
        
        // 使用与表格模式相同的统计计算逻辑
        if (this.$parent.rowStatistics) {
          const statistics = this.$parent.rowStatistics.calculateAllStatistics(row, {
            equipment: equipmentObj,
            task: this.taskInfo || this.$parent.taskInfo || this.$parent.taskStandardTime || this.$parent.currentTaskInfo || {}
          });
          
          dispatchLog.card(`PersonnelCard计算结果`, {
            personnelName: row.personnelName || row.userName,
            statistics: statistics,
            dispatched: statistics.dispatched,
            displayValue: statistics.dispatched.display
          });
          
          return statistics.dispatched.display;
        }
        
        // 降级方案：返回原始数据
        return row.assignedWorkHours || '00:00:00';
        
      } catch (error) {
        dispatchLog.error('PersonnelCard计算已派工时出错', error);
        return this.personnel.assignedWorkHours || '00:00:00';
      }
    },
    
    // 获取设备计算状态
    isCalculatingEquipment() {
      return this.$parent.equipmentCalculatingMap && 
        this.$parent.equipmentCalculatingMap[this.personnel.personnelId];
    },
    
    // 获取选中的设备ID - 计算属性确保响应性
    selectedEquipmentId() {
      // 优先从props传递的设备映射中获取
      const equipmentId = this.personnelEquipmentMap[this.personnel.personnelId];
        
      if (equipmentId) {
        return Number(equipmentId); // 确保返回数字类型，与el-select的value类型一致
      }
      
      // 从派工信息中获取设备ID，支持多种数据结构
      const fallbackId = this.personnel.selectedEquipmentId || 
                         this.personnel.equipmentId || 
                         this.personnel.machineryId ||
                         (this.personnel.dispatchInfo && this.personnel.dispatchInfo.equipmentId);
                         
      return fallbackId ? Number(fallbackId) : null;
    },
    
    // 获取标准工时显示 - 计算属性确保响应性
    standardTimeDisplay() {
      const personnelId = this.personnel.personnelId
      
      // 格式化时间的辅助函数
      const formatTime = (seconds) => {
        if (!seconds || seconds <= 0) return "00:00:00"
        const hours = Math.floor(seconds / 3600)
        const minutes = Math.floor((seconds % 3600) / 60)
        const secs = seconds % 60
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
      }
      
      // 🔧 修复：直接从设备数据中获取标准工时
      // 如果有选中的设备，直接从设备列表中查找并获取标准工时
      if (this.selectedEquipmentId && this.availableEquipment && this.availableEquipment.length > 0) {
        const selectedEquipment = this.availableEquipment.find(eq => 
          (eq.machineryId || eq.id) === this.selectedEquipmentId
        );
        
        if (selectedEquipment) {
          // 优先使用设备程序的标准工时
          const manual = Number(selectedEquipment.standardManualTime) || 0
          const machine = Number(selectedEquipment.standardMachineTime) || 0
          const total = manual + machine
          
          if (total > 0) {
            const timeDisplay = formatTime(total)
            dispatchLog.card(`从设备程序获取标准工时 - ${this.personnel.personnelName}`, timeDisplay)
            return timeDisplay
          }
          
          // 如果设备没有标准工时，降级到任务默认标准工时
          if (this.taskInfo && (this.taskInfo.standardManualTime || this.taskInfo.standardMachineTime)) {
            const taskManual = Number(this.taskInfo.standardManualTime) || 0
            const taskMachine = Number(this.taskInfo.standardMachineTime) || 0
            const taskTotal = taskManual + taskMachine
            
            if (taskTotal > 0) {
              const timeDisplay = formatTime(taskTotal)
              dispatchLog.card(`从任务默认获取标准工时 - ${this.personnel.personnelName}`, timeDisplay)
              return timeDisplay
            }
          }
        }
      }
      
      // 备选方案：从props传入的标准工时映射中获取
      const standardTimeData = this.personnelStandardTimeMap[personnelId];
        
      if (standardTimeData && standardTimeData.totalTimeDisplay) {
        dispatchLog.card(`从standardTimeMap获取标准工时`, standardTimeData.totalTimeDisplay)
        return standardTimeData.totalTimeDisplay;
      }
      
      // 从派工信息或人员信息中获取标准工时显示
      if (this.personnel.dispatchInfo && this.personnel.dispatchInfo.standardTimeDisplay) {
        dispatchLog.card(`从dispatchInfo获取标准工时`, this.personnel.dispatchInfo.standardTimeDisplay)
        return this.personnel.dispatchInfo.standardTimeDisplay;
      }
      
      if (this.personnel.standardTimeDisplay) {
        dispatchLog.card(`从personnel获取标准工时`, this.personnel.standardTimeDisplay)
        return this.personnel.standardTimeDisplay;
      }
      
      // 如果没有计算好的显示，返回默认值
      dispatchLog.card(`使用默认标准工时`, '00:00:00')
      return "00:00:00";
    },
    
    // 获取标准工时数据源 - 计算属性确保响应性
    standardTimeSource() {
      // 如果有选中的设备
      if (this.selectedEquipmentId && this.availableEquipment && this.availableEquipment.length > 0) {
        const selectedEquipment = this.availableEquipment.find(eq => 
          (eq.machineryId || eq.id) === this.selectedEquipmentId
        );
        
        if (selectedEquipment) {
          // 检查设备是否有标准工时
          const manual = Number(selectedEquipment.standardManualTime) || 0
          const machine = Number(selectedEquipment.standardMachineTime) || 0
          const total = manual + machine
          
          if (total > 0) {
            // 设备有程序标准工时
            return selectedEquipment.programName ? `设备程序: ${selectedEquipment.programName}` : '设备程序'
          } else if (this.taskInfo && (this.taskInfo.standardManualTime || this.taskInfo.standardMachineTime)) {
            // 设备没有标准工时，使用任务默认
            return '任务默认'
          }
        }
      }
      
      // 备选：从props传入的标准工时映射中获取
      const standardTimeData = this.personnelStandardTimeMap[this.personnel.personnelId];
        
      if (standardTimeData && standardTimeData.dataSource) {
        return standardTimeData.dataSource;
      }
      
      if (this.personnel.dispatchInfo && this.personnel.dispatchInfo.dataSource) {
        return this.personnel.dispatchInfo.dataSource;
      }
      
      return "系统默认";
    },
    
    // 🔧 Vue 2 关键修复：计算属性用于监听dispatchQuantity，避免深度监听影响checkbox性能
    personnelDispatchQuantity() {
      return this.personnel && this.personnel.dispatchQuantity;
    }
  },
  watch: {
    // 监听人员数据变化，同步本地时间和数量值
    'personnel.dispatchInfo': {
      handler() {
        this.syncLocalData();
      },
      immediate: true,
      deep: true
    },
    'personnel.planStartTime': {
      handler() {
        this.syncLocalData();
      }
    },
    'personnel.planEndTime': {
      handler() {
        this.syncLocalData();
      }
    },
    'personnel.dispatchQuantity': {
      handler(newVal, oldVal) {
        console.log('🔄 [PersonnelCard] dispatchQuantity字段变化:', {
          personnelName: this.personnel.personnelName || this.personnel.userName,
          oldVal,
          newVal
        });
        this.syncLocalData();
      },
      immediate: true
    },
    // 监听设备ID变化，确保快捷设置能触发标准工时计算
    selectedEquipmentId: {
      handler(newEquipmentId, oldEquipmentId) {
        // 避免初始化时触发
        if (oldEquipmentId !== undefined && newEquipmentId !== oldEquipmentId) {
          dispatchLog.card(`人员${this.personnel.personnelName}设备ID变化`, `${oldEquipmentId} -> ${newEquipmentId}`)
          
          // 延迟触发设备变更，确保personnelEquipmentMap已更新
          this.$nextTick(() => {
            // 主动触发设备切换逻辑，与用户手动选择设备时保持一致
            this.handleEquipmentChange(newEquipmentId)
          })
        }
      },
      immediate: true
    },
    // 🔧 Vue 2 关键修复：使用计算属性监听dispatchQuantity，避免深度监听影响checkbox性能
    personnelDispatchQuantity: {
      handler(newQuantity, oldQuantity) {
        if (newQuantity !== undefined && newQuantity !== this.localQuantity) {
          console.log(`🔄 [PersonnelCard] dispatchQuantity变化: {personnelName: ${this.personnel.personnelName}, oldVal: ${this.localQuantity}, newVal: ${newQuantity}}`);
          this.localQuantity = Number(newQuantity);
        }
      },
      immediate: true
    }
  },
  mounted() {
    // 组件挂载时同步时间和数量值
    this.syncLocalData();
  },
  methods: {
    /**
     * 同步本地数据值（时间和数量）
     */
    syncLocalData() {
      this.localStartTime = this.getDispatchStartTime();
      this.localEndTime = this.getDispatchEndTime();
      this.localQuantity = this.getDispatchQuantity();
      
      console.log(`🔄 [PersonnelCard syncLocalData] 同步本地数据: {personnelName: ${this.personnel.personnelName}, localStartTime: ${this.localStartTime}, localEndTime: ${this.localEndTime}, localQuantity: ${this.localQuantity}}`);
      
      console.log('🔄 [PersonnelCard syncLocalData] 同步本地数据:', {
        personnelName: this.personnel.personnelName || this.personnel.userName,
        localStartTime: this.localStartTime,
        localEndTime: this.localEndTime,
        localQuantity: this.localQuantity,
        personnelDispatchQuantity: this.personnel.dispatchQuantity,
        personnelDispatchInfo: this.personnel.dispatchInfo
      });
      
      dispatchLog.data('同步本地数据', {
        personnelName: this.personnel.personnelName || this.personnel.userName,
        localStartTime: this.localStartTime,
        localEndTime: this.localEndTime,
        localQuantity: this.localQuantity
      });
    },

    /**
     * 同步本地时间值（保持向后兼容）
     */
    syncLocalTimes() {
      this.syncLocalData();
    },

    /**
     * 检查人员是否可选择
     * @returns {boolean} 是否可选择
     */
    isPersonnelSelectable() {
      // 已派工的人员不可选
      if (this.personnel.dispatchId) return false
      
      // 必须有排班
      if (!this.personnel.hasSchedule) return false
      
      // 必须有可用工时
      if (!this.personnel.availableWorkHours || this.personnel.availableWorkHours === '00:00:00') return false
      
      return true
    },

    /**
     * 解析岗位信息字符串
     * @param {string} positionInfo - 格式: "2:项目经理;4:注塑机操作工"
     * @returns {Array} 解析后的岗位数组
     */
    parsePositionInfo(positionInfo) {
      if (!positionInfo) return []
      
      return positionInfo.split(';').map(item => {
        const [id, name] = item.split(':')
        return { id: parseInt(id), name: name || '未知岗位' }
      }).filter(item => item.name !== '未知岗位')
    },
    
    /**
     * 获取派工数量
     * @returns {number} 派工数量
     */
    getDispatchQuantity() {
      // 🔧 快捷设置支持：优先从dispatchQuantity字段获取
      if (this.personnel.dispatchQuantity !== undefined && this.personnel.dispatchQuantity !== null) {
        dispatchLog.card(`人员${this.personnel.personnelName}获取数量`, this.personnel.dispatchQuantity)
        return Number(this.personnel.dispatchQuantity)
      }
      
      // 从派工信息中获取
      if (this.personnel.dispatchInfo && this.personnel.dispatchInfo.quantity !== undefined) {
        return Number(this.personnel.dispatchInfo.quantity)
      }
      
      // 从父组件的映射中获取
      const dispatchInfo = this.$parent.personnelDispatchMap && 
        this.$parent.personnelDispatchMap[this.personnel.personnelId];
      if (dispatchInfo && dispatchInfo.quantity !== undefined) {
        return Number(dispatchInfo.quantity)
      }
      
      return 0
    },
    
    // 处理选择变化
    handleSelectionChange(selected) {
      this.$emit('selection-change', this.personnel, selected);
    },



    // 获取派工开始时间
    getDispatchStartTime() {
      // 最高优先级：从人员的dispatchInfo中获取（与表格模式一致）
      if (this.personnel.dispatchInfo && this.personnel.dispatchInfo.startTime) {
        return this.personnel.dispatchInfo.startTime;
      }
      
      // 🔧 快捷设置支持：优先检查planStartTime字段（快捷设置会修改这个字段）
      if (this.personnel.planStartTime) {
        // planStartTime格式为 "2025-08-31 08:00:00"，提取时间部分
        const timeMatch = this.personnel.planStartTime.match(/(\d{2}:\d{2}:\d{2})/)
        if (timeMatch) {
          return timeMatch[1];
        }
      }
      
      // 次优先级：从父组件的派工信息映射中获取
      const dispatchInfo = this.$parent.personnelDispatchMap && 
        this.$parent.personnelDispatchMap[this.personnel.personnelId];
      
      if (dispatchInfo && dispatchInfo.startTime) {
        return dispatchInfo.startTime;
      }
      
      // 如果没有初始化派工信息，调用父组件的方法来初始化
      if (this.$parent.getDispatchInfo && !this.personnel.dispatchInfo) {
        const initInfo = this.$parent.getDispatchInfo(this.personnel);
        if (initInfo && initInfo.startTime) {
          return initInfo.startTime;
        }
      }
      
      // 降级方案：从其他可能的字段获取
      return this.personnel.startTime || '00:00:00';
    },

    // 获取派工结束时间
    getDispatchEndTime() {
      // 最高优先级：从人员的dispatchInfo中获取（与表格模式一致）
      if (this.personnel.dispatchInfo && this.personnel.dispatchInfo.endTime) {
        return this.personnel.dispatchInfo.endTime;
      }
      
      // 🔧 快捷设置支持：优先检查planEndTime字段（快捷设置会修改这个字段）
      if (this.personnel.planEndTime) {
        // planEndTime格式为 "2025-08-31 18:00:00"，提取时间部分
        const timeMatch = this.personnel.planEndTime.match(/(\d{2}:\d{2}:\d{2})/)
        if (timeMatch) {
          return timeMatch[1];
        }
      }
      
      // 次优先级：从父组件的派工信息映射中获取
      const dispatchInfo = this.$parent.personnelDispatchMap && 
        this.$parent.personnelDispatchMap[this.personnel.personnelId];
      
      if (dispatchInfo && dispatchInfo.endTime) {
        return dispatchInfo.endTime;
      }
      
      // 如果没有初始化派工信息，调用父组件的方法来初始化
      if (this.$parent.getDispatchInfo && !this.personnel.dispatchInfo) {
        const initInfo = this.$parent.getDispatchInfo(this.personnel);
        if (initInfo && initInfo.endTime) {
          return initInfo.endTime;
        }
      }
      
      // 降级方案：从其他可能的字段获取
      return this.personnel.endTime || '08:00:00';
    },

    // 处理设备变化 - 与表格模式保持一致
    handleEquipmentChange(equipmentId) {
      // 直接传递设备ID，与表格模式保持一致
      if (equipmentId) {
        // 验证设备ID是否有效
        const selectedEquipment = this.availableEquipment.find(eq => 
          (eq.machineryId || eq.id) === equipmentId
        );
        
        if (selectedEquipment) {
          // 传递设备ID而不是设备对象，与表格模式一致
          this.$emit('equipment-change', this.personnel, Number(equipmentId));
        } else {
          dispatchLog.warn(`PersonnelCard - 未找到设备信息`, equipmentId)
          this.$emit('equipment-change', this.personnel, null);
        }
      } else {
        // 清除选择
        this.$emit('equipment-change', this.personnel, null);
      }
    },

    // 处理标准工时变化
    handleStandardTimeChange(time) {
      this.$emit('standard-time-change', this.personnel, time);
    },

    // 处理数量变化
    handleQuantityChange(quantity) {
      dispatchLog.event('PersonnelCard handleQuantityChange被调用', {
        personnelName: this.personnel.personnelName || this.personnel.userName,
        oldQuantity: this.getDispatchQuantity(),
        newQuantity: quantity,
        localQuantity: this.localQuantity
      });
      
      // 更新人员的派工数量
      this.$set(this.personnel, 'dispatchQuantity', quantity);
      
      // 如果有dispatchInfo，也同步更新
      if (this.personnel.dispatchInfo) {
        this.$set(this.personnel.dispatchInfo, 'quantity', quantity);
      } else {
        this.$set(this.personnel, 'dispatchInfo', { quantity });
      }
      
      // 同步本地数量值
      this.localQuantity = quantity;
      
      // 触发父组件事件
      this.$emit('quantity-change', this.personnel, quantity);
    },

    // 处理开始时间变化
    handleStartTimeChange(time) {
      dispatchLog.time('PersonnelCard handleStartTimeChange被调用', {
        personnelName: this.personnel.personnelName || this.personnel.userName,
        oldTime: this.getDispatchStartTime(),
        newTime: time,
        localStartTime: this.localStartTime
      });
      
      // 更新人员的dispatch信息
      if (!this.personnel.dispatchInfo) {
        this.$set(this.personnel, 'dispatchInfo', {});
      }
      this.$set(this.personnel.dispatchInfo, 'startTime', time);
      
      // 同步本地时间值
      this.localStartTime = time;
      
      // 触发父组件事件
      this.$emit('start-time-change', this.personnel, time);
    },

    // 处理结束时间变化
    handleEndTimeChange(time) {
      dispatchLog.time('PersonnelCard handleEndTimeChange被调用', {
        personnelName: this.personnel.personnelName || this.personnel.userName,
        oldTime: this.getDispatchEndTime(),
        newTime: time,
        localEndTime: this.localEndTime
      });
      
      // 更新人员的dispatch信息
      if (!this.personnel.dispatchInfo) {
        this.$set(this.personnel, 'dispatchInfo', {});
      }
      this.$set(this.personnel.dispatchInfo, 'endTime', time);
      
      // 同步本地时间值
      this.localEndTime = time;
      
      // 触发父组件事件
      this.$emit('end-time-change', this.personnel, time);
    },

    // 处理派工
    handleDispatch() {
      this.$emit('dispatch', this.personnel);
    },

    // 处理查看详情
    handleViewDetails() {
      this.$emit('view-details', this.personnel);
    },

    // 处理编辑
    handleEdit() {
      this.$emit('edit', this.personnel);
    },

    // 格式化排班信息（与表格模式getScheduleTimeDisplay保持一致）
    formatShiftInfo(shift) {
      const personnel = this.personnel;
      
      // 使用与表格模式相同的逻辑
      if (this.$parent.getScheduleTimeDisplay) {
        return this.$parent.getScheduleTimeDisplay(personnel);
      }
      
      // 降级方案：自实现表格模式的逻辑
      // 提取时间部分，去掉班组名称
      const scheduleDisplay = personnel.scheduleDisplay || '';
      
      // 如果包含时间格式（HH:MM-HH:MM），提取时间部分
      const timeMatch = scheduleDisplay.match(/(\d{2}:\d{2}-\d{2}:\d{2})/);
      if (timeMatch) {
        return timeMatch[1];
      }
      
      // 如果没有标准时间格式，但有班次时间信息，尝试提取
      if (personnel.shiftStartTime && personnel.shiftEndTime) {
        return `${personnel.shiftStartTime}-${personnel.shiftEndTime}`;
      }
      
      // 检查是否有排班（与表格模式一致）
      if (personnel.hasSchedule) {
        return '排班中';
      }
      
      return '未排班';
    },

    // 格式化工时
    formatWorkTime(workTime) {
      if (!workTime) return '0小时';
      if (typeof workTime === 'string') {
        return workTime.includes('小时') ? workTime : `${workTime}小时`;
      }
      return `${workTime}小时`;
    },

    // 获取状态类型
    getStatusType(status) {
      const statusMap = {
        'online': 'success',
        'offline': 'danger',
        'busy': 'warning',
        'idle': 'info'
      };
      return statusMap[status] || 'info';
    },

    // 获取状态文本
    getStatusText(status) {
      const statusMap = {
        'online': '在线',
        'offline': '离线',
        'busy': '忙碌',
        'idle': '空闲'
      };
      return statusMap[status] || '未知';
    },

    // 获取考勤状态类型
    getAttendanceType(status) {
      const statusMap = {
        'present': 'success',
        'absent': 'danger',
        'late': 'warning',
        'early': 'info'
      };
      return statusMap[status] || 'info';
    },

    // 获取人员状态文本（与表格模式保持一致）
    getPersonnelStatusText(personnel) {
      // 使用与表格模式完全相同的逻辑：传递personnelStatus字段而非整个对象
      if (this.$parent.getPersonnelStatusText) {
        return this.$parent.getPersonnelStatusText(personnel.personnelStatus);
      }
      
      // 降级方案：自实现表格模式的逻辑
      const status = personnel.personnelStatus;
      
      const textMap = {
        'AVAILABLE': '可用',
        'BUSY': '忙碌',
        'LEAVE': '请假',
        'ABSENT': '缺勤'
      };
      return textMap[status] || '未知';
    },

    // 获取人员状态类型（与表格模式保持一致）
    getPersonnelStatusType(personnel) {
      // 使用与表格模式完全相同的逻辑：传递personnelStatus字段而非整个对象
      if (this.$parent.getPersonnelStatusType) {
        return this.$parent.getPersonnelStatusType(personnel.personnelStatus);
      }
      
      // 降级方案：自实现表格模式的逻辑
      const status = personnel.personnelStatus;
      
      const typeMap = {
        'AVAILABLE': 'success',
        'BUSY': 'warning', 
        'LEAVE': 'info',
        'ABSENT': 'danger'
      };
      return typeMap[status] || 'info';
    },

    // 格式化联系信息（修复字段映射错误，与表格模式保持一致）
    formatContactInfo() {
      const personnel = this.personnel;
      
      // 与表格模式完全一致：优先显示电话号码
      if (personnel.phoneNumber && personnel.phoneNumber !== '-') {
        return personnel.phoneNumber;
      }
      
      // 如果没有电话号码，显示"-"（与表格模式一致）
      return '-';
    },

    // 获取头像文字
    getAvatarText(name) {
      if (!name) return '员';
      // 取姓名的最后一个字符作为头像文字
      return name.slice(-1);
    },

    // 获取头像颜色
    getAvatarColor(name) {
      if (!name) return '#409EFF';
      
      const colors = [
        '#409EFF', '#67C23A', '#E6A23C', '#F56C6C',
        '#909399', '#1890ff', '#52c41a', '#faad14',
        '#f5222d', '#722ed1', '#eb2f96', '#13c2c2'
      ];
      
      // 根据姓名计算颜色索引
      let hash = 0;
      for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
      }
      
      return colors[Math.abs(hash) % colors.length];
    },

    // 格式化派工时长
    formatDispatchDuration() {
      const startTime = this.getDispatchStartTime();
      const endTime = this.getDispatchEndTime();
      
      if (!startTime || !endTime) return '0h';
      
      try {
        const start = new Date(`2000-01-01 ${startTime}`);
        const end = new Date(`2000-01-01 ${endTime}`);
        
        let duration = (end - start) / (1000 * 60 * 60); // 转换为小时
        
        // 处理跨天情况
        if (duration < 0) {
          duration += 24;
        }
        
        return `${duration.toFixed(1)}h`;
      } catch (error) {
        return '0h';
      }
    },

    // 获取工时利用率
    getUtilizationRate() {
      const availableHours = parseFloat(this.personnel.availableWorkHours) || 0;
      const dispatchDuration = parseFloat(this.formatDispatchDuration()) || 0;
      
      if (availableHours === 0) return '0%';
      
      const rate = (dispatchDuration / availableHours) * 100;
      return `${Math.min(rate, 100).toFixed(0)}%`;
    },

    // 获取工作状态
    getWorkStatus() {
      const quantity = this.getDispatchQuantity();
      const equipment = this.selectedEquipmentId;
      
      if (quantity > 0 && equipment) {
        return '已配置';
      } else if (equipment) {
        return '已选设备';
      } else if (quantity > 0) {
        return '已设数量';
      } else {
        return '待配置';
      }
    },
  }
};
</script>

<style lang="scss" scoped>
.personnel-card {
  border: 1px solid #e4e7ed;
  border-radius: 10px;
  background: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  margin-bottom: 12px;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: visible; // 改为visible以允许下拉面板显示，但需要配合其他约束
  max-width: 420px;
  width: 100%;
  
  // 确保时间选择器下拉面板不会超出视口
  .dispatch-section {
    position: relative;
    overflow: visible; // 允许下拉面板显示
  }

  &:hover {
    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.12);
    transform: translateY(-1px);
  }

  &.card-selected {
    border-color: #409EFF;
    box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.1);
  }

  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
    border-bottom: 1px solid #e9ecef;

    .header-left {
      display: flex;
      align-items: center;
      flex: 1;

      .card-checkbox {
        margin-right: 10px;
      }

      .personnel-avatar {
        margin-right: 10px;
        border: 2px solid #fff;
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        font-weight: 600;
        color: #fff;
      }

      .personnel-basic-info {
        flex: 1;
        
        .personnel-name {
          font-size: 15px;
          font-weight: 600;
          color: #2c3e50;
          margin-bottom: 2px;
        }
        
        .personnel-meta {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 11px;

          .personnel-phone {
            color: #6c757d;
          }

          .personnel-team {
            color: #495057;
            background: rgba(108, 117, 125, 0.1);
            padding: 1px 6px;
            border-radius: 8px;
          }
        }
        
        .personnel-positions {
          display: flex;
          flex-wrap: wrap;
          gap: 4px;
          margin-top: 4px;
          
          .position-tag {
            font-size: 10px;
            padding: 1px 6px;
            line-height: 1.2;
            border-radius: 8px;
          }
        }
      }
    }

    .header-right {
      .status-tag {
        border-radius: 12px;
        font-weight: 500;
      }
    }
  }

  .card-body {
    padding: 12px 16px;

    .info-section {
      margin-bottom: 12px;

      .info-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 8px;

        .info-cell {
          background: #f8f9fa;
          border-radius: 6px;
          padding: 8px;
          text-align: center;

          .info-label {
            font-size: 10px;
            color: #6c757d;
            margin-bottom: 4px;
            font-weight: 500;
          }

          .info-value {
            font-size: 12px;
            font-weight: 600;
            
            &.shift-info {
              color: #495057;
            }
            
            &.available-hours {
              color: #28a745;
            }
            
            &.assigned-hours {
              color: #ffc107;
            }
          }
        }
      }
    }

    .dispatch-section {
      background: linear-gradient(135deg, #f1f3f4 0%, #e8eaf6 100%);
      border-radius: 8px;
      padding: 12px;
      margin-bottom: 12px;
      border: 1px solid #e1e5e9;

      .dispatch-row {
        display: flex;
        gap: 8px; // 减少间距从12px到8px
        margin-bottom: 8px;

        &:last-child {
          margin-bottom: 0;
        }

        .dispatch-item {
          
          // 给数量输入框固定合适的空间
          &.quantity-item {
            flex: 0 0 85px;
          }
          
          // 给时间选择器合适的空间，不要占满所有剩余空间
          &.time-range-item {
            flex: 0 1 auto; // 改为根据内容自适应，而不是占满剩余空间
            min-width: 200px; // 设置最小宽度确保时间选择器有足够空间
          }

          .dispatch-label {
            font-size: 11px;
            color: #495057;
            font-weight: 500;
            margin-bottom: 6px;
            display: flex;
            align-items: center;

            i {
              margin-right: 4px;
              font-size: 12px;
            }
          }

          .equipment-select {
            width: 100%;
          }

          .quantity-input {
            width: 100%;
          }
        }
      }
      
      // 全宽度派工项目样式
      .dispatch-item-full {
        margin-bottom: 12px;

        .dispatch-label {
          font-size: 11px;
          color: #495057;
          font-weight: 500;
          margin-bottom: 6px;
          display: flex;
          align-items: center;

          i {
            margin-right: 4px;
            font-size: 12px;
          }
        }

        .equipment-row {
          display: flex;
          align-items: center;
          gap: 8px;

          .equipment-select {
            flex: 1;
          }

          .standard-time-inline {
            display: flex;
            align-items: center;
            background: rgba(0, 123, 255, 0.1);
            padding: 4px 8px;
            border-radius: 6px;
            white-space: nowrap;

            .time-display {
              font-size: 12px;
              font-weight: 600;
              color: #007bff;
              font-family: 'Monaco', 'Consolas', monospace;
            }

            .time-source-mini {
              font-size: 9px;
              color: #28a745;
              background: rgba(40, 167, 69, 0.15);
              padding: 1px 4px;
              border-radius: 3px;
              margin-left: 4px;
            }
          }

          .standard-time-compact {
            .time-display {
              font-size: 13px;
              font-weight: 600;
              color: #007bff;
              font-family: 'Monaco', 'Consolas', monospace;
              letter-spacing: 0.5px;
            }

            .time-source-mini {
              font-size: 9px;
              color: #28a745;
              background: rgba(40, 167, 69, 0.1);
              padding: 1px 4px;
              border-radius: 4px;
              margin-left: 4px;
            }
          }

          .time-range {
            display: flex;
            align-items: center;
            gap: 3px; // 减少内部间距
            position: relative; // 为时间选择器下拉面板提供定位参考

            .time-picker-compact {
              flex: 0 0 100px; // 增加宽度从95px到100px
              min-width: 100px; // 确保能完整显示HH:mm:ss格式
              max-width: 105px; // 防止过度拉伸
              
              // 约束下拉面板在卡片内部
              :deep(.el-time-panel) {
                position: absolute;
                z-index: 2000;
                left: 0;
                top: 100%;
                transform: none;
                max-width: 280px; // 限制面板最大宽度
                overflow-x: auto; // 允许水平滚动
              }
              
              // 确保输入框样式
              :deep(.el-input__inner) {
                font-size: 11px;
                padding: 0 8px;
                text-align: center;
              }
            }

            .time-separator {
              font-size: 12px;
              color: #6c757d;
              font-weight: 600;
              margin: 0 2px; // 减少分隔符两侧间距
              flex-shrink: 0; // 防止分隔符被压缩
            }
          }
        }
      }
    }

    .stats-mini {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 6px 0;
      border-top: 1px solid #e9ecef;

      .stat-mini {
        display: flex;
        align-items: center;
        gap: 4px;

        .stat-icon {
          font-size: 12px;
          
          &.available {
            color: #28a745;
          }
          
          &.utilization {
            color: #007bff;
          }
          
          &.status {
            color: #6c757d;
          }
        }

        .stat-text {
          font-size: 11px;
          color: #495057;
          font-weight: 500;
        }
      }

      .quick-actions {
        display: flex;
        gap: 4px;

        .el-button {
          padding: 4px;
          
          &.is-circle {
            width: 24px;
            height: 24px;
          }
        }
      }
    }
  }
}

// 紧凑模式样式覆盖
.personnel-card {
  .el-select {
    .el-input__inner {
      font-size: 11px;
      height: 28px;
      line-height: 28px;
    }
  }
  
  // 时间选择器样式优化
  .el-time-picker {
    .el-input__inner {
      font-size: 11px;
      height: 28px;
      line-height: 28px;
      padding: 0 8px;
      text-align: center; // 居中显示时间
    }
  }

  .el-input-number {
    .el-input__inner {
      font-size: 11px;
      height: 28px;
      line-height: 28px;
    }
  }

  .el-time-picker {
    .el-input__inner {
      font-size: 11px;
      height: 28px;
      line-height: 28px;
    }
  }
}

// 响应式设计
@media (max-width: 1200px) {
  .personnel-card {
    .card-body {
      .dispatch-section {
        .dispatch-row {
          flex-direction: column;
          gap: 6px; // 减少垂直间距

          .dispatch-item {
            .time-range {
              .time-picker-compact {
                flex: 0 0 100px; // 在小屏幕上也保持固定宽度，与主样式保持一致
                min-width: 100px; // 确保能完整显示HH:mm:ss格式
                max-width: 110px;
                
                // 小屏幕下的时间面板约束
                :deep(.el-time-panel) {
                  max-width: 260px; // 小屏幕下进一步限制宽度
                  left: auto;
                  right: 0; // 右对齐避免超出屏幕
                }
              }
            }
          }
        }
      }
    }
  }
}

@media (max-width: 768px) {
  .personnel-card {
    .card-body {
      padding: 10px 12px;

      .info-section {
        .info-grid {
          grid-template-columns: repeat(2, 1fr);
        }
      }

      .stats-mini {
        flex-wrap: wrap;
        gap: 8px;

        .stat-mini {
          flex: 1;
          min-width: calc(33.333% - 8px);
          justify-content: center;
        }

        .quick-actions {
          width: 100%;
          justify-content: center;
          margin-top: 8px;
        }
      }
    }
  }
}
</style>

<style lang="scss">
// 全局样式：约束时间选择器的下拉面板
.time-picker-popper-constrained {
  max-width: 300px !important;
  
  .el-time-panel {
    max-width: 280px !important;
    overflow: hidden;
    
    .el-time-panel__content {
      overflow-x: auto;
      max-width: 100%;
      
      &::-webkit-scrollbar {
        height: 4px;
      }
      
      &::-webkit-scrollbar-track {
        background: #f1f1f1;
        border-radius: 2px;
      }
      
      &::-webkit-scrollbar-thumb {
        background: #c1c1c1;
        border-radius: 2px;
        
        &:hover {
          background: #a1a1a1;
        }
      }
    }
  }
  
  // 针对小屏幕的响应式调整
  @media (max-width: 768px) {
    max-width: 260px !important;
    
    .el-time-panel {
      max-width: 240px !important;
    }
  }
  
  // 确保弹窗在视口范围内
  &[x-placement^="bottom"] {
    transform-origin: center top;
  }
  
  &[x-placement^="top"] {
    transform-origin: center bottom;
  }
}
</style>