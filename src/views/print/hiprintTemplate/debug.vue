<template>
  <div class="app-container">
    <h2>模板列表调试页面</h2>
    
    <el-card style="margin: 20px 0;">
      <h3>数据加载状态</h3>
      <p>Loading: <span :style="{ color: loading ? 'orange' : 'green' }">{{ loading ? '加载中...' : '已完成' }}</span></p>
      <p>模板数量: <span style="color: blue;">{{ templateList.length }}</span></p>
      <p>Total: <span style="color: blue;">{{ total }}</span></p>
      <el-button @click="refreshData" type="primary">刷新数据</el-button>
    </el-card>

    <el-card style="margin: 20px 0;">
      <h3>原始API响应数据</h3>
      <pre style="background: #f5f5f5; padding: 10px; max-height: 300px; overflow-y: auto;">{{ apiResponse }}</pre>
    </el-card>

    <el-card style="margin: 20px 0;">
      <h3>模板列表数据</h3>
      <el-table :data="templateList" border style="width: 100%">
        <el-table-column prop="templateId" label="模板ID" width="80" />
        <el-table-column prop="templateCode" label="模板编码" width="150" />
        <el-table-column prop="templateName" label="模板名称" width="200" />
        <el-table-column prop="businessType" label="业务类型" width="120" />
        <el-table-column prop="status" label="状态" width="80" />
      </el-table>
    </el-card>

    <el-card style="margin: 20px 0;" v-if="errorMessage">
      <h3 style="color: red;">错误信息</h3>
      <pre style="background: #ffe6e6; padding: 10px; color: red;">{{ errorMessage }}</pre>
    </el-card>
  </div>
</template>

<script>
import { listHiprintTemplate } from "@/api/print/hiprintTemplate"

export default {
  name: "HiprintTemplateDebug",
  data() {
    return {
      loading: false,
      templateList: [],
      total: 0,
      apiResponse: '暂无数据',
      errorMessage: ''
    }
  },
  mounted() {
    this.loadData()
  },
  methods: {
    async loadData() {
      this.loading = true
      this.errorMessage = ''
      
      try {
        console.log('开始加载模板列表数据...')
        const response = await listHiprintTemplate({ 
          pageNum: 1, 
          pageSize: 10 
        })
        
        console.log('API响应:', response)
        this.apiResponse = JSON.stringify(response, null, 2)
        
        // 尝试不同的数据结构
        if (response.rows) {
          this.templateList = response.rows
          this.total = response.total || 0
        } else if (response.data) {
          this.templateList = Array.isArray(response.data) ? response.data : []
          this.total = response.data.length || 0
        } else if (Array.isArray(response)) {
          this.templateList = response
          this.total = response.length
        } else {
          this.templateList = []
          this.total = 0
          this.errorMessage = '未知的响应数据格式: ' + typeof response
        }
        
        console.log('解析后的模板列表:', this.templateList)
        
      } catch (error) {
        console.error('加载失败:', error)
        this.errorMessage = error.message + '\n' + 
                           'Status: ' + (error.response?.status || 'unknown') + '\n' +
                           'Response: ' + (error.response?.data ? JSON.stringify(error.response.data, null, 2) : '无')
        this.templateList = []
        this.total = 0
      } finally {
        this.loading = false
      }
    },
    
    refreshData() {
      this.loadData()
    }
  }
}
</script>

<style scoped>
pre {
  font-size: 12px;
  line-height: 1.4;
}
</style>