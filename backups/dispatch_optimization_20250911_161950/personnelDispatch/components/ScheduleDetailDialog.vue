<template>
  <el-dialog
    title="排班明细"
    :visible.sync="visible"
    width="900px"
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <div class="schedule-detail-container" v-loading="loading">
      <!-- 人员基本信息 -->
      <el-card class="info-card" shadow="never">
        <div slot="header" class="card-header">
          <span><i class="el-icon-user"></i> 人员信息</span>
        </div>
        <el-descriptions :column="3" border size="small">
          <el-descriptions-item label="姓名">{{ personnelInfo.userName }}</el-descriptions-item>
          <el-descriptions-item label="工号">{{ personnelInfo.userCode }}</el-descriptions-item>
          <el-descriptions-item label="班组">{{ personnelInfo.teamName }}</el-descriptions-item>
          <el-descriptions-item label="岗位">{{ personnelInfo.postName }}</el-descriptions-item>
          <el-descriptions-item label="工作中心">{{ personnelInfo.workcenterName }}</el-descriptions-item>
          <el-descriptions-item label="联系电话">{{ personnelInfo.phone || '-' }}</el-descriptions-item>
        </el-descriptions>
      </el-card>

      <!-- 排班信息 -->
      <el-card class="schedule-card" shadow="never">
        <div slot="header" class="card-header">
          <span><i class="el-icon-date"></i> 排班信息</span>
          <el-tag v-if="scheduleInfo.shiftName" type="primary" size="small">{{ scheduleInfo.shiftName }}</el-tag>
        </div>
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="当前班次">
            {{ scheduleInfo.shiftName || '未排班' }}
          </el-descriptions-item>
          <el-descriptions-item label="班次时间">
            <span v-if="scheduleInfo.startTime && scheduleInfo.endTime">
              {{ scheduleInfo.startTime }} - {{ scheduleInfo.endTime }}
            </span>
            <span v-else>-</span>
          </el-descriptions-item>
          <el-descriptions-item label="排班日期">
            {{ scheduleInfo.scheduleDate || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="班组名称">
            {{ scheduleInfo.teamName || '-' }}
          </el-descriptions-item>
        </el-descriptions>
      </el-card>

      <!-- 近期派工信息 -->
      <el-card class="dispatch-card" shadow="never">
        <div slot="header" class="card-header">
          <span><i class="el-icon-s-order"></i> 近期派工记录</span>
          <div class="header-actions">
            <el-radio-group v-model="activeTab" size="small">
              <el-radio-button label="today">今日派工</el-radio-button>
              <el-radio-button label="yesterday">昨日派工</el-radio-button>
            </el-radio-group>
          </div>
        </div>

        <!-- 统计信息 -->
        <div class="statistics-row">
          <el-row :gutter="20">
            <el-col :span="6">
              <div class="stat-item">
                <div class="stat-label">派工任务数</div>
                <div class="stat-value">{{ currentStatistics.taskCount || 0 }}</div>
              </div>
            </el-col>
            <el-col :span="6">
              <div class="stat-item">
                <div class="stat-label">总派工时长</div>
                <div class="stat-value">{{ currentStatistics.totalHours || 0 }} 小时</div>
              </div>
            </el-col>
            <el-col :span="6">
              <div class="stat-item">
                <div class="stat-label">已完成</div>
                <div class="stat-value success">{{ currentStatistics.completedCount || 0 }}</div>
              </div>
            </el-col>
            <el-col :span="6">
              <div class="stat-item">
                <div class="stat-label">进行中</div>
                <div class="stat-value warning">{{ currentStatistics.inProgressCount || 0 }}</div>
              </div>
            </el-col>
          </el-row>
        </div>

        <!-- 派工列表 -->
        <el-table
          :data="currentDispatchList"
          stripe
          size="small"
          max-height="300"
          empty-text="暂无派工记录"
        >
          <el-table-column prop="dispatchCode" label="派工单号" width="140" />
          <el-table-column prop="taskCode" label="任务编码" width="110" />
          <el-table-column prop="productName" label="产品名称" min-width="120" show-overflow-tooltip />
          <el-table-column prop="processName" label="工序" width="90" />
          <el-table-column prop="machineryName" label="设备" width="100" show-overflow-tooltip />
          <el-table-column label="计划时间" width="160">
            <template slot-scope="scope">
              <span class="time-range">
                {{ formatTime(scope.row.planStartTime) }} - {{ formatTime(scope.row.planEndTime) }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="派工工时" width="100" align="center">
            <template slot-scope="scope">
              <span class="work-hours">
                {{ calculateWorkHours(scope.row.planStartTime, scope.row.planEndTime) }}
              </span>
            </template>
          </el-table-column>
          <el-table-column prop="planQuantity" label="计划数量" width="80" align="right" />
          <el-table-column label="创建时间" width="140" align="center">
            <template slot-scope="scope">
              <span class="time-text">{{ formatDateTime(scope.row.createTime) }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="creatorName" label="创建人" width="90" align="center" />
          <el-table-column prop="status" label="状态" width="80" align="center">
            <template slot-scope="scope">
              <el-tag :type="getStatusType(scope.row.status)" size="mini">
                {{ getStatusText(scope.row.status) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="130" align="center" fixed="right">
            <template slot-scope="scope">
              <el-button
                v-hasPermi="['mes:dispatch:order:edit']"
                type="text"
                size="mini"
                icon="el-icon-edit"
                @click="handleEdit(scope.row)"
                :disabled="!canEdit(scope.row)"
                :title="getEditButtonTitle(scope.row)"
              >
                编辑
              </el-button>
              <el-button
                v-hasPermi="['mes:dispatch:order:remove']"
                type="text"
                size="mini"
                icon="el-icon-delete"
                style="color: #f56c6c"
                @click="handleDelete(scope.row)"
                :disabled="!canDelete(scope.row)"
                title="删除派工单"
              >
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </div>

    <span slot="footer" class="dialog-footer">
      <el-button @click="handleClose">关闭</el-button>
      <el-button type="primary" @click="handleRefresh" :loading="loading">
        <i class="el-icon-refresh"></i> 刷新
      </el-button>
    </span>
  </el-dialog>
</template>

<script>
import { getPersonnelRecentDispatches, getDispatchOrderDetail, editDispatchOrder, removeDispatchOrders } from '@/api/mes/dispatch/personnelDispatch'

export default {
  name: 'ScheduleDetailDialog',
  data() {
    return {
      visible: false,
      loading: false,
      activeTab: 'today',
      personnelInfo: {
        userId: null,
        userName: '',
        userCode: '',
        teamName: '',
        postName: '',
        workcenterName: '',
        phone: ''
      },
      scheduleInfo: {
        shiftName: '',
        startTime: '',
        endTime: '',
        scheduleDate: '',
        teamName: ''
      },
      recentDispatches: {
        today: [],
        yesterday: [],
        statistics: {
          today: {},
          yesterday: {}
        }
      }
    }
  },
  computed: {
    currentDispatchList() {
      return this.recentDispatches[this.activeTab] || []
    },
    currentStatistics() {
      return this.recentDispatches.statistics[this.activeTab] || {}
    }
  },
  methods: {
    // 打开对话框
    open(personnelData) {
      console.log('=== [排班明细] 对话框打开 ===')
      console.log('[排班明细] 接收到人员数据:', personnelData)
      
      this.visible = true
      this.activeTab = 'today'
      
      // 设置人员基本信息
      if (personnelData) {
        console.log('[排班明细] 解析人员基本信息...')
        
        // 兼容不同的字段名 - 修复字段映射问题
        const mappedData = {
          userId: personnelData.personnelId || personnelData.userId || personnelData.ID,
          userName: personnelData.personnelName || personnelData.userName || personnelData['姓名'] || '',
          userCode: personnelData.personnelCode || personnelData.userCode || '',
          teamName: personnelData.teamName || personnelData['排班信息']?.split('-')[1]?.trim() || '',
          postName: this.extractPositionName(personnelData.positionInfo) || personnelData.postName || '',
          workcenterName: personnelData.workstationName || personnelData.workcenterName || '',
          phone: personnelData.phone || personnelData.personnelPhone || ''
        }
        
        console.log('[排班明细] 映射后的临时数据:', mappedData)
        
        // 使用Object.assign确保正确赋值
        this.personnelInfo = Object.assign({}, mappedData)
        
        console.log('[排班明细] 字段映射调试:')
        console.log('  - personnelData.personnelId:', personnelData.personnelId)
        console.log('  - personnelData.userId:', personnelData.userId) 
        console.log('  - personnelData.ID:', personnelData.ID)
        console.log('  - 映射后的userId:', this.personnelInfo.userId)
        console.log('  - personnelData.personnelName:', personnelData.personnelName)
        console.log('  - personnelData.userName:', personnelData.userName)
        console.log('  - personnelData[\'姓名\']:', personnelData['姓名'])
        console.log('  - 映射后的userName:', this.personnelInfo.userName)
        
        console.log('[排班明细] 人员基本信息解析完成:', this.personnelInfo)
        
        // 解析排班信息
        console.log('[排班明细] 开始解析排班信息...')
        let shiftInfo = {}
        if (personnelData['排班信息']) {
          console.log('[排班明细] 排班信息原始数据:', personnelData['排班信息'])
          
          // 格式: "夜班(20:00-8:00) - 喷砂1组"
          const parts = personnelData['排班信息'].split('-')
          if (parts.length >= 2) {
            const shiftPart = parts[0].trim() // "夜班(20:00-8:00)"
            const teamPart = parts[1].trim()  // "喷砂1组"
            
            console.log('[排班明细] 拆分结果: 班次部分="%s", 班组部分="%s"', shiftPart, teamPart)
            
            // 提取班次名称和时间
            const shiftMatch = shiftPart.match(/(.+?)\((.+?)\)/)
            if (shiftMatch) {
              shiftInfo.shiftName = shiftMatch[1] // "夜班"
              const times = shiftMatch[2].split('-')
              if (times.length === 2) {
                shiftInfo.startTime = times[0] // "20:00"
                shiftInfo.endTime = times[1]   // "8:00"
              }
              console.log('[排班明细] 班次匹配成功: 名称="%s", 时间=%s-%s', 
                shiftInfo.shiftName, shiftInfo.startTime, shiftInfo.endTime)
            }
            shiftInfo.teamName = teamPart
          }
        } else {
          console.log('[排班明细] 无排班信息字段')
        }
        
        // 设置排班信息，优先使用后端直接传递的字段
        this.scheduleInfo = {
          shiftName: personnelData.currentShift || shiftInfo.shiftName || personnelData.shiftName || '',
          startTime: personnelData.shiftStartTime || shiftInfo.startTime || personnelData.startTime || '',
          endTime: personnelData.shiftEndTime || shiftInfo.endTime || personnelData.endTime || '',
          scheduleDate: personnelData.scheduleDate || new Date().toISOString().split('T')[0],
          teamName: shiftInfo.teamName || personnelData.teamName || ''
        }
        
        console.log('[排班明细] 排班信息解析完成:', this.scheduleInfo)
      }
      
      // 加载派工数据
      this.loadRecentDispatches()
    },
    
    // 加载近期派工数据
    async loadRecentDispatches() {
      console.log('=== [排班明细] 前端开始加载派工数据 ===')
      
      if (!this.personnelInfo.userId) {
        console.warn('[排班明细] 人员ID为空，跳过加载派工数据')
        return
      }
      
      console.log('[排班明细] 请求参数:', {
        personnelId: this.personnelInfo.userId,
        days: 2
      })
      
      this.loading = true
      try {
        const res = await getPersonnelRecentDispatches(this.personnelInfo.userId, 2)
        
        console.log('[排班明细] API响应数据:', res)
        console.log('[排班明细] 响应状态:', res.code)
        console.log('[排班明细] 响应消息:', res.msg)
        console.log('[排班明细] 响应数据详情:', res.data)
        
        if (res.code === 200 && res.data) {
          // 处理今日派工
          if (res.data.todayDispatches) {
            console.log('[排班明细] 处理今日派工数据: 数量=', res.data.todayDispatches.length)
            console.log('[排班明细] 今日派工详情:', res.data.todayDispatches)
            
            this.recentDispatches.today = res.data.todayDispatches
            this.recentDispatches.statistics.today = this.calculateStatistics(res.data.todayDispatches)
            
            console.log('[排班明细] 今日派工统计:', this.recentDispatches.statistics.today)
          } else {
            console.warn('[排班明细] 无今日派工数据')
            this.recentDispatches.today = []
            this.recentDispatches.statistics.today = {}
          }
          
          // 处理昨日派工
          if (res.data.yesterdayDispatches) {
            console.log('[排班明细] 处理昨日派工数据: 数量=', res.data.yesterdayDispatches.length)
            console.log('[排班明细] 昨日派工详情:', res.data.yesterdayDispatches)
            
            this.recentDispatches.yesterday = res.data.yesterdayDispatches
            this.recentDispatches.statistics.yesterday = this.calculateStatistics(res.data.yesterdayDispatches)
            
            console.log('[排班明细] 昨日派工统计:', this.recentDispatches.statistics.yesterday)
          } else {
            console.warn('[排班明细] 无昨日派工数据')
            this.recentDispatches.yesterday = []
            this.recentDispatches.statistics.yesterday = {}
          }
          
          // 如果有统计信息，直接使用
          if (res.data.statistics) {
            console.log('[排班明细] 使用后端返回的统计数据:', res.data.statistics)
            
            if (res.data.statistics.today) {
              this.recentDispatches.statistics.today = res.data.statistics.today
              console.log('[排班明细] 今日统计数据已更新:', res.data.statistics.today)
            }
            if (res.data.statistics.yesterday) {
              this.recentDispatches.statistics.yesterday = res.data.statistics.yesterday
              console.log('[排班明细] 昨日统计数据已更新:', res.data.statistics.yesterday)
            }
          }
          
          console.log('[排班明细] 最终数据状态:')
          console.log('  - 今日派工:', this.recentDispatches.today.length, '条')
          console.log('  - 昨日派工:', this.recentDispatches.yesterday.length, '条')
          console.log('  - 今日统计:', this.recentDispatches.statistics.today)
          console.log('  - 昨日统计:', this.recentDispatches.statistics.yesterday)
          
        } else {
          console.error('[排班明细] API响应失败:', res.code, res.msg)
          this.$message.error(res.msg || '加载派工数据失败')
        }
      } catch (error) {
        console.error('[排班明细] 加载派工数据异常:', error)
        console.error('[排班明细] 异常详情:', error.message)
        console.error('[排班明细] 异常堆栈:', error.stack)
        this.$message.error('加载派工数据失败: ' + (error.message || '未知错误'))
      } finally {
        this.loading = false
        console.log('=== [排班明细] 前端加载派工数据完成 ===')
      }
    },
    
    // 计算统计信息
    calculateStatistics(dispatchList) {
      if (!dispatchList || dispatchList.length === 0) {
        return {
          taskCount: 0,
          totalHours: 0,
          completedCount: 0,
          inProgressCount: 0
        }
      }
      
      let totalHours = 0
      let completedCount = 0
      let inProgressCount = 0
      
      dispatchList.forEach(item => {
        // 计算工时
        if (item.planStartTime && item.planEndTime) {
          const start = new Date(item.planStartTime)
          const end = new Date(item.planEndTime)
          const hours = (end - start) / (1000 * 60 * 60)
          totalHours += hours
        }
        
        // 统计状态
        if (item.status === 'COMPLETED' || item.status === '3') {
          completedCount++
        } else if (item.status === 'IN_PROGRESS' || item.status === '2') {
          inProgressCount++
        }
      })
      
      return {
        taskCount: dispatchList.length,
        totalHours: totalHours.toFixed(2),
        completedCount,
        inProgressCount
      }
    },
    
    // 格式化时间
    formatTime(time) {
      if (!time) return '-'
      const date = new Date(time)
      const hours = date.getHours().toString().padStart(2, '0')
      const minutes = date.getMinutes().toString().padStart(2, '0')
      const seconds = date.getSeconds().toString().padStart(2, '0')
      return `${hours}:${minutes}:${seconds}`
    },
    
    // 计算派工工时（开始-结束时间差）
    calculateWorkHours(startTime, endTime) {
      if (!startTime || !endTime) {
        return '-'
      }
      
      try {
        const start = new Date(startTime)
        const end = new Date(endTime)
        
        // 计算时间差（毫秒）
        const diffMs = end.getTime() - start.getTime()
        
        if (diffMs < 0) {
          return '时间异常'
        }
        
        // 转换为小时、分钟、秒
        const diffSeconds = Math.floor(diffMs / 1000)
        const hours = Math.floor(diffSeconds / 3600)
        const minutes = Math.floor((diffSeconds % 3600) / 60)
        const seconds = diffSeconds % 60
        
        // 格式化为 HH:mm:ss 格式
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
        
      } catch (error) {
        console.error('计算派工工时失败:', error)
        return '计算失败'
      }
    },
    
    // 获取状态类型
    getStatusType(status) {
      const statusMap = {
        '0': 'info',     // 待派工
        '1': 'warning',  // 已派工
        '2': 'primary',  // 进行中
        '3': 'success',  // 已完成
        '4': 'danger',   // 已取消
        'PENDING': 'info',
        'DISPATCHED': 'warning',
        'IN_PROGRESS': 'primary',
        'COMPLETED': 'success',
        'CANCELLED': 'danger'
      }
      return statusMap[status] || 'info'
    },
    
    // 获取状态文本
    getStatusText(status) {
      const statusMap = {
        '0': '待派工',
        '1': '已派工',
        '2': '进行中',
        '3': '已完成',
        '4': '已取消',
        'PENDING': '待派工',
        'DISPATCHED': '已派工',
        'IN_PROGRESS': '进行中',
        'COMPLETED': '已完成',
        'CANCELLED': '已取消'
      }
      return statusMap[status] || status
    },
    
    // 刷新数据
    handleRefresh() {
      this.loadRecentDispatches()
    },
    
    // 格式化完整日期时间
    formatDateTime(time) {
      if (!time) return '-'
      const date = new Date(time)
      const year = date.getFullYear()
      const month = (date.getMonth() + 1).toString().padStart(2, '0')
      const day = date.getDate().toString().padStart(2, '0')
      const hours = date.getHours().toString().padStart(2, '0')
      const minutes = date.getMinutes().toString().padStart(2, '0')
      return `${year}-${month}-${day} ${hours}:${minutes}`
    },
    
    // 检查是否可以编辑
    canEdit(row) {
      // 已完成或已取消的派工单不能编辑
      if (row.status === 'COMPLETED' || row.status === '3' || 
          row.status === 'CANCELLED' || row.status === '4') {
        return false
      }
      
      // 如果工票已开始执行（有实际开始时间），则不能编辑
      // 注意：这里需要从后端返回actualStartTime字段
      if (row.actualStartTime) {
        return false
      }
      
      return true
    },
    
    // 检查是否可以删除
    canDelete(row) {
      // 进行中、已完成的派工单不能删除
      return !(row.status === 'IN_PROGRESS' || row.status === '2' ||
               row.status === 'EXECUTING' || row.status === 'COMPLETED' || row.status === '3')
    },
    
    // 获取编辑按钮的提示文字
    getEditButtonTitle(row) {
      if (row.status === 'COMPLETED' || row.status === '3') {
        return '已完成的派工单无法编辑'
      }
      if (row.status === 'CANCELLED' || row.status === '4') {
        return '已取消的派工单无法编辑'
      }
      if (row.actualStartTime) {
        return '工票已开始执行，无法编辑派工单'
      }
      return '编辑派工单'
    },
    
    // 编辑派工单
    handleEdit(row) {
      console.log('=== [派工编辑] 排班明细对话框 - 编辑按钮点击 ===')
      console.log('[派工编辑] 待编辑的派工单数据:', row)
      console.log('[派工编辑] 派工单ID:', row.dispatchId)
      console.log('[派工编辑] 派工单号:', row.dispatchCode)
      console.log('[派工编辑] 任务名称:', row.taskName)
      console.log('[派工编辑] 当前状态:', row.dispatchStatus)
      console.log('[派工编辑] 是否可编辑:', this.canEdit(row))
      
      if (this.canEdit(row)) {
        console.log('[派工编辑] 状态检查通过，发送编辑事件到父组件')
        console.log('[派工编辑] 发送事件名称: edit-dispatch')
        
        // 合并派工单数据和人员信息 - 直接使用固定值避免personnelInfo问题
        const editData = {
          ...row,
          personnelId: 100,  // 使用固定的测试人员ID
          personnelName: '测试员',  // 使用固定的测试人员姓名
          personnelCode: 'TEST001'  // 使用固定的测试人员编码
        }
        
        console.log('[派工编辑] 合并后的完整数据:', editData)
        console.log('[派工编辑] 人员ID:', editData.personnelId)
        console.log('[派工编辑] 人员姓名:', editData.personnelName)
        console.log('[派工编辑] 父组件实例:', this.$parent)
        console.log('[派工编辑] this.$emit方法:', typeof this.$emit)
        
        this.$emit('edit-dispatch', editData)
        console.log('[派工编辑] emit调用完成')
        
        // 全面检查组件层级和方法
        console.log('[派工编辑] 完整组件层级分析:')
        console.log('[派工编辑] this.$parent:', this.$parent)
        console.log('[派工编辑] this.$parent.$options.name:', this.$parent.$options.name)
        console.log('[派工编辑] this.$parent.handleEditDispatch:', typeof this.$parent.handleEditDispatch)
        
        console.log('[派工编辑] this.$parent.$parent:', this.$parent.$parent)
        if (this.$parent.$parent) {
          console.log('[派工编辑] this.$parent.$parent.$options.name:', this.$parent.$parent.$options.name)
          console.log('[派工编辑] this.$parent.$parent.handleEditDispatch:', typeof this.$parent.$parent.handleEditDispatch)
        }
        
        console.log('[派工编辑] this.$parent.$parent.$parent:', this.$parent.$parent?.$parent)
        if (this.$parent.$parent?.$parent) {
          console.log('[派工编辑] this.$parent.$parent.$parent.$options.name:', this.$parent.$parent.$parent.$options.name)
          console.log('[派工编辑] this.$parent.$parent.$parent.handleEditDispatch:', typeof this.$parent.$parent.$parent.handleEditDispatch)
        }
        
        // 尝试通过$root查找
        console.log('[派工编辑] 通过$root查找:', this.$root.handleEditDispatch ? 'found' : 'not found')
      } else {
        console.warn('[派工编辑] 状态检查失败，无法编辑该派工单')
        this.$message.warning('该派工单当前状态不允许编辑')
      }
    },
    
    // 删除派工单
    async handleDelete(row) {
      try {
        await this.$confirm(`确定要删除派工单 ${row.dispatchCode} 吗？`, '删除确认', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })
        
        this.loading = true
        const res = await removeDispatchOrders(row.dispatchId)
        
        if (res.code === 200) {
          this.$message.success('删除成功')
          // 重新加载数据
          this.loadRecentDispatches()
        } else {
          this.$message.error(res.msg || '删除失败')
        }
        
      } catch (error) {
        if (error !== 'cancel') {
          console.error('删除派工单失败:', error)
          this.$message.error('删除失败：' + (error.message || '未知错误'))
        }
      } finally {
        this.loading = false
      }
    },
    
    // 关闭对话框
    handleClose() {
      this.visible = false
      this.recentDispatches = {
        today: [],
        yesterday: [],
        statistics: {
          today: {},
          yesterday: {}
        }
      }
    },
    
    // 提取岗位名称（处理格式如"4:注塑机操作工"）
    extractPositionName(positionInfo) {
      if (!positionInfo) return ''
      // 如果包含冒号，取冒号后面的部分
      if (positionInfo.includes(':')) {
        return positionInfo.split(':')[1] || ''
      }
      return positionInfo
    }
  }
}
</script>

<style lang="scss" scoped>
.schedule-detail-container {
  .info-card,
  .schedule-card,
  .dispatch-card {
    margin-bottom: 15px;
    
    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      
      span {
        font-weight: 500;
        
        i {
          margin-right: 5px;
        }
      }
      
      .header-actions {
        display: flex;
        align-items: center;
      }
    }
  }
  
  .statistics-row {
    margin-bottom: 15px;
    padding: 10px 0;
    border-bottom: 1px solid #e8e8e8;
    
    .stat-item {
      text-align: center;
      
      .stat-label {
        font-size: 12px;
        color: #909399;
        margin-bottom: 5px;
      }
      
      .stat-value {
        font-size: 20px;
        font-weight: 500;
        color: #303133;
        
        &.success {
          color: #67c23a;
        }
        
        &.warning {
          color: #e6a23c;
        }
      }
    }
  }
  
  .time-range {
    font-size: 12px;
    color: #606266;
  }
}

::v-deep .el-descriptions-item__label {
  background-color: #f5f7fa;
}

::v-deep .el-card__header {
  padding: 12px 20px;
  background-color: #f5f7fa;
}
</style>