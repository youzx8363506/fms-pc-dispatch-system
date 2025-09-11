<template>
  <div class="hiprint-designer">
    <!-- 顶部工具栏 -->
    <div class="designer-header">
      <div class="header-left">
        <el-button type="primary" icon="el-icon-back" @click="goBack">返回</el-button>
        <span class="template-title">{{ templateInfo.templateName || '新建模板' }}</span>
      </div>
      <div class="header-right">
        <el-button @click="handlePreview">预览</el-button>
        <el-button @click="handleTestPrint">测试打印</el-button>
        <el-button @click="testDragFunction">测试拖拽</el-button>
        <el-button @click="testSave" type="warning">测试保存</el-button>
        <el-button @click="testLoadTemplate" type="info">测试加载</el-button>
        <el-button type="primary" @click="handleSave">保存模板</el-button>
      </div>
    </div>

    <!-- 设计器主体 -->
    <div class="designer-container">
      <!-- 左侧元素面板 -->
      <div class="element-panel">
        <div class="panel-section">
          <h3 class="section-title">基础元素</h3>
          <div class="element-group">
            <div class="element-item" @click="addElement('text')">
              <i class="el-icon-document"></i>
              <span>文本</span>
            </div>
            <div class="element-item" @click="addElement('image')">
              <i class="el-icon-picture"></i>
              <span>图片</span>
            </div>
            <div class="element-item" @click="addElement('barcode')">
              <i class="el-icon-postcard"></i>
              <span>条码</span>
            </div>
            <div class="element-item" @click="addElement('qrcode')">
              <i class="el-icon-view"></i>
              <span>二维码</span>
            </div>
            <div class="element-item" @click="addElement('line')">
              <i class="el-icon-minus"></i>
              <span>线条</span>
            </div>
            <div class="element-item" @click="addElement('rect')">
              <i class="el-icon-crop"></i>
              <span>矩形</span>
            </div>
          </div>
        </div>

        <div class="panel-section">
          <h3 class="section-title">数据字段</h3>
          <div class="field-group">
            <div 
              class="field-item" 
              v-for="field in businessFields" 
              :key="field.key"
              @click="addDataField(field)"
            >
              <i class="el-icon-s-data"></i>
              <span>{{ field.label }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 中间设计画布 -->
      <div class="design-canvas">
        <div class="canvas-toolbar">
          <el-button-group>
            <el-button size="mini" @click="zoomIn">
              <i class="el-icon-zoom-in"></i>
            </el-button>
            <el-button size="mini" @click="zoomOut">
              <i class="el-icon-zoom-out"></i>
            </el-button>
            <el-button size="mini" @click="resetZoom">100%</el-button>
          </el-button-group>
          <span class="canvas-size">{{ canvasSize.width }}mm × {{ canvasSize.height }}mm</span>
        </div>
        
        <div class="canvas-wrapper" :style="{ transform: `scale(${zoomLevel})` }">
          <div 
            class="canvas" 
            id="hiprintCanvas"
            :style="canvasStyle"
            ref="canvas"
            @click="clearSelection"
          >
            <!-- 动态渲染的元素将在这里显示 -->
          </div>
        </div>
      </div>

      <!-- 右侧属性面板 -->
      <div class="property-panel">
        <div class="panel-section">
          <h3 class="section-title">模板设置</h3>
          <el-form :model="templateSettings" label-width="70px" size="mini">
            <el-form-item label="宽度">
              <el-input-number 
                v-model="templateSettings.width" 
                :min="10" 
                :max="500"
                @change="updateCanvasSize"
              ></el-input-number>
              <span class="unit">mm</span>
            </el-form-item>
            <el-form-item label="高度">
              <el-input-number 
                v-model="templateSettings.height" 
                :min="10" 
                :max="500"
                @change="updateCanvasSize"
              ></el-input-number>
              <span class="unit">mm</span>
            </el-form-item>
            <el-form-item label="方向">
              <el-select v-model="templateSettings.orientation" @change="updateCanvasSize">
                <el-option label="纵向" value="portrait"></el-option>
                <el-option label="横向" value="landscape"></el-option>
              </el-select>
            </el-form-item>
          </el-form>
        </div>

        <div class="panel-section">
          <h3 class="section-title">元素属性</h3>
          <div v-if="selectedElement">
            <el-form :model="selectedElement" label-width="70px" size="mini">
              <el-form-item label="内容" v-if="selectedElement.type === 'text'">
                <el-input v-model="selectedElement.text" @input="updateElement"></el-input>
              </el-form-item>
              <el-form-item label="字体大小">
                <el-input-number v-model="selectedElement.fontSize" :min="8" :max="72" @change="updateElement"></el-input-number>
              </el-form-item>
              <el-form-item label="字体颜色">
                <el-color-picker v-model="selectedElement.color" @change="updateElement"></el-color-picker>
              </el-form-item>
              <el-form-item label="位置X">
                <el-input-number v-model="selectedElement.left" @change="updateElement"></el-input-number>
              </el-form-item>
              <el-form-item label="位置Y">
                <el-input-number v-model="selectedElement.top" @change="updateElement"></el-input-number>
              </el-form-item>
              <el-form-item label="宽度">
                <el-input-number v-model="selectedElement.width" @change="updateElement"></el-input-number>
              </el-form-item>
              <el-form-item label="高度">
                <el-input-number v-model="selectedElement.height" @change="updateElement"></el-input-number>
              </el-form-item>
            </el-form>
          </div>
          <div v-else class="no-selection">
            请选择一个元素来编辑属性
          </div>
        </div>
      </div>
    </div>

    <!-- 保存模板对话框 -->
    <el-dialog title="保存模板" :visible.sync="saveDialogVisible" width="500px">
      <el-form :model="templateInfo" :rules="saveRules" ref="saveForm" label-width="100px">
        <el-form-item label="模板编码" prop="templateCode">
          <el-input v-model="templateInfo.templateCode" placeholder="请输入模板编码"></el-input>
        </el-form-item>
        <el-form-item label="模板名称" prop="templateName">
          <el-input v-model="templateInfo.templateName" placeholder="请输入模板名称"></el-input>
        </el-form-item>
        <el-form-item label="业务类型" prop="businessType">
          <el-select v-model="templateInfo.businessType" placeholder="请选择业务类型" disabled>
            <el-option label="物料标签" value="item" />
            <el-option label="工单流转卡" value="workorder" />
            <el-option label="任务单" value="task" />
            <el-option label="设备标签" value="equipment" />
          </el-select>
        </el-form-item>
        <el-form-item label="是否默认">
          <el-switch v-model="templateInfo.isDefaultBool"></el-switch>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="templateInfo.remark" type="textarea" rows="3"></el-input>
        </el-form-item>
      </el-form>
      <div slot="footer">
        <el-button @click="saveDialogVisible = false">取 消</el-button>
        <el-button type="primary" @click="confirmSave">确 定</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { getHiprintTemplate, addHiprintTemplate, updateHiprintTemplate, getHiprintData } from "@/api/print/hiprintTemplate"
import interact from 'interactjs'

export default {
  name: "HiprintDesigner",
  data() {
    return {
      // hiprint设计器实例
      hiprintTemplate: null,
      // 缩放级别
      zoomLevel: 1,
      // 选中的元素
      selectedElement: null,
      // 设计画布中的元素列表
      canvasElements: [],
      // 保存对话框
      saveDialogVisible: false,
      // 模板信息
      templateInfo: {
        templateId: null,
        templateCode: '',
        templateName: '',
        businessType: 'item',
        templateJson: '',
        isDefaultBool: false,
        remark: ''
      },
      // 模板设置
      templateSettings: {
        width: 100,
        height: 60,
        orientation: 'portrait'
      },
      // 保存验证规则
      saveRules: {
        templateCode: [
          { required: true, message: '模板编码不能为空', trigger: 'blur' }
        ],
        templateName: [
          { required: true, message: '模板名称不能为空', trigger: 'blur' }
        ],
        businessType: [
          { required: true, message: '业务类型不能为空', trigger: 'change' }
        ]
      }
    }
  },
  computed: {
    // 画布尺寸
    canvasSize() {
      return {
        width: this.templateSettings.width,
        height: this.templateSettings.height
      }
    },
    // 画布样式
    canvasStyle() {
      // 修正缩放比例：1mm = 3.78px（96dpi标准）
      const mmToPx = 3.78
      const widthPx = Math.round(this.templateSettings.width * mmToPx)
      const heightPx = Math.round(this.templateSettings.height * mmToPx)
      
      return {
        width: widthPx + 'px',
        height: heightPx + 'px',
        backgroundColor: '#fff',
        position: 'relative'
      }
    },
    // 业务字段
    businessFields() {
      const fieldsMap = {
        item: [
          { key: 'itemCode', label: '物料编码' },
          { key: 'itemName', label: '物料名称' },
          { key: 'specification', label: '规格型号' },
          { key: 'unitOfMeasure', label: '计量单位' },
          { key: 'createTime', label: '创建时间' }
        ],
        workorder: [
          { key: 'workorderCode', label: '工单编码' },
          { key: 'workorderName', label: '工单名称' },
          { key: 'itemCode', label: '物料编码' },
          { key: 'itemName', label: '物料名称' },
          { key: 'quantity', label: '数量' },
          { key: 'createTime', label: '创建时间' }
        ],
        task: [
          { key: 'taskCode', label: '任务编码' },
          { key: 'taskName', label: '任务名称' },
          { key: 'createTime', label: '创建时间' }
        ],
        equipment: [
          { key: 'equipmentCode', label: '设备编码' },
          { key: 'equipmentName', label: '设备名称' },
          { key: 'specification', label: '规格型号' },
          { key: 'createTime', label: '创建时间' }
        ]
      }
      
      return fieldsMap[this.templateInfo.businessType] || []
    }
  },
  mounted() {
    this.initDesigner()
    this.loadTemplate()
  },
  methods: {
    /** 初始化设计器 */
    initDesigner() {
      // 由于vue-plugin-hiprint可能不兼容，这里先用模拟的方式
      console.log('初始化hiprint设计器')
      
      // 创建模拟hiprint实例，确保所有方法都可用
      const mockTemplate = {
        design: () => {
          console.log('设计器初始化完成')
        },
        getJson: function() {
          // 从画布元素构建模板JSON数据，使用普通函数绑定this
          const panels = [{
            index: 0,
            width: this.templateSettings.width,
            height: this.templateSettings.height,
            paperType: 'A4',
            printElements: this.canvasElements.map(element => ({
              options: {
                left: parseInt(element.left),
                top: parseInt(element.top),
                width: parseInt(element.width || 80),
                height: parseInt(element.height || 20),
                fontSize: parseInt(element.fontSize || 12),
                color: element.color || '#000000',
                text: element.text || element.field || '',
                field: element.field || '',
                testData: element.value || ''
              },
              printElementType: {
                type: element.type
              }
            }))
          }]
          
          // 返回与真实hiprint兼容的数据结构
          return {
            panels: panels
          }
        }.bind(this),
        addElement: (element) => {
          console.log('添加元素：', element)
          this.$message.success(`已添加${element.type}元素`)
          // 创建新元素并添加到画布
          const newElement = {
            ...element,
            id: Date.now(),
            zIndex: this.canvasElements.length + 1
          }
          this.canvasElements.push(newElement)
          // 设置为选中元素
          this.selectedElement = newElement
          // 在画布上渲染元素
          this.renderElementOnCanvas(newElement)
        },
        preview: (data) => {
          console.log('预览模板：', data)
          this.$message.info('预览功能需要真实的hiprint库支持')
        },
        print: (data) => {
          console.log('打印模板：', data)
          this.$message.info('打印功能需要真实的hiprint库支持')
        }
      }
      
      // 如果安装了hiprint，尝试使用真实的API，但保留模拟方法作为后备
      if (window.hiprint) {
        try {
          const realTemplate = new window.hiprint.PrintTemplate()
          realTemplate.design('#hiprintCanvas')
          
          // 如果真实模板缺少某些方法，用模拟方法补充
          this.hiprintTemplate = {
            ...realTemplate,
            addElement: realTemplate.addElement || mockTemplate.addElement,
            preview: realTemplate.preview || mockTemplate.preview,
            print: realTemplate.print || mockTemplate.print,
            // 强制使用修复后的getJson方法，因为原生hiprint可能有问题
            getJson: mockTemplate.getJson
          }
        } catch (error) {
          console.error('hiprint初始化失败，使用模拟模式：', error)
          this.hiprintTemplate = mockTemplate
        }
      } else {
        // 使用模拟实现
        this.hiprintTemplate = mockTemplate
      }
    },
    
    /** 加载模板 */
    loadTemplate() {
      const templateId = this.$route.query.templateId
      const businessType = this.$route.query.businessType || 'item'
      
      this.templateInfo.businessType = businessType
      
      // 根据业务类型设置默认尺寸
      if (businessType === 'item') {
        this.templateSettings.width = 100
        this.templateSettings.height = 60
      } else {
        this.templateSettings.width = 210
        this.templateSettings.height = 297
      }
      
      if (templateId) {
        // 加载现有模板
        getHiprintTemplate(templateId).then(response => {
          const template = response.data
          this.templateInfo = {
            ...template,
            isDefaultBool: template.isDefault === 'Y'
          }
          
          // 加载模板JSON
          if (template.templateJson) {
            try {
              const templateData = JSON.parse(template.templateJson)
              console.log('加载模板数据：', templateData)
              
              if (templateData.template) {
                this.templateSettings.width = templateData.template.width || 100
                this.templateSettings.height = templateData.template.height || 60
                
                // 清空现有画布元素
                this.canvasElements = []
                
                // 加载模板元素到画布
                if (templateData.template.panels && templateData.template.panels.length > 0) {
                  const panel = templateData.template.panels[0]
                  if (panel.printElements) {
                    console.log('开始加载模板元素，数量：', panel.printElements.length)
                    
                    panel.printElements.forEach((element, index) => {
                      const options = element.options || {}
                      const elementType = element.printElementType?.type || 'text'
                      
                      const canvasElement = {
                        id: Date.now() + index,
                        type: elementType,
                        left: options.left || 0,
                        top: options.top || 0,
                        width: options.width || 80,
                        height: options.height || 20,
                        fontSize: options.fontSize || 12,
                        color: options.color || '#000000',
                        text: options.text || '',
                        field: options.field || '',
                        value: options.testData || options.text || '',
                        zIndex: index + 1
                      }
                      
                      console.log('加载元素：', canvasElement)
                      this.canvasElements.push(canvasElement)
                    })
                    
                    // 等DOM更新后渲染元素到画布
                    this.$nextTick(() => {
                      this.renderAllElements()
                      console.log('模板元素加载完成，画布元素数量：', this.canvasElements.length)
                    })
                  }
                }
              }
            } catch (error) {
              console.error('解析模板JSON失败：', error)
              this.$message.error('模板数据解析失败：' + error.message)
            }
          }
        })
      } else {
        // 新建模板，生成默认编码
        this.templateInfo.templateCode = `${businessType}_template_${Date.now()}`
        this.templateInfo.templateName = `${this.getBusinessTypeName(businessType)}模板`
      }
    },
    
    /** 添加基础元素 */
    addElement(type) {
      const elementConfig = {
        text: { type: 'text', text: '文本内容', fontSize: 14 },
        image: { type: 'image', src: '', width: 50, height: 30 },
        barcode: { type: 'barcode', value: '123456789', width: 80, height: 30 },
        qrcode: { type: 'qrcode', value: 'QR Code', width: 50, height: 50 },
        line: { type: 'line', width: 100, height: 1 },
        rect: { type: 'rect', width: 80, height: 30 }
      }
      
      if (elementConfig[type]) {
        // 计算新元素的位置，避免重叠
        const existingCount = this.canvasElements.length
        const offsetX = (existingCount % 3) * 90 + 20  // 横向偏移
        const offsetY = Math.floor(existingCount / 3) * 40 + 20  // 纵向偏移
        
        const element = {
          ...elementConfig[type],
          left: offsetX,
          top: offsetY,
          color: '#000000'
        }
        
        this.hiprintTemplate.addElement(element)
        console.log(`添加${type}元素：`, element)
      }
    },
    
    /** 添加数据字段 */
    addDataField(field) {
      // 计算新元素的位置，避免重叠
      const existingCount = this.canvasElements.length
      const offsetX = (existingCount % 3) * 90 + 20  // 横向偏移
      const offsetY = Math.floor(existingCount / 3) * 40 + 20  // 纵向偏移
      
      const element = {
        type: 'text',
        text: field.label,
        field: field.key,
        fontSize: 12,
        left: offsetX,
        top: offsetY,
        color: '#000000'
      }
      
      this.hiprintTemplate.addElement(element)
      console.log('添加数据字段：', element)
    },
    
    /** 渲染元素到画布 */
    renderElementOnCanvas(element) {
      console.log('开始渲染元素到画布:', element)
      this.$nextTick(() => {
        const canvas = this.$refs.canvas
        if (!canvas) {
          console.error('画布不存在')
          return
        }
        
        console.log('画布DOM:', canvas, '子元素数量:', canvas.children.length)
        
        // 创建元素DOM
        const elementDiv = document.createElement('div')
        elementDiv.id = `element-${element.id}`
        elementDiv.className = 'canvas-element'
        elementDiv.style.position = 'absolute'
        elementDiv.style.left = element.left + 'px'
        elementDiv.style.top = element.top + 'px'
        elementDiv.style.fontSize = (element.fontSize || 12) + 'px'
        elementDiv.style.color = element.color || '#000000'
        elementDiv.style.cursor = 'move'
        elementDiv.style.border = '2px solid #409eff'
        elementDiv.style.padding = '4px 8px'
        elementDiv.style.backgroundColor = 'rgba(64, 158, 255, 0.1)'
        elementDiv.style.zIndex = (element.zIndex || 1) + 1000
        elementDiv.style.userSelect = 'none'
        elementDiv.style.display = 'inline-block'
        elementDiv.style.minWidth = '30px'
        elementDiv.style.minHeight = '20px'
        elementDiv.style.borderRadius = '2px'
        
        // 根据元素类型设置内容
        if (element.type === 'text') {
          elementDiv.textContent = element.text || element.field || '文本'
        } else if (element.type === 'barcode') {
          elementDiv.textContent = `[条码: ${element.value || '123456'}]`
          elementDiv.style.border = '1px solid #409eff'
        } else if (element.type === 'qrcode') {
          elementDiv.textContent = `[二维码: ${element.value || 'QR Code'}]`
          elementDiv.style.border = '1px solid #67c23a'
        } else if (element.type === 'image') {
          elementDiv.textContent = '[图片]'
          elementDiv.style.border = '1px solid #e6a23c'
        } else if (element.type === 'line') {
          elementDiv.style.width = (element.width || 100) + 'px'
          elementDiv.style.height = '1px'
          elementDiv.style.backgroundColor = element.color || '#000000'
          elementDiv.textContent = ''
        } else if (element.type === 'rect') {
          elementDiv.style.width = (element.width || 80) + 'px'
          elementDiv.style.height = (element.height || 30) + 'px'
          elementDiv.style.border = '1px solid ' + (element.color || '#000000')
          elementDiv.textContent = ''
        }
        
        // 添加点击事件选中元素
        elementDiv.addEventListener('click', (e) => {
          e.stopPropagation()
          this.selectElement(element)
        })
        
        // 添加到画布
        canvas.appendChild(elementDiv)
        console.log('元素已添加到画布:', elementDiv.id, '位置:', element.left, element.top)
        
        // 验证元素是否成功添加
        this.$nextTick(() => {
          const addedElement = document.getElementById(`element-${element.id}`)
          if (addedElement) {
            console.log('元素渲染成功:', addedElement, '可见性:', getComputedStyle(addedElement).display)
          } else {
            console.error('元素渲染失败，未找到:', `element-${element.id}`)
          }
        })
        
        // 延迟初始化拖拽，确保DOM完全渲染
        this.$nextTick(() => {
          this.makeDraggable(elementDiv, element)
        })
      })
    },
    
    /** 使元素可拖拽 */
    makeDraggable(elementDiv, element) {
      if (!window.interact) {
        console.warn('interact.js库未加载，使用简单的拖拽实现')
        this.makeSimpleDraggable(elementDiv, element)
        return
      }
      
      try {
        interact(elementDiv)
          .draggable({
            // 启用惯性拖拽
            inertia: false,
            // 限制在画布内
            modifiers: [
              interact.modifiers.restrictRect({
                restriction: 'parent',
                endOnly: true
              })
            ],
            // 自动滚动
            autoScroll: true,
            // 监听器
            listeners: {
              // 拖拽开始
              start: (event) => {
                console.log('开始拖拽元素:', element.id)
                // 选中当前元素
                this.selectElement(element)
                // 添加拖拽样式
                event.target.style.opacity = '0.8'
                event.target.style.zIndex = '1000'
                event.target.style.cursor = 'grabbing'
              },
              
              // 拖拽中
              move: (event) => {
                const target = event.target
                const x = (parseFloat(target.getAttribute('data-x')) || 0) + event.dx
                const y = (parseFloat(target.getAttribute('data-y')) || 0) + event.dy
                
                // 更新元素位置
                target.style.transform = `translate(${x}px, ${y}px)`
                target.setAttribute('data-x', x)
                target.setAttribute('data-y', y)
                
                // 实时更新元素数据
                const newLeft = parseInt(element.left) + event.dx
                const newTop = parseInt(element.top) + event.dy
                element.left = Math.max(0, newLeft)  // 不能小于0
                element.top = Math.max(0, newTop)    // 不能小于0
                
                // 更新选中元素的属性（同步到右侧面板）
                if (this.selectedElement && this.selectedElement.id === element.id) {
                  this.selectedElement.left = element.left
                  this.selectedElement.top = element.top
                }
                
                console.log(`拖拽中: (${element.left}, ${element.top})`)
              },
              
              // 拖拽结束
              end: (event) => {
                console.log('拖拽结束:', element.id)
                // 恢复样式
                event.target.style.opacity = '1'
                event.target.style.zIndex = element.zIndex || 1
                event.target.style.cursor = 'move'
                
                // 更新画布元素数组
                const index = this.canvasElements.findIndex(el => el.id === element.id)
                if (index !== -1) {
                  this.canvasElements[index] = { ...element }
                }
                
                console.log(`元素 ${element.id} 移动到最终位置: (${element.left}, ${element.top})`)
                
                // 更新实际的DOM位置以匹配transform
                const finalX = parseFloat(event.target.getAttribute('data-x')) || 0
                const finalY = parseFloat(event.target.getAttribute('data-y')) || 0
                event.target.style.left = (parseInt(event.target.style.left) + finalX) + 'px'
                event.target.style.top = (parseInt(event.target.style.top) + finalY) + 'px'
                event.target.style.transform = ''
                event.target.removeAttribute('data-x')
                event.target.removeAttribute('data-y')
              }
            }
          })
      } catch (error) {
        console.error('interact.js初始化失败，使用简单拖拽:', error)
        this.makeSimpleDraggable(elementDiv, element)
      }
    },
    
    /** 简单拖拽实现（备用方案） */
    makeSimpleDraggable(elementDiv, element) {
      let isDragging = false
      let startX = 0
      let startY = 0
      let startLeft = 0
      let startTop = 0
      
      elementDiv.addEventListener('mousedown', (e) => {
        e.preventDefault()
        isDragging = true
        startX = e.clientX
        startY = e.clientY
        startLeft = parseInt(elementDiv.style.left)
        startTop = parseInt(elementDiv.style.top)
        
        this.selectElement(element)
        elementDiv.style.opacity = '0.8'
        elementDiv.style.zIndex = '1000'
        elementDiv.style.cursor = 'grabbing'
        
        console.log('开始简单拖拽:', element.id)
      })
      
      document.addEventListener('mousemove', (e) => {
        if (!isDragging) return
        
        const deltaX = e.clientX - startX
        const deltaY = e.clientY - startY
        const newLeft = Math.max(0, startLeft + deltaX)
        const newTop = Math.max(0, startTop + deltaY)
        
        elementDiv.style.left = newLeft + 'px'
        elementDiv.style.top = newTop + 'px'
        
        element.left = newLeft
        element.top = newTop
        
        if (this.selectedElement && this.selectedElement.id === element.id) {
          this.selectedElement.left = newLeft
          this.selectedElement.top = newTop
        }
      })
      
      document.addEventListener('mouseup', () => {
        if (!isDragging) return
        
        isDragging = false
        elementDiv.style.opacity = '1'
        elementDiv.style.zIndex = element.zIndex || 1
        elementDiv.style.cursor = 'move'
        
        const index = this.canvasElements.findIndex(el => el.id === element.id)
        if (index !== -1) {
          this.canvasElements[index] = { ...element }
        }
        
        console.log(`简单拖拽结束: (${element.left}, ${element.top})`)
      })
    },
    
    /** 选中元素 */
    selectElement(element) {
      this.selectedElement = element
      // 移除其他元素的选中状态
      const elements = this.$refs.canvas.querySelectorAll('.canvas-element')
      elements.forEach(el => {
        el.style.border = '1px dashed #ccc'
      })
      // 高亮选中的元素
      const selectedEl = document.getElementById(`element-${element.id}`)
      if (selectedEl) {
        selectedEl.style.border = '2px solid #409eff'
      }
    },
    
    /** 更新元素 */
    updateElement() {
      console.log('更新元素属性：', this.selectedElement)
      if (!this.selectedElement) return
      
      // 更新画布中对应的DOM元素
      const elementDiv = document.getElementById(`element-${this.selectedElement.id}`)
      if (elementDiv) {
        elementDiv.style.left = this.selectedElement.left + 'px'
        elementDiv.style.top = this.selectedElement.top + 'px'
        elementDiv.style.fontSize = (this.selectedElement.fontSize || 12) + 'px'
        elementDiv.style.color = this.selectedElement.color || '#000000'
        
        if (this.selectedElement.type === 'text') {
          elementDiv.textContent = this.selectedElement.text || this.selectedElement.field || '文本'
        }
      }
      
      // 更新canvasElements数组中的对应元素
      const index = this.canvasElements.findIndex(el => el.id === this.selectedElement.id)
      if (index !== -1) {
        this.canvasElements[index] = { ...this.selectedElement }
      }
    },
    
    /** 清除选择 */
    clearSelection(e) {
      // 如果点击的是画布本身而不是元素，清除选择
      if (e.target === this.$refs.canvas) {
        this.selectedElement = null
        // 移除所有元素的高亮
        const elements = this.$refs.canvas.querySelectorAll('.canvas-element')
        elements.forEach(el => {
          el.style.border = '1px dashed #ccc'
        })
      }
    },
    
    /** 更新画布尺寸 */
    updateCanvasSize() {
      console.log('更新画布尺寸：', this.canvasSize)
      // 这里应该调用hiprint的尺寸更新方法
    },
    
    /** 放大 */
    zoomIn() {
      this.zoomLevel = Math.min(this.zoomLevel + 0.1, 2)
    },
    
    /** 缩小 */
    zoomOut() {
      this.zoomLevel = Math.max(this.zoomLevel - 0.1, 0.5)
    },
    
    /** 重置缩放 */
    resetZoom() {
      this.zoomLevel = 1
    },
    
    /** 预览模板 */
    handlePreview() {
      const mockData = this.getMockDataByBusinessType(this.templateInfo.businessType)
      this.hiprintTemplate.preview(mockData)
      console.log('预览模板，使用数据：', mockData)
    },
    
    /** 测试打印 */
    async handleTestPrint() {
      try {
        // 连接hiprint客户端
        await this.$hiprintConnect()
        
        const mockData = this.getMockDataByBusinessType(this.templateInfo.businessType)
        const templateJson = this.hiprintTemplate.getJson()
        
        await this.$hiprintPrint(mockData, templateJson)
        this.$message.success('测试打印成功')
      } catch (error) {
        this.$message.error('测试打印失败：' + error.message)
      }
    },
    
    /** 保存模板 */
    handleSave() {
      // 检查是否有设计内容
      if (this.canvasElements.length === 0) {
        this.$message.warning('请先在画布上添加一些设计元素再保存')
        return
      }
      
      console.log('准备保存模板，当前画布元素:', this.canvasElements)
      this.saveDialogVisible = true
    },
    
    /** 测试保存功能 */
    testSave() {
      if (this.canvasElements.length === 0) {
        this.$message.warning('请先添加一些元素到画布上')
        return
      }
      
      console.log('=== 测试保存功能 ===')
      console.log('画布元素数量:', this.canvasElements.length)
      console.log('画布元素详情:', JSON.parse(JSON.stringify(this.canvasElements)))
      console.log('模板设置:', JSON.parse(JSON.stringify(this.templateSettings)))
      
      // 构建测试数据
      const testTemplateData = {
        template: {
          width: this.templateSettings.width,
          height: this.templateSettings.height,
          panels: [{
            index: 0,
            width: this.templateSettings.width,
            height: this.templateSettings.height,
            paperType: 'A4',
            printElements: this.canvasElements.map(element => ({
              options: {
                left: parseInt(element.left),
                top: parseInt(element.top),
                width: parseInt(element.width || 80),
                height: parseInt(element.height || 20),
                fontSize: parseInt(element.fontSize || 12),
                color: element.color || '#000000',
                text: element.text || element.field || '',
                field: element.field || '',
                testData: element.value || ''
              },
              printElementType: {
                type: element.type
              }
            }))
          }]
        }
      }
      
      console.log('构建的测试模板数据:', JSON.parse(JSON.stringify(testTemplateData)))
      
      // 显示友好的总结信息
      const summary = {
        画布尺寸: `${this.templateSettings.width}mm x ${this.templateSettings.height}mm`,
        元素数量: this.canvasElements.length,
        元素类型: this.canvasElements.map(el => el.type),
        模板JSON长度: JSON.stringify(testTemplateData).length + '字符'
      }
      console.log('模板数据总结:', summary)
      
      this.$message.success(`测试数据构建成功！包含${this.canvasElements.length}个元素，请查看控制台输出`)
    },
    
    /** 测试模板加载功能 */
    testLoadTemplate() {
      console.log('=== 测试模板加载功能 ===')
      console.log('当前模板信息:', JSON.parse(JSON.stringify(this.templateInfo)))
      
      if (!this.templateInfo.templateJson) {
        this.$message.warning('当前模板没有保存的JSON数据')
        return
      }
      
      try {
        const templateData = JSON.parse(this.templateInfo.templateJson)
        console.log('解析的模板数据:', templateData)
        
        if (templateData.template && templateData.template.panels) {
          console.log('面板数量:', templateData.template.panels.length)
          
          templateData.template.panels.forEach((panel, panelIndex) => {
            console.log(`面板 ${panelIndex}:`, {
              index: panel.index,
              width: panel.width,
              height: panel.height,
              printElements: panel.printElements ? panel.printElements.length : 0
            })
            
            if (panel.printElements) {
              panel.printElements.forEach((element, elementIndex) => {
                console.log(`  元素 ${elementIndex}:`, {
                  type: element.printElementType?.type,
                  options: element.options
                })
              })
            }
          })
        }
        
        this.$message.success('模板数据解析成功，请查看控制台输出')
      } catch (error) {
        console.error('解析失败:', error)
        this.$message.error('模板数据解析失败：' + error.message)
      }
    },
    
    /** 确认保存 */
    confirmSave() {
      this.$refs.saveForm.validate(valid => {
        if (valid) {
          try {
            // 获取模板JSON数据
            let hiprintJsonData
            if (this.hiprintTemplate && typeof this.hiprintTemplate.getJson === 'function') {
              hiprintJsonData = this.hiprintTemplate.getJson()
              console.log('hiprint.getJson()返回数据:', hiprintJsonData)
            } else {
              // 如果hiprint未正确初始化，手动构建数据
              hiprintJsonData = {
                panels: [{
                  index: 0,
                  width: this.templateSettings.width,
                  height: this.templateSettings.height,
                  paperType: 'A4',
                  printElements: this.canvasElements.map(element => ({
                    options: {
                      left: parseInt(element.left),
                      top: parseInt(element.top),
                      width: parseInt(element.width || 80),
                      height: parseInt(element.height || 20),
                      fontSize: parseInt(element.fontSize || 12),
                      color: element.color || '#000000',
                      text: element.text || element.field || '',
                      field: element.field || '',
                      testData: element.value || ''
                    },
                    printElementType: {
                      type: element.type
                    }
                  }))
                }]
              }
            }
            
            // 统一的数据格式：确保有template包装层
            const templateJsonData = hiprintJsonData.template ? hiprintJsonData : { template: hiprintJsonData }
            const templateJson = JSON.stringify(templateJsonData)
            console.log('准备保存的模板数据:', templateJsonData)
            
            const saveData = {
              ...this.templateInfo,
              templateJson: templateJson,
              isDefault: this.templateInfo.isDefaultBool ? 'Y' : 'N'
            }
            
            console.log('保存数据:', saveData)
            
            // 数据验证
            if (!saveData.templateCode) {
              this.$message.error('模板编码不能为空')
              return
            }
            if (!saveData.templateName) {
              this.$message.error('模板名称不能为空')
              return
            }
            if (!saveData.businessType) {
              this.$message.error('业务类型不能为空')
              return
            }
            
            const savePromise = saveData.templateId 
              ? updateHiprintTemplate(saveData)
              : addHiprintTemplate(saveData)
            
            console.log('发起保存请求:', saveData.templateId ? '修改模板' : '新增模板')
            
            savePromise.then(response => {
              console.log('保存成功响应:', response)
              this.$message.success('保存成功')
              this.saveDialogVisible = false
              // 保存成功后留在设计界面，便于继续编辑
              // 如果需要跳转回列表页面，用户可以点击"返回"按钮
              console.log('保存成功，继续留在设计界面')
            }).catch(error => {
              console.error('保存失败详情:', error)
              console.error('错误响应:', error.response)
              
              let errorMessage = '保存失败'
              if (error.response && error.response.data) {
                if (error.response.data.msg) {
                  errorMessage = error.response.data.msg
                } else if (error.response.data.message) {
                  errorMessage = error.response.data.message
                } else {
                  errorMessage = JSON.stringify(error.response.data)
                }
              } else if (error.message) {
                errorMessage = error.message
              }
              
              this.$message.error('保存失败：' + errorMessage)
            })
          } catch (error) {
            console.error('构建模板数据失败:', error)
            this.$message.error('构建模板数据失败：' + error.message)
          }
        }
      })
    },
    
    /** 返回 */
    goBack() {
      this.$router.push('/print/hiprintTemplate/index')
    },
    
    /** 获取业务类型名称 */
    getBusinessTypeName(type) {
      const nameMap = {
        item: '物料标签',
        workorder: '工单流转卡', 
        task: '任务单',
        equipment: '设备标签'
      }
      return nameMap[type] || '未知'
    },
    
    /** 获取模拟数据 */
    getMockDataByBusinessType(businessType) {
      const mockDataMap = {
        item: {
          itemCode: 'ITEM001',
          itemName: '测试物料',
          specification: '100*50*20',
          unitOfMeasure: '个',
          createTime: new Date().toLocaleString()
        },
        workorder: {
          workorderCode: 'WO001',
          workorderName: '测试工单',
          itemCode: 'ITEM001',
          itemName: '测试物料',
          quantity: 100,
          createTime: new Date().toLocaleString()
        },
        task: {
          taskCode: 'TASK001',
          taskName: '测试任务',
          createTime: new Date().toLocaleString()
        },
        equipment: {
          equipmentCode: 'EQ001',
          equipmentName: '测试设备',
          specification: '型号A',
          createTime: new Date().toLocaleString()
        }
      }
      
      return mockDataMap[businessType] || {}
    },
    
    /** 测试拖拽功能 */
    testDragFunction() {
      console.log('=== 拖拽功能测试开始 ===')
      console.log('interact.js库状态:', window.interact ? '已加载' : '未加载')
      console.log('画布元素数量:', this.canvasElements.length)
      console.log('画布DOM元素:', this.$refs.canvas)
      
      if (this.canvasElements.length === 0) {
        this.$message.warning('请先添加一些元素到画布上再测试拖拽功能')
        return
      }
      
      // 检查每个元素的拖拽状态
      this.canvasElements.forEach(element => {
        const domElement = document.getElementById(`element-${element.id}`)
        if (domElement) {
          console.log(`元素 ${element.id}:`, {
            位置: `(${element.left}, ${element.top})`,
            DOM位置: `(${domElement.style.left}, ${domElement.style.top})`,
            cursor: domElement.style.cursor,
            className: domElement.className
          })
        }
      })
      
      this.$message.info('拖拽测试信息已输出到控制台，请尝试拖拽画布上的元素')
    },
    
    /** 渲染所有元素到画布 */
    renderAllElements() {
      console.log('开始渲染所有元素到画布，元素数量:', this.canvasElements.length)
      
      // 清空画布中现有的元素
      this.$nextTick(() => {
        const canvas = this.$refs.canvas
        if (!canvas) {
          console.error('画布不存在，无法渲染元素')
          return
        }
        
        // 清除现有元素
        const existingElements = canvas.querySelectorAll('.canvas-element')
        existingElements.forEach(element => element.remove())
        
        // 渲染所有元素
        this.canvasElements.forEach((element, index) => {
          console.log(`渲染元素 ${index + 1}/${this.canvasElements.length}:`, element)
          this.renderElementOnCanvas(element)
        })
        
        console.log('所有元素渲染完成')
      })
    }
  }
}
</script>

<style scoped>
.hiprint-designer {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #f5f5f5;
}

.designer-header {
  height: 60px;
  background-color: #fff;
  border-bottom: 1px solid #e6e6e6;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 20px;
}

.header-left {
  display: flex;
  align-items: center;
}

.template-title {
  font-size: 18px;
  font-weight: bold;
  margin-left: 15px;
}

.designer-container {
  flex: 1;
  display: flex;
  overflow: hidden;
}

.element-panel {
  width: 250px;
  background-color: #fff;
  border-right: 1px solid #e6e6e6;
  overflow-y: auto;
  flex-shrink: 0;
}

.panel-section {
  padding: 10px;
  border-bottom: 1px solid #f0f0f0;
}

.section-title {
  margin: 0 0 15px 0;
  font-size: 14px;
  font-weight: bold;
  color: #333;
}

.element-group, .field-group {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}

.element-item, .field-item {
  padding: 12px;
  border: 1px solid #ddd;
  border-radius: 4px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.element-item:hover, .field-item:hover {
  border-color: #409eff;
  background-color: #f0f8ff;
}

.element-item i, .field-item i {
  font-size: 20px;
  margin-bottom: 5px;
  color: #409eff;
}

.element-item span, .field-item span {
  font-size: 12px;
  color: #666;
}

.design-canvas {
  flex: 1;
  display: flex;
  flex-direction: column;
  background-color: #f0f2f5;
  min-width: 0;
}

.canvas-toolbar {
  height: 40px;
  background-color: #fff;
  border-bottom: 1px solid #e6e6e6;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 10px;
}

.canvas-size {
  color: #666;
  font-size: 12px;
}

.canvas-wrapper {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: 5px;
  transform-origin: center;
  transition: transform 0.3s;
  overflow: auto;
  min-height: 500px;
}

.canvas-element {
  user-select: none;
  transition: border-color 0.2s;
  min-width: 30px;
  min-height: 20px;
  box-sizing: border-box;
  white-space: nowrap;
  overflow: visible;
}

.canvas-element:hover {
  border-color: #409eff !important;
  box-shadow: 0 2px 4px rgba(64, 158, 255, 0.3);
}

.canvas-element:active {
  cursor: grabbing !important;
}

/* 确保画布相对定位以支持绝对定位的子元素 */
.canvas {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  position: relative;
  overflow: visible;
  background-color: #ffffff;
  border: 1px solid #d9d9d9;
  border-radius: 2px;
  margin: 0;
  /* 确保画布有足够的最小尺寸 */
  min-width: 300px;
  min-height: 200px;
}

.property-panel {
  width: 280px;
  background-color: #fff;
  border-left: 1px solid #e6e6e6;
  overflow-y: auto;
  flex-shrink: 0;
}

.no-selection {
  text-align: center;
  color: #999;
  padding: 20px;
}

.unit {
  margin-left: 5px;
  color: #999;
  font-size: 12px;
}
</style>