<template>
  <div class="quantity-cell-test">
    <h2>数量Cell组件单独测试</h2>
    
    <div class="test-controls">
      <el-button @click="updateTestValue">更新test的数量为: {{ nextTestValue }}</el-button>
      <el-button @click="updateXhranValue">更新xhran的数量为: {{ nextXhranValue }}</el-button>
      <el-button @click="forceUpdate">强制更新</el-button>
      <el-button @click="resetValues">重置所有值</el-button>
    </div>

    <div class="test-data">
      <h3>测试数据状态</h3>
      <pre>{{ JSON.stringify(personnelList, null, 2) }}</pre>
    </div>

    <div class="test-table">
      <h3>数量Cell组件测试表格</h3>
      <el-table :data="personnelList" border size="small">
        <!-- 人员名称 -->
        <el-table-column label="人员" width="100">
          <template slot-scope="scope">
            {{ scope.row.personnelName }}
          </template>
        </el-table-column>
        
        <!-- 原始数据显示 -->
        <el-table-column label="原始数据" width="120">
          <template slot-scope="scope">
            <div style="font-size: 12px;">
              dispatchQuantity: {{ scope.row.dispatchQuantity }}<br>
              类型: {{ typeof scope.row.dispatchQuantity }}
            </div>
          </template>
        </el-table-column>
        
        <!-- 测试用的数量列 -->
        <el-table-column label="数量Cell测试" width="150">
          <template slot-scope="scope">
            <div class="quantity-input-cell">
              <!-- 调试信息 -->
              <div style="font-size: 10px; color: #999; background: #f0f0f0; padding: 2px; margin-bottom: 5px;">
                {{ scope.row.personnelName }}: {{ scope.row.dispatchQuantity }} ({{ typeof scope.row.dispatchQuantity }})
              </div>
              <el-input-number
                v-model="scope.row.dispatchQuantity"
                :key="`test-quantity-${scope.row.personnelId}-${scope.row.dispatchQuantity || 0}-${updateCounter}`"
                :min="0"
                :max="999"
                :precision="2"
                :step="1"
                @change="handleQuantityChange(scope.row, $event)"
                @input="handleQuantityInput(scope.row, $event)"
                @focus="handleQuantityFocus(scope.row)"
                size="mini"
                style="width: 100px;"
                controls-position="right"
              />
            </div>
          </template>
        </el-table-column>

        <!-- 简化版数量列(不带key) -->
        <el-table-column label="简化版数量Cell" width="120">
          <template slot-scope="scope">
            <el-input-number
              v-model="scope.row.dispatchQuantity"
              :min="0"
              :max="999"
              :precision="2"
              size="mini"
              style="width: 100px;"
              @change="handleSimpleChange(scope.row, $event)"
            />
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div class="console-log">
      <h3>测试日志</h3>
      <div style="height: 200px; overflow-y: auto; border: 1px solid #ddd; padding: 10px; background: #f9f9f9;">
        <div v-for="(log, index) in logs" :key="index" style="font-size: 12px; margin-bottom: 2px;">
          [{{ log.time }}] {{ log.message }}
        </div>
      </div>
      <el-button @click="clearLogs" size="small">清空日志</el-button>
    </div>
  </div>
</template>

<script>
export default {
  name: 'QuantityCellTest',
  data() {
    return {
      updateCounter: 0,
      nextTestValue: 100,
      nextXhranValue: 200,
      logs: [],
      personnelList: [
        {
          personnelId: 104,
          personnelName: 'test',
          dispatchQuantity: 50
        },
        {
          personnelId: 105,
          personnelName: 'xhran',
          dispatchQuantity: 88
        }
      ]
    }
  },

  watch: {
    personnelList: {
      deep: true,
      handler(newList) {
        this.addLog('personnelList深度监听触发')
        newList.forEach(person => {
          this.addLog(`${person.personnelName} dispatchQuantity: ${person.dispatchQuantity}`)
        })
      }
    }
  },

  methods: {
    addLog(message) {
      const now = new Date()
      const timeString = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`
      this.logs.push({
        time: timeString,
        message: message
      })
      // 保持日志数量在合理范围
      if (this.logs.length > 50) {
        this.logs = this.logs.slice(-30)
      }
    },

    updateTestValue() {
      this.addLog(`准备更新test的数量从 ${this.personnelList[0].dispatchQuantity} 到 ${this.nextTestValue}`)
      this.personnelList[0].dispatchQuantity = this.nextTestValue
      this.nextTestValue += 10
      this.updateCounter++
      this.addLog('test数量更新完成，updateCounter: ' + this.updateCounter)
      this.$forceUpdate()
      this.addLog('执行了$forceUpdate()')
    },

    updateXhranValue() {
      this.addLog(`准备更新xhran的数量从 ${this.personnelList[1].dispatchQuantity} 到 ${this.nextXhranValue}`)
      this.personnelList[1].dispatchQuantity = this.nextXhranValue
      this.nextXhranValue += 10
      this.updateCounter++
      this.addLog('xhran数量更新完成，updateCounter: ' + this.updateCounter)
      this.$forceUpdate()
      this.addLog('执行了$forceUpdate()')
    },

    forceUpdate() {
      this.updateCounter++
      this.$forceUpdate()
      this.addLog('手动执行了$forceUpdate()，updateCounter: ' + this.updateCounter)
    },

    resetValues() {
      this.personnelList[0].dispatchQuantity = 50
      this.personnelList[1].dispatchQuantity = 88
      this.nextTestValue = 100
      this.nextXhranValue = 200
      this.updateCounter++
      this.addLog('重置所有数值')
      this.$forceUpdate()
    },

    handleQuantityChange(personnel, value) {
      this.addLog(`数量change事件 - ${personnel.personnelName}: ${value}`)
    },

    handleQuantityInput(personnel, value) {
      this.addLog(`数量input事件 - ${personnel.personnelName}: ${value}`)
    },

    handleQuantityFocus(personnel) {
      this.addLog(`数量focus事件 - ${personnel.personnelName}: ${personnel.dispatchQuantity}`)
    },

    handleSimpleChange(personnel, value) {
      this.addLog(`简化版change事件 - ${personnel.personnelName}: ${value}`)
    },

    clearLogs() {
      this.logs = []
    }
  },

  mounted() {
    this.addLog('QuantityCellTest组件已挂载')
    this.addLog(`初始数据 - test: ${this.personnelList[0].dispatchQuantity}, xhran: ${this.personnelList[1].dispatchQuantity}`)
  }
}
</script>

<style scoped>
.quantity-cell-test {
  padding: 20px;
}

.test-controls {
  margin-bottom: 20px;
}

.test-controls .el-button {
  margin-right: 10px;
  margin-bottom: 10px;
}

.test-data {
  margin-bottom: 20px;
}

.test-table {
  margin-bottom: 20px;
}

.quantity-input-cell {
  position: relative;
}

.console-log {
  margin-top: 20px;
}
</style>