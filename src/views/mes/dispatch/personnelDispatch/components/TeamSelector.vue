<template>
  <div class="team-selector" style="display: flex; align-items: center; justify-content: space-between; height: 28px; margin-bottom: 2px; font-size: 12px;">
    <!-- 左侧：班组选择 -->
    <div style="display: flex; align-items: center;">
      <span style="margin-right: 8px;">当前显示:</span>
      <el-select 
        v-model="selectedTeamValue" 
        placeholder="选择班组" 
        @change="handleTeamChange"
        style="width: 130px;"
        size="mini"
        clearable
        filterable
        :loading="loading"
        :disabled="disabled"
      >
        <el-option
          label="全部班组"
          :value="null"
        />
        <el-option
          v-for="team in availableTeams"
          :key="team.teamId"
          :label="team.teamName"
          :value="team.teamId"
        />
      </el-select>
      
      <span style="margin-left: 10px;">
        {{ displayCount }} 人
        <span v-if="totalCount !== displayCount">
          / 总计：{{ totalCount }} 人
        </span>
      </span>
    </div>
    
    <!-- 右侧：统计信息 -->
    <div style="display: flex; align-items: center; gap: 15px;">
      <span><strong>已选择:</strong> {{ selectedCount }} 人</span>
      <span>总可用工时: {{ totalAvailableHours }}</span>
      <span>总派工工时: {{ totalDispatchedHours }}</span>
      <span>工时利用率: {{ utilizationRate }}</span>
      <el-button 
        v-if="showRefresh"
        type="text" 
        size="mini" 
        @click="handleRefresh"
        :loading="refreshing"
        style="margin-left: 10px;"
      >
        <i class="el-icon-refresh"></i>
        刷新
      </el-button>
    </div>
  </div>
</template>

<script>
/**
 * Phase 2 Task 2: 组件架构重构 - 班组选择器组件
 * 
 * 功能说明:
 * - 班组下拉选择功能
 * - 人员数量统计显示
 * - 刷新和重置功能
 * - 支持模糊搜索
 * 
 * 作者: Claude Code Assistant
 * 创建时间: 2025-08-27
 * 版本: v2.0
 */
export default {
  name: 'TeamSelector',
  
  props: {
    // 选中的班组ID
    selectedTeam: {
      type: [Number, String],
      default: null
    },
    
    // 可用班组列表
    availableTeams: {
      type: Array,
      default: () => []
    },
    
    // 当前显示人员数量
    displayCount: {
      type: Number,
      default: 0
    },
    
    // 总人员数量
    totalCount: {
      type: Number,
      default: 0
    },
    
    // 已选择人员数量
    selectedCount: {
      type: Number,
      default: 0
    },
    
    // 总可用工时
    totalAvailableHours: {
      type: String,
      default: '0.00h'
    },
    
    // 总派工工时
    totalDispatchedHours: {
      type: String,
      default: '0.00h'
    },
    
    // 工时利用率
    utilizationRate: {
      type: String,
      default: '0%'
    },
    
    // 是否显示刷新按钮
    showRefresh: {
      type: Boolean,
      default: true
    },
    
    // 加载状态
    loading: {
      type: Boolean,
      default: false
    },
    
    // 禁用状态
    disabled: {
      type: Boolean,
      default: false
    }
  },
  
  data() {
    return {
      refreshing: false
    }
  },
  
  computed: {
    selectedTeamValue: {
      get() {
        return this.selectedTeam
      },
      set(value) {
        this.$emit('update:selectedTeam', value)
      }
    }
  },
  
  methods: {
    /**
     * 处理班组选择变化
     */
    handleTeamChange(teamId) {
      // 调试日志已移除
      this.$emit('change', teamId)
      this.$emit('team-change', teamId)
    },
    
    /**
     * 处理刷新操作
     */
    async handleRefresh() {
      this.refreshing = true
      
      try {
        // 调试日志已移除
        await this.$emit('refresh')
        
        this.$message.success('数据刷新成功')
      } catch (error) {
        console.error('TeamSelector - 刷新失败:', error)
        this.$message.error('数据刷新失败')
      } finally {
        // 延迟关闭loading，提供视觉反馈
        setTimeout(() => {
          this.refreshing = false
        }, 300)
      }
    },
    
    /**
     * 获取当前选中班组信息
     */
    getCurrentTeam() {
      if (!this.selectedTeam) return null
      
      return this.availableTeams.find(team => team.teamId === this.selectedTeam) || null
    }
  }
}
</script>

<style lang="scss" scoped>
.team-selector {
  display: flex;
  align-items: center;
  gap: 15px;
  margin-bottom: 15px;
  
  .team-stats {
    color: #666;
    font-size: 12px;
    
    .total-count {
      color: #999;
    }
    
    .el-button {
      margin-left: 8px;
      color: #409eff;
      
      &:hover {
        color: #66b1ff;
      }
    }
  }
}

// 响应式设计
@media (max-width: 768px) {
  .team-selector {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
    
    .el-select {
      width: 100% !important;
    }
  }
}
</style>