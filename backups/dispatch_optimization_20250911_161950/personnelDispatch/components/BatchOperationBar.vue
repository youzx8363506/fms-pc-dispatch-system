<template>
  <div class="batch-operation-bar" v-if="selectedCount > 0">
    <el-button-group>
      <el-button size="mini" @click="handleSelectAll">全选</el-button>
      <el-button size="mini" @click="handleInvertSelection">反选</el-button>
      <el-button size="mini" @click="handleClearSelection">清空</el-button>
    </el-button-group>
    
    <el-dropdown @command="handleSelectByCondition" style="margin-left: 10px">
      <el-button size="mini">
        条件选择<i class="el-icon-arrow-down el-icon--right"></i>
      </el-button>
      <el-dropdown-menu slot="dropdown">
        <el-dropdown-item command="available">可用工时≥8h</el-dropdown-item>
        <el-dropdown-item command="skilled">技能等级≥3</el-dropdown-item>
        <el-dropdown-item command="same-team">同班组人员</el-dropdown-item>
        <el-dropdown-item command="morning-shift">早班人员</el-dropdown-item>
      </el-dropdown-menu>
    </el-dropdown>
    
    <span style="margin-left: 15px; color: #409EFF">
      已选择 {{ selectedCount }} 人
    </span>
  </div>
</template>

<script>
export default {
  name: 'BatchOperationBar',
  props: {
    // 已选择人员数
    selectedCount: {
      type: Number,
      default: 0
    }
  },
  methods: {
    /**
     * 全选操作
     */
    handleSelectAll() {
      this.$emit('select-all')
    },
    
    /**
     * 反选操作
     */
    handleInvertSelection() {
      this.$emit('invert-selection')
    },
    
    /**
     * 清空选择
     */
    handleClearSelection() {
      this.$emit('clear-selection')
    },
    
    /**
     * 条件选择
     */
    handleSelectByCondition(condition) {
      this.$emit('select-by-condition', condition)
    }
  }
}
</script>

<style lang="scss" scoped>
.batch-operation-bar {
  display: flex;
  align-items: center;
  padding: 8px 12px;
  background: #f5f7fa;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  
  .el-button-group {
    .el-button {
      padding: 5px 12px;
      
      &:hover {
        background: #409EFF;
        border-color: #409EFF;
        color: #fff;
      }
    }
  }
  
  .el-dropdown {
    .el-button {
      padding: 5px 12px;
      
      .el-icon--right {
        margin-left: 4px;
      }
    }
  }
}

// 响应式适配
@media (max-width: 768px) {
  .batch-operation-bar {
    flex-wrap: wrap;
    gap: 8px;
    
    .el-button-group {
      flex-shrink: 0;
    }
  }
}
</style>