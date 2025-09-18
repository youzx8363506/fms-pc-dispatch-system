<template>
  <el-dialog
    title="修改工票"
    :visible.sync="visible"
    width="800px"
    :before-close="handleClose"
    :close-on-click-modal="false"
  >
    <el-form
      ref="editForm"
      :model="editForm"
      :rules="rules"
      label-width="120px"
      size="small"
    >
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="票号">
            <el-input v-model="editForm.ticketCode" :disabled="true" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="生产日期">
            <el-date-picker
              v-model="editForm.productionDate"
              type="date"
              placeholder="选择生产日期"
              format="yyyy-MM-dd"
              value-format="yyyy-MM-dd"
              style="width: 100%"
            />
          </el-form-item>
        </el-col>
      </el-row>
      
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="任务编号">
            <el-input v-model="editForm.taskCode" :disabled="true" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="工单编号">
            <el-input v-model="editForm.workOrderCode" :disabled="true" />
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="工作中心" prop="workCenterId">
            <el-select
              v-model="editForm.workCenterId"
              placeholder="请选择工作中心"
              @change="onWorkCenterChange"
              style="width: 100%"
            >
              <el-option
                v-for="item in workCenterOptions"
                :key="item.workCenterId"
                :label="item.workCenterName"
                :value="item.workCenterId"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="班组" prop="teamId">
            <el-select
              v-model="editForm.teamId"
              placeholder="请选择班组"
              @change="onTeamChange"
              style="width: 100%"
            >
              <el-option
                v-for="item in teamOptions"
                :key="item.teamId"
                :label="item.teamName"
                :value="item.teamId"
              />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="生产人" prop="personnelId">
            <el-select
              v-model="editForm.personnelId"
              placeholder="请选择生产人"
              @change="onPersonnelChange"
              style="width: 100%"
            >
              <el-option
                v-for="item in personnelOptions"
                :key="item.personnelId"
                :label="item.personnelName"
                :value="item.personnelId"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="手机号码">
            <el-input v-model="editForm.phoneNumber" placeholder="请输入手机号码" />
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="品号">
            <el-input v-model="editForm.itemCode" :disabled="true" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="品名">
            <el-input v-model="editForm.itemName" :disabled="true" />
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="工序" prop="processId">
            <el-select
              v-model="editForm.processId"
              placeholder="请选择工序"
              @change="onProcessChange"
              style="width: 100%"
            >
              <el-option
                v-for="item in processOptions"
                :key="item.processId"
                :label="item.processName"
                :value="item.processId"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="设备">
            <el-select
              v-model="editForm.machineryId"
              placeholder="请选择设备"
              style="width: 100%"
            >
              <el-option
                v-for="item in equipmentOptions"
                :key="item.machineryId"
                :label="item.machineryName"
                :value="item.machineryId"
              />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="任务数量" prop="planQuantity">
            <el-input-number
              v-model="editForm.planQuantity"
              :precision="2"
              :min="0"
              style="width: 100%"
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="要求开始时间" prop="planStartTime">
            <el-time-picker
              v-model="editForm.planStartTime"
              placeholder="选择开始时间"
              format="HH:mm:ss"
              value-format="HH:mm:ss"
              style="width: 100%"
            />
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="要求结束时间" prop="planEndTime">
            <el-time-picker
              v-model="editForm.planEndTime"
              placeholder="选择结束时间"
              format="HH:mm:ss"
              value-format="HH:mm:ss"
              style="width: 100%"
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="派工员">
            <el-input v-model="editForm.dispatcherName" :disabled="true" />
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="派工员电话">
            <el-input v-model="editForm.dispatcherPhone" :disabled="true" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="派工时间">
            <el-input v-model="editForm.dispatchTime" :disabled="true" />
          </el-form-item>
        </el-col>
      </el-row>

      <el-row>
        <el-col :span="24">
          <el-form-item label="修改原因">
            <el-input
              v-model="editForm.updateReason"
              type="textarea"
              :rows="3"
              placeholder="请输入修改原因"
            />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>

    <div slot="footer" class="dialog-footer">
      <el-button @click="handleClose">取 消</el-button>
      <el-button type="primary" @click="handleSubmit" :loading="loading">确 定</el-button>
    </div>
  </el-dialog>
</template>

<script>
import { 
  getSimpleTaskRelatedData,
  reissueRecalledWorkTicket 
} from '@/api/mes/personnelDispatch'

export default {
  name: 'WorkTicketEditDialog',
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    ticketData: {
      type: Object,
      default: () => ({})
    }
  },
  data() {
    return {
      loading: false,
      // 初始化标志，防止初始化时触发联动事件
      isInitializing: false,
      editForm: {
        ticketId: null,
        ticketCode: '',
        ticketStatus: '',
        productionDate: '',
        taskId: null,
        taskCode: '',
        workOrderCode: '',
        workCenterId: null,
        teamId: null,
        personnelId: null,
        phoneNumber: '',
        itemCode: '',
        itemName: '',
        processId: null,
        machineryId: null,
        planStartTime: '',
        planEndTime: '',
        planQuantity: null,
        dispatcherName: '',
        dispatcherPhone: '',
        dispatchTime: '',
        updateReason: ''
      },
      // 存储从一体化API获取的所有数据
      taskRelatedData: null,
      // 存储原始名称字段用于ID匹配
      originalNames: {
        workCenterName: '',
        teamName: '',
        processName: '',
        machineName: '',
        personnelName: ''
      },
      workCenterOptions: [],
      teamOptions: [],
      personnelOptions: [],
      processOptions: [],
      equipmentOptions: [],
      rules: {
        workCenterId: [
          { required: true, message: '请选择工作中心', trigger: 'change' }
        ],
        teamId: [
          { required: true, message: '请选择班组', trigger: 'change' }
        ],
        personnelId: [
          { required: true, message: '请选择执行人员', trigger: 'change' }
        ],
        processId: [
          { required: true, message: '请选择工序', trigger: 'change' }
        ],
        planStartTime: [
          { required: true, message: '请选择计划开始时间', trigger: 'change' }
        ],
        planEndTime: [
          { required: true, message: '请选择计划结束时间', trigger: 'change' }
        ],
        planQuantity: [
          { required: true, message: '请输入计划数量', trigger: 'blur' }
        ]
      }
    }
  },
  watch: {
    visible(val) {
      // console.log('=== visible changed ===')
      // console.log('visible:', val)
      // console.log('当前ticketData:', this.ticketData)
      // console.log('ticketData的keys:', this.ticketData ? Object.keys(this.ticketData) : 'ticketData is null')
      if (val && this.ticketData && this.ticketData.ticketId) {
        // console.log('visible变化触发初始化')
        this.initFormData()
        this.loadTaskRelatedData()
      }
    },
    ticketData: {
      handler(val, oldVal) {
        // console.log('=== ticketData watch triggered ===')
        // console.log('新值:', val)
        // console.log('新值的keys:', val ? Object.keys(val) : 'val is null')
        // console.log('旧值:', oldVal)
        // console.log('visible状态:', this.visible)
        if (val && this.visible) {
          // console.log('ticketData变化触发初始化')
          this.initFormData()
          this.loadTaskRelatedData()
        }
      },
      deep: true,
      immediate: true
    }
  },
  methods: {
    /**
     * 发送状态消息到父组件
     */
    emitStatusMessage(text, type = 'info', autoRemoveDelay = 5000) {
      this.$emit('status-message', {
        text: text,
        type: type,
        timestamp: new Date(),
        autoRemove: autoRemoveDelay > 0
      })
    },

    initFormData() {
      // 调试信息：打印传入的数据
      // console.log('WorkTicketEditDialog initFormData - ticketData:', this.ticketData)
      
      // 从工票时间中提取时间部分
      const planStartTime = this.ticketData.planStartTime
      const planEndTime = this.ticketData.planEndTime
      let startTimeOnly = ''
      let endTimeOnly = ''
      let productionDate = ''
      
      if (planStartTime) {
        const startDate = new Date(planStartTime)
        startTimeOnly = startDate.toTimeString().slice(0, 8)
        productionDate = startDate.toISOString().slice(0, 10)
      }
      
      if (planEndTime) {
        const endDate = new Date(planEndTime)
        endTimeOnly = endDate.toTimeString().slice(0, 8)
      }
      
      this.editForm = {
        ticketId: this.ticketData.ticketId,
        ticketCode: this.ticketData.ticketCode,
        ticketStatus: this.ticketData.ticketStatus,
        productionDate: productionDate,
        taskId: this.ticketData.taskId,
        taskCode: this.ticketData.taskCode,
        workOrderCode: this.ticketData.workOrderCode,
        workCenterId: this.ticketData.workCenterId ? Number(this.ticketData.workCenterId) : null,
        teamId: this.ticketData.teamId ? Number(this.ticketData.teamId) : null,
        personnelId: this.ticketData.personnelId ? Number(this.ticketData.personnelId) : null,
        phoneNumber: this.ticketData.phoneNumber || '',
        itemCode: this.ticketData.itemCode || '',
        itemName: this.ticketData.itemName || '',
        processId: this.ticketData.processId ? Number(this.ticketData.processId) : null,
        machineryId: this.ticketData.machineryId ? Number(this.ticketData.machineryId) : null,
        planStartTime: startTimeOnly,
        planEndTime: endTimeOnly,
        planQuantity: this.ticketData.planQuantity,
        dispatcherName: this.ticketData.dispatcherName || '',
        dispatcherPhone: this.ticketData.dispatcherPhone || '',
        dispatchTime: this.ticketData.dispatchTime || '',
        updateReason: ''
      }
      
      // 保存原始名称字段用于匹配ID
      this.originalNames = {
        workCenterName: this.ticketData.workCenterName,
        teamName: this.ticketData.teamName,
        processName: this.ticketData.processName,
        machineName: this.ticketData.machineName,
        personnelName: this.ticketData.personnelName
      }

      // 调试信息：打印初始化后的表单数据
      // console.log('WorkTicketEditDialog initFormData - editForm:', this.editForm)
      // console.log('WorkTicketEditDialog initFormData - originalNames:', this.originalNames)
    },
    async loadTaskRelatedData() {
      if (!this.editForm.taskId) {
        // console.log('taskId为空，跳过加载任务相关数据，使用原始工票数据初始化选项')
        this.initOptionsFromTicketData()
        return
      }

      try {
        const response = await getSimpleTaskRelatedData(this.editForm.taskId)
        if (response.code === 200 && response.data && response.data.success) {
          this.taskRelatedData = response.data
          this.initAllOptions()
        } else {
          // console.warn('获取任务相关数据失败，使用原始工票数据初始化:', response.msg)
          this.initOptionsFromTicketData()
        }
      } catch (error) {
        // console.error('获取任务相关数据失败，使用原始工票数据初始化:', error)
        this.initOptionsFromTicketData()
      }
    },
    
    // 新增方法：从原始工票数据初始化选项
    initOptionsFromTicketData() {
      // console.log('使用原始工票数据初始化选项')
      
      // 从工票数据中提取工作中心选项
      if (this.ticketData.workCenterId || this.ticketData.workCenterName) {
        this.workCenterOptions = [{
          workCenterId: this.ticketData.workCenterId ? Number(this.ticketData.workCenterId) : 1,
          workCenterName: this.ticketData.workCenterName || '默认工作中心'
        }]
      } else {
        this.workCenterOptions = [{ workCenterId: 1, workCenterName: '默认工作中心' }]
      }
      
      // 从工票数据中提取班组选项
      if (this.ticketData.teamId || this.ticketData.teamName) {
        this.teamOptions = [{
          teamId: this.ticketData.teamId ? Number(this.ticketData.teamId) : 1,
          teamName: this.ticketData.teamName || '默认班组'
        }]
      } else {
        this.teamOptions = [{ teamId: 1, teamName: '默认班组' }]
      }
      
      // 从工票数据中提取人员选项
      if (this.ticketData.personnelId || this.ticketData.personnelName) {
        this.personnelOptions = [{
          personnelId: this.ticketData.personnelId ? Number(this.ticketData.personnelId) : 1,
          personnelName: this.ticketData.personnelName || '默认人员',
          teamId: this.ticketData.teamId ? Number(this.ticketData.teamId) : 1,
          phoneNumber: this.ticketData.phoneNumber || ''
        }]
      } else {
        this.personnelOptions = [{ personnelId: 1, personnelName: '默认人员', teamId: 1, phoneNumber: '' }]
      }
      
      // 从工票数据中提取工序选项
      if (this.ticketData.processId || this.ticketData.processName) {
        this.processOptions = [{
          processId: this.ticketData.processId ? Number(this.ticketData.processId) : 1,
          processName: this.ticketData.processName || '默认工序',
          processCode: this.ticketData.processCode || ''
        }]
      } else {
        this.processOptions = [{ processId: 1, processName: '默认工序', processCode: '' }]
      }
      
      // 从工票数据中提取设备选项
      if (this.ticketData.machineryId || this.ticketData.machineName) {
        this.equipmentOptions = [{
          machineryId: this.ticketData.machineryId ? Number(this.ticketData.machineryId) : 1,
          machineryName: this.ticketData.machineName || '默认设备',
          machineryCode: this.ticketData.machineCode || ''
        }]
      } else {
        this.equipmentOptions = [{ machineryId: 1, machineryName: '默认设备', machineryCode: '' }]
      }

      // console.log('从工票数据初始化的选项:')
      // console.log('- workCenterOptions:', this.workCenterOptions)
      // console.log('- teamOptions:', this.teamOptions)
      // console.log('- personnelOptions:', this.personnelOptions)
      // console.log('- processOptions:', this.processOptions)
      // console.log('- equipmentOptions:', this.equipmentOptions)
      
      // 确保表单字段有正确的值
      this.$nextTick(() => {
        if (!this.editForm.workCenterId && this.workCenterOptions.length > 0) {
          this.editForm.workCenterId = this.workCenterOptions[0].workCenterId
        }
        if (!this.editForm.teamId && this.teamOptions.length > 0) {
          this.editForm.teamId = this.teamOptions[0].teamId
        }
        if (!this.editForm.personnelId && this.personnelOptions.length > 0) {
          this.editForm.personnelId = this.personnelOptions[0].personnelId
        }
        if (!this.editForm.processId && this.processOptions.length > 0) {
          this.editForm.processId = this.processOptions[0].processId
        }
        if (!this.editForm.machineryId && this.equipmentOptions.length > 0) {
          this.editForm.machineryId = this.equipmentOptions[0].machineryId
        }
        // console.log('从工票数据设置表单值后的结果:', {
        //   workCenterId: this.editForm.workCenterId,
        //   teamId: this.editForm.teamId,
        //   personnelId: this.editForm.personnelId,
        //   processId: this.editForm.processId,
        //   machineryId: this.editForm.machineryId
        // })
      })
    },
    
    initAllOptions() {
      if (!this.taskRelatedData) return
      
      // 设置初始化标志，防止触发联动事件
      this.isInitializing = true
      
      // 保存当前表单中的值，用于设置选项后恢复
      const currentFormValues = {
        workCenterId: this.editForm.workCenterId,
        teamId: this.editForm.teamId,
        personnelId: this.editForm.personnelId,
        processId: this.editForm.processId,
        machineryId: this.editForm.machineryId
      }
      // console.log('initAllOptions - 当前表单值:', currentFormValues)
      // console.log('initAllOptions - taskRelatedData:', this.taskRelatedData)
      
      // 初始化工作中心选项 (从多个数据源获取)
      this.workCenterOptions = []
      const workCenterSet = new Set() // 用于去重
      
      // 方式1：从工位信息中获取工作中心
      if (this.taskRelatedData.workstation) {
        const workstation = this.taskRelatedData.workstation
        if (workstation.workCenterId) {
          const id = Number(workstation.workCenterId)
          const name = workstation.workCenterName || workstation.workstationName || workstation.workshopName || `工作中心-${id}`
          if (!workCenterSet.has(id)) {
            this.workCenterOptions.push({
              workCenterId: id,
              workCenterName: name
            })
            workCenterSet.add(id)
          }
        }
      }
      
      // 方式2：从工作中心列表中获取
      if (this.taskRelatedData.workCenters && Array.isArray(this.taskRelatedData.workCenters)) {
        this.taskRelatedData.workCenters.forEach(wc => {
          if (wc.workCenterId) {
            const id = Number(wc.workCenterId)
            const name = wc.workCenterName || `工作中心-${id}`
            if (!workCenterSet.has(id)) {
              this.workCenterOptions.push({
                workCenterId: id,
                workCenterName: name
              })
              workCenterSet.add(id)
            }
          }
        })
      }
      
      // 方式3：从原始工票数据获取（始终尝试，确保当前工作中心可用）
      if (this.ticketData && (this.ticketData.workCenterId || this.ticketData.workCenterName)) {
        const id = this.ticketData.workCenterId ? Number(this.ticketData.workCenterId) : null
        const name = this.ticketData.workCenterName
        
        if (id && !workCenterSet.has(id)) {
          this.workCenterOptions.push({
            workCenterId: id,
            workCenterName: name || `工作中心-${id}`
          })
          workCenterSet.add(id)
        } else if (name && !this.workCenterOptions.find(wc => wc.workCenterName === name)) {
          // 如果没有ID但有名称，创建一个临时选项
          const tempId = Date.now() // 临时ID
          this.workCenterOptions.push({
            workCenterId: tempId,
            workCenterName: name
          })
          workCenterSet.add(tempId)
        }
      }
      
      // 方式4：如果仍然没有选项，创建默认选项
      if (this.workCenterOptions.length === 0) {
        this.workCenterOptions.push({
          workCenterId: 1,
          workCenterName: '默认工作中心'
        })
      }
      // console.log('初始化工作中心选项 (多源合并):', this.workCenterOptions)
      // console.log('可用数据源:', {
      //   workstation: !!this.taskRelatedData.workstation,
      //   workCenters: !!this.taskRelatedData.workCenters,
      //   ticketDataWorkCenter: !!(this.ticketData && this.ticketData.workCenterId)
      // })
      
      // 初始化班组选项
      this.teamOptions = (this.taskRelatedData.teams || []).map(team => ({
        teamId: Number(team.teamId), // 确保为数字类型
        teamName: team.teamName
      }))
      console.log('初始化班组选项:', this.teamOptions)
      
      // 初始化人员选项（带班组关系和电话号码）
      this.personnelOptions = (this.taskRelatedData.personnel || []).map(person => ({
        personnelId: Number(person.personnelId), // 确保为数字类型
        personnelName: person.personnelName,
        teamId: Number(person.teamId), // 确保为数字类型
        teamName: person.teamName,
        phoneNumber: person.phoneNumber || person.phonenumber || ''
      }))
      
      // 初始化设备选项 - 修正字段映射
      this.equipmentOptions = (this.taskRelatedData.equipment || []).map(equipment => ({
        machineryId: Number(equipment.equipmentId || equipment.machineryId), // 确保为数字类型
        machineryName: equipment.equipmentName || equipment.machineryName,
        machineryCode: equipment.equipmentCode || equipment.machineryCode
      }))
      console.log('初始化设备选项:', this.equipmentOptions)
      
      // 初始化工序选项（从一体化数据中获取）
      this.processOptions = (this.taskRelatedData.processes || []).map(process => ({
        processId: Number(process.processId), // 确保为数字类型
        processCode: process.processCode,
        processName: process.processName,
        orderNum: process.orderNum,
        standardManualTime: process.standardManualTime,
        standardMachineTime: process.standardMachineTime
      }))
      console.log('初始化工序选项:', this.processOptions)
      
      // 从任务相关数据获取产品信息（如果editForm中没有的话）
      if (this.taskRelatedData.workstation) {
        const workstation = this.taskRelatedData.workstation
        if (!this.editForm.itemCode && workstation.itemCode) {
          this.editForm.itemCode = workstation.itemCode
          console.log('从workstation填充itemCode:', workstation.itemCode)
        }
        if (!this.editForm.itemName && workstation.itemName) {
          this.editForm.itemName = workstation.itemName
          console.log('从workstation填充itemName:', workstation.itemName)
        }
      }
      
      // 在下一个tick中恢复表单值，确保选项已经渲染完成
      this.$nextTick(() => {
        console.log('$nextTick中恢复值 - 当前选项数据:')
        console.log('工作中心选项:', this.workCenterOptions)
        console.log('班组选项:', this.teamOptions)
        console.log('工序选项:', this.processOptions)
        console.log('设备选项:', this.equipmentOptions)
        console.log('要恢复的值:', currentFormValues)
        
        // 检查选项中是否包含要恢复的值
        if (currentFormValues.workCenterId) {
          const workCenterMatch = this.workCenterOptions.find(item => item.workCenterId === Number(currentFormValues.workCenterId))
          console.log('工作中心匹配检查:', workCenterMatch)
        }
        if (currentFormValues.teamId) {
          const teamMatch = this.teamOptions.find(item => item.teamId === Number(currentFormValues.teamId))
          console.log('班组匹配检查:', teamMatch)
        }
        
        // 恢复表单中的下拉选择值，确保数据类型匹配
        if (currentFormValues.workCenterId) {
          console.log('恢复工作中心ID:', currentFormValues.workCenterId, '类型:', typeof currentFormValues.workCenterId)
          this.editForm.workCenterId = Number(currentFormValues.workCenterId) // 确保为数字类型
          // 检查值是否被正确设置
          setTimeout(() => {
            console.log('工作中心值设置后检查:', this.editForm.workCenterId, '类型:', typeof this.editForm.workCenterId)
          }, 100)
        }
        if (currentFormValues.teamId) {
          console.log('恢复班组ID:', currentFormValues.teamId, '类型:', typeof currentFormValues.teamId)
          this.editForm.teamId = Number(currentFormValues.teamId) // 确保为数字类型
          // 检查值是否被正确设置
          setTimeout(() => {
            console.log('班组值设置后检查:', this.editForm.teamId, '类型:', typeof this.editForm.teamId)
          }, 100)
        }
        if (currentFormValues.personnelId) {
          console.log('恢复人员ID:', currentFormValues.personnelId, '类型:', typeof currentFormValues.personnelId)
          this.editForm.personnelId = Number(currentFormValues.personnelId) // 确保为数字类型
        }
        if (currentFormValues.processId) {
          console.log('恢复工序ID:', currentFormValues.processId, '类型:', typeof currentFormValues.processId)
          this.editForm.processId = Number(currentFormValues.processId) // 确保为数字类型
        }
        if (currentFormValues.machineryId) {
          console.log('恢复设备ID:', currentFormValues.machineryId, '类型:', typeof currentFormValues.machineryId)
          this.editForm.machineryId = Number(currentFormValues.machineryId) // 确保为数字类型
        }
        
        // 根据原始名称匹配ID（如果当前ID为null）
        this.matchIdsByNames()
        
        // 确保工作中心有值显示，特殊处理
        if (!this.editForm.workCenterId && this.originalNames.workCenterName && this.workCenterOptions.length > 0) {
          // 尝试精确匹配
          let matchedCenter = this.workCenterOptions.find(wc => wc.workCenterName === this.originalNames.workCenterName)
          // 如果精确匹配失败，使用模糊匹配
          if (!matchedCenter) {
            matchedCenter = this.workCenterOptions.find(wc => 
              wc.workCenterName.includes(this.originalNames.workCenterName) ||
              this.originalNames.workCenterName.includes(wc.workCenterName)
            )
          }
          // 如果仍然没有匹配，使用第一个选项
          if (!matchedCenter && this.workCenterOptions.length > 0) {
            matchedCenter = this.workCenterOptions[0]
            console.log('工作中心无法匹配，使用第一个选项:', matchedCenter)
          }
          
          if (matchedCenter) {
            this.editForm.workCenterId = matchedCenter.workCenterId
            console.log('✅ 工作中心最终匹配结果:', matchedCenter)
          }
        }
        
        // 初始化完成，允许触发联动事件
        this.isInitializing = false
        
        // console.log('选项初始化完成，恢复表单值:', currentFormValues)

        // 调试信息
        // console.log('initAllOptions完成后的editForm:', {
        //   workCenterId: this.editForm.workCenterId,
        //   teamId: this.editForm.teamId,
        //   personnelId: this.editForm.personnelId,
        //   processId: this.editForm.processId,
        //   machineryId: this.editForm.machineryId,
        //   itemCode: this.editForm.itemCode,
        //   itemName: this.editForm.itemName,
        //   phoneNumber: this.editForm.phoneNumber,
        //   dispatcherName: this.editForm.dispatcherName
        // })
      })
    },
    onWorkCenterChange(value) {
      // 如果正在初始化，不执行联动逻辑
      if (this.isInitializing) return
      
      // 工作中心变化时重置相关字段
      this.editForm.teamId = null
      this.editForm.personnelId = null
      this.editForm.machineryId = null
      
      // 过滤人员选项（如果有工作中心约束）
      this.filterPersonnelByTeam()
    },
    onTeamChange(value) {
      // 如果正在初始化，不执行联动逻辑
      if (this.isInitializing) return
      
      // 班组变化时重置人员选择并过滤人员列表
      this.editForm.personnelId = null
      this.filterPersonnelByTeam()
    },
    onProcessChange(value) {
      // 如果正在初始化，不执行联动逻辑
      if (this.isInitializing) return
      
      // 工序变化时重置设备选择
      this.editForm.machineryId = null
      // 设备选项已经从一体化API获取，无需额外过滤
    },
    filterPersonnelByTeam() {
      // 根据选择的班组过滤人员列表
      if (!this.taskRelatedData || !this.taskRelatedData.personnel) return
      
      if (this.editForm.teamId) {
        // 如果选择了班组，只显示该班组的人员
        this.personnelOptions = this.taskRelatedData.personnel
          .filter(person => person.teamId === this.editForm.teamId)
          .map(person => ({
            personnelId: person.personnelId,
            personnelName: person.personnelName,
            teamId: person.teamId,
            teamName: person.teamName,
            phoneNumber: person.phoneNumber || person.phonenumber || ''
          }))
      } else {
        // 如果未选择班组，显示所有人员
        this.personnelOptions = this.taskRelatedData.personnel.map(person => ({
          personnelId: person.personnelId,
          personnelName: person.personnelName,
          teamId: person.teamId,
          teamName: person.teamName,
          phoneNumber: person.phoneNumber || person.phonenumber || ''
        }))
      }
    },
    onPersonnelChange(personnelId) {
      // 如果正在初始化，不执行联动逻辑
      if (this.isInitializing) return
      
      // 人员变化时自动填充手机号码
      if (!personnelId || !this.personnelOptions || !this.personnelOptions.length) {
        this.editForm.phoneNumber = ''
        return
      }
      
      const selectedPerson = this.personnelOptions.find(person => 
        person.personnelId === personnelId
      )
      
      if (selectedPerson) {
        this.editForm.phoneNumber = selectedPerson.phoneNumber || ''
        // console.log('人员选择变化，更新电话号码:', selectedPerson.phoneNumber)
      }
    },
    handleSubmit() {
      this.$refs.editForm.validate(async (valid) => {
        if (!valid) return
        
        
        // 合并生产日期和时间，组成完整的datetime字符串用于提交
        const submitData = { ...this.editForm }
        if (this.editForm.productionDate && this.editForm.planStartTime) {
          submitData.planStartTime = `${this.editForm.productionDate} ${this.editForm.planStartTime}`
        }
        if (this.editForm.productionDate && this.editForm.planEndTime) {
          // 处理跨天情况：如果结束时间小于开始时间，说明跨天了
          if (this.editForm.planStartTime && this.editForm.planEndTime) {
            const startTime = this.editForm.planStartTime
            const endTime = this.editForm.planEndTime
            
            // 比较时间字符串，如果结束时间小于开始时间，说明跨天
            if (endTime < startTime) {
              // 结束时间跨天，需要加一天
              const productionDate = new Date(this.editForm.productionDate)
              productionDate.setDate(productionDate.getDate() + 1)
              const nextDay = productionDate.toISOString().slice(0, 10)
              
              // 询问用户确认跨天处理
              const confirmed = await this.$confirm(
                `检测到可能的跨天作业：\n开始时间：${this.editForm.planStartTime}\n结束时间：${this.editForm.planEndTime}\n\n系统将自动将结束时间调整为次日（${nextDay} ${this.editForm.planEndTime}），是否继续？`, 
                '跨天作业确认', 
                {
                  confirmButtonText: '确定',
                  cancelButtonText: '取消',
                  type: 'warning'
                }
              ).catch(() => false)
              
              if (!confirmed) {
                this.loading = false
                return
              }
              
              submitData.planEndTime = `${nextDay} ${this.editForm.planEndTime}`
              // console.log('用户确认跨天作业:', {
              //   startTime: submitData.planStartTime,
              //   endTime: submitData.planEndTime,
              //   originalEndTime: `${this.editForm.productionDate} ${this.editForm.planEndTime}`
              // })
            } else {
              submitData.planEndTime = `${this.editForm.productionDate} ${this.editForm.planEndTime}`
            }
          } else {
            submitData.planEndTime = `${this.editForm.productionDate} ${this.editForm.planEndTime}`
          }
        }
        
        this.loading = true
        try {
          const response = await reissueRecalledWorkTicket(submitData)
          if (response.code === 200) {
            this.emitStatusMessage('工票重新发放成功', 'success')
            this.$emit('success')
            this.handleClose()
          } else {
            this.emitStatusMessage(response.msg || '工票重新发放失败', 'error')
          }
        } catch (error) {
          // console.error('工票重新发放失败:', error)
          this.emitStatusMessage('工票重新发放失败: ' + (error.message || '未知错误'), 'error')
        } finally {
          this.loading = false
        }
      })
    },
    
    // 根据原始名称字段匹配ID
    matchIdsByNames() {
      // console.log('开始根据名称匹配ID:', this.originalNames)
      // console.log('当前可用选项数据:')
      // console.log('- workCenterOptions:', this.workCenterOptions)
      // console.log('- teamOptions:', this.teamOptions)
      // console.log('- processOptions:', this.processOptions)
      // console.log('- equipmentOptions:', this.equipmentOptions)
      
      // 匹配工作中心ID - 增强匹配逻辑
      if (!this.editForm.workCenterId && this.originalNames.workCenterName && this.workCenterOptions.length > 0) {
        // console.log(`尝试匹配工作中心名称: "${this.originalNames.workCenterName}"`)
        // console.log('工作中心选项详情:', this.workCenterOptions.map(wc => ({ id: wc.workCenterId, name: wc.workCenterName })))
        
        // 1. 精确匹配
        let workCenter = this.workCenterOptions.find(wc => wc.workCenterName === this.originalNames.workCenterName)
        
        // 2. 模糊匹配
        if (!workCenter) {
          workCenter = this.workCenterOptions.find(wc => 
            wc.workCenterName.includes(this.originalNames.workCenterName) ||
            this.originalNames.workCenterName.includes(wc.workCenterName)
          )
        }
        
        // 3. 忽略大小写匹配
        if (!workCenter) {
          workCenter = this.workCenterOptions.find(wc => 
            wc.workCenterName.toLowerCase() === this.originalNames.workCenterName.toLowerCase()
          )
        }
        
        if (workCenter) {
          // console.log(`✅ 根据工作中心名称 "${this.originalNames.workCenterName}" 找到ID:`, workCenter.workCenterId)
          this.editForm.workCenterId = workCenter.workCenterId
        } else {
          // console.log(`❌ 未找到工作中心名称 "${this.originalNames.workCenterName}" 对应的ID`)
          // 如果完全找不到，使用第一个选项作为默认值
          if (this.workCenterOptions.length > 0) {
            // console.log('使用第一个工作中心作为默认值:', this.workCenterOptions[0])
            this.editForm.workCenterId = this.workCenterOptions[0].workCenterId
          }
        }
      } else if (!this.editForm.workCenterId && this.workCenterOptions.length > 0) {
        // 如果没有原始名称，但有选项，使用第一个选项
        // console.log('没有工作中心名称匹配，使用第一个选项:', this.workCenterOptions[0])
        this.editForm.workCenterId = this.workCenterOptions[0].workCenterId
      }
      
      // 匹配班组ID
      if (!this.editForm.teamId && this.originalNames.teamName) {
        // console.log(`尝试匹配班组名称: "${this.originalNames.teamName}"`)
        // console.log('班组选项详情:', this.teamOptions.map(t => ({ id: t.teamId, name: t.teamName })))
        
        const team = this.teamOptions.find(t => t.teamName === this.originalNames.teamName)
        if (team) {
          // console.log(`✅ 根据班组名称 "${this.originalNames.teamName}" 找到ID:`, team.teamId)
          this.editForm.teamId = team.teamId
        } else {
          // console.log(`❌ 未找到班组名称 "${this.originalNames.teamName}" 对应的ID`)
          // console.log('可能的原因：1) 班组数据未正确加载；2) 名称不匹配；3) 数据结构问题')
        }
      }
      
      // 匹配工序ID
      if (!this.editForm.processId && this.originalNames.processName) {
        const process = this.processOptions.find(p => p.processName === this.originalNames.processName)
        if (process) {
          // console.log(`根据工序名称 "${this.originalNames.processName}" 找到ID:`, process.processId)
          this.editForm.processId = process.processId
        } else {
          // console.log(`未找到工序名称 "${this.originalNames.processName}" 对应的ID`)
        }
      }
      
      // 匹配设备ID
      if (!this.editForm.machineryId && this.originalNames.machineName) {
        const machine = this.equipmentOptions.find(m => m.machineryName === this.originalNames.machineName)
        if (machine) {
          // console.log(`根据设备名称 "${this.originalNames.machineName}" 找到ID:`, machine.machineryId)
          this.editForm.machineryId = machine.machineryId
        } else {
          // console.log(`未找到设备名称 "${this.originalNames.machineName}" 对应的ID`)
        }
      }
      
      // 工作中心ID通常从workstation中获取，这里不处理
      
      // console.log('名称匹配完成后的表单:', {
      //   workCenterId: this.editForm.workCenterId,
      //   teamId: this.editForm.teamId,
      //   processId: this.editForm.processId,
      //   machineryId: this.editForm.machineryId
      // })
    },
    
    handleClose() {
      this.$refs.editForm.resetFields()
      this.editForm = {
        ticketId: null,
        ticketCode: '',
        ticketStatus: '',
        productionDate: '',
        taskId: null,
        taskCode: '',
        workOrderCode: '',
        workCenterId: null,
        teamId: null,
        personnelId: null,
        phoneNumber: '',
        itemCode: '',
        itemName: '',
        processId: null,
        machineryId: null,
        planStartTime: '',
        planEndTime: '',
        planQuantity: null,
        dispatcherName: '',
        dispatcherPhone: '',
        dispatchTime: '',
        updateReason: ''
      }
      this.originalNames = {
        workCenterName: '',
        teamName: '',
        processName: '',
        machineName: '',
        personnelName: ''
      }
      this.workCenterOptions = []
      this.teamOptions = []
      this.personnelOptions = []
      this.processOptions = []
      this.equipmentOptions = []
      this.taskRelatedData = null
      this.isInitializing = false
      this.loading = false
      this.$emit('update:visible', false)
    }
  }
}
</script>

<style scoped>
.dialog-footer {
  text-align: right;
}
</style>