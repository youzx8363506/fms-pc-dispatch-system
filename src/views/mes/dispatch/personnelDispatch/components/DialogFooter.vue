<template>
  <div v-if="visible" slot="footer" class="dialog-footer">
    <div class="footer-summary">
      {{ summaryText }}
    </div>
    <div class="footer-buttons">
      <el-button @click="handleCancel">取消</el-button>
      <el-button 
        type="primary" 
        @click="handleConfirm"
        :disabled="!canSubmit"
        :loading="isSubmitting"
      >
        确认派工
      </el-button>
    </div>
  </div>
</template>

<script>
/**
 * 派工对话框底部操作组件
 * @author FMS Team
 * @since 2025-09-11
 * @description 提供对话框底部的操作按钮和摘要信息，支持响应式布局
 */
export default {
  name: 'DialogFooter',
  
  props: {
    /** 是否显示底部区域 */
    visible: {
      type: Boolean,
      default: true
    },
    
    /** 底部摘要文本，显示操作相关信息 */
    summaryText: {
      type: String,
      default: '',
      validator: value => typeof value === 'string'
    },
    
    /** 是否可以提交，控制确认按钮的启用状态 */
    canSubmit: {
      type: Boolean,
      default: false
    },
    
    /** 是否正在提交中，控制确认按钮的loading状态 */
    isSubmitting: {
      type: Boolean,
      default: false
    }
  },
  
  emits: ['cancel', 'confirm'],
  
  methods: {
    /**
     * 处理取消操作
     * @emits cancel 用户点击取消按钮时触发
     */
    handleCancel() {
      this.$emit('cancel')
    },
    
    /**
     * 处理确认操作
     * @emits confirm 用户点击确认按钮时触发，仅在canSubmit为true且不在提交中时可用
     */
    handleConfirm() {
      if (!this.canSubmit || this.isSubmitting) {
        return
      }
      this.$emit('confirm')
    }
  }
}
</script>

<style lang="scss" scoped>
.dialog-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 20px;
  border-top: 1px solid #e8e8e8;
  background-color: #fafafa;
  
  .footer-summary {
    font-size: 14px;
    color: #666;
    flex: 1;
    
    // 如果摘要文本为空，不占用空间
    &:empty {
      flex: 0;
    }
  }
  
  .footer-buttons {
    display: flex;
    gap: 10px;
    
    .el-button {
      min-width: 80px;
    }
  }
}

// 响应式设计
@media (max-width: 768px) {
  .dialog-footer {
    flex-direction: column;
    align-items: stretch;
    padding: 10px 15px;
    
    .footer-summary {
      margin-bottom: 10px;
      text-align: center;
    }
    
    .footer-buttons {
      justify-content: center;
    }
  }
}
</style>