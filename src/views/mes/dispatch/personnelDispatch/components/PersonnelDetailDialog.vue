<template>
  <el-dialog
    title="人员详情"
    :visible.sync="dialogVisible"
    width="900px"
    :before-close="handleClose"
  >
    <div v-if="personnelInfo" class="personnel-detail-content">
      <!-- 人员基本信息 -->
      <el-row :gutter="20">
        <el-col :span="8">
          <el-card class="info-card" shadow="never">
            <div slot="header">
              <span>基本信息</span>
            </div>
            
            <div class="personnel-avatar-section">
              <el-avatar :size="80" class="personnel-avatar">
                {{ personnelInfo.personnelName.charAt(0) }}
              </el-avatar>
              <div class="personnel-basic">
                <h3>{{ personnelInfo.personnelName }}</h3>
                <p>{{ personnelInfo.teamName || '未分配班组' }}</p>
                <el-tag :type="getStatusType(personnelInfo.personnelStatus)" size="small">
                  {{ getStatusText(personnelInfo.personnelStatus) }}
                </el-tag>
              </div>
            </div>
            
            <div class="info-list">
              <div class="info-item">
                <span class="label">人员编码:</span>
                <span class="value">{{ personnelInfo.personnelCode || '-' }}</span>
              </div>
              <div class="info-item">
                <span class="label">手机号码:</span>
                <span class="value">{{ personnelInfo.phoneNumber || '-' }}</span>
              </div>
              <div class="info-item">
                <span class="label">邮箱地址:</span>
                <span class="value">{{ personnelInfo.email || '-' }}</span>
              </div>
              <div class="info-item">
                <span class="label">技能等级:</span>
                <div class="value">
                  <el-rate v-model="personnelInfo.skillLevel" disabled />
                </div>
              </div>
              <div class="info-item">
                <span class="label">入职时间:</span>
                <span class="value">{{ formatDate(personnelInfo.hireDate) }}</span>
              </div>
            </div>
          </el-card>
        </el-col>
        
        <el-col :span="16">
          <!-- 工作负荷统计 -->
          <el-card class="info-card" shadow="never">
            <div slot="header">
              <span>工作负荷</span>
            </div>
            
            <el-row :gutter="20">
              <el-col :span="8">
                <div class="stat-item">
                  <div class="stat-value">{{ personnelInfo.workloadRate || 0 }}%</div>
                  <div class="stat-label">当前负荷率</div>
                  <el-progress 
                    :percentage="personnelInfo.workloadRate || 0" 
                    :color="getWorkloadColor(personnelInfo.workloadRate)"
                  />
                </div>
              </el-col>
              <el-col :span="8">
                <div class="stat-item">
                  <div class="stat-value">{{ personnelInfo.currentTaskCount || 0 }}</div>
                  <div class="stat-label">当前任务数</div>
                </div>
              </el-col>
              <el-col :span="8">
                <div class="stat-item">
                  <div class="stat-value">{{ personnelInfo.completedTaskCount || 0 }}</div>
                  <div class="stat-label">已完成任务</div>
                </div>
              </el-col>
            </el-row>
          </el-card>
          
          <!-- 技能信息 -->
          <el-card class="info-card" shadow="never">
            <div slot="header">
              <span>技能信息</span>
            </div>
            
            <div class="skills-container">
              <el-tag
                v-for="skill in personnelSkills"
                :key="skill.skillId"
                class="skill-tag"
                :type="getSkillLevelType(skill.level)"
              >
                {{ skill.skillName }} ({{ getSkillLevelText(skill.level) }})
              </el-tag>
              
              <div v-if="personnelSkills.length === 0" class="empty-skills">
                <span>暂无技能信息</span>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
      
      <!-- 当前任务列表 -->
      <el-card class="info-card" shadow="never">
        <div slot="header">
          <span>当前任务 ({{ currentTasks.length }})</span>
          <div class="header-actions">
            <el-button size="small" @click="refreshCurrentTasks">
              <i class="el-icon-refresh"></i> 刷新
            </el-button>
          </div>
        </div>
        
        <el-table
          :data="currentTasks"
          size="small"
          max-height="300"
        >
          <el-table-column label="工票编码" prop="ticketCode" width="140" />
          <el-table-column label="任务名称" prop="taskName" show-overflow-tooltip />
          <el-table-column label="产品名称" prop="productName" show-overflow-tooltip />
          <el-table-column label="工序" prop="processName" width="120" />
          <el-table-column label="状态" prop="ticketStatus" width="90" align="center">
            <template slot-scope="scope">
              <el-tag :type="getTaskStatusType(scope.row.ticketStatus)" size="mini">
                {{ getTaskStatusText(scope.row.ticketStatus) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="进度" prop="progress" width="120" align="center">
            <template slot-scope="scope">
              <el-progress
                :percentage="scope.row.progress || 0"
                :stroke-width="6"
                :show-text="false"
              />
              <span style="font-size: 12px; margin-left: 8px;">
                {{ scope.row.progress || 0 }}%
              </span>
            </template>
          </el-table-column>
          <el-table-column label="预期完成" prop="expectEndTime" width="140" align="center">
            <template slot-scope="scope">
              {{ formatDateTime(scope.row.expectEndTime) }}
            </template>
          </el-table-column>
          <el-table-column label="操作" width="100" align="center">
            <template slot-scope="scope">
              <el-button
                size="mini"
                type="text"
                @click="viewTaskDetail(scope.row)"
              >
                详情
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
      
      <!-- 工作历史统计 -->
      <el-row :gutter="20">
        <el-col :span="12">
          <el-card class="info-card" shadow="never">
            <div slot="header">
              <span>最近7天工作统计</span>
            </div>
            
            <div class="work-stats">
              <div class="stat-row">
                <span class="stat-label">完成任务:</span>
                <span class="stat-value">{{ workStats.completedTasks || 0 }}个</span>
              </div>
              <div class="stat-row">
                <span class="stat-label">工作时长:</span>
                <span class="stat-value">{{ workStats.workHours || 0 }}小时</span>
              </div>
              <div class="stat-row">
                <span class="stat-label">准时完成率:</span>
                <span class="stat-value">{{ workStats.onTimeRate || 0 }}%</span>
              </div>
              <div class="stat-row">
                <span class="stat-label">质量合格率:</span>
                <span class="stat-value">{{ workStats.qualityRate || 0 }}%</span>
              </div>
            </div>
          </el-card>
        </el-col>
        
        <el-col :span="12">
          <el-card class="info-card" shadow="never">
            <div slot="header">
              <span>联系方式</span>
            </div>
            
            <div class="contact-info">
              <div class="contact-item">
                <i class="el-icon-phone"></i>
                <span>{{ personnelInfo.phoneNumber || '未填写' }}</span>
              </div>
              <div class="contact-item">
                <i class="el-icon-message"></i>
                <span>{{ personnelInfo.email || '未填写' }}</span>
              </div>
              <div class="contact-item" v-if="personnelInfo.address">
                <i class="el-icon-location"></i>
                <span>{{ personnelInfo.address }}</span>
              </div>
            </div>
            
            <div class="emergency-contact" v-if="personnelInfo.emergencyContact">
              <h5>紧急联系人</h5>
              <div class="contact-item">
                <span>{{ personnelInfo.emergencyContact }}</span>
                <span>{{ personnelInfo.emergencyPhone }}</span>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>
    
    <div slot="footer" class="dialog-footer">
      <el-button @click="handleClose">关闭</el-button>
      <el-button type="primary" @click="editPersonnel">编辑资料</el-button>
    </div>
  </el-dialog>
</template>

<script>
import { parseTime } from '@/utils'

export default {
  name: 'PersonnelDetailDialog',
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    personnelInfo: {
      type: Object,
      default: null
    }
  },
  
  data() {
    return {
      dialogVisible: false,
      personnelSkills: [],
      currentTasks: [],
      workStats: {}
    }
  },
  
  watch: {
    visible: {
      handler(val) {
        this.dialogVisible = val
        if (val && this.personnelInfo) {
          this.loadPersonnelDetails()
        }
      },
      immediate: true
    },
    
    dialogVisible(val) {
      this.$emit('update:visible', val)
    }
  },
  
  methods: {
    /**
     * 格式化日期
     */
    formatDate(date) {
      return date ? parseTime(date, '{y}-{m}-{d}') : '-'
    },
    
    /**
     * 格式化日期时间
     */
    formatDateTime(dateTime) {
      return dateTime ? parseTime(dateTime, '{y}-{m}-{d} {h}:{i}') : '-'
    },
    
    /**
     * 获取状态类型
     */
    getStatusType(status) {
      const statusMap = {
        'AVAILABLE': 'success',
        'BUSY': 'warning',
        'OFFLINE': 'info',
        'LEAVE': 'danger'
      }
      return statusMap[status] || 'info'
    },
    
    /**
     * 获取状态文本
     */
    getStatusText(status) {
      const statusMap = {
        'AVAILABLE': '可用',
        'BUSY': '忙碌',
        'OFFLINE': '离线',
        'LEAVE': '请假'
      }
      return statusMap[status] || status
    },
    
    /**
     * 获取负荷率颜色
     */
    getWorkloadColor(rate) {
      if (rate >= 90) return '#f56c6c'
      if (rate >= 70) return '#e6a23c'
      return '#67c23a'
    },
    
    /**
     * 获取技能等级类型
     */
    getSkillLevelType(level) {
      const typeMap = {
        1: 'info',
        2: 'primary',
        3: 'success',
        4: 'warning',
        5: 'danger'
      }
      return typeMap[level] || 'info'
    },
    
    /**
     * 获取技能等级文本
     */
    getSkillLevelText(level) {
      const textMap = {
        1: '初级',
        2: '中级',
        3: '高级',
        4: '专家',
        5: '大师'
      }
      return textMap[level] || '未知'
    },
    
    /**
     * 获取任务状态类型
     */
    getTaskStatusType(status) {
      const statusMap = {
        'CREATED': 'info',
        'ISSUED': 'primary',
        'RECALLED': 'warning',
        'COMPLETED': 'success'
      }
      return statusMap[status] || 'info'
    },
    
    /**
     * 获取任务状态文本
     */
    getTaskStatusText(status) {
      const statusMap = {
        'CREATED': '已创建',
        'ISSUED': '进行中',
        'RECALLED': '已回收',
        'COMPLETED': '已完成'
      }
      return statusMap[status] || status
    },
    
    /**
     * 加载人员详细信息
     */
    async loadPersonnelDetails() {
      try {
        // 模拟加载人员技能
        this.personnelSkills = [
          { skillId: 1, skillName: '机械加工', level: 3 },
          { skillId: 2, skillName: '装配作业', level: 4 },
          { skillId: 3, skillName: '质量检验', level: 2 }
        ]
        
        // 模拟加载当前任务
        this.currentTasks = [
          {
            ticketCode: 'WP202501090001',
            taskName: '茶杯削加工',
            productName: '茶杯10PCS',
            processName: '削加工',
            ticketStatus: 'ISSUED',
            progress: 60,
            expectEndTime: '2025-01-09 18:00:00'
          },
          {
            ticketCode: 'WP202501090002',
            taskName: '茶杯组装',
            productName: '茶杯100PCS',
            processName: '组装',
            ticketStatus: 'ISSUED',
            progress: 30,
            expectEndTime: '2025-01-10 16:00:00'
          }
        ]
        
        // 模拟工作统计数据
        this.workStats = {
          completedTasks: 15,
          workHours: 56,
          onTimeRate: 92,
          qualityRate: 98
        }
        
      } catch (error) {
        console.error('加载人员详细信息失败:', error)
      }
    },
    
    /**
     * 刷新当前任务
     */
    refreshCurrentTasks() {
      this.loadPersonnelDetails()
      this.$modal.msgSuccess('任务列表已刷新')
    },
    
    /**
     * 查看任务详情
     */
    viewTaskDetail(task) {
      this.$emit('view-task-detail', task)
    },
    
    /**
     * 编辑人员资料
     */
    editPersonnel() {
      this.$modal.msgInfo('人员资料编辑功能开发中...')
    },
    
    /**
     * 处理关闭
     */
    handleClose() {
      this.dialogVisible = false
    }
  }
}
</script>

<style lang="scss" scoped>
.personnel-detail-content {
  .info-card {
    margin-bottom: 20px;
    
    &:last-child {
      margin-bottom: 0;
    }
    
    :deep(.el-card__header) {
      display: flex;
      justify-content: space-between;
      align-items: center;
      
      .header-actions {
        .el-button {
          padding: 5px 10px;
        }
      }
    }
  }
  
  .personnel-avatar-section {
    text-align: center;
    padding-bottom: 20px;
    border-bottom: 1px solid #e6ebf5;
    margin-bottom: 20px;
    
    .personnel-avatar {
      margin-bottom: 15px;
    }
    
    .personnel-basic {
      h3 {
        margin: 10px 0 5px;
        color: #303133;
      }
      
      p {
        margin: 5px 0 10px;
        color: #909399;
        font-size: 14px;
      }
    }
  }
  
  .info-list {
    .info-item {
      display: flex;
      align-items: center;
      margin-bottom: 15px;
      
      &:last-child {
        margin-bottom: 0;
      }
      
      .label {
        color: #909399;
        margin-right: 10px;
        min-width: 80px;
        font-size: 14px;
      }
      
      .value {
        color: #606266;
        flex: 1;
      }
    }
  }
  
  .stat-item {
    text-align: center;
    
    .stat-value {
      font-size: 28px;
      font-weight: 600;
      color: #303133;
      margin-bottom: 8px;
    }
    
    .stat-label {
      font-size: 14px;
      color: #909399;
      margin-bottom: 10px;
    }
  }
  
  .skills-container {
    .skill-tag {
      margin-right: 10px;
      margin-bottom: 8px;
    }
    
    .empty-skills {
      text-align: center;
      color: #909399;
      padding: 20px 0;
    }
  }
  
  .work-stats {
    .stat-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px 0;
      border-bottom: 1px solid #f0f0f0;
      
      &:last-child {
        border-bottom: none;
      }
      
      .stat-label {
        color: #909399;
      }
      
      .stat-value {
        color: #303133;
        font-weight: 600;
      }
    }
  }
  
  .contact-info {
    .contact-item {
      display: flex;
      align-items: center;
      margin-bottom: 12px;
      
      i {
        color: #409eff;
        margin-right: 10px;
        width: 16px;
      }
      
      span {
        color: #606266;
      }
    }
    
    .emergency-contact {
      margin-top: 20px;
      padding-top: 20px;
      border-top: 1px solid #e6ebf5;
      
      h5 {
        margin: 0 0 10px;
        color: #303133;
        font-size: 14px;
      }
    }
  }
}

.dialog-footer {
  text-align: right;
  
  .el-button {
    margin-left: 10px;
  }
}
</style>