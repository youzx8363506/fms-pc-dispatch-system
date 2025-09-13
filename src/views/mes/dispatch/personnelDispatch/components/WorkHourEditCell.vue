<template>
  <div class="work-hour-edit-cell"
       :style="{
         display: 'flex',
         flexDirection: 'column',
         gap: '4px',
         padding: '6px 4px',
         minHeight: '72px',
         width: '100%',
         boxSizing: 'border-box'
       }">
    
    <!-- 测试图标显示 -->
    <!-- <div style="text-align: center; margin-bottom: 5px;">
      <i class="el-icon-loading" style="color: #E6A23C;"></i>
      <i class="el-icon-warning" style="color: #F56C6C; margin-left: 10px;"></i>
      <i class="el-icon-circle-check" style="color: #67C23A; margin-left: 10px;"></i>
    </div> -->
    
    <!-- 第一行：开始时间标签和组件 -->
    <div class="time-row" :style="{display: 'flex', alignItems: 'center', position: 'relative'}">
      <span class="field-label" 
            :style="{fontSize: '11px', color: '#606266', whiteSpace: 'nowrap', 
                     flexShrink: 0, width: '30px', textAlign: 'left'}">开始:</span>
      <div :style="{flex: 1}">
        <el-time-picker
          v-model="currentStartTime"
          @focus="handleTimeFocus('startTime')"
          @blur="handleTimeBlur('startTime')"
          :picker-options="timePickerOptions"
          placeholder="开始时间"
          format="HH:mm:ss"
          value-format="HH:mm:ss"
          size="mini"
          style="width: 100%; box-sizing: border-box;"
          :clearable="false"
          :class="{ 'has-conflict': hasConflict || personnel.hasConflict }"
        />
      </div>
      <!-- 冲突状态指示器 -->
      <span class="conflict-indicator" :style="{marginLeft: '4px', minWidth: '20px', display: 'inline-block'}">
        <!-- 检测中 -->
        <i v-if="checkingConflict || personnel.checkingConflict" 
           class="el-icon-loading" 
           style="color: #E6A23C; font-size: 16px;"></i>
        
        <!-- 有冲突 - 使用Element UI的错误图标 -->
        <el-tooltip v-else-if="hasConflict || personnel.hasConflict" 
                    :content="conflictTip || personnel.conflictTip || '时间冲突'" 
                    placement="top">
          <i class="el-icon-error" 
             style="color: #F56C6C; font-size: 18px; cursor: help;"></i>
        </el-tooltip>
        
        <!-- 无冲突 - 使用Element UI的成功图标 -->
        <i v-else-if="(personnel.planStartTime || personnel.planEndTime) && !checkingConflict && !hasConflict && !personnel.hasConflict" 
           class="el-icon-success"
           style="color: #67C23A; font-size: 16px;"></i>
      </span>
    </div>

    <!-- 第二行：结束时间标签、组件和派工结果 -->
    <div class="time-row" :style="{display: 'flex', alignItems: 'center'}">
      <span class="field-label" 
            :style="{fontSize: '11px', color: '#606266', whiteSpace: 'nowrap', 
                     flexShrink: 0, width: '30px', textAlign: 'left'}">结束:</span>
      <div :style="{flex: 1}">
        <el-time-picker
          v-model="currentEndTime"
          @focus="handleTimeFocus('endTime')"
          @blur="handleTimeBlur('endTime')"
          :picker-options="timePickerOptions"
          placeholder="结束时间"
          format="HH:mm:ss"
          value-format="HH:mm:ss"
          size="mini"
          style="width: 100%; box-sizing: border-box;"
          :clearable="false"
          :class="{ 'has-conflict': hasConflict || personnel.hasConflict }"
        />
      </div>
      
      <!-- 派工结果状态指示器 -->
      <div class="dispatch-result-indicator" :style="{marginLeft: '6px', display: 'flex', alignItems: 'center'}">
        <el-tooltip 
          v-if="getDispatchResult().status === 'failed'"
          :content="getDispatchResult().message"
          placement="top"
          :open-delay="300"
        >
          <i class="el-icon-error" :style="{color: '#F56C6C', fontSize: '14px', cursor: 'help'}"></i>
        </el-tooltip>
        
        <i 
          v-else-if="getDispatchResult().status === 'success'"
          class="el-icon-success"
          :style="{color: '#67C23A', fontSize: '14px'}"
        ></i>
        
        <i 
          v-else-if="getDispatchResult().status === 'processing'"
          class="el-icon-loading"
          :style="{color: '#409EFF', fontSize: '14px', animation: 'rotate 1s linear infinite'}"
        ></i>
        
        <i 
          v-else-if="showConflictIndicator"
          class="el-icon-minus"
          :style="{color: '#C0C4CC', fontSize: '14px'}"
        ></i>
      </div>
    </div>

    <!-- 排产数量输入 -->
    <div v-if="showQuantity" class="quantity-row" :style="{display: 'flex', alignItems: 'center'}">
      <span class="field-label" 
            :style="{fontSize: '11px', color: '#606266', whiteSpace: 'nowrap', 
                     flexShrink: 0, width: '30px', textAlign: 'left'}">数量:</span>
      <div :style="{flex: 1}">
        <div class="quantity-input-cell">
          <el-input-number
            v-model="quantityValue"
            :min="0"
            :max="maxQuantity"
            :precision="0"
            :step="1"
            @change="handleQuantityChange"
            size="mini"
            style="width: 100%; box-sizing: border-box;"
            controls-position="right"
          />
        </div>
      </div>
    </div>

    <!-- 状态指示器 - 隐藏以保持与设备派工数量列对齐 -->
    <!-- <div class="status-indicators">
      <el-tooltip
        v-if="hasTimeConflict"
        content="检测到时间冲突"
        placement="top"
        effect="dark"
      >
        <i class="el-icon-warning conflict-icon"></i>
      </el-tooltip>
      
      <el-tooltip
        v-if="calculating"
        content="正在计算工时..."
        placement="top"
        effect="dark"
      >
        <i class="el-icon-loading calculating-icon"></i>
      </el-tooltip>
      
      <el-tooltip
        v-if="isValid && !calculating"
        content="设置完成"
        placement="top"
        effect="dark"
      >
        <i class="el-icon-circle-check success-icon"></i>
      </el-tooltip>
    </div> -->
  </div>
</template>

<script>
/**
 * Phase 2 Task 2: 组件架构重构 - 工时编辑单元格组件
 * 
 * 功能说明:
 * - 工作时间编辑（开始时间、结束时间）
 * - 工作数量编辑
 * - 实时验证和冲突检测
 * - 状态可视化指示
 * 
 * 作者: Claude Code Assistant
 * 创建时间: 2025-08-27
 * 版本: v2.0
 */
export default {
  name: 'WorkHourEditCell',
  
  props: {
    // 人员信息对象
    personnel: {
      type: Object,
      required: true
    },
    
    // 派工信息对象
    dispatchInfo: {
      type: Object,
      default: () => ({})
    },
    
    // 最大数量限制
    maxQuantity: {
      type: Number,
      default: 9999
    },
    
    // 计算状态
    calculating: {
      type: Boolean,
      default: false
    },
    
    // 时间冲突状态
    hasTimeConflict: {
      type: Boolean,
      default: false
    },
    
    // 是否显示数量输入框
    showQuantity: {
      type: Boolean,
      default: true
    },
    
    // 是否正在检测冲突
    checkingConflict: {
      type: Boolean,
      default: false
    },
    
    // 是否有冲突
    hasConflict: {
      type: Boolean,
      default: false
    },
    
    // 冲突提示信息
    conflictTip: {
      type: String,
      default: ''
    },
    
    // 是否显示冲突指示器
    showConflictIndicator: {
      type: Boolean,
      default: true
    },
    
    // 派工结果状态（来自父组件的 dispatchResultMap）
    dispatchResult: {
      type: Object,
      default: () => ({ status: 'none', message: '' })
    }
  },
  
  data() {
    return {
      // 时间选择器配置 - 🔧 修复：支持24小时全时段选择，包括夜班时间
      timePickerOptions: {
        selectableRange: '00:00:00 - 23:59:59'
      },
      // 本地时间数据（用于避免computed循环依赖）
      localStartTime: '',
      localEndTime: '',
      localQuantity: 0,
      // 标记是否正在处理用户输入（避免外部更新覆盖用户输入）
      isUserInputting: false
    }
  },
  
  watch: {
    // 监听派工信息变化，同步到本地状态
    dispatchInfo: {
      handler(newVal, oldVal) {
        // 只有在非用户输入状态下才同步外部数据到本地
        if (!this.isUserInputting && newVal) {
          // 始终同步数据，不检查是否变化（因为Vue可能检测不到深层变化）
          // console.log('[WorkHourEditCell] 同步外部数据到本地:', {
          //   personnelName: this.personnel?.personnelName,
          //   startTime: newVal.startTime,
          //   endTime: newVal.endTime,
          //   quantity: newVal.quantity,
          //   _updateKey: newVal._updateKey
          // })
          
          this.localStartTime = newVal.startTime || ''
          this.localEndTime = newVal.endTime || ''
          this.localQuantity = newVal.quantity || 0
        }
      },
      deep: true,
      immediate: true
    },
    
    // 监听更新key以强制刷新
    'dispatchInfo._updateKey': {
      handler(newVal) {
        if (newVal && !this.isUserInputting) {
          // 强制更新本地值
          this.$nextTick(() => {
            this.localStartTime = this.dispatchInfo.startTime || ''
            this.localEndTime = this.dispatchInfo.endTime || ''
            this.localQuantity = this.dispatchInfo.quantity || 0
            // console.log(`[WorkHourEditCell] 强制刷新 - 人员: ${this.personnel?.personnelName}, 开始: ${this.localStartTime}, 结束: ${this.localEndTime}`)
          })
        }
      }
    },
    
    // 单独监听personnel对象的planStartTime和planEndTime
    'personnel.planStartTime': {
      handler(newVal) {
        if (!this.isUserInputting && newVal) {
          const time = newVal.split(' ')[1] || newVal
          if (time && time !== this.localStartTime) {
            this.localStartTime = time
          }
        }
      }
    },
    
    'personnel.planEndTime': {
      handler(newVal) {
        if (!this.isUserInputting && newVal) {
          const time = newVal.split(' ')[1] || newVal
          if (time && time !== this.localEndTime) {
            this.localEndTime = time
          }
        }
      }
    }
  },
  
  computed: {
    /**
     * 当前开始时间 - 使用本地状态避免循环依赖
     */
    currentStartTime: {
      get() {
        // 调试日志已移除
        return this.localStartTime
      },
      set(value) {
        // 调试日志已移除
        this.isUserInputting = true
        this.localStartTime = value
        this.handleStartTimeChange(value)
        
        // 短暂延迟后重置用户输入状态
        setTimeout(() => {
          this.isUserInputting = false
        }, 100)
      }
    },
    
    /**
     * 当前结束时间 - 使用本地状态避免循环依赖
     */
    currentEndTime: {
      get() {
        // 调试日志已移除
        return this.localEndTime
      },
      set(value) {
        // 调试日志已移除
        this.isUserInputting = true
        this.localEndTime = value
        this.handleEndTimeChange(value)
        
        // 短暂延迟后重置用户输入状态
        setTimeout(() => {
          this.isUserInputting = false
        }, 100)
      }
    },
    
    /**
     * 工作数量双向绑定 - 使用本地状态
     */
    quantityValue: {
      get() {
        return this.localQuantity
      },
      set(value) {
        this.isUserInputting = true
        this.localQuantity = value
        this.updateDispatchInfo('quantity', value)
        
        setTimeout(() => {
          this.isUserInputting = false
        }, 100)
      }
    },
    
    /**
     * 验证数据是否完整
     */
    isValid() {
      return !!(this.currentStartTime && 
                this.currentEndTime && 
                this.quantityValue > 0)
    }
  },
  
  methods: {
    /**
     * 更新派工信息
     */
    updateDispatchInfo(field, value) {
      // 调试日志已移除
      
      const updatedInfo = {
        ...this.dispatchInfo,
        [field]: value
      }
      
      // 调试日志已移除
      
      // 立即发射事件
      this.$emit('update:dispatch-info', updatedInfo)
      this.$emit('field-change', { field, value, personnel: this.personnel })
    },
    
    /**
     * 处理开始时间变化
     */
    handleStartTimeChange(value) {
      // 调试：输出时间变化前的状态
      // console.log('🔍 [WorkHourEditCell.handleStartTimeChange] 开始:', {
      //   personnelName: this.personnel?.personnelName,
      //   value: value,
      //   currentPlanStartTime: this.personnel?.planStartTime,
      //   currentDispatchInfo: this.dispatchInfo
      // })
      
      // 确保有一个基础对象，避免展开undefined报错
      const baseInfo = this.dispatchInfo || {}
      
      // 直接更新派工信息
      const updatedInfo = {
        ...baseInfo,
        startTime: value
      }
      
      // console.log('📤 [WorkHourEditCell] 发射 update:dispatch-info 事件:', updatedInfo)
      this.$emit('update:dispatch-info', updatedInfo)
      
      // 发射时间变化事件给父组件，让父组件处理数据更新
      // 使用本地时间而不是UTC时间
      const now = new Date()
      const year = now.getFullYear()
      const month = String(now.getMonth() + 1).padStart(2, '0')
      const day = String(now.getDate()).padStart(2, '0')
      const currentDate = `${year}-${month}-${day}`
      
      this.$emit('time-change', {
        type: 'start',
        field: 'startTime',
        value,
        personnel: this.personnel,
        // 传递完整的时间信息供父组件使用
        fullDateTime: `${currentDate} ${value}`
      })
    },

    /**
     * 处理结束时间变化
     */
    handleEndTimeChange(value) {
      // console.log(`[WorkHourEditCell] 结束时间变化: ${this.personnel?.personnelName || this.personnel?.realName} -> ${value}`)
      
      // 确保有一个基础对象，避免展开undefined报错
      const baseInfo = this.dispatchInfo || {}
      
      // 直接更新派工信息
      const updatedInfo = {
        ...baseInfo,
        endTime: value
      }
      this.$emit('update:dispatch-info', updatedInfo)
      
      // 🔧 修复：不要直接修改props中的personnel对象
      // 移除这些会导致表格重新渲染的代码
      // if (this.personnel) {
      //   const today = new Date().toISOString().split('T')[0]
      //   const fullDateTime = `${today} ${value}`
      //   this.$set(this.personnel, 'planEndTime', fullDateTime)
      // }
      
      // 发射时间变化事件给父组件，让父组件处理数据更新
      // 使用本地时间而不是UTC时间
      const now = new Date()
      const year = now.getFullYear()
      const month = String(now.getMonth() + 1).padStart(2, '0')
      const day = String(now.getDate()).padStart(2, '0')
      const currentDate = `${year}-${month}-${day}`
      
      this.$emit('time-change', {
        type: 'end',
        field: 'endTime',
        value,
        personnel: this.personnel,
        // 传递完整的时间信息供父组件使用
        fullDateTime: `${currentDate} ${value}`
      })
    },
    
    /**
     * 处理数量变化
     */
    handleQuantityChange(value) {
      // 调试日志已移除
      this.quantityValue = value
      this.$emit('quantity-change', {
        value,
        personnel: this.personnel
      })
    },
    
    /**
     * 重置编辑状态
     */
    reset() {
      this.updateDispatchInfo('startTime', '')
      this.updateDispatchInfo('endTime', '')
      this.updateDispatchInfo('quantity', 0)
    },
    
    /**
     * 获取工时计算结果
     */
    getWorkHours() {
      if (!this.currentStartTime || !this.currentEndTime) {
        return 0
      }
      
      // 触发工时计算事件
      this.$emit('calculate-hours', {
        startTime: this.currentStartTime,
        endTime: this.currentEndTime,
        personnel: this.personnel
      })
    },
    
    /**
     * 🔧 新增：处理时间选择器获得焦点
     */
    handleTimeFocus(field) {
      this.$emit('time-focus', {
        field,
        personnel: this.personnel
      })
    },
    
    /**
     * 🔧 新增：处理时间选择器失去焦点
     */
    handleTimeBlur(field) {
      this.$emit('time-blur', {
        field,
        personnel: this.personnel
      })
    },
    
    /**
     * 🔧 新增：获取派工结果状态
     * @returns {Object} 包含status和message的对象
     */
    getDispatchResult() {
      // 🔧 优先使用从父组件传入的派工结果状态（来自dispatchResultMap）
      if (this.dispatchResult && this.dispatchResult.status && this.dispatchResult.status !== 'none') {
        console.log(`🎯 [WorkHourEditCell] 使用父组件派工结果:`, {
          personnelName: this.personnel?.personnelName || this.personnel?.realName,
          dispatchResult: this.dispatchResult
        })
        return this.dispatchResult
      }
      
      const personnel = this.personnel
      if (!personnel) {
        return { status: 'none', message: '' }
      }
      
      // 检查是否有派工错误信息
      if (personnel.dispatchError || personnel.errorMessage) {
        return {
          status: 'failed',
          message: personnel.dispatchError || personnel.errorMessage || '派工失败'
        }
      }
      
      // 检查是否正在处理派工
      if (personnel.dispatching || personnel.isDispatching) {
        return {
          status: 'processing',
          message: '正在派工...'
        }
      }
      
      // 检查是否已成功派工
      if (personnel.dispatched || personnel.isDispatched || 
          (personnel.planStartTime && personnel.planEndTime && personnel.dispatchQuantity > 0)) {
        return {
          status: 'success',
          message: '派工成功'
        }
      }
      
      // 检查是否有时间冲突
      if (this.hasConflict || personnel.hasConflict) {
        return {
          status: 'failed',
          message: this.conflictTip || personnel.conflictTip || '时间冲突'
        }
      }
      
      // 默认状态
      return { status: 'none', message: '' }
    }
  }
}
</script>

<style lang="scss" scoped>
.work-hour-edit-cell {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 8px 4px;
  
  .time-input-group,
  .quantity-input-group {
    display: flex;
    align-items: center;
    gap: 6px;
    
    .time-label,
    .quantity-label {
      font-size: 12px;
      color: #606266;
      font-weight: 500;
      width: 36px;
      text-align: right;
      white-space: nowrap;
    }
    
    // 冲突状态样式 - 更细微的提示
    .has-conflict {
      :deep(.el-input__inner) {
        border-color: #F56C6C !important;
        box-shadow: 0 0 0 1px rgba(245, 108, 108, 0.2);
        
        &:focus {
          border-color: #F56C6C !important;
          box-shadow: 0 0 0 2px rgba(245, 108, 108, 0.2);
        }
      }
    }
    
    // 时间选择器样式优化
    :deep(.el-time-picker) {
      .el-input__inner {
        font-size: 12px;
        font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
        text-align: center;
        border-radius: 4px;
        border: 1px solid #DCDFE6;
        background-color: #FFFFFF;
        
        &:focus {
          border-color: #409EFF;
          box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.1);
        }
        
        &:hover {
          border-color: #C0C4CC;
        }
      }
      
      .el-input__suffix {
        .el-input__suffix-inner {
          .el-input__icon {
            font-size: 12px;
            color: #C0C4CC;
          }
        }
      }
    }
  }
  
  // 数量输入框专用样式 - 与PersonnelTableView保持一致
  .quantity-input-cell {
    width: 100%;
    
    .el-input-number {
      width: 70px !important;
      
      .el-input {
        width: 100% !important;
        
        .el-input__inner {
          width: 100% !important;
          padding-left: 8px !important;
          padding-right: 28px !important;
          text-align: center !important;
          box-sizing: border-box !important;
          font-size: 12px !important;
          height: 28px !important;
          line-height: 28px !important;
        }
      }
      
      // 右侧控制按钮精确定位
      .el-input-number__increase,
      .el-input-number__decrease {
        width: 16px !important;
        right: 1px !important;
        
        i {
          font-size: 10px !important;
        }
      }
      
      .el-input-number__decrease {
        bottom: 1px !important;
      }
    }
  }
  
  .status-indicators {
    display: flex;
    justify-content: center;
    gap: 4px;
    min-height: 18px;
    
    .conflict-icon {
      color: #f56c6c;
      font-size: 12px;
    }
    
    .calculating-icon {
      color: #e6a23c;
      font-size: 12px;
      animation: rotating 1s linear infinite;
    }
    
    .success-icon {
      color: #67c23a;
      font-size: 12px;
    }
  }
}

// 旋转动画
@keyframes rotating {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

@keyframes rotate {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

// 冲突指示器样式 - 更加低调
.conflict-indicator {
  transition: opacity 0.3s ease;
  
  i {
    vertical-align: middle;
  }
}

// 响应式设计
@media (max-width: 768px) {
  .work-hour-edit-cell {
    gap: 6px;
    
    .time-input-group,
    .quantity-input-group {
      flex-direction: column;
      align-items: stretch;
      gap: 2px;
      
      .time-label,
      .quantity-label {
        font-size: 10px;
        text-align: center;
        width: auto;
      }
    }
  }
}
</style>