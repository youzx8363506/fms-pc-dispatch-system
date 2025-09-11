<template>
  <div class="print-label-container">
    <!-- 打印按钮 -->
    <el-button 
      type="primary" 
      icon="el-icon-printer" 
      size="mini" 
      :loading="printing" 
      @click="handlePrint">
      {{ buttonText }}
    </el-button>
    
    <!-- 打印参数设置弹窗 -->
    <el-dialog 
      title="打印设置" 
      :visible.sync="dialogVisible" 
      width="500px" 
      :before-close="handleClose">
      <el-form :model="printForm" :rules="printRules" ref="printForm" label-width="100px">
        <el-form-item label="打印机" prop="printerCode">
          <el-select 
            v-model="printForm.printerCode" 
            placeholder="请选择打印机" 
            style="width: 100%"
            @change="handlePrinterChange">
            <el-option
              v-for="printer in printerOptions"
              :key="printer.value"
              :label="printer.label"
              :value="printer.value">
            </el-option>
          </el-select>
          <el-button 
            type="text" 
            size="mini" 
            @click="refreshPrinters" 
            style="margin-left: 10px">
            <i class="el-icon-refresh"></i> 刷新
          </el-button>
        </el-form-item>
        
        <el-form-item label="打印份数" prop="copies">
          <el-input-number 
            v-model="printForm.copies" 
            :min="1" 
            :max="10" 
            controls-position="right" 
            style="width: 100%">
          </el-input-number>
        </el-form-item>
        
        <!-- 扩展参数 -->
        <div v-if="extendedParams && extendedParams.length > 0">
          <el-divider content-position="left">扩展参数</el-divider>
          <el-form-item 
            v-for="param in extendedParams" 
            :key="param.key"
            :label="param.label" 
            :prop="'params.' + param.key">
            <el-input 
              v-if="param.type === 'input'"
              v-model="printForm.params[param.key]" 
              :placeholder="param.placeholder">
            </el-input>
            <el-select 
              v-else-if="param.type === 'select'"
              v-model="printForm.params[param.key]" 
              :placeholder="param.placeholder"
              style="width: 100%">
              <el-option
                v-for="option in param.options"
                :key="option.value"
                :label="option.label"
                :value="option.value">
              </el-option>
            </el-select>
          </el-form-item>
        </div>
      </el-form>
      
      <div slot="footer" class="dialog-footer">
        <el-button @click="dialogVisible = false">取 消</el-button>
        <el-button type="primary" @click="confirmPrint" :loading="printing">
          <i class="el-icon-printer"></i> 打印
        </el-button>
        <el-button type="info" @click="testPrint" :loading="testing">
          <i class="el-icon-setting"></i> 测试
        </el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { barcodePrint, testPrint } from '@/api/print/barcode'
import { listPrinterConfig } from '@/api/print/printerConfig'

export default {
  name: 'PrintLabel',
  props: {
    // 业务类型 (ITEM, MACHINERY, PROCARD等)
    businessType: {
      type: String,
      required: true
    },
    // 业务编码
    businessCode: {
      type: String,
      required: true
    },
    // 业务ID
    businessId: {
      type: Number,
      default: null
    },
    // 按钮文本
    buttonText: {
      type: String,
      default: '打印标签'
    },
    // 是否显示打印设置对话框
    showDialog: {
      type: Boolean,
      default: true
    },
    // 默认打印机编码
    defaultPrinter: {
      type: String,
      default: ''
    },
    // 扩展参数配置
    extendedParams: {
      type: Array,
      default: () => []
    },
    // 额外的打印参数
    extraParams: {
      type: Object,
      default: () => ({})
    }
  },
  data() {
    return {
      dialogVisible: false,
      printing: false,
      testing: false,
      printerOptions: [],
      printForm: {
        printerCode: '',
        copies: 1,
        params: {}
      },
      printRules: {
        printerCode: [
          { required: true, message: '请选择打印机', trigger: 'change' }
        ],
        copies: [
          { required: true, message: '请输入打印份数', trigger: 'blur' },
          { type: 'number', min: 1, max: 10, message: '打印份数必须在1-10之间', trigger: 'blur' }
        ]
      }
    }
  },
  created() {
    this.initExtendedParams()
    this.loadPrinters()
  },
  watch: {
    defaultPrinter: {
      immediate: true,
      handler(val) {
        this.printForm.printerCode = val
      }
    },
    extraParams: {
      deep: true,
      handler(val) {
        this.printForm.params = { ...this.printForm.params, ...val }
      }
    }
  },
  methods: {
    // 初始化扩展参数
    initExtendedParams() {
      this.extendedParams.forEach(param => {
        this.$set(this.printForm.params, param.key, param.defaultValue || '')
      })
    },
    
    // 处理打印按钮点击
    handlePrint() {
      if (this.showDialog) {
        this.dialogVisible = true
        this.loadPrinters()
      } else {
        // 直接打印，需要有默认打印机
        if (!this.defaultPrinter) {
          this.$message.error('请配置默认打印机')
          return
        }
        this.executePrint()
      }
    },
    
    // 加载打印机列表
    loadPrinters() {
      listPrinterConfig({ enableFlag: 'Y' }).then(response => {
        this.printerOptions = response.rows.map(printer => ({
          label: `${printer.printerName} (${printer.clientSid})`,
          value: printer.clientSid
        }))
        
        // 设置默认打印机
        if (this.defaultPrinter && !this.printForm.printerCode) {
          this.printForm.printerCode = this.defaultPrinter
        }
      }).catch(() => {
        this.$message.error('加载打印机列表失败')
      })
    },
    
    // 刷新打印机列表
    refreshPrinters() {
      this.loadPrinters()
      this.$message.success('打印机列表已刷新')
    },
    
    // 打印机选择变化
    handlePrinterChange(printerCode) {
      // 可以根据打印机类型调整参数
      this.$emit('printer-change', printerCode)
    },
    
    // 确认打印
    confirmPrint() {
      this.$refs.printForm.validate((valid) => {
        if (valid) {
          this.executePrint()
        }
      })
    },
    
    // 执行打印
    executePrint() {
      this.printing = true
      
      const printData = {
        businessType: this.businessType,
        businessCode: this.businessCode,
        businessId: this.businessId,
        printerCode: this.printForm.printerCode || this.defaultPrinter,
        params: {
          ...this.printForm.params,
          ...this.extraParams,
          copies: this.printForm.copies
        }
      }
      
      barcodePrint(printData).then(response => {
        this.$message.success('打印任务发送成功')
        this.dialogVisible = false
        this.$emit('print-success', response.data)
      }).catch(error => {
        this.$message.error('打印失败：' + (error.msg || '未知错误'))
        this.$emit('print-error', error)
      }).finally(() => {
        this.printing = false
      })
    },
    
    // 测试打印
    testPrint() {
      if (!this.printForm.printerCode) {
        this.$message.error('请先选择打印机')
        return
      }
      
      this.testing = true
      testPrint(this.printForm.printerCode).then(response => {
        this.$message.success('测试打印发送成功')
      }).catch(error => {
        this.$message.error('测试打印失败：' + (error.msg || '未知错误'))
      }).finally(() => {
        this.testing = false
      })
    },
    
    // 对话框关闭处理
    handleClose(done) {
      this.$refs.printForm.resetFields()
      this.initExtendedParams()
      done()
    }
  }
}
</script>

<style scoped>
.print-label-container {
  display: inline-block;
}

.dialog-footer {
  text-align: right;
}
</style>