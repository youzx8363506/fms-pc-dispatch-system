<template>
  <div class="work-ticket-container">
    <div class="ticket-header">
      <h4>工票详情列表</h4>
      <div class="header-actions">
        <el-button-group size="small">
          <el-button @click="refreshData" :loading="loading">
            <i class="el-icon-refresh"></i> 刷新
          </el-button>
          <el-button @click="exportTickets" :disabled="workTicketList.length === 0">
            <i class="el-icon-download"></i> 导出
          </el-button>
        </el-button-group>
      </div>
    </div>
    
    <!-- 查询条件 -->
    <TicketQueryConditions 
      @query="handleTicketQuery"
      @reset="handleTicketReset"
      :loading="loading"
    />
    
    <!-- 工票表格 -->\n    <div class="ticket-table-container">
      <el-table
        :data="workTicketList"
        size="small"
        border
        stripe
        height="400"
        v-loading="loading"
        element-loading-text="加载工票数据..."
        @selection-change="handleSelectionChange"
        @row-click="handleRowClick"
        @sort-change="handleSortChange"
      >
        <el-table-column type="selection" width="50" align="center" />
        
        <el-table-column type="index" label="序号" width="60" align="center" />
        
        <el-table-column label="工票编码" prop="ticketCode" width="140" align="center" sortable>
          <template slot-scope="scope">
            <el-link type="primary" @click="handleTicketDetail(scope.row)">
              {{ scope.row.ticketCode }}
            </el-link>
          </template>
        </el-table-column>
        
        <el-table-column label="任务编码" prop="taskCode" width="120" align="center" />
        
        <el-table-column label="任务名称" prop="taskName" width="150" align="center" show-overflow-tooltip />
        
        <el-table-column label="工单信息" width="200" align="center">
          <template slot-scope="scope">
            <div>
              <div class="workorder-code">{{ scope.row.workorderCode }}</div>
              <div class="workorder-name">{{ scope.row.workorderName }}</div>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column label="产品信息" width="200" align="center">
          <template slot-scope="scope">
            <div>
              <div class="product-code">{{ scope.row.productCode }}</div>
              <div class="product-name">{{ scope.row.productName }}</div>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column label="工序名称" prop="processName" width="120" align="center" />
        
        <el-table-column label="数量" width="100" align="center">
          <template slot-scope="scope">
            <span>{{ scope.row.planQuantity }} {{ scope.row.unitOfMeasure }}</span>
          </template>
        </el-table-column>
        
        <el-table-column label="工位" prop="workstationName" width="120" align="center" show-overflow-tooltip />
        
        <el-table-column label="人员" prop="personnelName" width="100" align="center">
          <template slot-scope="scope">
            <el-tag v-if="scope.row.personnelName" size="mini" type="success">
              {{ scope.row.personnelName }}
            </el-tag>
            <span v-else>-</span>
          </template>
        </el-table-column>
        
        <el-table-column label="优先级" prop="priorityLevel" width="80" align="center" sortable>
          <template slot-scope="scope">
            <el-tag 
              :type="getPriorityType(scope.row.priorityLevel)" 
              size="mini"
            >
              {{ getPriorityText(scope.row.priorityLevel) }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column label="状态" prop="ticketStatus" width="90" align="center">
          <template slot-scope="scope">
            <el-tag 
              :type="getTicketStatusType(scope.row.ticketStatus)" 
              size="mini"
            >
              {{ getTicketStatusText(scope.row.ticketStatus) }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column label="计划开始" prop="expectStartTime" width="140" align="center" sortable>
          <template slot-scope="scope">
            {{ formatDateTime(scope.row.expectStartTime) }}
          </template>
        </el-table-column>
        
        <el-table-column label="计划结束" prop="expectEndTime" width="140" align="center" sortable>
          <template slot-scope="scope">
            {{ formatDateTime(scope.row.expectEndTime) }}
          </template>
        </el-table-column>
        
        <el-table-column label="实际开始" prop="actualStartTime" width="140" align="center">
          <template slot-scope="scope">
            {{ formatDateTime(scope.row.actualStartTime) }}
          </template>
        </el-table-column>
        
        <el-table-column label="实际结束" prop="actualEndTime" width="140" align="center">
          <template slot-scope="scope">
            {{ formatDateTime(scope.row.actualEndTime) }}
          </template>
        </el-table-column>
        
        <el-table-column label="创建时间" prop="createTime" width="140" align="center" sortable>
          <template slot-scope="scope">
            {{ formatDateTime(scope.row.createTime) }}
          </template>
        </el-table-column>
        
        <el-table-column label="备注" prop="remark" width="150" align="center" show-overflow-tooltip />
        
        <el-table-column label="操作" width="160" align="center" fixed="right">
          <template slot-scope="scope">
            <el-button-group size="mini">
              <el-button 
                type="primary" 
                @click="handleDispatch(scope.row)"
                :disabled="!canDispatch(scope.row)"
                v-if="showDispatchButton(scope.row)"
              >
                派工
              </el-button>
              <el-button 
                type="success" 
                @click="handleStartWork(scope.row)"
                :disabled="!canStartWork(scope.row)"
                v-if="showStartButton(scope.row)"
              >
                开始
              </el-button>
              <el-button 
                type="warning" 
                @click="handleCompleteWork(scope.row)"
                :disabled="!canComplete(scope.row)"
                v-if="showCompleteButton(scope.row)"
              >
                完成
              </el-button>
              <el-button 
                type="info" 
                @click="handleTicketDetail(scope.row)"
              >
                详情
              </el-button>
            </el-button-group>
          </template>
        </el-table-column>
      </el-table>
      
      <!-- 分页 -->
      <pagination
        v-show="total > 0"
        :total="total"
        :page.sync="queryParams.pageNum"
        :limit.sync="queryParams.pageSize"
        @pagination="getWorkTicketList"
        style="margin-top: 15px"
      />
    </div>
    
    <!-- 统计信息 -->
    <div class="ticket-statistics">
      <div class="stat-item">
        <span class="stat-label">总数:</span>
        <span class="stat-value">{{ total }}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">已创建:</span>
        <span class="stat-value stat-created">{{ getStatusCount('CREATED') }}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">已发放:</span>
        <span class="stat-value stat-issued">{{ getStatusCount('ISSUED') }}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">已回收:</span>
        <span class="stat-value stat-recalled">{{ getStatusCount('RECALLED') }}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">已完成:</span>
        <span class="stat-value stat-completed">{{ getStatusCount('COMPLETED') }}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">已选择:</span>
        <span class="stat-value stat-selected">{{ selectedTickets.length }}</span>
      </div>
    </div>
    
    <!-- 工票详情弹窗 -->
    <WorkTicketDetailDialog 
      v-if="ticketDetailVisible"
      :visible.sync="ticketDetailVisible"
      :ticket-info="selectedTicket"
    />
  </div>
</template>

<script>
import { parseTime } from '@/utils'
import TicketQueryConditions from './TicketQueryConditions'
import WorkTicketDetailDialog from './WorkTicketDetailDialog'

export default {
  name: 'WorkTicketList',
  components: {
    TicketQueryConditions,
    WorkTicketDetailDialog
  },
  props: {
    workTicketList: {
      type: Array,
      default: () => []
    },
    total: {
      type: Number,
      default: 0
    },
    loading: {
      type: Boolean,
      default: false
    }
  },
  
  data() {
    return {
      selectedTickets: [],
      queryParams: {
        pageNum: 1,
        pageSize: 20,
        orderByColumn: 'create_time',
        isAsc: 'desc'
      },
      ticketDetailVisible: false,
      selectedTicket: null
    }
  },
  
  computed: {
    /**
     * 获取指定状态的工票数量
     */
    getStatusCount() {
      return (status) => {
        return this.workTicketList.filter(ticket => ticket.ticketStatus === status).length
      }
    }
  },
  
  methods: {
    /**
     * 格式化日期时间
     */
    formatDateTime(dateTime) {
      return dateTime ? parseTime(dateTime, '{y}-{m}-{d} {h}:{i}') : '-'
    },
    
    /**
     * 获取优先级类型
     */
    getPriorityType(priority) {
      const typeMap = {
        1: 'danger',   // 紧急
        2: 'warning',  // 高
        3: 'primary',  // 中
        4: 'info',     // 低
        5: 'success'   // 最低
      }
      return typeMap[priority] || 'info'
    },
    
    /**
     * 获取优先级文本
     */
    getPriorityText(priority) {
      const textMap = {
        1: '紧急',
        2: '高',
        3: '中',
        4: '低',
        5: '最低'
      }
      return textMap[priority] || priority
    },
    
    /**
     * 获取工票状态类型
     */
    getTicketStatusType(status) {
      const statusMap = {
        'CREATED': 'info',
        'ISSUED': 'primary',
        'RECALLED': 'warning',
        'COMPLETED': 'success'
      }
      return statusMap[status] || 'info'
    },
    
    /**
     * 获取工票状态文本
     */
    getTicketStatusText(status) {
      const statusMap = {
        'CREATED': '已创建',
        'ISSUED': '已发放',
        'RECALLED': '已回收',
        'COMPLETED': '已完成'
      }
      return statusMap[status] || status
    },
    
    /**
     * 判断是否可以派工
     */
    canDispatch(ticket) {
      return ticket.ticketStatus === 'CREATED' && !ticket.personnelId
    },
    
    /**
     * 判断是否可以开始工作
     */
    canStartWork(ticket) {
      return ticket.ticketStatus === 'ISSUED' && ticket.personnelId
    },
    
    /**
     * 判断是否可以完成工作
     */
    canComplete(ticket) {
      return ticket.ticketStatus === 'ISSUED' && ticket.actualStartTime
    },
    
    /**
     * 显示派工按钮
     */
    showDispatchButton(ticket) {
      return ['CREATED'].includes(ticket.ticketStatus)
    },
    
    /**
     * 显示开始按钮
     */
    showStartButton(ticket) {
      return ['ISSUED'].includes(ticket.ticketStatus)
    },
    
    /**
     * 显示完成按钮
     */
    showCompleteButton(ticket) {
      return ['ISSUED'].includes(ticket.ticketStatus) && ticket.actualStartTime
    },
    
    /**
     * 处理工票查询
     */
    handleTicketQuery(queryData) {
      this.queryParams = { ...this.queryParams, ...queryData, pageNum: 1 }
      this.$emit('ticket-query', this.queryParams)
    },
    
    /**
     * 处理查询重置
     */
    handleTicketReset() {
      this.queryParams = {
        pageNum: 1,
        pageSize: 20,
        orderByColumn: 'create_time',
        isAsc: 'desc'
      }
      this.$emit('ticket-reset')
    },
    
    /**
     * 处理选择变化
     */
    handleSelectionChange(selection) {
      this.selectedTickets = selection
      this.$emit('ticket-selection-change', selection)
    },
    
    /**
     * 处理行点击
     */
    handleRowClick(row) {
      this.$emit('ticket-row-click', row)
    },
    
    /**
     * 处理排序变化
     */
    handleSortChange({ column, prop, order }) {
      this.queryParams.orderByColumn = prop
      this.queryParams.isAsc = order === 'ascending' ? 'asc' : 'desc'
      this.getWorkTicketList()
    },
    
    /**
     * 获取工票列表
     */
    getWorkTicketList() {
      this.$emit('get-ticket-list', this.queryParams)
    },
    
    /**
     * 处理派工
     */
    handleDispatch(ticket) {
      if (!this.canDispatch(ticket)) {
        this.$modal.msgWarning('当前工票状态不允许派工操作')
        return
      }
      
      this.$emit('dispatch-ticket', ticket)
    },
    
    /**
     * 处理开始工作
     */
    handleStartWork(ticket) {
      if (!this.canStartWork(ticket)) {
        this.$modal.msgWarning('当前工票状态不允许开始操作')
        return
      }
      
      this.$modal.confirm('确认开始执行此工票吗？').then(() => {
        this.$emit('start-ticket', ticket)
      }).catch(() => {})
    },
    
    /**
     * 处理完成工作
     */
    handleCompleteWork(ticket) {
      if (!this.canComplete(ticket)) {
        this.$modal.msgWarning('当前工票状态不允许完成操作')
        return
      }
      
      this.$modal.confirm('确认完成此工票吗？').then(() => {
        this.$emit('complete-ticket', ticket)
      }).catch(() => {})
    },
    
    /**
     * 处理工票详情
     */
    handleTicketDetail(ticket) {
      this.selectedTicket = ticket
      this.ticketDetailVisible = true
    },
    
    /**
     * 刷新数据
     */
    refreshData() {
      this.$emit('refresh-data')
    },
    
    /**
     * 导出工票
     */
    exportTickets() {
      this.$modal.confirm('确认导出所有工票数据吗？').then(() => {
        this.$emit('export-tickets', this.queryParams)
      }).catch(() => {})
    }
  }
}
</script>

<style lang="scss" scoped>
.work-ticket-container {
  .ticket-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 15px;
    
    h4 {
      margin: 0;
      color: #303133;
      font-size: 16px;
    }
  }
  
  .ticket-table-container {
    margin: 15px 0;
    
    :deep(.el-table) {
      .workorder-code {
        font-weight: 600;
        color: #303133;
        font-size: 12px;
      }
      
      .workorder-name {
        color: #909399;
        font-size: 11px;
        margin-top: 2px;
      }
      
      .product-code {
        font-weight: 600;
        color: #303133;
        font-size: 12px;
      }
      
      .product-name {
        color: #606266;
        font-size: 11px;
        margin-top: 2px;
      }
      
      .el-table__row {
        cursor: pointer;
        
        &:hover {
          background-color: #f5f7fa;
        }
      }
      
      .el-link {
        font-weight: 600;
      }
    }
  }
  
  .ticket-statistics {
    display: flex;
    justify-content: space-around;
    align-items: center;
    padding: 15px;
    background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
    border-radius: 6px;
    border: 1px solid #e6ebf5;
    margin-top: 15px;
    
    .stat-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      
      .stat-label {
        font-size: 12px;
        color: #909399;
        margin-bottom: 4px;
      }
      
      .stat-value {
        font-size: 16px;
        font-weight: 600;
        color: #303133;
        
        &.stat-created {
          color: #909399;
        }
        
        &.stat-issued {
          color: #409eff;
        }
        
        &.stat-recalled {
          color: #e6a23c;
        }
        
        &.stat-completed {
          color: #67c23a;
        }
        
        &.stat-selected {
          color: #f56c6c;
        }
      }
    }
  }
}

// 响应式设计
@media (max-width: 768px) {
  .ticket-statistics {
    flex-wrap: wrap;
    
    .stat-item {
      width: 33.33%;
      margin-bottom: 10px;
    }
  }
}
</style>