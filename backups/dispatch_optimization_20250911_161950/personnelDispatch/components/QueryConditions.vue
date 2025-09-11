<template>
  <el-card class="query-conditions-card">
    <div slot="header" class="card-header">
      <span>查询条件</span>
      <div class="card-actions">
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
      label-width="100px"
      v-show="isExpanded"
    >
      <!-- 第一行 -->
      <div class="query-row">
        <el-form-item label="车间" prop="workshopId">
          <el-select 
            v-model="queryForm.workshopId" 
            placeholder="全部车间(可选)" 
            clearable
            filterable
            @change="handleWorkshopChange"
            style="width: 160px"
          >
            <el-option 
              v-for="workshop in workshopList" 
              :key="workshop.workshopId" 
              :label="`${workshop.workshopCode} - ${workshop.workshopName}`" 
              :value="workshop.workshopId" 
            />
          </el-select>
        </el-form-item>
        
        <el-form-item label="工作中心" prop="workCenterId">
          <el-select 
            v-model="queryForm.workCenterId" 
            placeholder="全部工作中心(可选)" 
            clearable
            filterable
            style="width: 160px"
          >
            <el-option 
              v-for="center in workCenterList" 
              :key="center.workstationId" 
              :label="`${center.workstationCode} - ${center.workstationName}`" 
              :value="center.workstationId" 
            />
          </el-select>
        </el-form-item>
        
        <el-form-item label="工单编号" prop="workorderCode">
          <el-input 
            v-model="queryForm.workorderCode" 
            placeholder="请输入工单编号" 
            clearable 
            style="width: 160px"
            @keyup.enter.native="handleQuery"
          />
        </el-form-item>
        
        <el-form-item label="工单名称" prop="workorderName">
          <el-input 
            v-model="queryForm.workorderName" 
            placeholder="请输入工单名称" 
            clearable 
            style="width: 160px"
            @keyup.enter.native="handleQuery"
          />
        </el-form-item>
      </div>
      
      <!-- 第二行 -->
      <div class="query-row">
        <el-form-item label="产品编号" prop="productCode">
          <el-input 
            v-model="queryForm.productCode" 
            placeholder="请输入产品编号" 
            clearable 
            style="width: 160px"
            @keyup.enter.native="handleQuery"
          />
        </el-form-item>
        
        <el-form-item label="产品名称" prop="productName">
          <el-input 
            v-model="queryForm.productName" 
            placeholder="请输入产品名称" 
            clearable 
            style="width: 160px"
            @keyup.enter.native="handleQuery"
          />
        </el-form-item>
        
        <el-form-item label="工序编号" prop="processCode">
          <el-input 
            v-model="queryForm.processCode" 
            placeholder="请输入工序编号" 
            clearable 
            style="width: 160px"
            @keyup.enter.native="handleQuery"
          />
        </el-form-item>
        
        <el-form-item label="工序名称" prop="processName">
          <el-input 
            v-model="queryForm.processName" 
            placeholder="请输入工序名称" 
            clearable 
            style="width: 160px"
            @keyup.enter.native="handleQuery"
          />
        </el-form-item>
      </div>
      
      <!-- 操作按钮 -->
      <div class="query-buttons">
        <el-button type="primary" @click="handleQuery" :loading="queryLoading">
          <i class="el-icon-search"></i> 搜索
        </el-button>
        <el-button @click="handleReset">
          <i class="el-icon-refresh"></i> 重置
        </el-button>
      </div>
    </el-form>
  </el-card>
</template>

<script>
import { getWorkshopList, getWorkCenterList } from '@/api/mes/personnelDispatch'

export default {
  name: 'QueryConditions',
  data() {
    return {
      // 表单数据
      queryForm: {
        workshopId: null,
        workCenterId: null,
        workorderCode: null,
        workorderName: null,
        productCode: null,
        productName: null,
        processCode: null,
        processName: null
      },
      
      // 下拉选项数据
      workshopList: [],
      workCenterList: [],
      
      // UI状态
      isExpanded: true,
      queryLoading: false
    }
  },
  
  created() {
    this.loadWorkshops()
  },
  
  methods: {
    /**
     * 加载车间列表
     */
    async loadWorkshops() {
      try {
        const response = await getWorkshopList()
        this.workshopList = response.data || []
      } catch (error) {
        console.error('加载车间列表失败:', error)
      }
    },
    
    /**
     * 加载工作中心列表（实际为工位列表）
     */
    async loadWorkCenters(workshopId) {
      try {
        const response = await getWorkCenterList(workshopId)
        // 处理工位数据，将其作为工作中心使用
        const workstations = response.rows || response.data || []
        this.workCenterList = workstations.filter(ws => ws.workshopId === workshopId)
      } catch (error) {
        console.error('加载工作中心列表失败:', error)
        this.workCenterList = []
      }
    },
    
    /**
     * 车间变化事件
     */
    handleWorkshopChange() {
      // 清空工作中心选择
      this.queryForm.workCenterId = null
      this.workCenterList = []
      
      // 如果选择了车间，加载对应的工作中心
      if (this.queryForm.workshopId) {
        this.loadWorkCenters(this.queryForm.workshopId)
      }
    },
    
    /**
     * 执行查询
     */
    handleQuery() {
      // 不强制要求任何条件，支持全量查询或按条件查询
      this.queryLoading = true
      
      // 发送查询事件
      this.$emit('query', { ...this.queryForm })
      
      // 模拟查询延迟
      setTimeout(() => {
        this.queryLoading = false
      }, 1000)
    },
    
    /**
     * 重置表单
     */
    handleReset() {
      this.$refs.queryForm.resetFields()
      this.queryForm = {
        workshopId: null,
        workCenterId: null,
        workorderCode: null,
        workorderName: null,
        productCode: null,
        productName: null,
        processCode: null,
        processName: null
      }
      this.workCenterList = []
      
      // 发送重置事件
      this.$emit('reset')
    },
    
    /**
     * 切换展开/收起状态
     */
    toggleExpand() {
      this.isExpanded = !this.isExpanded
    },
    
    /**
     * 获取当前查询参数
     */
    getQueryParams() {
      return { ...this.queryForm }
    },
    
    /**
     * 设置查询参数
     */
    setQueryParams(params) {
      this.queryForm = { ...this.queryForm, ...params }
      
      // 如果设置了车间，需要加载工作中心
      if (params.workshopId) {
        this.loadWorkCenters(params.workshopId)
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.query-conditions-card {
  margin-bottom: 20px;
  
  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    
    .card-actions {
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
      margin-right: 20px;
      margin-bottom: 10px;
    }
  }
  
  .query-buttons {
    display: flex;
    justify-content: flex-start;
    align-items: center;
    padding-top: 10px;
    
    .el-button {
      margin-right: 10px;
    }
  }
}

// 响应式设计
@media (max-width: 1200px) {
  .query-row {
    .el-form-item {
      width: calc(50% - 10px);
      margin-right: 10px;
      
      :deep(.el-select),
      :deep(.el-input) {
        width: 100% !important;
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
      
      :deep(.el-select),
      :deep(.el-input) {
        width: 100% !important;
      }
    }
  }
}
</style>