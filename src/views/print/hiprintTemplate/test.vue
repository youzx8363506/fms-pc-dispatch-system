<template>
  <div class="app-container">
    <h2>Hiprint系统测试页面</h2>
    
    <el-card style="margin: 20px 0;">
      <h3>连接测试</h3>
      <el-button @click="testConnection" type="primary">测试后端连接</el-button>
      <el-button @click="testHiprint" type="success">测试Hiprint组件</el-button>
      <el-button @click="testProxyConfig" type="warning">测试代理配置</el-button>
      <div style="margin-top: 10px;">
        <p>后端连接状态: <span :style="{ color: backendStatus ? 'green' : 'red' }">{{ backendStatus ? '正常' : '异常' }}</span></p>
        <p>Hiprint状态: <span :style="{ color: hiprintStatus ? 'green' : 'red' }">{{ hiprintStatus ? '正常' : '异常' }}</span></p>
        <p><strong>请求链路:</strong> 前端(/api) → 代理(localhost:9999) → 后端Controller</p>
      </div>
    </el-card>

    <el-card style="margin: 20px 0;">
      <h3>API测试</h3>
      <el-button @click="testTemplateList">获取模板列表</el-button>
      <el-button @click="testBusinessTypes">获取业务类型</el-button>
      <el-button @click="testFieldMapping">获取字段映射</el-button>
      <div style="margin-top: 10px;">
        <pre>{{ testResult }}</pre>
      </div>
    </el-card>

    <el-card style="margin: 20px 0;">
      <h3>Hiprint打印测试</h3>
      <div style="margin: 10px 0;">
        <el-row :gutter="20">
          <el-col :span="8">
            <el-input v-model="printTestData.businessCode" placeholder="物料编码" />
          </el-col>
          <el-col :span="8">
            <el-select v-model="printTestData.printerCode" placeholder="选择打印机" style="width: 100%">
              <el-option label="默认打印机" value="LOCAL_PRINTER" />
              <el-option label="系统默认" value="DEFAULT_PRINTER" />
              <el-option label="办公打印机" value="OFFICE_PRINTER" />
            </el-select>
          </el-col>
          <el-col :span="8">
            <el-select v-model="printTestData.businessType" placeholder="业务类型" style="width: 100%">
              <el-option label="物料标签" value="ITEM" />
              <el-option label="工单卡" value="WORKORDER" />
              <el-option label="任务单" value="TASK" />
            </el-select>
          </el-col>
        </el-row>
      </div>
      <div style="margin: 10px 0;">
        <el-button @click="testHiprintPrint" type="success" :loading="printLoading">🖨️ 测试Hiprint打印</el-button>
        <el-button @click="testPrintStatus" type="info">📊 查看打印状态</el-button>
        <el-button @click="clearPrintResult" type="warning">🗑️ 清空结果</el-button>
      </div>
      <div style="margin-top: 10px;">
        <p>打印状态: <span :style="{ color: printStatus ? 'green' : 'red' }">{{ printStatus ? '成功' : '待测试' }}</span></p>
        <div style="max-height: 200px; overflow-y: auto; border: 1px solid #eee; padding: 10px; margin-top: 10px;">
          <pre style="margin: 0; font-size: 12px;">{{ printResult }}</pre>
        </div>
      </div>
    </el-card>

    <el-card style="margin: 20px 0;">
      <h3>页面导航测试</h3>
      <el-button @click="goToTemplateList" type="warning">跳转到模板列表</el-button>
      <el-button @click="goToDesigner" type="info">跳转到设计器</el-button>
    </el-card>
  </div>
</template>

<script>
import { listHiprintTemplate, getBusinessTypes, getTemplateFields } from "@/api/print/hiprintTemplate"
import { hiprintPrint, getServerStatus } from "@/api/print/barcode"
import { getToken } from "@/utils/auth"

export default {
  name: "HiprintTest",
  data() {
    return {
      backendStatus: false,
      hiprintStatus: false,
      testResult: '点击按钮开始测试...',
      printStatus: false,
      printLoading: false,
      printResult: '等待打印测试...',
      printTestData: {
        businessType: 'ITEM',
        businessCode: 'TEST001',
        printerCode: 'LOCAL_PRINTER'
      }
    }
  },
  mounted() {
    this.checkHiprint()
  },
  methods: {
    checkHiprint() {
      this.hiprintStatus = !!(window.hiprint)
      console.log('Hiprint检查:', window.hiprint)
    },
    
    async testConnection() {
      try {
        // 检查是否已登录
        const token = getToken()
        if (!token) {
          this.backendStatus = false
          this.testResult = '未登录！请先登录系统后再测试。\n请访问登录页面: http://localhost:3000/#/login'
          return
        }
        
        this.testResult = '正在测试连接...\n' +
                         '请求URL: /api/print/hiprintTemplate/list\n' +
                         '代理到: http://localhost:9999/print/hiprintTemplate/list\n' +
                         'Token: ' + token.substring(0, 20) + '...\n\n'
        
        const response = await listHiprintTemplate({ pageNum: 1, pageSize: 1 })
        this.backendStatus = true
        this.testResult += '✅ 后端连接成功！\n返回数据: ' + JSON.stringify(response, null, 2)
      } catch (error) {
        this.backendStatus = false
        const errorDetails = {
          message: error.message,
          status: error.response?.status,
          statusText: error.response?.statusText,
          data: error.response?.data,
          url: error.config?.url
        }
        this.testResult += '❌ 后端连接失败:\n' + JSON.stringify(errorDetails, null, 2)
      }
    },
    
    testHiprint() {
      if (window.hiprint) {
        try {
          const template = new window.hiprint.PrintTemplate()
          this.hiprintStatus = true
          this.testResult = 'Hiprint组件正常，已创建PrintTemplate实例'
        } catch (error) {
          this.hiprintStatus = false
          this.testResult = 'Hiprint组件异常: ' + error.message
        }
      } else {
        this.hiprintStatus = false
        this.testResult = 'Hiprint组件未找到'
      }
    },
    
    async testProxyConfig() {
      this.testResult = '测试代理配置...\n\n'
      
      // 测试1: 检查环境变量
      this.testResult += '📍 环境配置:\n'
      this.testResult += 'NODE_ENV: ' + process.env.NODE_ENV + '\n'
      this.testResult += 'VUE_APP_BASE_API: ' + process.env.VUE_APP_BASE_API + '\n\n'
      
      // 测试2: 直接访问代理地址
      try {
        this.testResult += '🔗 测试直接访问...\n'
        const response = await fetch('/api/print/hiprintTemplate/businessTypes', {
          method: 'GET',
          headers: {
            'Authorization': 'Bearer ' + getToken(),
            'Content-Type': 'application/json'
          }
        })
        
        this.testResult += '状态码: ' + response.status + '\n'
        this.testResult += '状态文本: ' + response.statusText + '\n'
        
        if (response.ok) {
          const data = await response.json()
          this.testResult += '✅ 代理配置正常!\n'
          this.testResult += '响应数据: ' + JSON.stringify(data, null, 2)
        } else {
          this.testResult += '❌ 代理返回错误状态\n'
          const errorText = await response.text()
          this.testResult += '错误内容: ' + errorText
        }
      } catch (error) {
        this.testResult += '❌ 代理配置异常: ' + error.message
      }
    },
    
    async testTemplateList() {
      try {
        this.testResult = '正在获取模板列表...\n'
        const response = await listHiprintTemplate({ pageNum: 1, pageSize: 10 })
        this.testResult += '✅ 模板列表API测试成功!\n\n'
        this.testResult += '📊 响应数据结构:\n'
        this.testResult += '- 数据类型: ' + typeof response + '\n'
        this.testResult += '- 是否有rows字段: ' + ('rows' in response) + '\n'
        this.testResult += '- 是否有data字段: ' + ('data' in response) + '\n'
        this.testResult += '- 是否有total字段: ' + ('total' in response) + '\n'
        
        if (response.rows) {
          this.testResult += '- rows数据条数: ' + response.rows.length + '\n'
        }
        if (response.data) {
          this.testResult += '- data数据条数: ' + response.data.length + '\n'
        }
        this.testResult += '- total值: ' + response.total + '\n\n'
        
        this.testResult += '📝 完整响应数据:\n' + JSON.stringify(response, null, 2)
      } catch (error) {
        this.testResult = '❌ 模板列表API测试失败:\n'
        this.testResult += 'Error: ' + error.message + '\n'
        this.testResult += 'Status: ' + (error.response?.status || 'unknown') + '\n'
        if (error.response?.data) {
          this.testResult += 'Response: ' + JSON.stringify(error.response.data, null, 2)
        }
      }
    },
    
    async testBusinessTypes() {
      try {
        const response = await getBusinessTypes()
        this.testResult = '业务类型API测试成功:\n' + JSON.stringify(response, null, 2)
      } catch (error) {
        this.testResult = '业务类型API测试失败: ' + error.message
      }
    },
    
    async testFieldMapping() {
      try {
        const response = await getTemplateFields('item')
        this.testResult = '字段映射API测试成功:\n' + JSON.stringify(response, null, 2)
      } catch (error) {
        this.testResult = '字段映射API测试失败: ' + error.message
      }
    },
    
    goToTemplateList() {
      this.$router.push('/print/hiprintTemplate')
    },
    
    goToDesigner() {
      this.$router.push({
        path: '/print/hiprintTemplate/designer',
        query: { businessType: 'item' }
      })
    },
    
    // Hiprint打印测试方法
    async testHiprintPrint() {
      this.printLoading = true;
      this.printStatus = false;
      this.printResult = '开始hiprint打印测试...\n';
      
      try {
        // 检查必要参数
        if (!this.printTestData.businessCode) {
          throw new Error('请输入物料编码');
        }
        if (!this.printTestData.printerCode) {
          throw new Error('请选择打印机');
        }
        
        this.printResult += `📋 打印参数:\n`;
        this.printResult += `- 业务类型: ${this.printTestData.businessType}\n`;
        this.printResult += `- 业务编码: ${this.printTestData.businessCode}\n`;
        this.printResult += `- 打印机编码: ${this.printTestData.printerCode}\n`;
        this.printResult += `\n🚀 发送打印请求到后端...\n`;
        
        // 调用hiprint打印API
        const response = await hiprintPrint({
          businessType: this.printTestData.businessType,
          businessCode: this.printTestData.businessCode,
          printerCode: this.printTestData.printerCode,
          templateCode: '', // 使用默认模板
        });
        
        this.printResult += `✅ 后端响应成功!\n`;
        this.printResult += `📊 响应状态: ${response.code}\n`;
        this.printResult += `📄 响应消息: ${response.msg}\n`;
        
        if (response.code === 200) {
          this.printStatus = true;
          this.printResult += `\n🖨️ 打印任务已发送到hiprint客户端!\n`;
          this.printResult += `💡 请检查您的打印机是否有输出\n`;
          
          if (response.data) {
            this.printResult += `\n📋 打印数据摘要:\n`;
            if (response.data.html) {
              this.printResult += `- HTML长度: ${response.data.html.length} 字符\n`;
            }
            if (response.data.templateId) {
              this.printResult += `- 模板ID: ${response.data.templateId}\n`;
            }
          }
        } else {
          this.printResult += `\n❌ 打印失败: ${response.msg}\n`;
        }
        
        this.printResult += `\n📝 完整响应:\n${JSON.stringify(response, null, 2)}`;
        
      } catch (error) {
        this.printStatus = false;
        this.printResult += `❌ 打印测试失败:\n`;
        this.printResult += `错误类型: ${error.constructor.name}\n`;
        this.printResult += `错误消息: ${error.message}\n`;
        
        if (error.response) {
          this.printResult += `HTTP状态: ${error.response.status}\n`;
          this.printResult += `响应数据: ${JSON.stringify(error.response.data, null, 2)}\n`;
        }
        
        console.error('Hiprint打印测试失败:', error);
      } finally {
        this.printLoading = false;
      }
    },
    
    async testPrintStatus() {
      this.printResult = '正在获取打印服务器状态...\n';
      
      try {
        const response = await getServerStatus();
        this.printResult += '✅ 打印服务器状态获取成功!\n\n';
        this.printResult += '📊 服务器状态:\n';
        this.printResult += JSON.stringify(response, null, 2);
      } catch (error) {
        this.printResult += '❌ 获取打印服务器状态失败:\n';
        this.printResult += 'Error: ' + error.message;
        console.error('获取打印状态失败:', error);
      }
    },
    
    clearPrintResult() {
      this.printResult = '等待打印测试...';
      this.printStatus = false;
    }
  }
}
</script>

<style scoped>
pre {
  background: #f5f5f5;
  padding: 10px;
  border-radius: 4px;
  max-height: 300px;
  overflow-y: auto;
}
</style>