<template>
  <el-table-column label="人员" min-width="120" align="left">
    <template slot-scope="scope">
      <div class="personnel-info-combined">
        <div class="personnel-main-info">
          <span class="personnel-name">{{ scope.row.personnelName }}</span>
          <el-tag v-if="scope.row.gender" size="mini" :type="scope.row.gender === '1' ? 'primary' : 'success'">
            {{ scope.row.gender === '1' ? '男' : '女' }}
          </el-tag>
        </div>
        <div class="personnel-team-info">
          <i class="el-icon-s-custom"></i>
          {{ scope.row.teamName || '未分配' }}
        </div>
        <div class="personnel-phone-info">
          <i class="el-icon-phone"></i>
          {{ scope.row.phoneNumber || '-' }}
        </div>
      </div>
    </template>
  </el-table-column>
</template>

<script>
export default {
  name: 'PersonnelInfoColumn',
  props: {
    // 如果需要接收特定的props，在这里定义
    // 例如：用于控制显示/隐藏某些信息
    showPhone: {
      type: Boolean,
      default: true
    },
    showGender: {
      type: Boolean,
      default: true
    },
    showTeam: {
      type: Boolean,
      default: true
    }
  }
}
</script>

<style lang="scss" scoped>
.personnel-info-combined {
  display: flex;
  flex-direction: column;
  gap: 4px;
  
  .personnel-main-info {
    display: flex;
    align-items: center;
    gap: 6px;
    
    .personnel-name {
      font-weight: 500;
      font-size: 14px;
      color: #303133;
    }
  }
  
  .personnel-team-info,
  .personnel-phone-info {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 12px;
    color: #909399;
    
    i {
      font-size: 12px;
    }
  }
}
</style>