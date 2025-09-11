<template>
  <div class="personnel-stats">
    <span class="stats-item">
      总计: <strong>{{ personnelCount }}</strong> 人
    </span>
    <span class="stats-item" v-if="selectedCount > 0">
      已选: <strong>{{ selectedCount }}</strong> 人
    </span>
  </div>
</template>

<script>
export default {
  name: 'PersonnelStats',
  props: {
    // 人员总数
    personnelCount: {
      type: Number,
      default: 0
    },
    // 已选择人员数
    selectedCount: {
      type: Number,
      default: 0
    }
  }
}
</script>

<style lang="scss" scoped>
.personnel-stats {
  display: flex;
  gap: 16px;
  
  .stats-item {
    font-size: 13px;
    color: #606266;
    
    strong {
      color: #409EFF;
      font-weight: 600;
    }
  }
}

// 响应式适配
@media (max-width: 768px) {
  .personnel-stats {
    justify-content: center;
    gap: 12px;
    
    .stats-item {
      font-size: 12px;
    }
  }
}
</style>