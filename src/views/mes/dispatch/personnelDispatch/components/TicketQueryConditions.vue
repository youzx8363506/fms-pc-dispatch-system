<template>
  <el-card class="ticket-query-card" shadow="never">
    <div slot="header" class="query-header">
      <span>工票查询条件</span>
      <div class="header-actions">
        <el-button size="small" @click="toggleExpand">
          {{ isExpanded ? '收起' : '展开' }}
          <i :class="isExpanded ? 'el-icon-arrow-up' : 'el-icon-arrow-down'"></i>
        </el-button>
      </div>
    </div>
    
    <el-form 
      :model="queryForm" 
      ref="queryForm" 
      :inline="true" 
      label-width="80px"
      v-show="isExpanded"
      size="small"
    >
      <!-- 第一行 -->
      <div class="query-row">
        <el-form-item label="工票编码" prop="ticketCode">
          <el-input 
            v-model="queryForm.ticketCode" 
            placeholder="请输入工票编码" 
            clearable 
            style="width: 140px"
            @keyup.enter.native="handleQuery"
          />
        </el-form-item>
        
        <el-form-item label="任务编码" prop="taskCode">
          <el-input 
            v-model="queryForm.taskCode" 
            placeholder="请输入任务编码" 
            clearable 
            style="width: 140px"
            @keyup.enter.native="handleQuery"
          />
        </el-form-item>
        
        <el-form-item label="工单编码" prop="workorderCode">
          <el-input 
            v-model="queryForm.workorderCode" 
            placeholder="请输入工单编码" 
            clearable 
            style="width: 140px"
            @keyup.enter.native="handleQuery"
          />
        </el-form-item>
        
        <el-form-item label="产品编码" prop="productCode">
          <el-input 
            v-model="queryForm.productCode" 
            placeholder="请输入产品编码" 
            clearable 
            style="width: 140px"
            @keyup.enter.native="handleQuery"
          />
        </el-form-item>
        
        <el-form-item label="工序名称" prop="processName">
          <el-input 
            v-model="queryForm.processName" 
            placeholder="请输入工序名称" 
            clearable 
            style="width: 140px"
            @keyup.enter.native="handleQuery"
          />
        </el-form-item>
      </div>
      
      <!-- 第二行 -->
      <div class="query-row">
        <el-form-item label="工票状态" prop="ticketStatus">
          <el-select 
            v-model="queryForm.ticketStatus" 
            placeholder="请选择工票状态" 
            clearable
            style="width: 140px"
          >
            <el-option label="已创建" value="CREATED" />
            <el-option label="已发放" value="ISSUED" />
            <el-option label="已回收" value="RECALLED" />
            <el-option label="已完成" value="COMPLETED" />
          </el-select>
        </el-form-item>
        
        <el-form-item label="优先级" prop="priorityLevel">
          <el-select 
            v-model="queryForm.priorityLevel" 
            placeholder="请选择优先级" 
            clearable
            style="width: 140px"
          >
            <el-option label="紧急" :value="1" />
            <el-option label="高" :value="2" />
            <el-option label="中" :value="3" />
            <el-option label="低" :value="4" />
            <el-option label="最低" :value="5" />
          </el-select>
        </el-form-item>
        
        <el-form-item label="工位" prop="workstationId">
          <el-select 
            v-model="queryForm.workstationId" 
            placeholder="请选择工位" 
            clearable
            filterable
            remote
            reserve-keyword
            :remote-method="remoteSearchWorkstation"
            :loading="workstationLoading"
            style="width: 140px"
          >
            <el-option 
              v-for="station in workstationList" 
              :key="station.workstationId" 
              :label="`${station.workstationCode} - ${station.workstationName}`" 
              :value="station.workstationId" 
            />
          </el-select>
        </el-form-item>
        
        <el-form-item label="执行人员" prop="personnelId">
          <el-select 
            v-model="queryForm.personnelId" 
            placeholder="请选择人员" 
            clearable
            filterable
            remote
            reserve-keyword
            :remote-method="remoteSearchPersonnel"
            :loading="personnelLoading"
            style="width: 140px"
          >
            <el-option 
              v-for="personnel in personnelList" 
              :key="personnel.personnelId" 
              :label="`${personnel.personnelCode || personnel.personnelId} - ${personnel.personnelName}`" 
              :value="personnel.personnelId" 
            />
          </el-select>
        </el-form-item>
        
        <el-form-item label="创建时间" prop="createTimeRange">
          <el-date-picker
            v-model="queryForm.createTimeRange"
            type="datetimerange"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            format="yyyy-MM-dd HH:mm"
            value-format="yyyy-MM-dd HH:mm:ss"
            style="width: 320px"
          />
        </el-form-item>
      </div>
      
      <!-- 操作按钮 -->
      <div class="query-buttons">
        <el-button type="primary" @click="handleQuery" :loading="loading">
          <i class="el-icon-search"></i> 搜索
        </el-button>
        <el-button @click="handleReset">
          <i class="el-icon-refresh"></i> 重置
        </el-button>
        <el-button type="info" @click="handleAdvancedQuery">
          <i class="el-icon-s-operation"></i> 高级查询
        </el-button>
      </div>
    </el-form>
    
    <!-- 快捷筛选 -->
    <div class="quick-filters" v-show="isExpanded">
      <span class="filter-label">快捷筛选:</span>
      <el-button-group size="mini">
        <el-button 
          @click="quickFilter('today')"
          :type="quickFilterType === 'today' ? 'primary' : ''"
        >
          今日工票
        </el-button>
        <el-button 
          @click="quickFilter('pending')"
          :type="quickFilterType === 'pending' ? 'primary' : ''"
        >
          待派工
        </el-button>
        <el-button 
          @click="quickFilter('issued')"
          :type="quickFilterType === 'issued' ? 'primary' : ''"
        >
          已发放
        </el-button>
        <el-button 
          @click="quickFilter('urgent')"
          :type="quickFilterType === 'urgent' ? 'primary' : ''"
        >
          紧急工票
        </el-button>
        <el-button 
          @click="quickFilter('overtime')"
          :type="quickFilterType === 'overtime' ? 'primary' : ''"
        >
          超期工票
        </el-button>
        <el-button 
          @click="quickFilter('all')"
          :type="quickFilterType === 'all' ? 'primary' : ''"
        >
          全部
        </el-button>
      </el-button-group>
    </div>
  </el-card>
</template>

<script>
import { getWorkstationList, getPersonnelList } from '@/api/mes/personnelDispatch'

export default {
  name: 'TicketQueryConditions',
  props: {
    loading: {
      type: Boolean,
      default: false
    }
  },
  
  data() {
    return {
      // 查询表单
      queryForm: {
        ticketCode: null,
        taskCode: null,
        workorderCode: null,
        productCode: null,
        processName: null,
        ticketStatus: null,
        priorityLevel: null,
        workstationId: null,
        personnelId: null,
        createTimeRange: []
      },
      
      // 下拉选项
      workstationList: [],
      personnelList: [],
      allWorkstationList: [], // 完整工位列表
      allPersonnelList: [], // 完整人员列表
      
      // UI状态
      isExpanded: true,
      quickFilterType: 'all',
      workstationLoading: false,
      personnelLoading: false
    }
  },
  
  created() {
    this.loadOptions()
  },
  
  methods: {
    /**
     * 加载选项数据
     */
    async loadOptions() {
      try {
        const [workstationRes, personnelRes] = await Promise.all([
          getWorkstationList(),
          getPersonnelList()
        ])
        
        this.allWorkstationList = workstationRes.data || workstationRes.rows || []
        this.allPersonnelList = personnelRes.data || []
        
        // 初始显示前20条
        this.workstationList = this.allWorkstationList.slice(0, 20)
        this.personnelList = this.allPersonnelList.slice(0, 20)
      } catch (error) {
        console.error('加载选项数据失败:', error)
      }
    },
    
    /**
     * 切换展开状态
     */
    toggleExpand() {
      this.isExpanded = !this.isExpanded
    },
    
    /**
     * 处理查询
     */
    handleQuery() {
      const queryParams = { ...this.queryForm }
      
      // 处理时间范围
      if (queryParams.createTimeRange && queryParams.createTimeRange.length === 2) {
        queryParams.createTimeStart = queryParams.createTimeRange[0]
        queryParams.createTimeEnd = queryParams.createTimeRange[1]
      }
      delete queryParams.createTimeRange
      
      this.$emit('query', queryParams)
    },
    
    /**
     * 处理重置
     */
    handleReset() {
      this.$refs.queryForm.resetFields()
      this.queryForm = {
        ticketCode: null,
        taskCode: null,
        workorderCode: null,
        productCode: null,
        processName: null,
        ticketStatus: null,
        priorityLevel: null,
        workstationId: null,
        personnelId: null,
        createTimeRange: []
      }
      this.quickFilterType = 'all'
      this.$emit('reset')
    },
    
    /**
     * 高级查询
     */
    handleAdvancedQuery() {
      this.$modal.msgInfo('高级查询功能开发中...')
    },
    
    /**
     * 快捷筛选
     */
    quickFilter(type) {
      this.quickFilterType = type
      
      // 重置表单
      this.handleReset()
      
      const today = new Date()
      const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0)
      const todayEnd = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59)
      
      switch (type) {
        case 'today':
          this.queryForm.createTimeRange = [
            this.formatDateTime(todayStart),
            this.formatDateTime(todayEnd)
          ]
          break
          
        case 'pending':
          this.queryForm.ticketStatus = 'CREATED'
          break
          
        case 'issued':
          this.queryForm.ticketStatus = 'ISSUED'
          break
          
        case 'urgent':
          this.queryForm.priorityLevel = 1
          break
          
        case 'overtime':
          // 计划结束时间小于当前时间且未完成的工票
          this.queryForm.ticketStatus = 'ISSUED'
          // 这里需要后端支持超期查询逻辑
          break
          
        case 'all':
        default:
          // 保持默认状态
          break
      }
      
      this.handleQuery()
    },
    
    /**
     * 格式化日期时间
     */
    formatDateTime(date) {
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      const hours = String(date.getHours()).padStart(2, '0')
      const minutes = String(date.getMinutes()).padStart(2, '0')
      const seconds = String(date.getSeconds()).padStart(2, '0')
      
      return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
    },
    
    /**
     * 获取查询参数
     */
    getQueryParams() {
      const params = { ...this.queryForm }
      
      // 处理时间范围
      if (params.createTimeRange && params.createTimeRange.length === 2) {
        params.createTimeStart = params.createTimeRange[0]
        params.createTimeEnd = params.createTimeRange[1]
      }
      delete params.createTimeRange
      
      return params
    },
    
    /**
     * 设置查询参数
     */
    setQueryParams(params) {
      this.queryForm = { ...this.queryForm, ...params }
    },
    
    /**
     * 工位远程搜索
     */
    remoteSearchWorkstation(query) {
      this.workstationLoading = true
      if (query !== '') {
        setTimeout(() => {
          this.workstationList = this.allWorkstationList.filter(item => {
            const code = item.workstationCode || ''
            const name = item.workstationName || ''
            return code.toLowerCase().includes(query.toLowerCase()) ||
                   name.toLowerCase().includes(query.toLowerCase())
          })
          this.workstationLoading = false
        }, 200)
      } else {
        this.workstationList = this.allWorkstationList.slice(0, 20)
        this.workstationLoading = false
      }
    },
    
    /**
     * 人员远程搜索
     */
    remoteSearchPersonnel(query) {
      this.personnelLoading = true
      if (query !== '') {
        setTimeout(() => {
          this.personnelList = this.allPersonnelList.filter(item => {
            const code = item.personnelCode || item.personnelId || ''
            const name = item.personnelName || ''
            return code.toString().toLowerCase().includes(query.toLowerCase()) ||
                   name.toLowerCase().includes(query.toLowerCase())
          })
          this.personnelLoading = false
        }, 200)
      } else {
        this.personnelList = this.allPersonnelList.slice(0, 20)
        this.personnelLoading = false
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.ticket-query-card {
  margin-bottom: 15px;
  
  .query-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    
    .header-actions {
      .el-button {
        padding: 5px 10px;
      }
    }
  }
  
  .query-row {
    display: flex;
    flex-wrap: wrap;
    margin-bottom: 10px;
    
    .el-form-item {
      margin-right: 15px;
      margin-bottom: 10px;
    }
  }
  
  .query-buttons {
    display: flex;
    justify-content: flex-start;
    align-items: center;
    padding-top: 10px;
    border-top: 1px solid #e6ebf5;
    margin-top: 15px;
    
    .el-button {
      margin-right: 10px;
    }
  }
  
  .quick-filters {
    display: flex;
    align-items: center;
    margin-top: 15px;
    padding-top: 15px;
    border-top: 1px solid #f0f0f0;
    
    .filter-label {
      color: #606266;
      font-size: 14px;
      margin-right: 10px;
      white-space: nowrap;
    }
    
    .el-button-group {
      flex: 1;
    }
  }
}

// 响应式设计
@media (max-width: 1400px) {
  .query-row {
    .el-form-item {
      width: calc(20% - 12px);
      margin-right: 12px;
      
      :deep(.el-select),
      :deep(.el-input) {
        width: 100% !important;
      }
      
      :deep(.el-date-editor) {
        width: 100% !important;
      }
    }
  }
}

@media (max-width: 1200px) {
  .query-row {
    .el-form-item {
      width: calc(25% - 12px);
      
      &:nth-child(4n) {
        margin-right: 0;
      }
    }
  }
  
  .quick-filters {
    flex-direction: column;
    align-items: flex-start;
    
    .filter-label {
      margin-bottom: 10px;
    }
    
    .el-button-group {
      width: 100%;
      display: flex;
      flex-wrap: wrap;
      
      .el-button {
        flex: 1;
        margin-bottom: 5px;
      }
    }
  }
}

@media (max-width: 768px) {
  .query-row {
    flex-direction: column;
    
    .el-form-item {
      width: 100%;
      margin-right: 0;
    }
  }
  
  .query-buttons {
    flex-wrap: wrap;
    
    .el-button {
      margin-bottom: 10px;
    }
  }
}
</style>