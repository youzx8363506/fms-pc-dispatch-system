<template>
  <div class="personnel-task-integrated-container">
    <!-- 人员任务一体化管理组件 -->
    <PersonnelTaskCompleteView
      ref="personnelTaskCompleteView"
      @task-updated="handleTaskUpdated"
      @personnel-updated="handlePersonnelUpdated"
      @data-refresh="handleDataRefresh"
      @error-occurred="handleErrorOccurred"
    />
  </div>
</template>

<script>
import PersonnelTaskCompleteView from '@/components/PersonnelTaskIntegrated/PersonnelTaskCompleteView'

export default {
  name: 'PersonnelTaskIntegrated',
  components: {
    PersonnelTaskCompleteView
  },

  data() {
    return {
      // 页面数据
    }
  },

  mounted() {
    // 页面挂载完成
    this.initPage()
  },

  methods: {
    /**
     * 初始化页面
     */
    initPage() {
      // 设置页面标题
      document.title = '人员任务一体化管理'

      // 监听来自父页面的消息
      window.addEventListener('message', this.handleParentMessage)
    },

    /**
     * 处理来自父页面的消息
     */
    handleParentMessage(event) {
      // 验证来源
      if (event.origin !== window.location.origin) return

      const { type, data } = event.data

      switch (type) {
        case 'REFRESH_DATA':
          this.handleDataRefresh(data)
          break
        case 'UPDATE_TASK_DATA':
          // 更新任务数据
          if (this.$refs.personnelTaskCompleteView) {
            this.$refs.personnelTaskCompleteView.updateTaskData(data)
          }
          break
        case 'UPDATE_PERSONNEL_DATA':
          // 更新人员数据
          if (this.$refs.personnelTaskCompleteView) {
            this.$refs.personnelTaskCompleteView.updatePersonnelData(data)
          }
          break
        case 'TASK_SELECTED':
          // 处理任务选中事件
          this.handleTaskSelected(data)
          break
      }
    },

    /**
     * 向父页面发送消息
     */
    sendMessageToParent(type, data) {
      if (window.parent !== window) {
        window.parent.postMessage({
          type: type,
          data: data,
          source: 'personnelTaskIntegrated'
        }, window.location.origin)
      }
    },

    /**
     * 处理任务更新
     */
    handleTaskUpdated(taskData) {
      // console.log('任务已更新:', taskData)

      // 通知父页面任务已更新
      this.sendMessageToParent('TASK_UPDATED', taskData)
    },

    /**
     * 处理人员更新
     */
    handlePersonnelUpdated(personnelData) {
      // console.log('人员已更新:', personnelData)

      // 通知父页面人员已更新
      this.sendMessageToParent('PERSONNEL_UPDATED', personnelData)
    },

    /**
     * 处理数据刷新请求
     */
    handleDataRefresh(refreshData = {}) {
      // console.log('执行数据刷新', refreshData)

      // 刷新组件数据
      if (this.$refs.personnelTaskCompleteView) {
        // console.log('🔄 [iframe] 调用组件刷新数据方法')
        this.$refs.personnelTaskCompleteView.refreshData()
      }

      // 通知父页面数据刷新完成
      this.sendMessageToParent('DATA_REFRESH_COMPLETED', {
        timestamp: new Date().getTime(),
        keepContext: refreshData.keepContext || false
      })
    },

    /**
     * 处理组件错误
     */
    handleErrorOccurred(error) {
      // console.error('组件错误:', error)

      // 通知父页面发生错误
      this.sendMessageToParent('ERROR_OCCURRED', {
        error: error.message || error,
        timestamp: new Date().getTime()
      })
    },

    /**
     * 处理任务选中事件
     */
    handleTaskSelected(taskData) {
      // console.log('iframe收到任务选中事件:', taskData)

      // 将任务code和workorder_code传递给人员任务一体化管理组件
      if (this.$refs.personnelTaskCompleteView && taskData.taskCode) {
        // console.log('设置选中任务code:', taskData.taskCode)
        // console.log('设置选中任务workorder_code:', taskData.workorder_code || taskData.workorderCode)

        // 确保workorder_code字段传递
        const taskDataWithWorkorderCode = {
          ...taskData,
          workorder_code: taskData.workorder_code || taskData.workorderCode
        }

        this.$refs.personnelTaskCompleteView.setSelectedTask(taskData.taskCode, taskDataWithWorkorderCode)
      }
    }
  },

  beforeDestroy() {
    // 移除事件监听
    window.removeEventListener('message', this.handleParentMessage)
  }
}
</script>

<style lang="scss" scoped>
.personnel-task-integrated-container {
  min-height: 100vh;
  height: auto;
  width: 100%;
  overflow: auto;
  background-color: #f5f5f5;

  // 移除默认的padding和margin，适应iframe
  margin: 0;
  padding: 0;

  // 确保组件填满整个iframe
  & > * {
    min-height: 100vh;
    width: 100%;
  }
}

// 全局样式调整，适应iframe环境
:global(body) {
  margin: 0 !important;
  padding: 0 !important;
  overflow: visible; // 修改为visible，允许滚动条显示
}

:global(html) {
  margin: 0 !important;
  padding: 0 !important;
}

// 移除可能的滚动条
:global(.app-main) {
  padding: 0 !important;
}
</style>