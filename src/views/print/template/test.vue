<template>
  <div class="app-container">
    <div class="test-header">
      <h2>Hiprint兼容性测试页面</h2>
      <p>测试vue-plugin-hiprint在Vue 2.6.12 + Element UI 2.15.6环境下的兼容性</p>
    </div>
    
    <el-row :gutter="20">
      <el-col :span="12">
        <el-card header="基础功能测试">
          <el-button type="primary" @click="testBasicFunction">测试基础功能</el-button>
          <el-button type="success" @click="testDesigner">测试设计器</el-button>
          <el-button type="warning" @click="testPrint">测试打印</el-button>
          <div class="test-result">
            <h4>测试结果:</h4>
            <div v-for="result in testResults" :key="result.name" class="result-item">
              <el-tag :type="result.success ? 'success' : 'danger'">
                {{ result.name }}: {{ result.success ? '成功' : '失败' }}
              </el-tag>
              <span v-if="result.message" class="result-message">{{ result.message }}</span>
            </div>
          </div>
        </el-card>
      </el-col>
      
      <el-col :span="12">
        <el-card header="设计器区域">
          <div id="hiprint-print-panel" style="height: 400px; border: 1px solid #ddd;"></div>
        </el-card>
      </el-col>
    </el-row>
    
    <el-row style="margin-top: 20px;">
      <el-col :span="24">
        <el-card header="控制台输出">
          <div class="console-output">
            <div v-for="log in consoleLogs" :key="log.time" class="log-item">
              <span class="log-time">[{{ log.time }}]</span>
              <span :class="'log-' + log.level">{{ log.message }}</span>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script>
export default {
  name: "HiprintTest",
  data() {
    return {
      testResults: [],
      consoleLogs: [],
      hiprintTemplate: null
    };
  },
  async mounted() {
    this.log('info', '页面加载完成，开始初始化hiprint');
    await this.initHiprint();
  },
  methods: {
    log(level, message) {
      const time = new Date().toLocaleTimeString();
      this.consoleLogs.push({ time, level, message });
      console.log(`[${time}] ${level.toUpperCase()}: ${message}`);
    },
    
    async initHiprint() {
      try {
        // 动态导入vue-plugin-hiprint
        this.log('info', '正在导入vue-plugin-hiprint模块...');
        const hiprint = await import('vue-plugin-hiprint');
        this.log('success', 'vue-plugin-hiprint导入成功');
        
        // 检查hiprint对象
        if (hiprint && hiprint.default) {
          this.log('success', 'hiprint对象结构正常');
          window.hiprint = hiprint.default;
          
          // 添加测试结果
          this.testResults.push({
            name: '模块导入',
            success: true,
            message: '成功导入vue-plugin-hiprint'
          });
        } else {
          throw new Error('hiprint对象结构异常');
        }
        
      } catch (error) {
        this.log('error', '初始化失败: ' + error.message);
        this.testResults.push({
          name: '模块导入',
          success: false,
          message: error.message
        });
      }
    },
    
    testBasicFunction() {
      try {
        this.log('info', '测试基础功能...');
        
        if (typeof window.hiprint === 'undefined') {
          throw new Error('hiprint未正确初始化');
        }
        
        // 测试创建基础模板
        const template = new window.hiprint.PrintTemplate();
        this.log('success', '成功创建PrintTemplate实例');
        
        // 测试添加文本元素
        const panel = template.addPrintPanel({ width: 100, height: 100 });
        panel.addPrintText({ text: '测试文本', top: 10, left: 10 });
        this.log('success', '成功添加文本元素');
        
        this.testResults.push({
          name: '基础功能',
          success: true,
          message: '模板创建和文本添加正常'
        });
        
        this.hiprintTemplate = template;
        
      } catch (error) {
        this.log('error', '基础功能测试失败: ' + error.message);
        this.testResults.push({
          name: '基础功能',
          success: false,
          message: error.message
        });
      }
    },
    
    testDesigner() {
      try {
        this.log('info', '测试设计器功能...');
        
        if (!this.hiprintTemplate) {
          this.testBasicFunction();
        }
        
        if (!this.hiprintTemplate) {
          throw new Error('模板未创建');
        }
        
        // 初始化设计器
        const designerOptions = {
          moveable: true,
          keyboard: true,
          autoConnect: true
        };
        
        this.hiprintTemplate.design('#hiprint-print-panel', designerOptions);
        this.log('success', '设计器初始化成功');
        
        this.testResults.push({
          name: '设计器功能',
          success: true,
          message: '设计器正常加载'
        });
        
      } catch (error) {
        this.log('error', '设计器测试失败: ' + error.message);
        this.testResults.push({
          name: '设计器功能',
          success: false,
          message: error.message
        });
      }
    },
    
    testPrint() {
      try {
        this.log('info', '测试打印功能...');
        
        if (!this.hiprintTemplate) {
          throw new Error('模板未创建');
        }
        
        // 测试预览功能
        const printData = {
          text: '这是测试数据'
        };
        
        // 预览而不是实际打印
        this.hiprintTemplate.getHtml(printData);
        this.log('success', 'HTML预览生成成功');
        
        this.testResults.push({
          name: '打印功能',
          success: true,
          message: '预览功能正常'
        });
        
      } catch (error) {
        this.log('error', '打印测试失败: ' + error.message);
        this.testResults.push({
          name: '打印功能',
          success: false,
          message: error.message
        });
      }
    }
  }
};
</script>

<style scoped>
.test-header {
  margin-bottom: 20px;
  text-align: center;
}

.test-result {
  margin-top: 15px;
}

.result-item {
  margin: 5px 0;
  display: flex;
  align-items: center;
}

.result-message {
  margin-left: 10px;
  color: #666;
  font-size: 12px;
}

.console-output {
  height: 200px;
  overflow-y: auto;
  background: #f5f5f5;
  padding: 10px;
  font-family: 'Courier New', monospace;
  font-size: 12px;
}

.log-item {
  margin: 2px 0;
}

.log-time {
  color: #999;
}

.log-success {
  color: #67c23a;
}

.log-error {
  color: #f56c6c;
}

.log-info {
  color: #409eff;
}

.log-warning {
  color: #e6a23c;
}

#hiprint-print-panel {
  background: #fff;
  border-radius: 4px;
}
</style>