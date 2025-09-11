import { mount, createLocalVue } from '@vue/test-utils'
import ElementUI from 'element-ui'
import PersonnelDispatchDialog from '@/views/mes/dispatch/personnelDispatch/components/PersonnelDispatchDialog.vue'
import * as personnelDispatchApi from '@/api/mes/dispatch/personnelDispatch'

const localVue = createLocalVue()
localVue.use(ElementUI)

// Mock API 模块
jest.mock('@/api/mes/dispatch/personnelDispatch', () => ({
  getRecommendedPersonnel: jest.fn(),
  getPersonnelCapacity: jest.fn(),
  createPersonnelDispatch: jest.fn()
}))

describe('PersonnelDispatchDialog.vue', () => {
  let wrapper
  
  const mockTaskInfo = {
    taskId: 3001,
    workorderCode: 'WO2024080901',
    workorderName: '测试工单',
    itemCode: 'ITEM001',
    itemName: '测试物料',
    processName: '测试工序',
    workstationName: '测试工作站',
    planQuantity: 100,
    unitOfMeasure: 'PCS',
    planStartTime: '2024-08-09 08:00:00',
    planEndTime: '2024-08-09 17:00:00',
    priorityLevel: 'NORMAL'
  }

  const mockRecommendedPersonnel = [
    {
      personnelId: 1001,
      personnelName: '张三',
      skillLevel: 3,
      workEfficiency: 85.0,
      currentWorkload: 5,
      maxConcurrentTasks: 10,
      recommendationLevel: 'EXCELLENT',
      matchScore: 95,
      recommendationReason: '技能匹配度高，工作效率优秀'
    },
    {
      personnelId: 1002,
      personnelName: '李四',
      skillLevel: 4,
      workEfficiency: 92.0,
      currentWorkload: 3,
      maxConcurrentTasks: 8,
      recommendationLevel: 'GOOD',
      matchScore: 88,
      recommendationReason: '经验丰富，工作负荷适中'
    }
  ]

  const mockPersonnelCapacity = {
    personnelId: 1001,
    skillLevel: 3,
    workEfficiency: 85.0,
    qualityRating: 4,
    currentWorkload: 5,
    maxConcurrentTasks: 10,
    capacityScore: 82.5
  }

  beforeEach(() => {
    // 重置所有 Mock
    jest.clearAllMocks()
    
    // 设置默认的 API Mock 返回值
    personnelDispatchApi.getRecommendedPersonnel.mockResolvedValue({
      data: mockRecommendedPersonnel
    })
    
    personnelDispatchApi.getPersonnelCapacity.mockResolvedValue({
      data: mockPersonnelCapacity
    })
    
    personnelDispatchApi.createPersonnelDispatch.mockResolvedValue({
      data: 2001
    })

    wrapper = mount(PersonnelDispatchDialog, {
      localVue,
      mocks: {
        $modal: {
          msgSuccess: jest.fn(),
          msgError: jest.fn()
        },
        parseTime: jest.fn((time, format) => time)
      }
    })
  })

  afterEach(() => {
    if (wrapper) {
      wrapper.destroy()
    }
  })

  describe('组件初始化', () => {
    test('应该正确渲染组件', () => {
      expect(wrapper.exists()).toBe(true)
      expect(wrapper.find('.dispatch-dialog').exists()).toBe(true)
    })

    test('初始状态应该是不可见的', () => {
      expect(wrapper.vm.visible).toBe(false)
    })

    test('表单应该有默认值', () => {
      expect(wrapper.vm.form.priorityLevel).toBe('NORMAL')
      expect(wrapper.vm.form.autoGenerateTicket).toBe(true)
      expect(wrapper.vm.form.autoAssignFlag).toBe(false)
    })
  })

  describe('打开弹窗', () => {
    test('应该正确打开弹窗并加载数据', async () => {
      await wrapper.vm.open(mockTaskInfo)
      
      expect(wrapper.vm.visible).toBe(true)
      expect(wrapper.vm.taskInfo).toEqual(mockTaskInfo)
      expect(wrapper.vm.form.taskId).toBe(mockTaskInfo.taskId)
      expect(personnelDispatchApi.getRecommendedPersonnel).toHaveBeenCalledWith(mockTaskInfo.taskId)
    })

    test('应该正确设置表单初始值', async () => {
      await wrapper.vm.open(mockTaskInfo)
      
      expect(wrapper.vm.form.planStartTime).toBe(mockTaskInfo.planStartTime)
      expect(wrapper.vm.form.planEndTime).toBe(mockTaskInfo.planEndTime)
      expect(wrapper.vm.form.priorityLevel).toBe(mockTaskInfo.priorityLevel)
    })

    test('应该加载推荐人员列表', async () => {
      await wrapper.vm.open(mockTaskInfo)
      
      // 等待异步操作完成
      await wrapper.vm.$nextTick()
      
      expect(wrapper.vm.recommendedPersonnel).toEqual(mockRecommendedPersonnel)
      expect(wrapper.vm.personnelList).toHaveLength(mockRecommendedPersonnel.length)
    })
  })

  describe('推荐人员功能', () => {
    beforeEach(async () => {
      await wrapper.vm.open(mockTaskInfo)
      await wrapper.vm.$nextTick()
    })

    test('应该显示推荐人员卡片', () => {
      expect(wrapper.find('.recommended-card').exists()).toBe(true)
      expect(wrapper.findAll('.recommended-item')).toHaveLength(mockRecommendedPersonnel.length)
    })

    test('点击推荐人员应该自动选择', async () => {
      const recommendedItem = wrapper.find('.recommended-item')
      await recommendedItem.trigger('click')
      
      expect(wrapper.vm.form.assignedPersonnelId).toBe(mockRecommendedPersonnel[0].personnelId)
    })

    test('刷新推荐应该重新加载数据', async () => {
      const refreshButton = wrapper.find('[data-test="refresh-recommendations"]')
      await refreshButton.trigger('click')
      
      expect(personnelDispatchApi.getRecommendedPersonnel).toHaveBeenCalledTimes(2)
    })

    test('应该正确显示推荐等级标签', () => {
      const excellentTag = wrapper.find('.recommended-item:first-child .el-tag')
      expect(excellentTag.classes()).toContain('el-tag--success')
    })
  })

  describe('人员能力详情', () => {
    beforeEach(async () => {
      await wrapper.vm.open(mockTaskInfo)
      await wrapper.vm.$nextTick()
    })

    test('选择人员后应该加载能力详情', async () => {
      wrapper.vm.form.assignedPersonnelId = 1001
      await wrapper.vm.onPersonnelChange()
      
      expect(personnelDispatchApi.getPersonnelCapacity).toHaveBeenCalledWith(1001)
      expect(wrapper.vm.selectedPersonnelCapacity).toEqual(mockPersonnelCapacity)
    })

    test('应该显示人员能力卡片', async () => {
      wrapper.vm.selectedPersonnelCapacity = mockPersonnelCapacity
      await wrapper.vm.$nextTick()
      
      expect(wrapper.find('.capacity-card').exists()).toBe(true)
    })

    test('清除人员选择应该清除能力详情', async () => {
      wrapper.vm.selectedPersonnelCapacity = mockPersonnelCapacity
      wrapper.vm.form.assignedPersonnelId = null
      await wrapper.vm.onPersonnelChange()
      
      expect(wrapper.vm.selectedPersonnelCapacity).toBeNull()
    })
  })

  describe('表单验证', () => {
    beforeEach(async () => {
      await wrapper.vm.open(mockTaskInfo)
      await wrapper.vm.$nextTick()
    })

    test('必填字段验证应该生效', async () => {
      // 清空必填字段
      wrapper.vm.form.assignedPersonnelId = null
      wrapper.vm.form.planStartTime = ''
      wrapper.vm.form.planEndTime = ''
      
      const isValid = await new Promise((resolve) => {
        wrapper.vm.$refs.dispatchForm.validate((valid) => {
          resolve(valid)
        })
      })
      
      expect(isValid).toBe(false)
    })

    test('填写完整信息后验证应该通过', async () => {
      // 填写必填字段
      wrapper.vm.form.assignedPersonnelId = 1001
      wrapper.vm.form.planStartTime = '2024-08-09 08:00:00'
      wrapper.vm.form.planEndTime = '2024-08-09 17:00:00'
      wrapper.vm.form.priorityLevel = 'NORMAL'
      
      const isValid = await new Promise((resolve) => {
        wrapper.vm.$refs.dispatchForm.validate((valid) => {
          resolve(valid)
        })
      })
      
      expect(isValid).toBe(true)
    })
  })

  describe('提交表单', () => {
    beforeEach(async () => {
      await wrapper.vm.open(mockTaskInfo)
      await wrapper.vm.$nextTick()
      
      // 填写有效表单数据
      wrapper.vm.form.assignedPersonnelId = 1001
      wrapper.vm.form.planStartTime = '2024-08-09 08:00:00'
      wrapper.vm.form.planEndTime = '2024-08-09 17:00:00'
      wrapper.vm.form.priorityLevel = 'NORMAL'
    })

    test('成功提交应该调用API并触发success事件', async () => {
      const successSpy = jest.fn()
      wrapper.vm.$on('success', successSpy)
      
      await wrapper.vm.handleSubmit()
      
      expect(personnelDispatchApi.createPersonnelDispatch).toHaveBeenCalledWith({
        taskId: mockTaskInfo.taskId,
        workorderId: mockTaskInfo.workorderId,
        assignedPersonnelId: 1001,
        planStartTime: '2024-08-09 08:00:00',
        planEndTime: '2024-08-09 17:00:00',
        priorityLevel: 'NORMAL',
        specialRequirements: '',
        autoGenerateTicket: 'Y',
        autoAssignFlag: 'N'
      })
      
      expect(wrapper.vm.$modal.msgSuccess).toHaveBeenCalledWith('派工成功')
      expect(successSpy).toHaveBeenCalled()
      expect(wrapper.vm.visible).toBe(false)
    })

    test('提交失败应该显示错误信息', async () => {
      personnelDispatchApi.createPersonnelDispatch.mockRejectedValue(new Error('网络错误'))
      
      await wrapper.vm.handleSubmit()
      
      expect(wrapper.vm.submitLoading).toBe(false)
      expect(wrapper.vm.visible).toBe(true) // 保持弹窗打开状态
    })

    test('提交时应该显示加载状态', () => {
      wrapper.vm.handleSubmit()
      
      expect(wrapper.vm.submitLoading).toBe(true)
    })
  })

  describe('关闭弹窗', () => {
    test('关闭弹窗应该重置表单', async () => {
      await wrapper.vm.open(mockTaskInfo)
      wrapper.vm.form.assignedPersonnelId = 1001
      wrapper.vm.selectedPersonnelCapacity = mockPersonnelCapacity
      
      wrapper.vm.handleClose()
      
      expect(wrapper.vm.visible).toBe(false)
      expect(wrapper.vm.form.assignedPersonnelId).toBeNull()
      expect(wrapper.vm.selectedPersonnelCapacity).toBeNull()
      expect(wrapper.vm.recommendedPersonnel).toEqual([])
    })
  })

  describe('推荐等级样式', () => {
    test('应该正确返回推荐等级标签类型', () => {
      expect(wrapper.vm.getRecommendationTagType('EXCELLENT')).toBe('success')
      expect(wrapper.vm.getRecommendationTagType('GOOD')).toBe('primary')
      expect(wrapper.vm.getRecommendationTagType('AVERAGE')).toBe('warning')
      expect(wrapper.vm.getRecommendationTagType('POOR')).toBe('danger')
      expect(wrapper.vm.getRecommendationTagType('UNKNOWN')).toBe('info')
    })

    test('应该正确返回推荐等级文本', () => {
      expect(wrapper.vm.getRecommendationText('EXCELLENT')).toBe('优秀')
      expect(wrapper.vm.getRecommendationText('GOOD')).toBe('良好')
      expect(wrapper.vm.getRecommendationText('AVERAGE')).toBe('一般')
      expect(wrapper.vm.getRecommendationText('POOR')).toBe('较差')
      expect(wrapper.vm.getRecommendationText('UNKNOWN')).toBe('未知')
    })
  })

  describe('边界情况处理', () => {
    test('推荐人员为空时应该正确处理', async () => {
      personnelDispatchApi.getRecommendedPersonnel.mockResolvedValue({ data: [] })
      
      await wrapper.vm.open(mockTaskInfo)
      await wrapper.vm.$nextTick()
      
      expect(wrapper.vm.recommendedPersonnel).toEqual([])
      expect(wrapper.find('.recommended-card').exists()).toBe(false)
    })

    test('API调用失败时应该正确处理', async () => {
      personnelDispatchApi.getRecommendedPersonnel.mockRejectedValue(new Error('网络错误'))
      
      await wrapper.vm.open(mockTaskInfo)
      await wrapper.vm.$nextTick()
      
      expect(wrapper.vm.recommendedPersonnel).toEqual([])
      expect(wrapper.vm.recommendationLoading).toBe(false)
    })

    test('人员能力查询失败时应该正确处理', async () => {
      personnelDispatchApi.getPersonnelCapacity.mockRejectedValue(new Error('网络错误'))
      
      await wrapper.vm.open(mockTaskInfo)
      wrapper.vm.form.assignedPersonnelId = 1001
      await wrapper.vm.onPersonnelChange()
      
      expect(wrapper.vm.selectedPersonnelCapacity).toBeNull()
    })
  })
})