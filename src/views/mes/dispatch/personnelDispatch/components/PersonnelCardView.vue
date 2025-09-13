<template>
  <div class="personnel-card-view" :style="{ height: height + 'px' }">
    <div class="card-container" ref="cardContainer">
      <PersonnelCard
        v-for="personnel in personnelList"
        :key="`card-${personnel.personnelId}-upd${quickSettingsUpdateKey}`"
        :personnel="personnel"
        :is-selected="isPersonnelSelected(personnel)"
        :available-equipment="getWorkstationEquipmentList(personnel)"
        :personnel-equipment-map="personnelEquipmentMap"
        :personnel-standard-time-map="personnelStandardTimeMap"
        :task-info="taskInfo"
        :show-actions="true"
        :editable="true"
        @selection-change="handleCardSelectionChange"
        @equipment-change="handleCardEquipmentChange"
        @standard-time-change="handleStandardTimeChange"
        @quantity-change="handleQuantityChange"
        @start-time-change="handleStartTimeChange" 
        @end-time-change="handleEndTimeChange"
        @dispatch="handleCardDispatch"
        @view-details="handleViewDetails"
        @edit="handleCardEdit"
      />
    </div>
  </div>
</template>

<script>
import PersonnelCard from './PersonnelCard'
import { useRowStatistics } from '@/composables/dispatch/useRowStatistics'

export default {
  name: 'PersonnelCardView',
  components: {
    PersonnelCard
  },
  props: {
    // 人员列表数据
    personnelList: {
      type: Array,
      default: () => []
    },
    // 视图高度
    height: {
      type: Number,
      default: 500
    },
    // 快速设置更新键 (用于强制刷新)
    quickSettingsUpdateKey: {
      type: [String, Number],
      default: 0
    },
    // 可用设备列表
    availableEquipmentList: {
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
    }
  },
  
  // 🔧 添加data函数来初始化rowStatistics，修复卡片模式已派工时显示问题
  data() {
    const rowStatistics = useRowStatistics()
    
    return {
      rowStatistics: rowStatistics
    }
  },
  
  methods: {
    /**
     * 判断人员是否被选中
     */
    isPersonnelSelected(personnel) {
      return this.$parent.isPersonnelSelected(personnel)
    },
    
    /**
     * 获取工作站设备列表
     */
    getWorkstationEquipmentList(personnel) {
      return this.$parent.getWorkstationEquipmentList(personnel)
    },
    
    /**
     * 卡片选择变化处理
     */
    handleCardSelectionChange(personnel, selected) {
      this.$emit('selection-change', personnel, selected)
    },

    /**
     * 同步选择状态 - 供外部调用（批量操作后同步卡片勾选状态）
     */
    syncSelection(selectedPersonnel) {
      if (!selectedPersonnel || !Array.isArray(selectedPersonnel)) {
        return
      }
      
      // 卡片视图的选择状态同步需要通知各个PersonnelCard组件
      // 这里通过$nextTick确保DOM已更新
      this.$nextTick(() => {
        // 重新渲染会自动根据isPersonnelSelected方法判断选择状态
        this.$forceUpdate()
        
        console.log('🎯 [PersonnelCardView] 已同步选择状态到卡片视图:', {
          selectedCount: selectedPersonnel.length
        })
      })
    },
    
    /**
     * 设备变化处理
     */
    handleCardEquipmentChange(personnel, equipmentId) {
      this.$emit('equipment-change', personnel, equipmentId)
    },
    
    /**
     * 标准工时变化处理
     */
    handleStandardTimeChange(personnel, standardTime) {
      this.$emit('standard-time-change', personnel, standardTime)
    },
    
    /**
     * 数量变化处理
     */
    handleQuantityChange(personnel, quantity) {
      this.$emit('quantity-change', personnel, quantity)
    },
    
    /**
     * 开始时间变化处理
     */
    handleStartTimeChange(personnel, startTime) {
      this.$emit('start-time-change', personnel, startTime)
    },
    
    /**
     * 结束时间变化处理
     */
    handleEndTimeChange(personnel, endTime) {
      this.$emit('end-time-change', personnel, endTime)
    },
    
    /**
     * 派工处理
     */
    handleCardDispatch(personnel) {
      this.$emit('dispatch', personnel)
    },
    
    /**
     * 查看详情处理
     */
    handleViewDetails(personnel) {
      this.$emit('view-details', personnel)
    },
    
    /**
     * 编辑处理
     */
    handleCardEdit(personnel) {
      this.$emit('edit', personnel)
    }
  }
}
</script>

<style lang="scss" scoped>
.personnel-card-view {
  overflow-y: auto;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  background: #fafafa;
  
  .card-container {
    padding: 16px;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(320px, 420px));
    gap: 16px;
    justify-content: start;
    
    // 响应式设计
    @media (max-width: 900px) {
      grid-template-columns: 1fr;
      padding: 12px;
    }
    
    @media (min-width: 1400px) {
      grid-template-columns: repeat(3, 1fr);
    }
  }
}
</style>