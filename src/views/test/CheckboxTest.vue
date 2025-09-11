<template>
  <div class="checkbox-test-container">
    <h2>Element UI 表格复选框控制测试</h2>
    
    <div class="test-controls">
      <el-button @click="addTestData">添加测试数据</el-button>
      <el-button @click="selectFirst">选中第一行</el-button>
      <el-button @click="selectAll">全选</el-button>
      <el-button @click="clearSelection">清空选择</el-button>
      <el-button @click="modifyData">修改数据触发重渲染</el-button>
      <el-button @click="restoreSelection">强制恢复选择</el-button>
    </div>

    <div class="info-panel">
      <p><strong>选中状态统计:</strong> {{ selectedCount }} 人</p>
      <p><strong>选中ID列表:</strong> {{ selectedIds.join(', ') }}</p>
      <p><strong>表格内部selection:</strong> {{ tableSelection.length }} 条</p>
    </div>

    <el-table
      ref="testTable"
      :data="tableData"
      :row-key="getRowKey"
      reserve-selection
      @selection-change="handleSelectionChange"
      style="width: 100%; margin-top: 20px;"
    >
      <el-table-column type="selection" width="55"></el-table-column>
      
      <el-table-column prop="id" label="ID" width="80"></el-table-column>
      
      <el-table-column prop="name" label="姓名" width="120"></el-table-column>
      
      <el-table-column prop="age" label="年龄" width="80"></el-table-column>
      
      <el-table-column label="时间输入测试">
        <template slot-scope="scope">
          <el-time-picker
            v-model="scope.row.time"
            format="HH:mm:ss"
            placeholder="选择时间"
            @change="onTimeChange(scope.row)"
          />
        </template>
      </el-table-column>
      
      <el-table-column label="操作">
        <template slot-scope="scope">
          <el-button size="mini" @click="toggleRow(scope.row)">切换选择</el-button>
          <el-button size="mini" @click="modifyRow(scope.row)">修改数据</el-button>
        </template>
      </el-table-column>
    </el-table>

    <div class="debug-info">
      <h3>调试信息</h3>
      <pre>{{ debugInfo }}</pre>
    </div>
  </div>
</template>

<script>
export default {
  name: 'CheckboxTest',
  data() {
    return {
      tableData: [],
      selectedRows: [],
      selectedIds: [],
      debugInfo: {}
    }
  },
  computed: {
    selectedCount() {
      return this.selectedRows.length
    },
    tableSelection() {
      try {
        return this.$refs.testTable?.store?.states?.selection || []
      } catch (error) {
        return []
      }
    }
  },
  methods: {
    getRowKey(row) {
      return row.id
    },
    
    addTestData() {
      this.tableData = [
        { id: 1, name: '张三', age: 25, time: null },
        { id: 2, name: '李四', age: 30, time: null },
        { id: 3, name: '王五', age: 28, time: null },
        { id: 4, name: '赵六', age: 32, time: null }
      ]
      console.log('🔧 测试数据已添加')
    },
    
    handleSelectionChange(selection) {
      this.selectedRows = [...selection]
      this.selectedIds = selection.map(row => row.id)
      console.log('📝 选择状态变化:', {
        count: selection.length,
        ids: this.selectedIds
      })
      this.updateDebugInfo()
    },
    
    selectFirst() {
      if (this.tableData.length > 0) {
        this.$refs.testTable.toggleRowSelection(this.tableData[0], true)
        console.log('✅ 选中第一行')
      }
    },
    
    selectAll() {
      this.tableData.forEach(row => {
        this.$refs.testTable.toggleRowSelection(row, true)
      })
      console.log('✅ 全部选中')
    },
    
    clearSelection() {
      this.$refs.testTable.clearSelection()
      console.log('❌ 清空选择')
    },
    
    modifyData() {
      if (this.tableData.length > 0) {
        // 修改第一行数据，模拟数据变化
        this.tableData[0].age = this.tableData[0].age + 1
        this.tableData[0].name = this.tableData[0].name + '(已修改)'
        console.log('🔧 数据已修改，观察复选框状态变化')
        
        this.$nextTick(() => {
          this.updateDebugInfo()
        })
      }
    },
    
    toggleRow(row) {
      const isSelected = this.selectedIds.includes(row.id)
      this.$refs.testTable.toggleRowSelection(row, !isSelected)
      console.log(`🔄 切换行选择: ${row.name} -> ${!isSelected ? '选中' : '取消'}`)
    },
    
    modifyRow(row) {
      row.age = row.age + 1
      console.log(`🔧 修改行数据: ${row.name} 年龄+1`)
      
      this.$nextTick(() => {
        this.updateDebugInfo()
      })
    },
    
    onTimeChange(row) {
      console.log('⏰ 时间变化:', row.name, row.time)
      
      this.$nextTick(() => {
        console.log('🔍 时间变化后的选择状态:', {
          selectedCount: this.selectedCount,
          tableSelectionLength: this.tableSelection.length,
          selectedIds: this.selectedIds
        })
        this.updateDebugInfo()
      })
    },
    
    restoreSelection() {
      console.log('🛠️ 尝试强制恢复选择状态...')
      
      // 方法1: 重新设置选择状态
      const currentSelection = [...this.selectedRows]
      this.$refs.testTable.clearSelection()
      
      this.$nextTick(() => {
        currentSelection.forEach(row => {
          const targetRow = this.tableData.find(r => r.id === row.id)
          if (targetRow) {
            this.$refs.testTable.toggleRowSelection(targetRow, true)
          }
        })
        
        this.$nextTick(() => {
          console.log('✅ 恢复选择完成')
          this.updateDebugInfo()
        })
      })
    },
    
    updateDebugInfo() {
      this.debugInfo = {
        时间: new Date().toLocaleTimeString(),
        表格数据行数: this.tableData.length,
        本地选择数量: this.selectedCount,
        本地选择ID: this.selectedIds,
        表格内部selection数量: this.tableSelection.length,
        表格内部selection_ID: this.tableSelection.map(r => r?.id || 'undefined'),
        状态一致性: this.selectedCount === this.tableSelection.length ? '✅一致' : '❌不一致'
      }
    }
  },
  
  mounted() {
    console.log('📋 复选框测试页面已加载')
    this.addTestData()
  }
}
</script>

<style scoped>
.checkbox-test-container {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.test-controls {
  margin-bottom: 20px;
}

.test-controls .el-button {
  margin-right: 10px;
  margin-bottom: 10px;
}

.info-panel {
  background: #f5f7fa;
  padding: 15px;
  border-radius: 4px;
  margin-bottom: 20px;
}

.info-panel p {
  margin: 5px 0;
  font-size: 14px;
}

.debug-info {
  margin-top: 20px;
  background: #f8f9fa;
  padding: 15px;
  border-radius: 4px;
}

.debug-info pre {
  font-size: 12px;
  margin: 0;
  white-space: pre-wrap;
}
</style>