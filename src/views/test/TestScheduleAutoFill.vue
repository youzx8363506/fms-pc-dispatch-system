<template>
  <div class="test-schedule-auto-fill">
    <h2>测试排班时间自动填充功能</h2>
    
    <div class="test-controls">
      <el-button type="primary" @click="simulateDataLoad">
        模拟加载数据
      </el-button>
      <el-button type="success" @click="checkAutoFill">
        检查自动填充结果
      </el-button>
      <el-button @click="clearData">
        清空数据
      </el-button>
    </div>
    
    <div class="test-results">
      <h3>测试结果</h3>
      <el-table :data="testPersonnelList" border style="width: 100%">
        <el-table-column prop="personnelName" label="人员姓名" width="120" />
        <el-table-column prop="scheduleDisplay" label="排班显示" width="180" />
        <el-table-column prop="shiftStartTime" label="班次开始" width="100" />
        <el-table-column prop="shiftEndTime" label="班次结束" width="100" />
        <el-table-column label="派工时间（自动填充）">
          <el-table-column prop="planStartTime" label="开始时间" width="180" />
          <el-table-column prop="planEndTime" label="结束时间" width="180" />
        </el-table-column>
        <el-table-column prop="dispatchQuantity" label="派工数量" width="100" />
        <el-table-column label="状态" width="120">
          <template slot-scope="scope">
            <el-tag :type="scope.row.autoFilled ? 'success' : 'info'">
              {{ scope.row.autoFilled ? '已自动填充' : '未填充' }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>
    </div>
    
    <div class="test-log">
      <h3>测试日志</h3>
      <el-input
        type="textarea"
        :rows="10"
        v-model="testLog"
        readonly
      />
    </div>
  </div>
</template>

<script>
export default {
  name: 'TestScheduleAutoFill',
  data() {
    return {
      testPersonnelList: [],
      testLog: ''
    }
  },
  methods: {
    simulateDataLoad() {
      this.addLog('开始模拟数据加载...')
      
      // 模拟人员数据
      const mockPersonnelData = [
        {
          personnelId: 1,
          personnelName: '张三',
          scheduleDisplay: '早班 08:00-17:00',
          shiftStartTime: null,
          shiftEndTime: null,
          planStartTime: null,
          planEndTime: null,
          dispatchQuantity: null
        },
        {
          personnelId: 2,
          personnelName: '李四',
          scheduleDisplay: '中班 14:00-22:00',
          shiftStartTime: null,
          shiftEndTime: null,
          planStartTime: null,
          planEndTime: null,
          dispatchQuantity: null
        },
        {
          personnelId: 3,
          personnelName: '王五',
          scheduleDisplay: '无排班',
          shiftStartTime: null,
          shiftEndTime: null,
          planStartTime: null,
          planEndTime: null,
          dispatchQuantity: null
        },
        {
          personnelId: 4,
          personnelName: '赵六',
          scheduleDisplay: null,
          shiftStartTime: '09:00',
          shiftEndTime: '18:00',
          planStartTime: null,
          planEndTime: null,
          dispatchQuantity: null
        },
        {
          personnelId: 5,
          personnelName: '钱七',
          scheduleDisplay: '夜班 22:00:00-06:00:00',
          shiftStartTime: null,
          shiftEndTime: null,
          planStartTime: null,
          planEndTime: null,
          dispatchQuantity: null
        }
      ]
      
      // 执行自动填充逻辑
      this.testPersonnelList = this.autoFillScheduleTime(mockPersonnelData)
      
      this.addLog('数据加载完成，已执行自动填充')
      this.addLog(`共 ${this.testPersonnelList.length} 人，已自动填充 ${this.testPersonnelList.filter(p => p.autoFilled).length} 人`)
    },
    
    autoFillScheduleTime(personnelList) {
      const today = new Date().toISOString().split('T')[0]
      const defaultQuantity = 100 // 模拟默认派工数量
      
      return personnelList.map(personnel => {
        const hasSchedule = personnel.scheduleDisplay && personnel.scheduleDisplay !== '无排班'
        const hasShiftTime = personnel.shiftStartTime && personnel.shiftEndTime
        const needsAutoFill = !personnel.planStartTime || !personnel.planEndTime
        
        let autoFilled = false
        
        if ((hasSchedule || hasShiftTime) && needsAutoFill) {
          this.addLog(`正在为 ${personnel.personnelName} 自动填充排班时间...`)
          
          // 方法1：从 scheduleDisplay 解析时间
          if (hasSchedule) {
            const timeMatch = personnel.scheduleDisplay.match(/(\d{1,2}:\d{2}(?::\d{2})?)\s*[-~至到]?\s*(\d{1,2}:\d{2}(?::\d{2})?)/);
            if (timeMatch) {
              const [, startTime, endTime] = timeMatch
              
              // 补全时间格式
              const formatTime = (time) => {
                const parts = time.split(':')
                if (parts.length === 2) {
                  return `${time}:00`
                }
                return time
              }
              
              personnel.planStartTime = `${today} ${formatTime(startTime)}`
              personnel.planEndTime = `${today} ${formatTime(endTime)}`
              
              this.addLog(`  从scheduleDisplay解析: ${startTime} - ${endTime}`)
              autoFilled = true
            }
          }
          
          // 方法2：使用 shiftStartTime 和 shiftEndTime
          if (!personnel.planStartTime && hasShiftTime) {
            const formatShiftTime = (time) => {
              if (!time) return null
              const timeParts = time.split(':')
              if (timeParts.length === 2) {
                return `${today} ${time}:00`
              } else if (timeParts.length === 3) {
                return `${today} ${time}`
              }
              return null
            }
            
            const startTime = formatShiftTime(personnel.shiftStartTime)
            const endTime = formatShiftTime(personnel.shiftEndTime)
            
            if (startTime && endTime) {
              personnel.planStartTime = startTime
              personnel.planEndTime = endTime
              
              this.addLog(`  从shiftTime设置: ${startTime} - ${endTime}`)
              autoFilled = true
            }
          }
          
          // 设置默认派工数量
          if (personnel.planStartTime && personnel.planEndTime && !personnel.dispatchQuantity) {
            personnel.dispatchQuantity = defaultQuantity
            this.addLog(`  设置默认派工数量: ${personnel.dispatchQuantity}`)
          }
        } else if (!hasSchedule && !hasShiftTime) {
          this.addLog(`${personnel.personnelName} 无排班信息，跳过自动填充`)
        }
        
        return {
          ...personnel,
          autoFilled
        }
      })
    },
    
    checkAutoFill() {
      this.addLog('检查自动填充结果...')
      
      this.testPersonnelList.forEach(person => {
        if (person.autoFilled) {
          this.addLog(`✅ ${person.personnelName}: 已成功自动填充`)
          this.addLog(`   开始时间: ${person.planStartTime}`)
          this.addLog(`   结束时间: ${person.planEndTime}`)
          this.addLog(`   派工数量: ${person.dispatchQuantity}`)
        } else {
          this.addLog(`❌ ${person.personnelName}: 未自动填充（无排班信息）`)
        }
      })
    },
    
    clearData() {
      this.testPersonnelList = []
      this.testLog = ''
      this.addLog('数据已清空')
    },
    
    addLog(message) {
      const timestamp = new Date().toLocaleTimeString('zh-CN')
      this.testLog += `[${timestamp}] ${message}\n`
    }
  }
}
</script>

<style lang="scss" scoped>
.test-schedule-auto-fill {
  padding: 20px;
  
  h2 {
    margin-bottom: 20px;
    color: #303133;
  }
  
  h3 {
    margin-top: 20px;
    margin-bottom: 10px;
    color: #606266;
    font-size: 16px;
  }
  
  .test-controls {
    margin-bottom: 20px;
    
    .el-button {
      margin-right: 10px;
    }
  }
  
  .test-results {
    margin-bottom: 30px;
  }
  
  .test-log {
    margin-top: 20px;
  }
}
</style>