<template>
  <div class="personnel-task-complete-view">
    <!-- 合并视图：甘特图 + 表格 -->
    <div class="integrated-view-container">
      <!-- 上部分：甘特图 -->
      <div class="gantt-section">
        <PersonnelGanttIntegration
          ref="ganttChart"
          :task-data="allTaskData"
          :task-id="currentTaskId"
          @gantt-item-click="handleGanttItemClick"
          @status-message="handleGanttStatusMessage"
        />
      </div>

      <!-- 状态信息显示区域 -->
      <div class="main-status-info-area">
        <div class="status-header">
          <span class="status-title">
            <i class="el-icon-bell" />
            系统状态信息
          </span>
          <el-button
            v-if="statusMessages.length > 0"
            type="text"
            size="mini"
            icon="el-icon-delete"
            class="clear-all-btn"
            title="清空所有消息"
            @click="clearStatusMessages"
          >
            清空
          </el-button>
        </div>

        <div v-if="statusMessages.length > 0" class="status-messages">
          <div
            v-for="(message, index) in statusMessages"
            :key="message.id"
            :class="['status-message', `status-${message.type}`]"
          >
            <i :class="getStatusIcon(message.type)" />
            <span class="message-text">{{ message.text }}</span>
            <span class="message-time">{{ formatTime(message.timestamp) }}</span>
            <el-button
              type="text"
              size="mini"
              icon="el-icon-close"
              class="remove-btn"
              @click="removeStatusMessage(index)"
            />
          </div>
        </div>
        <div v-else class="no-status">
          <i class="el-icon-info" />
          <span>系统已就绪，等待操作...</span>
        </div>
      </div>

      <!-- 下部分：任务详情表格 -->
      <div class="table-section">
        <div class="section-header">
          <span class="section-title">
            任务详情列表
            <span v-if="selectedPersonnel">（{{ selectedPersonnel.personnelName }} - {{ displayTaskList.length }}条）</span>
            <span v-else>（全部任务 - {{ allTaskData.length }}条）</span>
          </span>
          <!-- 过滤条件区域 -->
          <div class="filter-section">
            <el-form :model="filterForm" inline size="mini">
              <el-form-item label="工单编号">
                <el-input v-model="filterForm.workorderCode" placeholder="请输入工单编号" clearable style="width: 140px;" />
              </el-form-item>
              <el-form-item label="产品编号">
                <el-input v-model="filterForm.productCode" placeholder="请输入产品编号" clearable style="width: 140px;" />
              </el-form-item>
              <el-form-item label="工序编号">
                <el-input v-model="filterForm.processCode" placeholder="请输入工序编号" clearable style="width: 140px;" />
              </el-form-item>
              <el-form-item label="工单编号">
                <el-input v-model="filterForm.workorderCode2" placeholder="请输入工单编号" clearable style="width: 140px;" />
              </el-form-item>
            </el-form>
            <el-form :model="filterForm" inline size="mini" style="margin-top: 8px;">
              <el-form-item label="任务编号">
                <el-input v-model="filterForm.taskCode" placeholder="请输入任务编号" clearable style="width: 140px;" />
              </el-form-item>
              <el-form-item label="任务名称">
                <el-input v-model="filterForm.taskName" placeholder="请输入任务名称" clearable style="width: 140px;" />
              </el-form-item>
              <el-form-item>
                <el-button type="danger" @click="handleReset">重置</el-button>
                <el-button type="primary" @click="handleSearch">搜索</el-button>
              </el-form-item>
            </el-form>
          </div>
        </div>

        <!-- 批量操作区域 -->
        <div class="batch-operations">
          <div class="batch-info">
            <span class="selected-count">
              已选择 {{ selectedTickets.length }} 张工票
            </span>
            <span v-if="canIssueCount > 0" class="can-issue-count">
              (其中 {{ canIssueCount }} 张可发放)
            </span>
            <span v-if="canBatchReportCount > 0" class="can-report-count">
              ({{ canBatchReportCount }} 张可报工)
            </span>
            <span v-if="canBatchDispatchCount > 0" class="can-dispatch-count">
              ({{ canBatchDispatchCount }} 张可派工)
            </span>
            <!-- 批量派工确认统计 - 暂时隐藏 -->
            <!-- 
            <span v-if="canBatchConfirmCount > 0" class="can-confirm-count">
              ({{ canBatchConfirmCount }} 张可确认)
            </span>
            -->
          </div>
          <div class="batch-buttons">
            <el-button
              type="success"
              size="small"
              icon="el-icon-position"
              :disabled="selectedTickets.length === 0 || canIssueCount === 0"
              @click="handleBatchIssue"
            >
              批量发放
            </el-button>
            <el-button
              type="warning"
              size="small"
              icon="el-icon-refresh-left"
              :disabled="selectedTickets.length === 0"
              @click="handleBatchRecall"
            >
              批量回收
            </el-button>
            <el-button
              type="primary"
              size="small"
              icon="el-icon-setting"
              :disabled="selectedTickets.length === 0 || canBatchReportCount === 0"
              @click="handleBatchWorkReport"
            >
              批量报工
            </el-button>
            <el-button
              type="primary"
              size="small"
              icon="el-icon-s-promotion"
              :disabled="selectedTickets.length === 0 || canBatchDispatchCount === 0"
              @click="handleBatchDispatch"
            >
              批量派工
            </el-button>
            <!-- 批量派工确认按钮 - 暂时隐藏 -->
            <!-- 
            <el-button
              type="info"
              size="small"
              icon="el-icon-check"
              :disabled="selectedTickets.length === 0 || canBatchConfirmCount === 0"
              @click="handleBatchConfirm"
            >
              批量派工确认
            </el-button>
            -->
            <el-button
              type="info"
              size="small"
              icon="el-icon-circle-close"
              :disabled="selectedTickets.length === 0"
              @click="clearSelection"
            >
              清空选择
            </el-button>
          </div>
        </div>

        <el-table
          ref="taskTable"
          :data="displayTaskList"
          border
          stripe
          size="small"
          :row-class-name="tableRowClassName"
          style="width: 100%"
          @selection-change="handleSelectionChange"
        >
          <el-table-column type="selection" width="55" />
          <el-table-column prop="workorderCode" label="工单编号" width="120" />
          <el-table-column prop="productionDate" label="生产日期" width="100">
            <template slot-scope="scope">
              {{ formatDate(scope.row.productionDate) }}
            </template>
          </el-table-column>
          <el-table-column prop="planStartTime" label="开始时间" width="90">
            <template slot-scope="scope">
              {{ formatSimpleTime(scope.row.planStartTime) }}
            </template>
          </el-table-column>
          <el-table-column prop="planEndTime" label="结束时间" width="90">
            <template slot-scope="scope">
              {{ formatSimpleTime(scope.row.planEndTime) }}
            </template>
          </el-table-column>
          <el-table-column prop="planQuantity" label="排产数量" width="80" align="center" />
          <el-table-column prop="urgentFlag" label="优先级" width="70" align="center">
            <template slot-scope="scope">
              <span>{{ scope.row.urgentFlag === 'Y' ? '*' : '**' }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="issueTime" label="发单时间" width="130">
            <template slot-scope="scope">
              {{ formatDateTime(scope.row.issueTime) }}
            </template>
          </el-table-column>
          <el-table-column prop="issuerName" label="发单人" width="80" />
          <el-table-column prop="machineName" label="设备" width="100" />
          <el-table-column prop="workorderName" label="工单编号" width="80" />
          <el-table-column prop="taskName" label="工单名称" width="100" />
          <el-table-column prop="productName" label="产品" width="80" />
          <el-table-column prop="processName" label="工序" width="80" />
          <el-table-column prop="teamName" label="班组" width="80" />
          <el-table-column prop="personnelName" label="员工姓名" width="80" />
          <el-table-column prop="dispatchStatus" label="状态" width="80" align="center">
            <template slot-scope="scope">
              <span
                :style="{
                  color: '#fff',
                  padding: '2px 8px',
                  borderRadius: '3px',
                  fontSize: '12px',
                  backgroundColor: getStatusColor(scope.row.dispatchStatus || scope.row.ticketStatus)
                }"
              >
                {{ getStatusText(scope.row.dispatchStatus || scope.row.ticketStatus) }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="120" fixed="right">
            <template slot-scope="scope">
              <div style="display: flex; flex-direction: column; gap: 2px;">
                <!-- 回收状态下的按钮组：发放、修改、删除 -->
                <div v-if="isRecalledStatus(scope.row)" style="display: flex; gap: 5px;">
                  <el-button
                    type="text"
                    size="mini"
                    style="color: #67C23A; padding: 0;"
                    @click="handleIssue(scope.row)"
                  >
                    发放
                  </el-button>
                  <el-button
                    type="text"
                    size="mini"
                    style="color: #409EFF; padding: 0;"
                    @click="handleEditTicket(scope.row)"
                  >
                    修改
                  </el-button>
                  <el-button
                    type="text"
                    size="mini"
                    style="color: #F56C6C; padding: 0;"
                    @click="handleDeleteTicket(scope.row)"
                  >
                    删除
                  </el-button>
                </div>
                <!-- 默认状态下的按钮组：回收、派工、报工 -->
                <div v-else style="display: flex; flex-direction: column; gap: 2px;">
                  <el-button
                    v-if="canRecall(scope.row)"
                    type="text"
                    size="mini"
                    style="color: #E6A23C; padding: 0;"
                    @click="handleRecall(scope.row)"
                  >
                    回收
                  </el-button>
                  <el-button
                    type="text"
                    size="mini"
                    style="color: #409EFF; padding: 0;"
                    @click="handleDispatch(scope.row)"
                  >
                    派工
                  </el-button>
                  <!-- 报工按钮 -->
                  <template v-if="canWorkReport(scope.row)">
                    <el-button
                      size="mini"
                      type="text"
                      :style="{color: getReportButtonColor(scope.row), padding: '0'}"
                      @click="handleWorkReportWithType(scope.row)"
                    >
                      <i class="el-icon-setting"></i> 报工
                    </el-button>
                  </template>
                </div>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="标识" width="80">
            <template slot-scope="scope">
              <span>{{ getStatusText(scope.row.dispatchStatus) }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="taskCode" label="任务编号" width="120" />
          <el-table-column prop="taskName" label="任务名称" width="120" />
        </el-table>
      </div>
    </div>

    <!-- 回收确认对话框 -->
    <el-dialog
      title="确认回收工票"
      :visible.sync="recallDialogVisible"
      width="500px"
      :close-on-click-modal="false"
      center
      top="15vh"
      append-to-body
      custom-class="full-screen-dialog"
    >

      <!-- 工票信息展示 -->
      <div class="recall-info">
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="派工编号">
            {{ currentTicket.dispatchCode || currentTicket.ticketCode }}
          </el-descriptions-item>
          <el-descriptions-item label="当前状态">
            <el-tag :type="getStatusType(currentTicket.dispatchStatus)" size="small">
              {{ getStatusText(currentTicket.dispatchStatus) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="执行人员">
            {{ currentTicket.personnelName }}
          </el-descriptions-item>
          <el-descriptions-item label="所属班组">
            {{ currentTicket.teamName }}
          </el-descriptions-item>
          <el-descriptions-item label="计划数量">
            {{ currentTicket.planQuantity }}
          </el-descriptions-item>
          <el-descriptions-item label="完成数量">
            <span :class="{ 'warning-text': currentTicket.completedQuantity > 0 }">
              {{ currentTicket.completedQuantity || 0 }}
            </span>
          </el-descriptions-item>
          <el-descriptions-item label="计划时间" :span="2">
            {{ formatDateTime(currentTicket.planStartTime) }} 至
            {{ formatDateTime(currentTicket.planEndTime) }}
          </el-descriptions-item>
        </el-descriptions>

        <!-- 警告提示 -->
        <el-alert
          v-if="currentTicket.completedQuantity > 0"
          title="注意"
          type="warning"
          :closable="false"
          show-icon
          style="margin-top: 10px;"
        >
          该工票已有完成数量 {{ currentTicket.completedQuantity }}，回收后数据将被保留
        </el-alert>

        <el-alert
          v-if="currentTicket.dispatchStatus === 'IN_PROGRESS'"
          title="警告"
          type="error"
          :closable="false"
          show-icon
          style="margin-top: 10px;"
        >
          该工票正在执行中，回收后将中断当前生产
        </el-alert>
      </div>

      <!-- 回收原因输入 -->
      <el-form
        ref="recallForm"
        :model="recallForm"
        :rules="recallRules"
        label-width="80px"
        style="margin-top: 15px;"
      >
        <el-form-item label="回收原因" prop="recallReason">
          <el-input
            v-model="recallForm.recallReason"
            type="textarea"
            :rows="3"
            placeholder="请输入回收原因（必填，10-200字）"
            maxlength="200"
            show-word-limit
          />
        </el-form-item>
      </el-form>

      <!-- 对话框按钮 -->
      <div slot="footer" class="dialog-footer">
        <el-button size="small" @click="recallDialogVisible = false">取 消</el-button>
        <el-button
          type="primary"
          size="small"
          :loading="recallLoading"
          @click="confirmRecall"
        >
          确认回收
        </el-button>
      </div>
    </el-dialog>

    <!-- 统一报工管理对话框 -->
    <el-dialog
      title="工作报工管理"
      :visible.sync="workReportDialogVisible"
      width="900px"
      :close-on-click-modal="false"
      top="2vh"
      append-to-body
      custom-class="work-report-dialog"
    >

      <!-- 工票信息展示 -->
      <div class="work-report-info" style="margin-bottom: 20px;">
        <el-descriptions :column="3" border size="small">
          <el-descriptions-item label="工票编号">
            {{ currentWorkTicket.ticketCode }}
          </el-descriptions-item>
          <el-descriptions-item label="当前状态">
            <el-tag :type="getStatusType(currentWorkTicket.ticketStatus)" size="small">
              {{ getStatusText(currentWorkTicket.ticketStatus) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="任务名称">
            {{ currentWorkTicket.taskName }}
          </el-descriptions-item>
          <el-descriptions-item label="执行人员">
            {{ currentWorkTicket.personnelName }}
          </el-descriptions-item>
          <el-descriptions-item label="物料编码">
            {{ currentWorkTicket.itemCode }}
          </el-descriptions-item>
          <el-descriptions-item label="计划数量">
            {{ currentWorkTicket.planQuantity }}
          </el-descriptions-item>
          <el-descriptions-item label="已完成数量">
            {{ currentWorkTicket.completedQuantity || 0 }}
          </el-descriptions-item>
          <el-descriptions-item label="合格数量">
            {{ currentWorkTicket.qualifiedQuantity || 0 }}
          </el-descriptions-item>
        </el-descriptions>
      </div>

      <!-- 历史报工记录（可折叠区域） -->
      <el-collapse v-model="activeHistoryPanel" style="margin-bottom: 20px;">
        <el-collapse-item title="历史报工记录" name="history">
          <div slot="title" style="display: flex; justify-content: space-between; align-items: center; width: 100%;">
            <span>历史报工记录 ({{ reportHistoryList.length }}条)</span>
            <el-button size="mini" type="text" @click.stop="refreshReportHistory" :loading="reportHistoryLoading">
              <i class="el-icon-refresh"></i> 刷新
            </el-button>
          </div>

          <!-- 报工记录表格 -->
          <el-table
            v-loading="reportHistoryLoading"
            :data="reportHistoryList"
            border
            size="small"
            style="width: 100%"
            max-height="300px"
          >
            <el-table-column prop="reportSequence" label="报工序号" width="80" align="center" />
            <el-table-column prop="reportType" label="报工类型" width="100" align="center">
              <template slot-scope="scope">
                <el-tag
                  :type="scope.row.reportType === 'START' ? 'primary' :
                         scope.row.reportType === 'QUANTITY' ? 'warning' : 'success'"
                  size="mini"
                >
                  {{ scope.row.reportType === 'START' ? '开始作业' :
                     scope.row.reportType === 'QUANTITY' ? '数量报工' : '完工报工' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="completedQuantity" label="完成数量" width="90" align="center" />
            <el-table-column prop="qualifiedQuantity" label="合格数量" width="90" align="center" />
            <el-table-column prop="defectQuantity" label="不良数量" width="90" align="center" />
            <el-table-column prop="actualStartTime" label="开始时间" width="140" align="center">
              <template slot-scope="scope">
                {{ scope.row.actualStartTime ? formatDateTime(scope.row.actualStartTime) : '-' }}
              </template>
            </el-table-column>
            <el-table-column prop="actualEndTime" label="结束时间" width="140" align="center">
              <template slot-scope="scope">
                {{ scope.row.actualEndTime ? formatDateTime(scope.row.actualEndTime) : '-' }}
              </template>
            </el-table-column>
            <el-table-column prop="reportTime" label="报工时间" width="140" align="center">
              <template slot-scope="scope">
                {{ formatDateTime(scope.row.reportTime) }}
              </template>
            </el-table-column>
            <el-table-column prop="actualHours" label="工时(小时)" width="100" align="center">
              <template slot-scope="scope">
                {{ scope.row.actualHours ? Number(scope.row.actualHours).toFixed(2) : '-' }}
              </template>
            </el-table-column>
            <el-table-column prop="approveStatus" label="审核状态" width="100" align="center">
              <template slot-scope="scope">
                <el-tag
                  :type="scope.row.approveStatus === 'APPROVED' ? 'success' :
                         scope.row.approveStatus === 'REJECTED' ? 'danger' : 'info'"
                  size="mini"
                >
                  {{ scope.row.approveStatus === 'APPROVED' ? '已审核' :
                     scope.row.approveStatus === 'REJECTED' ? '已拒绝' : '待审核' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="workReportRemark" label="报工备注" min-width="120">
              <template slot-scope="scope">
                {{ scope.row.workReportRemark || '-' }}
              </template>
            </el-table-column>
          </el-table>
        </el-collapse-item>
      </el-collapse>

      <!-- 报工表单（恢复原有完整布局） -->
      <el-form
        ref="workReportForm"
        :model="workReportForm"
        :rules="workReportRules"
        label-width="120px"
        class="work-report-form"
      >

        <!-- 报工类型选择 -->
        <el-form-item label="报工类型" prop="reportType">
          <el-radio-group v-model="workReportForm.reportType">
            <el-radio
              label="START"
              :disabled="!canStartReport(currentWorkTicket)"
            >
              开始作业
            </el-radio>
            <el-radio
              label="QUANTITY"
              :disabled="!canQuantityReport(currentWorkTicket)"
            >
              数量报工
            </el-radio>
            <el-radio
              label="COMPLETE"
              :disabled="!canCompleteReport(currentWorkTicket)"
            >
              完工报工
            </el-radio>
          </el-radio-group>
          <div style="color: #909399; font-size: 12px; margin-top: 4px;">
            根据当前工票状态，系统会自动验证哪些报工类型可用
          </div>
        </el-form-item>

        <!-- 时间信息 -->
        <div class="form-section">
          <div class="section-title">时间信息</div>

          <el-form-item label="实际开始时间" prop="actualStartTime">
            <el-date-picker
              v-model="workReportForm.actualStartTime"
              type="datetime"
              placeholder="选择实际开始时间"
              default-time="08:00:00"
              format="yyyy-MM-dd HH:mm:ss"
              value-format="yyyy-MM-dd HH:mm:ss"
              style="width: 100%;"
            />
          </el-form-item>

          <el-form-item label="实际结束时间" prop="actualEndTime">
            <el-date-picker
              v-model="workReportForm.actualEndTime"
              type="datetime"
              placeholder="选择实际结束时间"
              default-time="17:00:00"
              format="yyyy-MM-dd HH:mm:ss"
              value-format="yyyy-MM-dd HH:mm:ss"
              style="width: 100%;"
            />
          </el-form-item>

          <el-form-item label="实际工时(小时)" prop="actualHours">
            <el-input-number
              v-model="workReportForm.actualHours"
              :min="0"
              :precision="2"
              style="width: 200px;"
              placeholder="自动计算或手动输入"
            />
            <div style="color: #909399; font-size: 12px; margin-top: 4px;">
              填写开始和结束时间后会自动计算，也可手动修改
            </div>
          </el-form-item>
        </div>

        <!-- 数量信息 -->
        <div class="form-section">
          <div class="section-title">数量信息</div>

          <el-form-item label="完成数量" prop="completedQuantity">
            <el-input-number
              v-model="workReportForm.completedQuantity"
              :min="0"
              :max="currentWorkTicket.planQuantity"
              :precision="3"
              style="width: 200px;"
              placeholder="本次完成数量"
            />
            <span style="margin-left: 10px; color: #909399;">
              计划数量: {{ currentWorkTicket.planQuantity }}
            </span>
          </el-form-item>

          <el-form-item label="合格数量" prop="qualifiedQuantity">
            <el-input-number
              v-model="workReportForm.qualifiedQuantity"
              :min="0"
              :precision="3"
              style="width: 200px;"
              placeholder="合格数量"
            />
          </el-form-item>

          <el-form-item label="不良数量" prop="defectQuantity">
            <el-input-number
              v-model="workReportForm.defectQuantity"
              :min="0"
              :precision="3"
              style="width: 200px;"
              placeholder="不良数量"
            />
          </el-form-item>

          <el-alert
            v-if="
              workReportForm.completedQuantity &&
              (workReportForm.qualifiedQuantity || workReportForm.defectQuantity)
            "
            :title="
              `数量验证：合格 ${workReportForm.qualifiedQuantity || 0} + 不良 ${
                workReportForm.defectQuantity || 0
              } = ${(workReportForm.qualifiedQuantity || 0) + (workReportForm.defectQuantity || 0)} ${
                (workReportForm.qualifiedQuantity || 0) + (workReportForm.defectQuantity || 0) <=
                workReportForm.completedQuantity
                  ? '✓'
                  : '✗ 超过完成数量'
              }`
            "
            :type="
              (workReportForm.qualifiedQuantity || 0) + (workReportForm.defectQuantity || 0) <=
              workReportForm.completedQuantity
                ? 'success'
                : 'error'
            "
            :closable="false"
            show-icon
            style="margin-top: 10px;"
          />
        </div>

        <!-- 质量信息 -->
        <div class="form-section">
          <div class="section-title">质量信息</div>

          <el-form-item label="检验结果" prop="inspectionResult">
            <el-select
              v-model="workReportForm.inspectionResult"
              placeholder="请选择检验结果（可选）"
              clearable
              style="width: 200px;"
            >
              <el-option label="合格" value="PASS" />
              <el-option label="不合格" value="FAIL" />
              <el-option label="待检验" value="PENDING" />
            </el-select>
          </el-form-item>

          <el-form-item label="检验时间" prop="inspectionTime">
            <el-date-picker
              v-model="workReportForm.inspectionTime"
              type="datetime"
              placeholder="选择检验时间（可选）"
              format="yyyy-MM-dd HH:mm:ss"
              value-format="yyyy-MM-dd HH:mm:ss"
              style="width: 100%;"
            />
          </el-form-item>
        </div>

        <!-- 报工备注 -->
        <el-form-item label="报工备注" prop="workReportRemark">
          <el-input
            v-model="workReportForm.workReportRemark"
            type="textarea"
            :rows="3"
            placeholder="请输入报工备注（可选）"
            maxlength="500"
            show-word-limit
          />
        </el-form-item>

        <!-- 报工说明 -->
        <el-alert
          title="报工说明"
          type="info"
          :closable="false"
          style="margin-top: 20px;"
        >
          <div slot="default">
            <div>• <strong>开始作业</strong>：填写实际开始时间，工票状态将更新为"执行中"</div>
            <div>• <strong>数量报工</strong>：记录当前完成数量和质量信息，可多次报工</div>
            <div>• <strong>完工报工</strong>：填写最终完成数量和结束时间，工票状态将更新为"已完成"</div>
            <div>• 系统将根据当前工票状态和填写的信息自动判断执行哪种报工类型</div>
          </div>
        </el-alert>

      </el-form>

      <!-- 对话框按钮 -->
      <div slot="footer" class="dialog-footer">
        <el-button size="small" @click="workReportDialogVisible = false">关 闭</el-button>
        <el-button
          type="primary"
          size="small"
          :loading="workReportLoading"
          @click="submitWorkReport"
        >
          {{ getReportButtonTextForDialog() }}
        </el-button>
      </div>
    </el-dialog>


    <!-- 派工确认对话框 -->
    <el-dialog
      title="派工确认"
      :visible.sync="dispatchDialogVisible"
      width="600px"
      :close-on-click-modal="false"
      center
      top="15vh"
      append-to-body
      custom-class="full-screen-dialog"
    >

      <!-- 派工信息展示 -->
      <div class="dispatch-info">
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="派工编号">
            {{ currentDispatchTicket.dispatchCode || currentDispatchTicket.ticketCode }}
          </el-descriptions-item>
          <el-descriptions-item label="当前状态">
            <el-tag :type="getStatusType(currentDispatchTicket.dispatchStatus)" size="small">
              {{ getStatusText(currentDispatchTicket.dispatchStatus) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="任务名称">
            {{ currentDispatchTicket.taskName }}
          </el-descriptions-item>
          <el-descriptions-item label="执行人员">
            {{ currentDispatchTicket.personnelName }}
          </el-descriptions-item>
          <el-descriptions-item label="所属班组">
            {{ currentDispatchTicket.teamName }}
          </el-descriptions-item>
          <el-descriptions-item label="计划数量">
            {{ currentDispatchTicket.planQuantity }}
          </el-descriptions-item>
        </el-descriptions>
      </div>

      <!-- 派工表单 -->
      <el-form
        ref="dispatchForm"
        :model="dispatchForm"
        :rules="dispatchRules"
        label-width="120px"
        class="dispatch-form"
      >

        <el-form-item label="确认数量" prop="confirmQuantity">
          <el-input-number
            v-model="dispatchForm.confirmQuantity"
            :min="1"
            :max="currentDispatchTicket.planQuantity"
            :precision="0"
            style="width: 200px;"
          />
          <span style="margin-left: 10px; color: #909399;">
            最大数量: {{ currentDispatchTicket.planQuantity }}
          </span>
        </el-form-item>

        <el-form-item label="计划开始时间" prop="planStartTime">
          <el-date-picker
            v-model="dispatchForm.planStartTime"
            type="datetime"
            placeholder="选择开始时间"
            format="yyyy-MM-dd HH:mm:ss"
            value-format="yyyy-MM-dd HH:mm:ss"
            style="width: 300px;"
          />
        </el-form-item>

        <el-form-item label="计划结束时间" prop="planEndTime">
          <el-date-picker
            v-model="dispatchForm.planEndTime"
            type="datetime"
            placeholder="选择结束时间"
            format="yyyy-MM-dd HH:mm:ss"
            value-format="yyyy-MM-dd HH:mm:ss"
            style="width: 300px;"
          />
        </el-form-item>

        <el-form-item label="派工备注" prop="dispatchRemark">
          <el-input
            v-model="dispatchForm.dispatchRemark"
            type="textarea"
            :rows="3"
            placeholder="请输入派工备注信息"
            maxlength="200"
            show-word-limit
          />
        </el-form-item>
      </el-form>

      <!-- 对话框底部按钮 -->
      <div slot="footer" class="dialog-footer">
        <el-button size="small" @click="dispatchDialogVisible = false">取 消</el-button>
        <el-button
          type="primary"
          size="small"
          :loading="dispatchLoading"
          @click="confirmDispatch"
        >
          确认派工
        </el-button>
      </div>
    </el-dialog>

    <!-- 工票修改对话框 -->
    <WorkTicketEditDialog
      :visible.sync="editDialogVisible"
      :ticket-data="currentEditTicket"
      @success="handleEditSuccess"
      @status-message="showStatusMessage"
    />

    <!-- 批量发放对话框 -->
    <BatchIssueDialog
      :visible.sync="batchIssueDialogVisible"
      :selected-tickets="selectedTickets"
      @issue-success="handleBatchIssueSuccess"
    />

    <!-- 批量报工对话框 -->
    <el-dialog
      title="批量工作报工"
      :visible.sync="batchWorkReportDialogVisible"
      width="1200px"
      :close-on-click-modal="false"
      center
      top="2vh"
      :before-close="handleBatchDialogClose"
      append-to-body
      custom-class="batch-work-report-dialog-full"
    >
      <!-- 批量报工表单 -->
      <div class="batch-report-form">
        <!-- 公共参数区域 -->
        <div class="common-params-section">
          <h4 style="margin: 0 0 15px 0; color: #409EFF;">
            <i class="el-icon-setting"></i> 公共参数设置
          </h4>
          <el-form :model="batchReportForm" label-width="120px" size="small">
            <el-row :gutter="20">
              <el-col :span="8">
                <el-form-item label="报工类型" required>
                  <el-select
                    v-model="batchReportForm.reportType"
                    placeholder="请选择报工类型"
                    style="width: 100%"
                    @change="handleReportTypeChange"
                  >
                    <el-option label="开始作业" value="START"></el-option>
                    <el-option label="数量报工" value="QUANTITY"></el-option>
                    <el-option label="完工报工" value="COMPLETE"></el-option>
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="报工时间" required>
                  <el-date-picker
                    v-model="batchReportForm.reportTime"
                    type="datetime"
                    placeholder="选择报工时间"
                    format="yyyy-MM-dd HH:mm:ss"
                    value-format="yyyy-MM-dd HH:mm:ss"
                    style="width: 100%"
                  ></el-date-picker>
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="处理模式">
                  <el-select
                    v-model="batchReportForm.batchMode"
                    placeholder="选择处理模式"
                    style="width: 100%"
                  >
                    <el-option
                      label="允许部分成功"
                      value="PARTIAL_SUCCESS"
                      title="允许部分工票报工成功，即使有工票失败也会保存成功的报工记录"
                    ></el-option>
                    <el-option
                      label="全部成功或失败"
                      value="ALL_OR_NOTHING"
                      title="要么全部工票报工成功，要么全部失败回滚"
                    ></el-option>
                  </el-select>
                </el-form-item>
              </el-col>
            </el-row>
            <el-row :gutter="20">
              <el-col :span="24">
                <el-form-item label="批量备注">
                  <el-input
                    v-model="batchReportForm.batchRemark"
                    placeholder="请输入批量报工备注（可选）"
                    maxlength="200"
                    show-word-limit
                  ></el-input>
                </el-form-item>
              </el-col>
            </el-row>
          </el-form>
        </div>

        <!-- 工票明细区域 -->
        <div class="ticket-details-section">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
            <h4 style="margin: 0; color: #409EFF;">
              <i class="el-icon-tickets"></i> 工票明细 ({{ batchReportableTickets.length }}张)
            </h4>
            <div>
              <el-button
                size="mini"
                type="primary"
                icon="el-icon-check"
                @click="validateBatchData"
                :loading="validatingBatch"
              >
                预校验
              </el-button>
              <el-button
                size="mini"
                type="success"
                icon="el-icon-magic-stick"
                @click="fillDefaultQuantities"
              >
                智能填充
              </el-button>
            </div>
          </div>

          <!-- 工票明细表格 -->
          <el-table
            :data="batchReportableTickets"
            border
            size="small"
            max-height="350px"
            style="width: 100%"
            :row-class-name="getBatchTableRowClassName"
          >
            <el-table-column prop="ticketCode" label="工票编号" width="120" fixed="left" />
            <el-table-column prop="workorderCode" label="工单编号" width="120" />
            <el-table-column prop="productName" label="产品名称" width="130" />
            <el-table-column prop="processName" label="工序名称" width="100" />
            <el-table-column prop="planQuantity" label="计划数量" width="90" align="center" />

            <!-- 完成数量 -->
            <el-table-column label="完成数量" width="120" align="center">
              <template slot-scope="scope">
                <el-input-number
                  v-model="scope.row.batchCompletedQuantity"
                  :min="0"
                  :max="999999"
                  :precision="3"
                  size="mini"
                  controls-position="right"
                  style="width: 100%"
                  :disabled="batchReportForm.reportType === 'START'"
                  @change="handleQuantityChange(scope.row)"
                />
              </template>
            </el-table-column>

            <!-- 合格数量 -->
            <el-table-column label="合格数量" width="120" align="center">
              <template slot-scope="scope">
                <el-input-number
                  v-model="scope.row.batchQualifiedQuantity"
                  :min="0"
                  :max="scope.row.batchCompletedQuantity || 999999"
                  :precision="3"
                  size="mini"
                  controls-position="right"
                  style="width: 100%"
                  :disabled="batchReportForm.reportType === 'START'"
                  @change="handleQualityChange(scope.row)"
                />
              </template>
            </el-table-column>

            <!-- 不良数量 -->
            <el-table-column label="不良数量" width="120" align="center">
              <template slot-scope="scope">
                <el-input-number
                  v-model="scope.row.batchDefectQuantity"
                  :min="0"
                  :max="scope.row.batchCompletedQuantity || 999999"
                  :precision="3"
                  size="mini"
                  controls-position="right"
                  style="width: 100%"
                  :disabled="batchReportForm.reportType === 'START'"
                  @change="handleQualityChange(scope.row)"
                />
              </template>
            </el-table-column>

            <!-- 工时 -->
            <el-table-column label="工时(小时)" width="100" align="center">
              <template slot-scope="scope">
                <el-input-number
                  v-model="scope.row.batchActualHours"
                  :min="0"
                  :max="24"
                  :precision="2"
                  size="mini"
                  controls-position="right"
                  style="width: 100%"
                />
              </template>
            </el-table-column>

            <!-- 备注 -->
            <el-table-column label="报工备注" min-width="150">
              <template slot-scope="scope">
                <el-input
                  v-model="scope.row.batchWorkReportRemark"
                  placeholder="请输入备注"
                  size="mini"
                  maxlength="100"
                />
              </template>
            </el-table-column>

            <!-- 状态 -->
            <el-table-column label="校验状态" width="100" align="center">
              <template slot-scope="scope">
                <el-tag
                  :type="scope.row.validationStatus === 'valid' ? 'success' :
                         scope.row.validationStatus === 'invalid' ? 'danger' : 'info'"
                  size="mini"
                >
                  {{ scope.row.validationStatus === 'valid' ? '校验通过' :
                     scope.row.validationStatus === 'invalid' ? '校验失败' : '未校验' }}
                </el-tag>
              </template>
            </el-table-column>
          </el-table>
        </div>

        <!-- 批量处理进度 -->
        <div v-if="batchProcessing" class="batch-progress-section">
          <el-progress
            :percentage="batchProgressPercentage"
            :status="batchProgressStatus"
            :show-text="true"
          ></el-progress>
          <p style="margin: 10px 0 0 0; color: #606266; font-size: 12px;">
            {{ batchProgressText }}
          </p>
        </div>

        <!-- 批量报工结果 -->
        <div v-if="batchReportResult" class="batch-result-section">
          <el-alert
            :title="batchReportResult.allSuccess ? '批量报工全部成功' : '批量报工部分成功'"
            :type="batchReportResult.allSuccess ? 'success' : 'warning'"
            :closable="false"
            show-icon
          >
            <div slot="default">
              <p>
                总计：{{ batchReportResult.totalCount }}张工票，
                成功：{{ batchReportResult.successCount }}张，
                失败：{{ batchReportResult.failureCount }}张，
                成功率：{{ batchReportResult.successRate }}%
              </p>
              <p v-if="batchReportResult.processingTimeMs">
                处理耗时：{{ batchReportResult.processingTimeMs }}毫秒
              </p>

              <!-- 失败详情 -->
              <div v-if="batchReportResult.failures && batchReportResult.failures.length > 0">
                <h5 style="margin: 10px 0 5px 0; color: #F56C6C;">失败详情：</h5>
                <ul style="margin: 0; padding-left: 20px;">
                  <li
                    v-for="failure in batchReportResult.failures"
                    :key="failure.ticketId"
                    style="color: #F56C6C; font-size: 12px;"
                  >
                    {{ failure.ticketCode }}: {{ failure.errorMessage }}
                  </li>
                </ul>
              </div>
            </div>
          </el-alert>
        </div>
      </div>

      <!-- 对话框底部按钮 -->
      <div slot="footer" class="dialog-footer">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <div style="color: #909399; font-size: 12px;">
            <i class="el-icon-info"></i>
            {{ batchReportForm.batchMode === 'ALL_OR_NOTHING' ?
               '全部成功模式：如有任一工票失败，所有操作将回滚' :
               '部分成功模式：失败的工票不影响成功的工票' }}
          </div>
          <div>
            <el-button size="small" @click="closeBatchWorkReportDialog">
              关 闭
            </el-button>
            <el-button
              type="primary"
              size="small"
              :loading="batchReportSubmitting"
              @click="submitBatchWorkReport"
              :disabled="batchReportableTickets.length === 0"
            >
              确认批量报工
            </el-button>
          </div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import PersonnelGanttIntegration from './PersonnelGanttIntegration'
import WorkTicketEditDialog from './WorkTicketEditDialog'
import BatchIssueDialog from '@/components/WorkTicket/BatchIssueDialog'
import {
  getPersonnelList,
  getPersonnelTaskDetails,
  editDispatchOrder,
  deleteDispatchOrder,
  issueDispatchOrder,
  recallDispatchOrder,
  recallWorkTicket,
  dispatchTask,
  getWorkTicketsByTaskCode,
  batchConfirmDispatch,
  batchCreatePersonnelDispatch
} from '@/api/mes/dispatch/personnelTaskIntegration'
import { issueSingleTicket } from '@/utils/workTicketIssue'
import {
  deleteWorkTicket,
  workReport,
  batchWorkReport,
  enhancedBatchWorkReport,
  getWorkReportHistory
} from '@/api/mes/personnelDispatch'

export default {
  name: 'PersonnelTaskCompleteView',

  components: {
    PersonnelGanttIntegration,
    WorkTicketEditDialog,
    BatchIssueDialog
  },

  data() {
    return {
      // 本地存储key
      STORAGE_KEY: 'personnel_task_data',

      // 过滤表单
      filterForm: {
        workorderCode: '',
        productCode: '',
        processCode: '',
        workorderCode2: '',
        taskCode: '',
        taskName: ''
      },

      // 人员数据
      personnelList: [],
      selectedPersonnel: null,
      selectedPersonnelId: null,

      // 任务数据
      allTaskData: [],
      displayTaskList: [],

      // 加载状态
      loading: false,

      // 批量选择相关
      selectedTickets: [], // 选中的工票列表
      batchIssueDialogVisible: false, // 批量发放对话框显示状态

      // 当前指定的任务ID，用于甘特图专门显示某个任务的派工记录
      currentTaskId: null, // 不自动加载特定任务，等待用户操作
      currentWorkorderCode: null, // 当前选中任务的工单编号

      // 状态消息管理
      statusMessages: [],
      messageIdCounter: 0,

      // 回收相关
      recallDialogVisible: false,
      recallLoading: false,
      currentTicket: {},
      recallForm: {
        recallReason: ''
      },
      recallRules: {
        recallReason: [
          { required: true, message: '请输入回收原因', trigger: 'blur' },
          { min: 10, max: 200, message: '回收原因长度在10到200个字符', trigger: 'blur' }
        ]
      },

      // 派工相关
      dispatchDialogVisible: false,
      dispatchLoading: false,
      currentDispatchTicket: {},
      dispatchForm: {
        confirmQuantity: 1,
        planStartTime: '',
        planEndTime: '',
        dispatchRemark: ''
      },
      dispatchRules: {
        confirmQuantity: [
          { required: true, message: '请输入确认数量', trigger: 'blur' },
          { type: 'number', min: 1, message: '确认数量必须大于0', trigger: 'blur' }
        ],
        planStartTime: [
          { required: true, message: '请选择计划开始时间', trigger: 'change' }
        ],
        planEndTime: [
          { required: true, message: '请选择计划结束时间', trigger: 'change' }
        ],
        dispatchRemark: [
          { max: 200, message: '派工备注最多200个字符', trigger: 'blur' }
        ]
      },

      // 工票修改相关
      editDialogVisible: false,
      currentEditTicket: {},

      // 工作报工相关
      workReportDialogVisible: false,
      workReportLoading: false,
      currentWorkTicket: {},
      workReportForm: {
        ticketId: null,
        ticketCode: '',
        reportType: 'START', // START, QUANTITY, COMPLETE
        completedQuantity: null,
        qualifiedQuantity: null,
        defectQuantity: null,
        actualStartTime: '',
        actualEndTime: '',
        actualHours: null,
        inspectionResult: '',
        inspectionTime: '',
        workReportRemark: '',
        reportPersonId: null, // 将在报工时设置为工票对应的人员ID
        reportPersonName: '' // 将在报工时设置为工票对应的人员姓名
      },
      workReportRules: {
        actualStartTime: [
          { required: true, message: '请选择实际开始时间', trigger: 'change' }
        ],
        actualEndTime: [
          { required: true, message: '请选择实际结束时间', trigger: 'change' }
        ],
        completedQuantity: [
          { required: true, message: '请输入完成数量', trigger: 'blur' },
          { type: 'number', min: 0, message: '完成数量不能小于0', trigger: 'blur' }
        ],
        qualifiedQuantity: [
          { type: 'number', min: 0, message: '合格数量不能小于0', trigger: 'blur' }
        ],
        defectQuantity: [
          { type: 'number', min: 0, message: '不良数量不能小于0', trigger: 'blur' }
        ],
        actualHours: [
          { type: 'number', min: 0, message: '实际工时不能小于0', trigger: 'blur' }
        ],
        workReportRemark: [
          { max: 500, message: '报工备注最多500个字符', trigger: 'blur' }
        ]
      },

      // 报工记录相关
      reportHistoryLoading: false,
      reportHistoryList: [],

      // 批量报工相关
      batchWorkReportDialogVisible: false,
      batchReportSubmitting: false,
      batchProcessing: false,
      validatingBatch: false,
      batchProgressPercentage: 0,
      batchProgressStatus: 'success',
      batchProgressText: '',
      batchReportResult: null,
      batchReportForm: {
        reportDate: '',
        operator: '',
        processMode: 'PARTIAL_SUCCESS',
        reportType: 'QUANTITY',
        batchRemark: '',
        items: []
      },
      batchReportableTickets: [], // 可批量报工的工票列表
      activeHistoryPanel: ['history'] // 默认展开历史记录
    }
  },

  computed: {
    /**
     * 计算可发放的工票数量
     */
    canIssueCount() {
      if (!this.selectedTickets || this.selectedTickets.length === 0) {
        return 0
      }

      return this.selectedTickets.filter(ticket => {
        // 只有已回收状态的工票才能发放（与工票发放逻辑保持一致）
        const status = ticket.dispatchStatus || ticket.ticketStatus
        const canIssue = status === 'RECALLED'

        console.log('🔍 [批量发放计算] 工票发放状态检查', {
          ticketId: ticket.ticketId,
          dispatchStatus: ticket.dispatchStatus,
          ticketStatus: ticket.ticketStatus,
          finalStatus: status,
          canIssue: canIssue
        })

        return canIssue
      }).length
    },

    /**
     * 计算可批量报工的工票数量
     */
    canBatchReportCount() {
      if (!this.selectedTickets || this.selectedTickets.length === 0) {
        return 0
      }

      return this.selectedTickets.filter(ticket => {
        // 可报工的工票状态：DISPATCHED, ISSUED, IN_PROGRESS
        const status = ticket.dispatchStatus || ticket.ticketStatus
        const canReport = ['DISPATCHED', 'ISSUED', 'IN_PROGRESS'].includes(status)

        console.log('🔍 [批量报工计算] 工票报工状态检查', {
          ticketId: ticket.ticketId,
          dispatchStatus: ticket.dispatchStatus,
          ticketStatus: ticket.ticketStatus,
          finalStatus: status,
          canReport: canReport
        })

        return canReport
      }).length
    },

    /**
     * 计算可批量派工的工票数量
     */
    canBatchDispatchCount() {
      if (!this.selectedTickets || this.selectedTickets.length === 0) {
        return 0
      }

      return this.selectedTickets.filter(ticket => {
        // 可批量派工确认的工票：基于状态判断，不强制要求dispatchId
        const status = ticket.dispatchStatus || ticket.ticketStatus
        // 包含多种可派工确认的状态
        const canDispatch = ['PENDING', 'NOT_ISSUED', 'TICKET_GENERATED', 'DISPATCHED', 'CONFIRMED'].includes(status)

        console.log('🔍 [批量派工确认计算] 工票派工确认状态检查', {
          ticketId: ticket.ticketId,
          dispatchId: ticket.dispatchId,
          dispatchStatus: ticket.dispatchStatus,
          ticketStatus: ticket.ticketStatus,
          finalStatus: status,
          canDispatch: canDispatch
        })

        return canDispatch
      }).length
    },

    /**
     * 计算可批量派工确认的工票数量
     */
    canBatchConfirmCount() {
      if (!this.selectedTickets || this.selectedTickets.length === 0) {
        return 0
      }

      return this.selectedTickets.filter(ticket => {
        // 可派工确认的工票状态：DISPATCHED (已派工但未确认)
        const status = ticket.dispatchStatus || ticket.ticketStatus
        const canConfirm = ['DISPATCHED'].includes(status)

        console.log('🔍 [批量派工确认计算] 工票确认状态检查', {
          ticketId: ticket.ticketId,
          dispatchStatus: ticket.dispatchStatus,
          ticketStatus: ticket.ticketStatus,
          finalStatus: status,
          canConfirm: canConfirm
        })

        return canConfirm
      }).length
    },

    /**
     * 获取当前用户信息
     */
    currentUser() {
      return {
        userId: this.$store.state.user.userId,
        userName: this.$store.state.user.name
      }
    }
  },

  watch: {
    allTaskData: {
      handler() {
        this.saveDataToStorage()
      },
      deep: true
    },
    filterForm: {
      handler() {
        this.saveDataToStorage()
      },
      deep: true
    }
  },

  created() {
    // 🔧 修复：只恢复UI设置，不自动恢复任务数据
    this.restoreDataFromStorage()

    // 🔧 修复：只加载基础数据，不加载任务特定数据，等待用户选择任务
    this.loadPersonnelListOnly()

    // console.log('组件初始化完成，等待用户选择任务')
  },

  mounted() {
    // 组件挂载完成，等待数据加载
    // 不自动刷新甘特图，等待有数据后再刷新

    // 显示初始化状态消息
    this.$nextTick(() => {
      this.showStatusMessage('人员任务一体化管理系统已加载完成', 'success', 3000)
    })

    // 监听父窗口发送的消息（任务选择事件）
    window.addEventListener('message', this.handleParentMessage)
  },

  beforeDestroy() {
    // 清理消息监听器
    window.removeEventListener('message', this.handleParentMessage)
  },

  methods: {

    // ===================== 状态消息方法 =====================

    /**
     * 显示状态消息（替代弹出消息）
     * @param {String} text 消息文本
     * @param {String} type 消息类型：success, warning, error, info
     * @param {Number} autoRemoveDelay 自动移除延迟时间（毫秒），0表示不自动移除
     */
    showStatusMessage(text, type = 'info', autoRemoveDelay = 5000) {
      const message = {
        id: ++this.messageIdCounter,
        text: text,
        type: type,
        timestamp: new Date(),
        autoRemove: autoRemoveDelay > 0
      }

      // 添加到消息列表
      this.statusMessages.push(message)

      // 限制消息数量，保留最新的10条
      if (this.statusMessages.length > 10) {
        this.statusMessages.shift()
      }

      // 自动移除
      if (autoRemoveDelay > 0) {
        setTimeout(() => {
          this.removeStatusMessageById(message.id)
        }, autoRemoveDelay)
      }

      // 控制台日志
      // console.log(`💬 [状态消息] ${type.toUpperCase()}: ${text}`)
    },

    /**
     * 移除指定索引的状态消息
     */
    removeStatusMessage(index) {
      if (index >= 0 && index < this.statusMessages.length) {
        this.statusMessages.splice(index, 1)
      }
    },

    /**
     * 根据ID移除状态消息
     */
    removeStatusMessageById(id) {
      const index = this.statusMessages.findIndex(msg => msg.id === id)
      if (index >= 0) {
        this.removeStatusMessage(index)
      }
    },

    /**
     * 清空所有状态消息
     */
    clearStatusMessages() {
      this.statusMessages = []
    },

    /**
     * 获取状态图标
     */
    getStatusIcon(type) {
      const iconMap = {
        'success': 'el-icon-success',
        'warning': 'el-icon-warning',
        'error': 'el-icon-error',
        'info': 'el-icon-info'
      }
      return iconMap[type] || 'el-icon-info'
    },

    /**
     * 处理来自甘特图的状态消息
     */
    handleGanttStatusMessage(message) {
      // 直接转发甘特图的状态消息到主状态区域
      this.showStatusMessage(message.text, message.type, 3000)
    },

    /**
     * 格式化时间显示
     */
    formatTime(date) {
      if (!date) return ''
      const hours = String(date.getHours()).padStart(2, '0')
      const minutes = String(date.getMinutes()).padStart(2, '0')
      const seconds = String(date.getSeconds()).padStart(2, '0')
      return `${hours}:${minutes}:${seconds}`
    },

    // ===================== 工票状态判断方法 =====================

    /**
     * 判断工票是否可以报工
     * @param {Object} ticket - 工票对象
     * @returns {Boolean} 是否可以报工
     */
    canReport(ticket) {
      if (!ticket) return false;

      // 可报工的工票状态：DISPATCHED, ISSUED, IN_PROGRESS
      const status = ticket.dispatchStatus || ticket.ticketStatus;
      return ['DISPATCHED', 'ISSUED', 'IN_PROGRESS'].includes(status);
    },

    // ===================== 原有方法 =====================

    /**
     * 处理父窗口发送的消息
     * @param {MessageEvent} event - 消息事件
     */
    handleParentMessage(event) {
      // console.log('📨 [iframe] handleParentMessage - 接收到父窗口消息')
      // console.log('📨 [iframe] event.origin:', event.origin)
      // console.log('📨 [iframe] event.data:', JSON.stringify(event.data, null, 2))

      // 验证消息来源（可选，增强安全性）
      if (event.origin !== window.location.origin) {
        // console.warn('⚠️ [iframe] 忽略来自不同域的消息 - origin:', event.origin, 'expected:', window.location.origin)
        return
      }

      const { type, data } = event.data || {}
      // console.log('📨 [iframe] 解析消息 - type:', type, 'data:', JSON.stringify(data, null, 2))

      if (type === 'TASK_SELECTED') {
        // console.log('🎯 [iframe] 处理TASK_SELECTED事件')
        // console.log('🎯 [iframe] 任务数据:', JSON.stringify(data, null, 2))
        // console.log('🎯 [iframe] 即将调用setSelectedTask方法')

        // 调用任务选择处理方法
        this.setSelectedTask(data.taskCode, data)
      } else if (type === 'INITIAL_DATA') {
        // console.log('🏗️ [iframe] 处理INITIAL_DATA事件 - iframe初始化')
      } else {
        // console.log('❓ [iframe] 未知消息类型:', type)
        // console.log('❓ [iframe] 完整消息数据:', JSON.stringify(event.data, null, 2))
      }
    },

    // 初始化数据
    async initData() {
      this.loading = true
      try {
        await this.loadPersonnelList()
        await this.loadTaskData()
      } catch (error) {
        // console.error('初始化数据失败:', error)
        this.showStatusMessage('数据加载失败，请重试', 'error')
      } finally {
        this.loading = false
      }
    },

    // 加载人员列表
    async loadPersonnelList() {
      try {
        const response = await getPersonnelList()
        if (response && response.code === 200) {
          // 兼容不同的响应格式
          this.personnelList = response.rows || response.data || []
          if (this.personnelList.length === 0) {
            // console.warn('API返回成功但人员列表为空')
          }
        } else {
          this.personnelList = []
          // console.warn('API返回状态不正确，人员列表为空', response)
        }
      } catch (error) {
        // console.error('获取人员列表失败:', error)
        this.personnelList = []
        // 空数据时不显示错误消息，避免干扰用户
        if (error.response && error.response.status !== 404) {
          this.showStatusMessage('人员数据加载失败', 'error')
        }
      }
    },

    // 🔧 新增：仅加载人员列表，不加载任务数据
    async loadPersonnelListOnly() {
      this.loading = true
      try {
        await this.loadPersonnelList()
        // console.log('人员列表加载完成，等待用户选择任务')
      } catch (error) {
        // console.error('加载人员列表失败:', error)
        this.showStatusMessage('人员列表加载失败', 'error')
      } finally {
        this.loading = false
      }
    },

    // 加载任务数据
    async loadTaskData() {
      // console.log('💾 [iframe] loadTaskData - 开始加载任务数据')
      // console.log('💾 [iframe] currentTaskId:', this.currentTaskId)

      try {
        // 如果有指定的任务ID，使用工票接口获取数据
        if (this.currentTaskId) {
          // console.log('🎯 [iframe] 使用指定任务ID加载数据 - taskCode:', this.currentTaskId)
          // console.log('🎯 [iframe] 工单编号 - workorder_code:', this.currentWorkorderCode)
          // console.log('🌐 [iframe] 调用API: getWorkTicketsByTaskCode')

          // 构建扩展查询参数
          const extendedQuery = {}
          if (this.currentWorkorderCode) {
            extendedQuery.workorder_code = this.currentWorkorderCode
          }

          const response = await getWorkTicketsByTaskCode(this.currentTaskId, extendedQuery)

          // console.log('🌐 [iframe] API响应:', JSON.stringify(response, null, 2))
          if (response && response.code === 200) {
            // 兼容不同的响应格式
            const taskData = response.data || response.rows || []
            this.allTaskData = Array.isArray(taskData) ? taskData : (taskData ? [taskData] : [])

            // 调试：检查数据中的生产日期字段
            // console.log('任务数据示例（生产日期字段检查）:', this.allTaskData.slice(0, 2))

            // 按工单编号、生产日期排序
            this.sortTaskData(this.allTaskData)
            this.displayTaskList = [...this.allTaskData]

            if (this.allTaskData.length > 0) {
              // console.log(`成功加载任务${this.currentTaskId}的数据:`, this.allTaskData.length, '条')
              // console.log('初始化displayTaskList数据:', this.displayTaskList.length, '条')
              // 调试：查看第一条数据的状态
              // console.log('第一条数据状态信息:', {
              //   dispatchStatus: this.allTaskData[0].dispatchStatus,
              //   ticketStatus: this.allTaskData[0].ticketStatus,
              //   ticket_status: this.allTaskData[0].ticket_status,
              //   完整数据: this.allTaskData[0]
              // })
            } else {
              // console.warn(`任务${this.currentTaskId}没有数据`)
            }
          } else {
            // console.warn('工票接口返回状态不正确')
            this.allTaskData = []
            this.displayTaskList = []
          }
        } else {
          // 没有指定任务ID，使用通用接口
          const response = await getPersonnelTaskDetails()
          if (response && response.code === 200) {
            this.allTaskData = response.rows || response.data || []
            this.sortTaskData(this.allTaskData)
            this.displayTaskList = [...this.allTaskData]
          } else {
            this.allTaskData = []
            this.displayTaskList = []
          }
        }
      } catch (error) {
        // console.error('获取任务数据失败:', error)
        this.allTaskData = []
        this.displayTaskList = []
        // 只有在真正的网络错误时才显示错误消息
        if (error.response && error.response.status !== 404) {
          this.showStatusMessage('任务数据加载失败', 'error')
        } else {
          // console.warn('任务数据为空，这可能是正常情况（数据已清空）')
        }
      }
    },

    // 备选方案：使用通用接口加载任务数据
    async loadFallbackTaskData() {
      try {
        const response = await getPersonnelTaskDetails()
        if (response && response.code === 200) {
          // 兼容不同的响应格式
          this.allTaskData = response.rows || response.data || []
          // 按工单编号、生产日期排序
          this.sortTaskData(this.allTaskData)
          this.displayTaskList = [...this.allTaskData]

          if (this.allTaskData.length === 0) {
            // console.warn('通用接口也返回空数据')
          }
        } else {
          this.allTaskData = []
          this.displayTaskList = []
          // console.warn('通用接口返回状态不正确，任务数据为空')
        }
      } catch (error) {
        // console.error('备选接口获取任务数据失败:', error)
        this.allTaskData = []
        this.displayTaskList = []
      }
    },

    handlePersonnelChange(value) {
      // 处理人员选择
      if (value) {
        // 选择了特定人员，过滤显示该人员的任务
        this.displayTaskList = this.allTaskData.filter(task =>
          task.personnelId === value
        )
        const person = this.personnelList.find(p => p.personnelId === value)
        if (person) {
          this.selectedPersonnel = person
        }
      } else {
        // 清空选择，显示所有任务
        this.displayTaskList = [...this.allTaskData]
        this.selectedPersonnel = null
      }
    },

    async handleRefresh() {
      // console.log('🔄 [iframe] handleRefresh - 开始刷新')
      // console.log('当前任务上下文 - taskId:', this.currentTaskId, 'workorderCode:', this.currentWorkorderCode)

      // 保持任务上下文刷新，与refreshData方法逻辑一致
      if (this.currentTaskId) {
        // console.log('🔄 [iframe] 保持任务上下文刷新数据')
        await this.loadTaskData()

        // 刷新甘特图
        if (this.$refs.ganttChart) {
          this.$refs.ganttChart.refreshGantt()
        }

        this.showStatusMessage(`数据已刷新 - 当前任务: ${this.currentTaskId}`, 'success')
      } else {
        // 没有任务上下文，执行完整初始化
        // console.log('🔄 [iframe] 无任务上下文，执行完整初始化')
        await this.initData()

        // 刷新甘特图
        if (this.$refs.ganttChart) {
          this.$refs.ganttChart.refreshGantt()
        }

        this.showStatusMessage('数据已刷新', 'success')
      }
    },

    getStatusType(status) {
      const typeMap = {
        'PENDING': 'info',
        'ISSUED': 'warning',
        'IN_PROGRESS': '',
        'COMPLETED': 'success',
        'RECALLED': 'danger'
      }
      return typeMap[status] || 'info'
    },

    getStatusText(status) {
      // 添加调试信息，追踪界面显示的状态
      if (status === 'RECALLED' || status === 'ISSUED') {
        console.log('🎨 [界面显示] getStatusText被调用', {
          输入状态: status,
          显示文本: status === 'RECALLED' ? '已回收' : '已发放'
        })
      }

      const textMap = {
        'PENDING': '待派工',
        'DISPATCHED': '已派工',
        'CONFIRMED': '已派工', // CONFIRMED状态视为已派工
        'ISSUED': '已发放',
        'IN_PROGRESS': '执行中',
        'COMPLETED': '已完成',
        'RECALLED': '已回收',
        'NOT_ISSUED': '未发放',
        'TICKET_GENERATED': '已生成工票'
      }
      return textMap[status] || '未知'
    },

    // 操作方法
    async handleEdit(row) {
      this.showStatusMessage(`编辑任务：${row.taskName || row.dispatchCode}`, 'info')
      // TODO: 打开编辑对话框
      // console.log('编辑任务数据:', row)
    },

    async handleDelete(row) {
      try {
        await this.$confirm(`确定要删除任务"${row.taskName || row.dispatchCode}"吗？`, '确认删除', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })

        const response = await deleteDispatchOrder(row.dispatchId)
        if (response.code === 200) {
          this.showStatusMessage('删除成功', 'success')
          await this.loadTaskData() // 重新加载数据
        } else {
          this.showStatusMessage('删除失败：' + (response.msg || '未知错误'), 'error')
        }
      } catch (error) {
        if (error !== 'cancel') {
          // console.error('删除任务失败:', error)
          this.showStatusMessage('删除任务失败', 'error')
        } else {
          this.showStatusMessage('已取消删除', 'info')
        }
      }
    },

    async handleIssue(row) {
      console.log('🎫 [单个发放] handleIssue被调用，开始单个工票发放', {
        ticketId: row.ticketId,
        ticketCode: row.ticketCode || row.dispatchCode,
        ticketStatus: row.ticketStatus,
        dispatchStatus: row.dispatchStatus,
        taskName: row.taskName,
        对象引用ID: row.$$hashKey || '无',
        完整行数据: JSON.stringify(row, null, 2)
      })

      // 添加更详细的状态检查
      console.log('🔍 [单个发放] 发放前的详细状态检查', {
        hasTicketStatus: !!row.ticketStatus,
        hasDispatchStatus: !!row.dispatchStatus,
        ticketStatusValue: row.ticketStatus,
        dispatchStatusValue: row.dispatchStatus,
        bothEqual: row.ticketStatus === row.dispatchStatus,
        expectedValue: 'RECALLED',
        对象内存地址: row.toString()
      })

      try {
        await this.$confirm(`确定要发放工票"${row.ticketCode || row.dispatchCode}"吗？`, '确认发放', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })

        console.log('🔍 [单个发放] 用户确认发放，传递给issueSingleTicket的数据', {
          传递的row对象: row,
          ticketStatus: row.ticketStatus,
          dispatchStatus: row.dispatchStatus,
          对象所有属性: Object.keys(row),
          状态相关属性: {
            ticketStatus: row.ticketStatus,
            dispatchStatus: row.dispatchStatus,
            status: row.status,
            taskStatus: row.taskStatus
          },
          传递前最后检查: JSON.stringify(row, null, 2)
        })

        // 重要：在调用前强制刷新数据并验证状态
        console.log('🔄 [单个发放] 发放前强制刷新并验证状态')

        // 1. 从所有数据源获取最新状态
        const freshTask = this.getFreshTaskData(row.dispatchId || row.ticketId)
        const freshFromAllData = this.allTaskData.find(t =>
          t.dispatchId === (row.dispatchId || row.ticketId) || t.ticketId === (row.dispatchId || row.ticketId)
        )
        const freshFromDisplayList = this.displayTaskList.find(t =>
          t.dispatchId === (row.dispatchId || row.ticketId) || t.ticketId === (row.dispatchId || row.ticketId)
        )

        console.log('🔍 [单个发放] 多数据源状态检查', {
          原始row状态: {
            dispatchStatus: row.dispatchStatus,
            ticketStatus: row.ticketStatus
          },
          freshTask状态: freshTask ? {
            dispatchStatus: freshTask.dispatchStatus,
            ticketStatus: freshTask.ticketStatus
          } : null,
          allTaskData状态: freshFromAllData ? {
            dispatchStatus: freshFromAllData.dispatchStatus,
            ticketStatus: freshFromAllData.ticketStatus
          } : null,
          displayTaskList状态: freshFromDisplayList ? {
            dispatchStatus: freshFromDisplayList.dispatchStatus,
            ticketStatus: freshFromDisplayList.ticketStatus
          } : null
        })

        // 2. 检查最新数据是否比当前row数据更新
        if (freshTask) {
          // 只有当最新数据的状态确实是"更新"的时候才使用
          // 如果row当前是RECALLED，而freshTask是ISSUED，说明freshTask是过期数据
          const rowIsRecalled = (row.dispatchStatus === 'RECALLED' || row.ticketStatus === 'RECALLED')
          const freshIsIssued = (freshTask.dispatchStatus === 'ISSUED' || freshTask.ticketStatus === 'ISSUED')

          console.log('🔍 [数据新鲜度检查]', {
            row当前状态: { dispatchStatus: row.dispatchStatus, ticketStatus: row.ticketStatus },
            freshTask状态: { dispatchStatus: freshTask.dispatchStatus, ticketStatus: freshTask.ticketStatus },
            rowIsRecalled: rowIsRecalled,
            freshIsIssued: freshIsIssued,
            判断: rowIsRecalled && freshIsIssued ? '过期数据，不使用' : '可以使用'
          })

          if (rowIsRecalled && freshIsIssued) {
            console.log('⚠️ [数据新鲜度检查] freshTask包含过期状态，保持当前row状态')
          } else {
            console.log('✅ [单个发放] 使用最新数据更新row对象')
            Object.assign(row, freshTask)
          }
        }

        // 3. 最终状态验证
        console.log('🎯 [单个发放] 发放前最终状态验证', {
          最终dispatchStatus: row.dispatchStatus,
          最终ticketStatus: row.ticketStatus,
          期望状态: 'RECALLED'
        })

        // 在调用发放函数前记录传递的确切数据
        console.log('🎯 [单个发放] 即将传递给issueSingleTicket的数据', {
          传递的ticket对象: row,
          ticket对象所有属性: Object.keys(row),
          关键状态字段: {
            ticketId: row.ticketId,
            dispatchId: row.dispatchId,
            ticketStatus: row.ticketStatus,
            dispatchStatus: row.dispatchStatus,
            ticketCode: row.ticketCode || row.dispatchCode
          },
          对象原型链: Object.getPrototypeOf(row),
          对象构造函数: row.constructor?.name,
          全局引用检查: {
            是否为最后回收的对象: row === window.lastRecalledRow,
            最后回收时间: window.lastRecallTime,
            当前时间: new Date().toISOString()
          }
        })

        // 设置全局引用追踪
        window.lastTicketRef = row

        // 使用新的工票发放逻辑
        const result = await issueSingleTicket(row, {
          equipmentCode: row.machineName || '',
          issueRemark: '单个工票发放'
        })

        console.log('📥 [单个发放] issueSingleTicket返回结果', result)

        if (result.success) {
          // 更新表格中的状态
          row.dispatchStatus = result.currentStatus
          row.ticketStatus = result.currentStatus

          // 同时更新所有数据源中的状态
          this.updateTaskStatusInAllSources(row.dispatchId || row.ticketId, result.currentStatus)

          this.showStatusMessage(`发放成功: ${result.message}`, 'success')
          this.$emit('task-updated', row)
          console.log('✅ [单个发放] 发放成功，状态已更新')
        } else {
          this.showStatusMessage(`发放失败: ${result.message}`, 'error')
          console.error('❌ [单个发放] 发放失败', result.message)
        }
      } catch (error) {
        if (error !== 'cancel') {
          console.error('💥 [单个发放] 发放过程异常', error)
          this.showStatusMessage(`发放失败: ${error.message}`, 'error')
        } else {
          console.log('🚫 [单个发放] 用户取消发放')
        }
      }
    },

    async handleRecall(row) {
      try {
        console.log('🔄 [回收] 回收操作开始', {
          dispatchId: row.dispatchId,
          taskName: row.taskName,
          dispatchCode: row.dispatchCode,
          回收前状态: {
            dispatchStatus: row.dispatchStatus,
            ticketStatus: row.ticketStatus
          }
        })

        await this.$confirm(`确定要回收任务"${row.taskName || row.dispatchCode}"吗？`, '确认回收', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })

        const response = await recallDispatchOrder(row.dispatchId)
        console.log('📥 [回收] 后端回收接口响应', response)

        if (response.code === 200) {
          console.log('🔄 [回收] 开始更新前端状态数据')

          // 记录更新前的状态
          console.log('🔍 [回收] 状态更新前', {
            dispatchStatus: row.dispatchStatus,
            ticketStatus: row.ticketStatus,
            对象引用: row
          })

          // 分析后端返回的状态信息
          console.log('📥 [回收] 后端返回的完整响应', {
            完整响应: response,
            有currentStatus: !!response.currentStatus,
            有dataCurrentStatus: !!response.data?.currentStatus,
            msg: response.msg
          })

          // 后端只返回成功/失败消息，没有返回状态，所以手动设置为RECALLED
          const targetStatus = 'RECALLED'
          console.log('⚠️ [回收] 后端未返回状态信息，手动设置状态为:', targetStatus)

          // 使用目标状态更新前端数据
          row.dispatchStatus = targetStatus
          row.ticketStatus = targetStatus

          // 强制更新Vue的响应式数据
          this.$set(row, 'dispatchStatus', targetStatus)
          this.$set(row, 'ticketStatus', targetStatus)

          // 设置全局引用追踪以便调试
          window.lastRecalledRow = row
          window.lastRecallTime = new Date().toISOString()

          // 记录更新后的状态
          console.log('🔍 [回收] 状态更新后', {
            dispatchStatus: row.dispatchStatus,
            ticketStatus: row.ticketStatus,
            对象引用: row
          })

          // 同时更新所有相关数据源中的对象
          this.updateTaskStatusInAllSources(row.dispatchId || row.ticketId, targetStatus)

          // 验证数据源是否真的被更新了
          setTimeout(() => {
            console.log('🔄 [回收验证] 1秒后验证数据源状态', {
              当前row状态: {
                ticketStatus: row.ticketStatus,
                dispatchStatus: row.dispatchStatus
              },
              allTaskData中的状态: this.allTaskData.find(t =>
                t.dispatchId === row.dispatchId || t.ticketId === row.ticketId
              ),
              displayTaskList中的状态: this.displayTaskList.find(t =>
                t.dispatchId === row.dispatchId || t.ticketId === row.ticketId
              )
            })
          }, 1000)

          // 确保表格重新渲染
          this.$forceUpdate()

          // 验证状态是否真的被更新了
          console.log('✅ [回收] 最终验证状态', {
            当前dispatchStatus: row.dispatchStatus,
            当前ticketStatus: row.ticketStatus,
            对象完整内容: JSON.stringify(row, null, 2)
          })

          this.showStatusMessage('任务回收成功', 'success')
          console.log('✅ [回收成功] 状态已更新为RECALLED', {
            ticketId: row.ticketId,
            dispatchStatus: row.dispatchStatus,
            ticketStatus: row.ticketStatus,
            rowData: row
          })
        } else {
          this.showStatusMessage('回收失败：' + (response.msg || '未知错误'), 'error')
        }
      } catch (error) {
        if (error !== 'cancel') {
          // console.error('回收任务失败:', error)
          this.showStatusMessage('回收任务失败', 'error')
        } else {
          this.showStatusMessage('已取消回收', 'info')
        }
      }
    },

    handleDispatch(row) {
      // 设置当前派工票据信息
      this.currentDispatchTicket = { ...row }

      // 初始化派工表单数据
      this.dispatchForm = {
        confirmQuantity: row.planQuantity || 1,
        planStartTime: row.planStartTime || '',
        planEndTime: row.planEndTime || '',
        dispatchRemark: ''
      }

      // 显示派工确认对话框
      this.dispatchDialogVisible = true
    },

    /**
     * 确认派工
     */
    async confirmDispatch() {
      this.$refs.dispatchForm.validate(async(valid) => {
        if (!valid) return

        // 验证时间逻辑
        if (this.dispatchForm.planStartTime && this.dispatchForm.planEndTime) {
          const startTime = new Date(this.dispatchForm.planStartTime)
          const endTime = new Date(this.dispatchForm.planEndTime)
          const now = new Date()

          // 检查开始时间不能早于当前时间
          if (startTime < now) {
            this.$message.error(`派工开始时间不能早于当前时间\n当前时间: ${this.formatDateTime(now)}\n开始时间: ${this.formatDateTime(startTime)}`)
            return
          }

          // 检查结束时间必须晚于开始时间
          if (endTime <= startTime) {
            this.$message.error('计划结束时间必须晚于开始时间')
            return
          }
        }

        this.dispatchLoading = true

        try {
          // 构造派工数据
          const dispatchData = {
            dispatchList: [{
              dispatchId: this.currentDispatchTicket.dispatchId,
              confirmQuantity: this.dispatchForm.confirmQuantity,
              planStartTime: this.dispatchForm.planStartTime,
              planEndTime: this.dispatchForm.planEndTime,
              dispatchRemark: this.dispatchForm.dispatchRemark || '派工确认'
            }],
            batchRemark: '人员任务一体化管理派工确认'
          }

          console.log('🚀 [派工请求] 发送数据:', JSON.stringify(dispatchData, null, 2))

          const response = await batchConfirmDispatch(dispatchData)

          console.log('📥 [派工响应] 完整响应:', response)
          console.log('📥 [派工响应] 响应状态码:', response?.code)
          console.log('📥 [派工响应] 响应消息:', response?.msg)
          console.log('📥 [派工响应] 响应数据:', response?.data)

          if (response && response.code === 200) {
            // 后端返回的数据结构：处理多种可能的失败列表格式
            const successList = response.successList || []
            const failureList = response.failureList || response.failList || []
            const failureDetails = response.failureDetails || []
            const successCount = response.successCount || 0
            const failCount = response.failCount || 0

            console.log('✅ [成功列表]:', successList)
            console.log('❌ [失败列表]:', failureList)
            console.log('📋 [失败详情]:', failureDetails)
            console.log('📊 [统计] 成功:', successCount, '失败:', failCount)
            console.log('📋 [完整响应对象]:', JSON.stringify(response, null, 2))

            if (successList.length > 0) {
              // 有成功的派工
              this.showStatusMessage('派工成功', 'success')
              this.dispatchDialogVisible = false

              // 更新本地数据状态
              const index = this.displayTaskList.findIndex(item =>
                item.dispatchId === this.currentDispatchTicket.dispatchId
              )
              if (index !== -1) {
                this.$set(this.displayTaskList[index], 'dispatchStatus', 'DISPATCHED')
                this.$set(this.displayTaskList[index], 'planStartTime', this.dispatchForm.planStartTime)
                this.$set(this.displayTaskList[index], 'planEndTime', this.dispatchForm.planEndTime)
              }

              // 更新全部数据
              const allIndex = this.allTaskData.findIndex(item =>
                item.dispatchId === this.currentDispatchTicket.dispatchId
              )
              if (allIndex !== -1) {
                this.$set(this.allTaskData[allIndex], 'dispatchStatus', 'DISPATCHED')
                this.$set(this.allTaskData[allIndex], 'planStartTime', this.dispatchForm.planStartTime)
                this.$set(this.allTaskData[allIndex], 'planEndTime', this.dispatchForm.planEndTime)
              }

              // 刷新甘特图
              if (this.$refs.ganttChart) {
                this.$refs.ganttChart.refreshGantt()
              }
            } else if (failureList.length > 0 || failureDetails.length > 0) {
              // 有失败的派工，显示具体失败原因
              let errorMsg = '派工失败'
              let failureInfo = null

              if (failureList.length > 0) {
                // 从failList对象数组中获取失败信息
                failureInfo = failureList[0]
                const reason = failureInfo.message || failureInfo.reason || failureInfo.error || '未知原因'
                errorMsg = `派工失败：${reason}`

                if (failureInfo.dispatchId) {
                  errorMsg += `\n派工ID: ${failureInfo.dispatchId}`
                }

                console.log('❌ [派工失败] 详细信息:', failureInfo)
                console.log('❌ [派工失败] 失败原因:', reason)
              } else if (failureDetails.length > 0) {
                // 从failureDetails字符串数组中获取失败信息
                const details = failureDetails[0]
                errorMsg = `派工失败：${details}`
                console.log('❌ [派工失败] 失败详情:', details)
              }

              console.log('🚨 [UI提示] 准备显示错误信息:', errorMsg)
              this.showStatusMessage(errorMsg, 'error')
              console.log('🚨 [UI提示] 错误信息已发送到showStatusMessage')

              // 强制使用Element UI的消息提示作为备选
              this.$message({
                message: errorMsg,
                type: 'error',
                duration: 8000,
                showClose: true
              })
            } else if (failCount > 0) {
              // 有失败计数但没有失败列表，可能数据结构不同
              console.log('❌ [派工失败] 有失败计数但无详细列表，检查响应结构')

              // 尝试从其他可能的字段获取错误信息
              let errorMsg = '派工失败'

              // 检查是否有其他错误字段
              if (response.errorMsg) {
                errorMsg += `：${response.errorMsg}`
              } else if (response.message) {
                errorMsg += `：${response.message}`
              } else if (response.msg && response.msg.includes('失败')) {
                errorMsg = response.msg
              } else {
                errorMsg += `：${failCount} 条记录处理失败，但未获取到详细错误信息`
              }

              this.showStatusMessage(errorMsg, 'error')
            } else {
              // 没有成功也没有失败列表，根据响应消息判断
              if (response.msg && response.msg.includes('成功 0 条')) {
                this.showStatusMessage(response.msg, 'error')
              } else {
                this.showStatusMessage('派工结果未知', 'warning')
              }
            }
          } else {
            const errorMsg = (response && response.msg) ? response.msg : '未知错误'
            this.showStatusMessage(`派工失败：${errorMsg}`, 'error')
          }
        } catch (error) {
          console.error('❌ [派工异常] 详细错误:', error)
          console.error('❌ [派工异常] 错误信息:', error.message)
          console.error('❌ [派工异常] 错误响应:', error.response)

          if (error.response) {
            // 服务器返回了错误响应
            const errorData = error.response.data
            console.error('❌ [服务器错误] 状态码:', error.response.status)
            console.error('❌ [服务器错误] 错误数据:', errorData)
            this.showStatusMessage(`派工失败：${errorData?.msg || error.response.statusText}`, 'error')
          } else if (error.request) {
            // 请求发出了但没有收到响应
            console.error('❌ [网络错误] 没有收到响应:', error.request)
            this.showStatusMessage('派工失败：网络连接异常', 'error')
          } else {
            // 其他错误
            this.showStatusMessage(`派工失败：${error.message}`, 'error')
          }
        } finally {
          this.dispatchLoading = false
        }
      })
    },

    // =================== 报工记录查看功能 ===================

    /**
     * 查看报工记录（合并到统一界面）
     */
    async handleViewReportHistory(row) {
      console.log('🔍 [查看报工记录] 开始查看报工记录', {
        ticketId: row.ticketId,
        ticketCode: row.ticketCode
      })

      // 重用现有的工作报工对话框
      this.currentWorkTicket = { ...row }
      this.workReportDialogVisible = true

      // 加载报工历史记录
      await this.loadReportHistory(row.ticketId)

      // 重置表单
      this.resetWorkReportForm()

      // 填充基础信息，准备新报工
      this.workReportForm.ticketId = row.ticketId
      this.workReportForm.ticketCode = row.ticketCode || row.dispatchCode

      console.log('📝 [表单数据填充] 工票信息设置:', {
        '原始row数据': {
          ticketId: row.ticketId,
          ticketCode: row.ticketCode,
          dispatchCode: row.dispatchCode
        },
        '设置到表单的数据': {
          ticketId: this.workReportForm.ticketId,
          ticketCode: this.workReportForm.ticketCode
        },
        '数据有效性检查': {
          'ticketId有效': !!this.workReportForm.ticketId,
          'ticketCode有效': !!this.workReportForm.ticketCode && this.workReportForm.ticketCode.trim() !== ''
        }
      })

      // 设置报工人员信息：使用工票对应的执行人员信息
      if (row.personnelId) {
        this.workReportForm.reportPersonId = row.personnelId
      }
      if (row.personnelName) {
        this.workReportForm.reportPersonName = row.personnelName
      }

      // 如果工票没有人员信息，使用默认值
      if (!this.workReportForm.reportPersonId) {
        this.workReportForm.reportPersonId = 1
      }
      if (!this.workReportForm.reportPersonName || this.workReportForm.reportPersonName.trim() === '') {
        this.workReportForm.reportPersonName = '当前用户'
      }

      // 智能选择报工类型
      this.selectBestReportType(row)
    },

    /**
     * 加载报工历史记录
     */
    async loadReportHistory(ticketId) {
      console.log('🔍 [报工记录] 开始加载历史记录', {
        工票ID: ticketId,
        工票ID类型: typeof ticketId,
        当前工票: this.currentWorkTicket
      })

      this.reportHistoryLoading = true
      this.reportHistoryList = []

      try {
        const { getWorkReportHistory } = await import('@/api/mes/personnelDispatch')

        console.log('📞 [报工记录] 准备调用API', {
          工票ID: ticketId,
          API路径: `/mes/dispatch/work-ticket/${ticketId}/report-history`
        })

        const response = await getWorkReportHistory(ticketId)

        console.log('📥 [报工记录] API完整响应:', {
          response: response,
          code: response?.code,
          message: response?.msg,
          data: response?.data,
          rows: response?.rows,
          total: response?.total
        })

        if (response && response.code === 200) {
          // 修复数据结构访问 - 后端返回的数据在 response.data.rows 中
          const reportData = response.data
          this.reportHistoryList = (reportData && reportData.rows) ? reportData.rows : []

          console.log('✅ [报工记录] 加载成功', {
            记录数量: this.reportHistoryList.length,
            总记录数: reportData?.total,
            记录详情: this.reportHistoryList,
            原始数据结构: reportData
          })
        } else {
          this.showStatusMessage('获取报工记录失败: ' + (response?.msg || '未知错误'), 'error')
          console.error('❌ [报工记录] 获取失败', {
            响应码: response?.code,
            错误信息: response?.msg,
            完整响应: response
          })
        }
      } catch (error) {
        console.error('❌ [报工记录] 异常:', {
          错误信息: error.message,
          错误堆栈: error.stack,
          完整错误: error
        })
        this.showStatusMessage('获取报工记录异常: ' + error.message, 'error')
      } finally {
        this.reportHistoryLoading = false
      }
    },

    /**
     * 刷新报工记录
     */
    async refreshReportHistory() {
      if (this.currentWorkTicket && this.currentWorkTicket.ticketId) {
        await this.loadReportHistory(this.currentWorkTicket.ticketId)
      }
    },

    // =================== 工作报工功能 ===================

    /**
     * 判断是否可以进行工作报工
     */
    canWorkReport(row) {
      const status = row.ticketStatus || row.dispatchStatus
      // 已发放或执行中的工票可以报工
      return status === 'ISSUED' || status === 'IN_PROGRESS' || status === '已发放' || status === '执行中'
    },

    /**
     * 判断是否可以开始作业报工
     */
    canStartReport(ticket) {
      const status = ticket.ticketStatus || ticket.dispatchStatus
      return status === 'ISSUED' || status === 'DISPATCHED' || status === '已发放'
    },

    /**
     * 判断是否可以数量报工
     */
    canQuantityReport(ticket) {
      const status = ticket.ticketStatus || ticket.dispatchStatus
      return status === 'IN_PROGRESS' || status === '执行中'
    },

    /**
     * 判断是否可以完工报工
     */
    canCompleteReport(ticket) {
      const status = ticket.ticketStatus || ticket.dispatchStatus
      return status === 'IN_PROGRESS' || status === '执行中'
    },

    /**
     * 处理工作报工（带类型预设）
     */
    async handleWorkReportWithType(row, reportType = null) {
      if (!this.canWorkReport(row)) {
        this.showStatusMessage('当前工票状态不允许报工', 'warning')
        return
      }

      console.log('🔧 [工作报工] 开始报工操作', {
        ticketId: row.ticketId,
        ticketCode: row.ticketCode,
        ticketStatus: row.ticketStatus,
        dispatchStatus: row.dispatchStatus,
        taskName: row.taskName,
        personnelName: row.personnelName,
        预设报工类型: reportType
      })

      // 设置当前工票信息
      this.currentWorkTicket = { ...row }

      // 显示报工对话框
      this.workReportDialogVisible = true

      // 加载报工历史记录
      await this.loadReportHistory(row.ticketId)

      // 重置报工表单
      this.resetWorkReportForm()

      // 如果指定了报工类型，则预设该类型，否则智能选择
      if (reportType) {
        this.workReportForm.reportType = reportType
        console.log('📝 [报工表单] 预设报工类型为:', reportType)
      } else {
        this.setSmartReportType(row)
        // 只有在没有预设类型时才调用智能选择
        this.selectBestReportType(row)
      }
    },

    /**
     * 处理工作报工
     */
    async handleWorkReport(row) {
      if (!this.canWorkReport(row)) {
        this.showStatusMessage('当前工票状态不允许报工', 'warning')
        return
      }

      console.log('🔧 [工作报工] 开始报工操作', {
        ticketId: row.ticketId,
        ticketCode: row.ticketCode,
        ticketStatus: row.ticketStatus,
        dispatchStatus: row.dispatchStatus,
        taskName: row.taskName,
        personnelName: row.personnelName
      })

      // 设置当前工票信息
      this.currentWorkTicket = { ...row }

      // 显示报工对话框
      this.workReportDialogVisible = true

      // 加载报工历史记录
      await this.loadReportHistory(row.ticketId)

      // 重置报工表单并智能选择报工类型
      this.resetWorkReportForm()
      this.setSmartReportType(row)

      // 智能预设合适的报工类型
      // 系统会根据当前状态显示哪些选项可用

      // 填充基础信息
      this.workReportForm.ticketId = row.ticketId
      this.workReportForm.ticketCode = row.ticketCode || row.dispatchCode

      console.log('📝 [openWorkReportDialog] 工票信息设置:', {
        '原始row数据': {
          ticketId: row.ticketId,
          ticketCode: row.ticketCode,
          dispatchCode: row.dispatchCode
        },
        '设置到表单的数据': {
          ticketId: this.workReportForm.ticketId,
          ticketCode: this.workReportForm.ticketCode
        }
      })

      // 设置报工人员信息：使用工票对应的执行人员信息
      if (row.personnelId) {
        this.workReportForm.reportPersonId = row.personnelId // 使用工票的执行人员ID
      }
      if (row.personnelName) {
        this.workReportForm.reportPersonName = row.personnelName // 使用工票的执行人员姓名
      }

      // 如果工票没有人员信息，使用默认值
      if (!this.workReportForm.reportPersonId) {
        this.workReportForm.reportPersonId = 1 // 默认用户ID
      }
      if (!this.workReportForm.reportPersonName || this.workReportForm.reportPersonName.trim() === '') {
        this.workReportForm.reportPersonName = '当前用户' // 默认用户名
      }
    },

    /**
     * 重置报工表单
     */
    resetWorkReportForm() {
      this.workReportForm = {
        ticketId: null,
        ticketCode: '',
        reportType: 'START',
        completedQuantity: null,
        qualifiedQuantity: null,
        defectQuantity: null,
        actualStartTime: '',
        actualEndTime: '',
        actualHours: null,
        inspectionResult: '',
        inspectionTime: '',
        workReportRemark: '',
        reportPersonId: null, // 将在报工时设置为工票对应的人员ID
        reportPersonName: '' // 将在报工时设置为工票对应的人员姓名
      }

      // 清除表单验证
      if (this.$refs.workReportForm) {
        this.$refs.workReportForm.clearValidate()
      }
    },

    /**
     * 智能设置报工类型
     */
    setSmartReportType(row) {
      // 根据工票状态和已有报工记录，智能选择最合适的报工类型
      if (this.canStartReport(row) && !this.hasStartReport(row)) {
        // 可以开始作业且没有开始记录 → 开始作业
        this.workReportForm.reportType = 'START'
      } else if (this.canQuantityReport(row)) {
        // 可以数量报工 → 数量报工（最常用）
        this.workReportForm.reportType = 'QUANTITY'
      } else if (this.canCompleteReport(row) && !this.hasCompleteReport(row)) {
        // 可以完工且没有完工记录 → 完工报工
        this.workReportForm.reportType = 'COMPLETE'
      } else {
        // 默认选择数量报工
        this.workReportForm.reportType = 'QUANTITY'
      }

      console.log('🎯 [智能报工类型] 为工票选择报工类型:', {
        ticketId: row.ticketId,
        ticketStatus: row.ticketStatus,
        selectedType: this.workReportForm.reportType,
        canStart: this.canStartReport(row),
        hasStart: this.hasStartReport(row),
        canQuantity: this.canQuantityReport(row),
        canComplete: this.canCompleteReport(row),
        hasComplete: this.hasCompleteReport(row)
      })
    },

    /**
     * 获取当前日期时间字符串
     */
    getCurrentDateTime() {
      const now = new Date()
      const year = now.getFullYear()
      const month = String(now.getMonth() + 1).padStart(2, '0')
      const day = String(now.getDate()).padStart(2, '0')
      const hours = String(now.getHours()).padStart(2, '0')
      const minutes = String(now.getMinutes()).padStart(2, '0')
      const seconds = String(now.getSeconds()).padStart(2, '0')
      return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
    },

    /**
     * 获取报工按钮文本（用于表格中的智能按钮）
     */
    getReportButtonText(row) {
      const status = row.ticketStatus || row.dispatchStatus

      if (this.canStartReport(row) && !this.hasStartReport(row)) {
        return '开始作业'
      } else if (this.canQuantityReport(row)) {
        return '数量报工'
      } else if (this.canCompleteReport(row) && !this.hasCompleteReport(row)) {
        return '完工报工'
      } else {
        return '报工'
      }
    },

    /**
     * 获取报工按钮颜色
     */
    getReportButtonColor(row) {
      const status = row.ticketStatus || row.dispatchStatus

      if (this.canStartReport(row) && !this.hasStartReport(row)) {
        return '#67C23A' // 绿色 - 开始作业
      } else if (this.canQuantityReport(row)) {
        return '#E6A23C' // 橙色 - 数量报工
      } else if (this.canCompleteReport(row) && !this.hasCompleteReport(row)) {
        return '#409EFF' // 蓝色 - 完工报工
      } else {
        return '#909399' // 灰色 - 默认
      }
    },

    /**
     * 判断是否已有开始报工记录
     */
    hasStartReport(row) {
      // 这里可以通过API查询或缓存数据判断
      // 暂时根据状态判断
      const status = row.ticketStatus || row.dispatchStatus
      return status === 'IN_PROGRESS' || status === '执行中'
    },

    /**
     * 判断是否已有完工报工记录
     */
    hasCompleteReport(row) {
      // 这里可以通过API查询或缓存数据判断
      // 暂时根据状态判断
      const status = row.ticketStatus || row.dispatchStatus
      return status === 'COMPLETED' || status === '已完成'
    },

    /**
     * 快速报工处理
     */
    quickReport(row) {
      // 根据当前状态决定快速操作
      if (this.canStartReport(row) && !this.hasStartReport(row)) {
        this.quickStartWork(row)
      } else if (this.canQuantityReport(row)) {
        this.handleWorkReport(row) // 数量报工需要详细表单
      } else if (this.canCompleteReport(row) && !this.hasCompleteReport(row)) {
        this.quickCompleteWork(row)
      } else {
        this.handleWorkReport(row) // 默认打开完整表单
      }
    },

    /**
     * 快速开始作业
     */
    async quickStartWork(row) {
      try {
        this.$confirm('确认开始作业？系统将自动记录开始时间。', '开始作业', {
          confirmButtonText: '开始',
          cancelButtonText: '取消',
          type: 'info'
        }).then(async () => {
          const reportData = {
            ticketId: row.ticketId,
            ticketCode: row.ticketCode || row.dispatchCode,
            reportType: 'START',
            actualStartTime: this.formatDateToISO(this.getCurrentDateTime()),
            reportPersonId: row.personnelId || 1,
            reportPersonName: row.personnelName || '当前用户'
          }

          console.log('🚀 [快速开始作业] 发送数据:', reportData)

          const response = await this.callWorkReportAPI(reportData)

          if (response && response.code === 200) {
            this.showStatusMessage('开始作业成功', 'success')
            this.updateLocalTicketStatus(response.data)
            this.refreshTaskData()
          } else {
            this.showStatusMessage(response?.msg || '开始作业失败', 'error')
          }
        })
      } catch (error) {
        console.error('❌ [快速开始作业] 异常:', error)
        this.showStatusMessage('开始作业失败', 'error')
      }
    },

    /**
     * 快速完工报工
     */
    quickCompleteWork(row) {
      // 完工报工需要用户输入完成数量，所以打开简化对话框
      this.$prompt('请输入完成数量', '完工报工', {
        confirmButtonText: '完成',
        cancelButtonText: '取消',
        inputType: 'number',
        inputValue: row.planQuantity || 0,
        inputValidator: (value) => {
          return value > 0 ? true : '完成数量必须大于0'
        }
      }).then(async ({ value }) => {
        const reportData = {
          ticketId: row.ticketId,
          ticketCode: row.ticketCode || row.dispatchCode,
          reportType: 'COMPLETE',
          completedQuantity: parseFloat(value),
          qualifiedQuantity: parseFloat(value),
          actualEndTime: this.formatDateToISO(this.getCurrentDateTime()),
          reportPersonId: row.personnelId || 1,
          reportPersonName: row.personnelName || '当前用户'
        }

        console.log('🚀 [快速完工报工] 发送数据:', reportData)

        try {
          const response = await this.callWorkReportAPI(reportData)

          if (response && response.code === 200) {
            this.showStatusMessage('完工报工成功', 'success')
            this.updateLocalTicketStatus(response.data)
            this.refreshTaskData()
          } else {
            this.showStatusMessage(response?.msg || '完工报工失败', 'error')
          }
        } catch (error) {
          console.error('❌ [快速完工报工] 异常:', error)
          this.showStatusMessage('完工报工失败', 'error')
        }
      })
    },

    /**
     * 报工菜单命令处理
     */
    handleReportCommand(command, row) {
      switch (command) {
        case 'start':
          this.handleWorkReportWithType(row, 'START') // 开始作业使用完整报工表单，预设开始作业类型
          break
        case 'quantity':
          this.openQuantityReportDialog(row)
          break
        case 'complete':
          this.quickCompleteWork(row)
          break
        case 'history':
          this.handleViewReportHistory(row)
          break
        case 'dialog':
          this.handleWorkReport(row)
          break
        default:
          console.warn('未知的报工命令:', command)
      }
    },

    /**
     * 打开数量报工对话框
     */
    openQuantityReportDialog(row) {
      // 设置当前工票信息
      this.currentWorkTicket = { ...row }

      // 重置报工表单
      this.resetWorkReportForm()

      // 预设为数量报工
      this.workReportForm.reportType = 'QUANTITY'
      this.workReportForm.ticketId = row.ticketId
      this.workReportForm.ticketCode = row.ticketCode || row.dispatchCode

      // 设置报工人员信息：使用工票对应的执行人员信息
      if (row.personnelId) {
        this.workReportForm.reportPersonId = row.personnelId
      }
      if (row.personnelName) {
        this.workReportForm.reportPersonName = row.personnelName
      }

      // 显示报工对话框
      this.workReportDialogVisible = true
    },

    /**
     * 获取报工按钮文本（对话框中使用）
     */
    getReportButtonTextForDialog() {
      switch (this.workReportForm.reportType) {
        case 'START':
          return '开始作业'
        case 'QUANTITY':
          return '提交报工'
        case 'COMPLETE':
          return '完成作业'
        default:
          return '提交报工'
      }
    },

    /**
     * 日期格式转换为ISO 8601格式
     */
    formatDateToISO(dateStr) {
      if (!dateStr) return null

      try {
        // 如果已经是Date对象，直接转换
        if (dateStr instanceof Date) {
          return dateStr.toISOString()
        }

        // 如果是字符串格式：2025-09-16 09:00:00
        if (typeof dateStr === 'string') {
          // 将空格替换为T，并添加时区信息
          const isoString = dateStr.replace(' ', 'T') + '.000Z'
          return isoString
        }

        return null
      } catch (error) {
        console.error('日期格式转换错误:', error, '原始值:', dateStr)
        return null
      }
    },

    /**
     * 日期格式转换为 yyyy-MM-dd HH:mm:ss 格式
     */
    formatDateToYMDHMS(dateInput) {
      if (!dateInput) return null

      try {
        let date

        // 如果已经是Date对象
        if (dateInput instanceof Date) {
          date = dateInput
        }
        // 如果是字符串格式
        else if (typeof dateInput === 'string') {
          // 如果已经是目标格式，直接返回
          if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(dateInput)) {
            return dateInput
          }
          date = new Date(dateInput)
        }
        // 其他类型尝试转换
        else {
          date = new Date(dateInput)
        }

        // 检查Date对象是否有效
        if (isNaN(date.getTime())) {
          console.warn('无效的日期:', dateInput)
          return null
        }

        // 格式化为 yyyy-MM-dd HH:mm:ss
        const year = date.getFullYear()
        const month = String(date.getMonth() + 1).padStart(2, '0')
        const day = String(date.getDate()).padStart(2, '0')
        const hours = String(date.getHours()).padStart(2, '0')
        const minutes = String(date.getMinutes()).padStart(2, '0')
        const seconds = String(date.getSeconds()).padStart(2, '0')

        return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
      } catch (error) {
        console.error('日期格式转换为YMDHMS错误:', error, '原始值:', dateInput)
        return null
      }
    },

    /**
     * 提交工作报工
     */
    async submitWorkReport() {
      // 表单验证
      this.$refs.workReportForm.validate(async(valid) => {
        if (!valid) return

        // 业务逻辑验证
        if (!this.validateWorkReport()) {
          return
        }

        this.workReportLoading = true

        try {
          // 在构建数据前，详细检查表单数据
          console.log('🔍 [报工数据检查] 当前表单数据:', {
            workReportForm: this.workReportForm,
            currentWorkTicket: this.currentWorkTicket
          })

          console.log('🔍 [报工数据检查] 关键字段详情:', {
            'form.ticketId': this.workReportForm.ticketId,
            'form.ticketCode': this.workReportForm.ticketCode,
            'form.reportType': this.workReportForm.reportType,
            'currentTicket.ticketCode': this.currentWorkTicket.ticketCode,
            'currentTicket.dispatchCode': this.currentWorkTicket.dispatchCode,
            'currentTicket.ticketId': this.currentWorkTicket.ticketId
          })

          // 构造报工数据
          const reportData = this.buildWorkReportData()

          console.log('🚀 [报工请求] 构建完成的数据:', JSON.stringify(reportData, null, 2))

          // 调用报工API
          const response = await this.callWorkReportAPI(reportData)

          console.log('📥 [报工响应] 完整响应:', response)

          if (response && response.code === 200) {
            this.showStatusMessage(`${this.getReportButtonTextForDialog()}成功`, 'success')

            // 刷新报工历史记录
            if (this.currentWorkTicket && this.currentWorkTicket.ticketId) {
              await this.loadReportHistory(this.currentWorkTicket.ticketId)
            }

            // 更新本地工票状态
            this.updateLocalTicketStatus(response.data)

            // 重置表单以便下次报工
            this.resetWorkReportForm()

            // 重新设置基础信息
            if (this.currentWorkTicket) {
              this.workReportForm.ticketId = this.currentWorkTicket.ticketId
              this.workReportForm.ticketCode = this.currentWorkTicket.ticketCode
              if (this.currentWorkTicket.personnelId) {
                this.workReportForm.reportPersonId = this.currentWorkTicket.personnelId
              }
              if (this.currentWorkTicket.personnelName) {
                this.workReportForm.reportPersonName = this.currentWorkTicket.personnelName
              }
              // 智能选择下一个合适的报工类型
              this.selectBestReportType(this.currentWorkTicket)
            }

            // 刷新数据
            this.refreshTaskData()
          } else {
            const errorMsg = (response && response.msg) ? response.msg : '报工失败：未知错误'
            this.showStatusMessage(errorMsg, 'error')
          }
        } catch (error) {
          console.error('❌ [报工异常] 详细错误:', error)

          if (error.response) {
            const errorData = error.response.data
            console.error('❌ [服务器错误] 状态码:', error.response.status)
            console.error('❌ [服务器错误] 错误数据:', errorData)
            this.showStatusMessage(`报工失败：${errorData?.msg || error.response.statusText}`, 'error')
          } else if (error.request) {
            console.error('❌ [网络错误] 没有收到响应:', error.request)
            this.showStatusMessage('报工失败：网络连接异常', 'error')
          } else {
            this.showStatusMessage(`报工失败：${error.message}`, 'error')
          }
        } finally {
          this.workReportLoading = false
        }
      })
    },

    /**
     * 验证报工数据
     */
    validateWorkReport() {
      const form = this.workReportForm
      const reportType = form.reportType

      // 必须选择报工类型
      if (!reportType) {
        this.showStatusMessage('请选择报工类型', 'error')
        return false
      }

      // 验证报工类型是否符合当前状态
      if (reportType === 'START' && !this.canStartReport(this.currentWorkTicket)) {
        this.showStatusMessage('当前工票状态不允许开始作业报工', 'error')
        return false
      }
      if (reportType === 'QUANTITY' && !this.canQuantityReport(this.currentWorkTicket)) {
        this.showStatusMessage('当前工票状态不允许数量报工', 'error')
        return false
      }
      if (reportType === 'COMPLETE' && !this.canCompleteReport(this.currentWorkTicket)) {
        this.showStatusMessage('当前工票状态不允许完工报工', 'error')
        return false
      }

      // 开始作业必须有开始时间
      if (reportType === 'START' && !form.actualStartTime) {
        this.showStatusMessage('开始作业报工必须填写实际开始时间', 'error')
        return false
      }

      // 数量相关验证
      if ((reportType === 'QUANTITY' || reportType === 'COMPLETE') && form.completedQuantity != null) {
        if (form.completedQuantity < 0) {
          this.showStatusMessage('完成数量不能小于0', 'error')
          return false
        }

        if (form.completedQuantity > this.currentWorkTicket.planQuantity) {
          this.showStatusMessage('完成数量不能超过计划数量', 'error')
          return false
        }

        // 验证合格数量和不良数量
        if (form.qualifiedQuantity != null && form.qualifiedQuantity < 0) {
          this.showStatusMessage('合格数量不能小于0', 'error')
          return false
        }
        if (form.defectQuantity != null && form.defectQuantity < 0) {
          this.showStatusMessage('不良数量不能小于0', 'error')
          return false
        }

        // 验证数量逻辑
        if (form.qualifiedQuantity != null && form.defectQuantity != null) {
          const total = Number(form.qualifiedQuantity) + Number(form.defectQuantity)
          if (total > Number(form.completedQuantity)) {
            this.showStatusMessage('合格数量和不良数量的和不能超过完成数量', 'error')
            return false
          }
        }
      }

      // 完工报工必须有结束时间
      if (reportType === 'COMPLETE' && !form.actualEndTime) {
        this.showStatusMessage('完工报工必须填写实际结束时间', 'error')
        return false
      }

      // 时间逻辑验证
      if (form.actualStartTime && form.actualEndTime) {
        const startTime = new Date(form.actualStartTime)
        const endTime = new Date(form.actualEndTime)

        if (endTime <= startTime) {
          this.showStatusMessage('实际结束时间必须晚于实际开始时间', 'error')
          return false
        }
      }

      return true
    },

    /**
     * 构造报工数据
     */
    buildWorkReportData() {
      const form = this.workReportForm

      // 数据完整性检查和修复
      let ticketId = form.ticketId
      let ticketCode = form.ticketCode

      // 如果表单中的工票ID或编号为空，尝试从当前工票获取
      if (!ticketId && this.currentWorkTicket && this.currentWorkTicket.ticketId) {
        ticketId = this.currentWorkTicket.ticketId
        console.log('🔧 [数据修复] 从currentWorkTicket获取ticketId:', ticketId)
      }

      if (!ticketCode && this.currentWorkTicket) {
        ticketCode = this.currentWorkTicket.ticketCode || this.currentWorkTicket.dispatchCode
        console.log('🔧 [数据修复] 从currentWorkTicket获取ticketCode:', ticketCode)
      }

      // 构建报工数据
      const reportData = {
        ticketId: ticketId,
        ticketCode: ticketCode,
        reportType: form.reportType,
        completedQuantity: form.completedQuantity,
        qualifiedQuantity: form.qualifiedQuantity,
        defectQuantity: form.defectQuantity,
        actualStartTime: this.formatDateToISO(form.actualStartTime),
        actualEndTime: this.formatDateToISO(form.actualEndTime),
        actualHours: form.actualHours,
        inspectionResult: form.inspectionResult || null,
        inspectionTime: this.formatDateToISO(form.inspectionTime),
        workReportRemark: form.workReportRemark || null,
        reportPersonId: form.reportPersonId,
        reportPersonName: form.reportPersonName
      }

      // 验证关键字段
      console.log('🔍 [数据验证] 构建的报工数据关键字段:', {
        ticketId: reportData.ticketId,
        ticketCode: reportData.ticketCode,
        reportType: reportData.reportType,
        'ticketCode是否为空': !reportData.ticketCode || reportData.ticketCode.trim() === '',
        'ticketId是否为空': !reportData.ticketId
      })

      if (!reportData.ticketCode || reportData.ticketCode.trim() === '') {
        console.error('❌ [数据验证] 工票编号为空，报工将失败')
        throw new Error('工票编号不能为空，请确保选择了有效的工票')
      }

      if (!reportData.ticketId) {
        console.error('❌ [数据验证] 工票ID为空，报工将失败')
        throw new Error('工票ID不能为空，请确保选择了有效的工票')
      }

      return reportData
    },

    /**
     * 日期格式转换为ISO 8601格式
     */
    formatDateToISO(dateStr) {
      if (!dateStr) return null

      try {
        // 如果已经是Date对象，直接转换
        if (dateStr instanceof Date) {
          return dateStr.toISOString()
        }

        // 如果是字符串格式：2025-09-16 09:00:00
        if (typeof dateStr === 'string') {
          // 将空格替换为T，并添加时区信息
          const isoString = dateStr.replace(' ', 'T') + '.000Z'
          return isoString
        }

        return null
      } catch (error) {
        console.error('日期格式转换错误:', error, '原始值:', dateStr)
        return null
      }
    },

    /**
     * 调用报工API
     */
    async callWorkReportAPI(reportData) {
      // 使用动态导入避免循环依赖
      const { workReport } = await import('@/api/mes/personnelDispatch')
      return await workReport(reportData)
    },

    /**
     * 更新本地工票状态
     */
    updateLocalTicketStatus(reportResponse) {
      if (!reportResponse) return

      console.log('🔄 [更新工票状态] 报工响应数据:', reportResponse)

      const ticketId = reportResponse.ticketId

      // 根据新的报工记录响应结构更新显示信息
      if (reportResponse.totalCompletedQuantity !== undefined) {
        // 更新工票的累计完成数量
        const displayIndex = this.displayTaskList.findIndex(item => item.ticketId === ticketId)
        if (displayIndex !== -1) {
          this.$set(this.displayTaskList[displayIndex], 'completedQuantity', reportResponse.totalCompletedQuantity)
          this.$set(this.displayTaskList[displayIndex], 'qualifiedQuantity', reportResponse.totalQualifiedQuantity)
          this.$set(this.displayTaskList[displayIndex], 'defectQuantity', reportResponse.totalDefectQuantity)

          if (reportResponse.completionRate !== undefined) {
            this.$set(this.displayTaskList[displayIndex], 'completionRate', reportResponse.completionRate)
          }

          console.log('✅ [更新工票状态] 工票累计数据已更新', {
            ticketId: ticketId,
            totalCompleted: reportResponse.totalCompletedQuantity,
            totalQualified: reportResponse.totalQualifiedQuantity,
            totalDefect: reportResponse.totalDefectQuantity,
            completionRate: reportResponse.completionRate
          })
        }
      }

      // 同时更新所有数据源中的累计数据
      this.updateTaskStatusInAllSources(ticketId, null, {
        completedQuantity: reportResponse.totalCompletedQuantity,
        qualifiedQuantity: reportResponse.totalQualifiedQuantity,
        defectQuantity: reportResponse.totalDefectQuantity,
        completionRate: reportResponse.completionRate
      })
    },

    /**
     * 加载指定人员和任务的详细信息
     * @param {string} personnelId - 人员ID
     * @param {string} taskId - 任务ID
     */
    async loadTaskDetailsByPersonnelAndTask(personnelId, taskId) {
      try {
        console.log('🔍 [加载任务详情] 开始加载:', { personnelId, taskId });
        
        // 从当前任务数据中查找对应的任务
        const task = this.allTaskData.find(t => t.taskId === taskId || t.id === taskId);
        if (task) {
          // 如果在当前数据中找到任务，直接使用
          console.log('✅ [任务详情] 从缓存获取:', task);
          this.currentTaskDetails = task;
          return task;
        }
        
        // 如果缓存中没有，尝试重新加载任务数据
        await this.loadTaskData();
        
        // 再次查找
        const refreshedTask = this.allTaskData.find(t => t.taskId === taskId || t.id === taskId);
        if (refreshedTask) {
          console.log('✅ [任务详情] 重新加载获取:', refreshedTask);
          this.currentTaskDetails = refreshedTask;
          return refreshedTask;
        }
        
        console.warn('⚠️ [任务详情] 未找到指定任务:', { personnelId, taskId });
        return null;
        
      } catch (error) {
        console.error('❌ [任务详情加载] 异常:', error);
        this.showStatusMessage('加载任务详情失败', 'error');
        return null;
      }
    },

    /**
     * 刷新任务数据
     */
    refreshTaskData() {
      // 如果有选中的任务，重新加载该任务数据
      if (this.currentTaskId && this.selectedPersonnel) {
        this.loadTaskDetailsByPersonnelAndTask(this.selectedPersonnel.personnelId, this.currentTaskId)
      }

      // 刷新甘特图
      if (this.$refs.ganttChart) {
        this.$refs.ganttChart.refreshGantt()
      }

      // 强制更新UI
      this.$forceUpdate()
    },

    /**
     * 格式化日期时间
     */
    formatDateTime(date) {
      if (!date) return ''
      const d = new Date(date)
      return d.getFullYear() + '/' +
             String(d.getMonth() + 1).padStart(2, '0') + '/' +
             String(d.getDate()).padStart(2, '0') + ' ' +
             String(d.getHours()).padStart(2, '0') + ':' +
             String(d.getMinutes()).padStart(2, '0') + ':' +
             String(d.getSeconds()).padStart(2, '0')
    },

    // 数据持久化方法
    // 保存数据到本地存储
    saveDataToStorage() {
      const dataToSave = {
        allTaskData: this.allTaskData,
        filterForm: this.filterForm,
        currentTaskId: this.currentTaskId,
        selectedPersonnel: this.selectedPersonnel,
        timestamp: Date.now()
      }
      try {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(dataToSave))
      } catch (error) {
        // console.warn('保存数据到本地存储失败:', error)
      }
    },

    // 从本地存储恢复数据
    restoreDataFromStorage() {
      // 🔧 修复：禁用自动恢复任务数据，只恢复UI设置
      try {
        const savedData = localStorage.getItem(this.STORAGE_KEY)
        if (savedData) {
          const parsed = JSON.parse(savedData)
          // 检查数据是否过期（1小时内有效）
          if (Date.now() - parsed.timestamp < 3600000) {
            // 只恢复筛选条件等UI设置，不恢复任务数据和选中状态
            this.filterForm = { ...this.filterForm, ...parsed.filterForm }
            // 🔧 关键修复：不自动恢复currentTaskId，让用户重新选择
            // this.currentTaskId = parsed.currentTaskId
            // this.allTaskData = parsed.allTaskData || []
            // this.selectedPersonnel = parsed.selectedPersonnel
            // console.log('已恢复UI设置，等待用户重新选择任务')
            return true
          }
        }
      } catch (error) {
        // console.warn('从本地存储恢复设置失败:', error)
      }
      return false
    },

    // 清理过期数据
    clearExpiredStorage() {
      localStorage.removeItem(this.STORAGE_KEY)
    },

    // 加载初始数据
    async loadInitialData() {
      await this.loadTaskData()
      await this.loadPersonnelList()
    },

    // 搜索和过滤方法
    handleSearch() {
      let filteredData = [...this.allTaskData]

      // 根据过滤条件筛选
      if (this.filterForm.workorderCode) {
        filteredData = filteredData.filter(item =>
          item.workorderCode && item.workorderCode.toLowerCase().includes(this.filterForm.workorderCode.toLowerCase())
        )
      }
      if (this.filterForm.productCode) {
        filteredData = filteredData.filter(item =>
          item.productCode && item.productCode.toLowerCase().includes(this.filterForm.productCode.toLowerCase())
        )
      }
      if (this.filterForm.processCode) {
        filteredData = filteredData.filter(item =>
          item.processCode && item.processCode.toLowerCase().includes(this.filterForm.processCode.toLowerCase())
        )
      }
      if (this.filterForm.taskCode) {
        filteredData = filteredData.filter(item =>
          item.taskCode && item.taskCode.toLowerCase().includes(this.filterForm.taskCode.toLowerCase())
        )
      }
      if (this.filterForm.taskName) {
        filteredData = filteredData.filter(item =>
          item.taskName && item.taskName.toLowerCase().includes(this.filterForm.taskName.toLowerCase())
        )
      }

      // 对过滤后的数据进行排序
      this.sortTaskData(filteredData)
      this.displayTaskList = filteredData
      this.showStatusMessage(`搜索完成，找到 ${filteredData.length} 条记录`, 'success')
    },

    handleReset() {
      // 重置过滤表单
      this.filterForm = {
        workorderCode: '',
        productCode: '',
        processCode: '',
        workorderCode2: '',
        taskCode: '',
        taskName: ''
      }

      // 重置显示数据
      this.displayTaskList = [...this.allTaskData]
      this.selectedPersonnel = null
      this.selectedPersonnelId = null

      this.showStatusMessage('过滤条件已重置', 'info')
    },

    formatSimpleTime(dateTime) {
      if (!dateTime) return ''
      const date = new Date(dateTime)
      const hours = String(date.getHours()).padStart(2, '0')
      const minutes = String(date.getMinutes()).padStart(2, '0')
      return `${hours}:${minutes}`
    },

    formatDate(dateTime) {
      if (!dateTime) return ''
      const date = new Date(dateTime)
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      return `${year}-${month}-${day}`
    },

    /**
     * 对任务数据进行排序
     * 按工单编号、生产日期排序
     * @param {Array} data - 要排序的数据数组
     */
    sortTaskData(data) {
      data.sort((a, b) => {
        // 首先按工单编号排序
        const workorderCodeA = (a.workorderCode || '').toString()
        const workorderCodeB = (b.workorderCode || '').toString()

        if (workorderCodeA !== workorderCodeB) {
          return workorderCodeA.localeCompare(workorderCodeB)
        }

        // 工单编号相同时，按生产日期排序（由近到远）
        const dateA = new Date(a.productionDate || '1900-01-01')
        const dateB = new Date(b.productionDate || '1900-01-01')

        return dateB - dateA // 降序排列：较新的日期在前
      })
    },

    formatDateTime(dateTime) {
      if (!dateTime) return ''
      const date = new Date(dateTime)
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      const hours = String(date.getHours()).padStart(2, '0')
      const minutes = String(date.getMinutes()).padStart(2, '0')
      const seconds = String(date.getSeconds()).padStart(2, '0')
      return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
    },

    /**
     * 表格行样式
     * @param {Object} row - 行数据
     * @returns {String} 样式类名
     */
    tableRowClassName({ row }) {
      // 获取状态 - 检查所有可能的字段
      const status = row.dispatchStatus || row.ticketStatus || row.ticket_status

      // console.log('检查行状态:', {
      //   status: status,
      //   row: row
      // })

      // 只有已回收状态才改变整行颜色
      if (status === 'RECALLED' || status === '已回收' || status === 'recalled') {
        // console.log('应用recalled-row类')
        return 'recalled-row'
      }
      return ''
    },

    /**
     * 获取状态对应的颜色
     * @param {String} status - 状态码
     * @returns {String} 颜色值
     */
    getStatusColor(status) {
      const statusColors = {
        'PENDING': '#FFA500', // 橙色 - 待派工
        'DISPATCHED': '#4169E1', // 蓝色 - 已派工
        'CONFIRMED': '#4169E1', // 蓝色 - 已派工(与DISPATCHED同色)
        'ISSUED': '#E6A23C', // 橙黄色 - 已发放
        'IN_PROGRESS': '#1E90FF', // 亮蓝色 - 执行中
        'COMPLETED': '#32CD32', // 绿色 - 已完成
        'RECALLED': '#F56C6C', // 浅红色 - 已回收
        'CANCELLED': '#DC143C', // 深红色 - 已取消
        'NOT_ISSUED': '#FFA500', // 橙色 - 未发放
        'TICKET_GENERATED': '#9C27B0' // 紫色 - 已生成工票
      }
      return statusColors[status] || '#909399' // 默认灰色
    },

    /**
     * 获取状态文本
     * @param {String} status - 状态码
     * @returns {String} 状态文本
     */
    getStatusText(status) {
      const statusTexts = {
        'PENDING': '待派工',
        'DISPATCHED': '已派工',
        'CONFIRMED': '已派工', // CONFIRMED状态视为已派工
        'ISSUED': '已发放',
        'IN_PROGRESS': '执行中',
        'COMPLETED': '已完成',
        'RECALLED': '已回收',
        'CANCELLED': '已取消',
        'NOT_ISSUED': '未发放',
        'TICKET_GENERATED': '已生成工票'
      }
      return statusTexts[status] || '未知'
    },

    /**
     * 处理甘特图项目点击事件
     * @param {Object} data - 点击事件数据
     */
    handleGanttItemClick(data) {
      // console.log('甘特图点击事件:', data)

      if (data.type === 'reset') {
        // 点击空白区域，显示所有任务
        this.displayTaskList = [...this.allTaskData]
        this.selectedPersonnel = null
        this.selectedPersonnelId = null
        this.showStatusMessage(`显示所有任务（共${this.allTaskData.length}条）`, 'info')
      } else if (data.type === 'team' || data.nodeType === 'team') {
        // 点击班组，显示班组下所有人员的任务
        const teamTasks = data.tasks || []
        this.displayTaskList = teamTasks
        this.selectedPersonnel = {
          personnelName: `${data.teamName}班组`
        }
        this.showStatusMessage(`显示${data.teamName}班组的任务（共${teamTasks.length}条）`, 'success')
      } else if (data.type === 'workorder' || data.nodeType === 'workorder') {
        // 点击工单，显示该工单下的所有任务
        const workorderTasks = data.tasks || []
        this.displayTaskList = workorderTasks
        this.selectedPersonnel = {
          personnelName: `工单 ${data.workorderCode}`
        }
        this.showStatusMessage(`显示工单 [${data.workorderCode}] 的任务（共${workorderTasks.length}条）`, 'success')
      } else if (data.type === 'personnel' || data.nodeType === 'personnel') {
        // 点击人员，显示该人员的任务
        const personnelTasks = data.tasks || []
        this.displayTaskList = personnelTasks
        this.selectedPersonnel = {
          personnelName: data.personnelName
        }
        this.selectedPersonnelId = data.personnelId
        this.showStatusMessage(`显示${data.personnelName}的任务（共${personnelTasks.length}条）`, 'success')
      } else if (data.type === 'task') {
        // 点击单个任务（详细视图模式）
        if (data.taskDetails) {
          // 显示单个任务
          this.displayTaskList = [data.taskDetails]
          this.selectedPersonnel = {
            personnelName: `${data.personnelName} - ${data.processName || '未知工序'}`
          }
          this.selectedPersonnelId = data.personnelId
          this.showStatusMessage(`显示任务：${data.processName || '未知工序'}`, 'success')
        } else if (data.dispatchCode) {
          // 根据派工单号查找任务
          const task = this.allTaskData.find(t =>
            (t.dispatchCode === data.dispatchCode || t.ticketCode === data.dispatchCode)
          )
          if (task) {
            this.displayTaskList = [task]
            this.selectedPersonnel = {
              personnelName: `${data.personnelName} - ${data.processName || '未知工序'}`
            }
            this.selectedPersonnelId = data.personnelId
            this.showStatusMessage(`显示任务：${data.processName || '未知工序'}`, 'success')
          } else {
            this.showStatusMessage('未找到对应的任务数据', 'warning')
          }
        } else {
          this.showStatusMessage('任务数据不完整', 'warning')
        }
      }
    },

    // ============= 回收功能相关方法 =============

    /**
     * 获取发放/回收按钮文本
     */
    getIssueOrRecallText(row) {
      // 根据状态返回不同的操作文本
      if (this.canRecall(row)) {
        return '发放 回收'
      } else if (row.dispatchStatus === 'RECALLED') {
        return '重新派工'
      } else if (row.dispatchStatus === 'COMPLETED') {
        return '已完成'
      } else {
        return '发放'
      }
    },

    /**
     * 处理发放或回收操作
     */
    handleIssueOrRecall(row) {
      // 判断是发放还是回收
      if (this.canRecall(row)) {
        // 显示操作选择
        this.$confirm('请选择操作', '操作选择', {
          distinguishCancelAndClose: true,
          confirmButtonText: '发放',
          cancelButtonText: '回收',
          type: 'info'
        }).then(() => {
          // 选择发放
          this.handleIssue(row)
        }).catch(action => {
          if (action === 'cancel') {
            // 选择回收
            this.handleRecall(row)
          }
        })
      } else if (row.dispatchStatus === 'RECALLED') {
        // 重新派工
        this.showStatusMessage('重新派工功能待实现', 'info')
      }
    },

    /**
     * 判断工票是否可回收
     */
    canRecall(ticket) {
      const nonRecallableStatus = ['COMPLETED', 'RECALLED', 'CANCELLED']
      return !nonRecallableStatus.includes(ticket.dispatchStatus || ticket.ticketStatus)
    },

    /**
     * 处理回收操作
     */
    handleRecall(row) {
      this.currentTicket = { ...row }
      this.recallForm.recallReason = ''
      this.recallDialogVisible = true
    },

    /**
     * 确认回收
     */
    async confirmRecall() {
      this.$refs.recallForm.validate(async(valid) => {
        if (!valid) return

        // 二次确认（如果有完成数量）
        if (this.currentTicket.completedQuantity > 0) {
          try {
            await this.$confirm(
              `该工票已有完成数量 ${this.currentTicket.completedQuantity}，确定要回收吗？`,
              '重要提示',
              {
                confirmButtonText: '确定回收',
                cancelButtonText: '取消',
                type: 'warning'
              }
            )
          } catch {
            return
          }
        }

        this.recallLoading = true
        try {
          // 调用回收API，传递ticketId和dispatchId
          const ticketId = this.currentTicket.ticketId || this.currentTicket.ticket_id
          const dispatchId = this.currentTicket.dispatchId || this.currentTicket.dispatch_id

          if (!ticketId) {
            this.showStatusMessage('工票ID不存在，无法回收', 'error')
            this.recallLoading = false
            return
          }

          const response = await recallWorkTicket({
            ticketId: ticketId,
            dispatchId: dispatchId,
            recallReason: this.recallForm.recallReason
          })

          if (response.code === 200) {
            this.showStatusMessage('工票回收成功', 'success')
            this.recallDialogVisible = false

            // 更新本地数据状态
            const index = this.displayTaskList.findIndex(item =>
              item.dispatchId === this.currentTicket.dispatchId
            )
            if (index !== -1) {
              this.$set(this.displayTaskList[index], 'dispatchStatus', 'RECALLED')
            }

            // 更新全部数据
            const allIndex = this.allTaskData.findIndex(item =>
              item.dispatchId === this.currentTicket.dispatchId
            )
            if (allIndex !== -1) {
              this.$set(this.allTaskData[allIndex], 'dispatchStatus', 'RECALLED')
            }

            // 刷新甘特图
            if (this.$refs.ganttChart) {
              this.$refs.ganttChart.refreshGantt()
            }
          } else {
            this.showStatusMessage(response.msg || '回收失败', 'error')
          }
        } catch (error) {
          this.showStatusMessage('回收操作失败', 'error')
          // console.error('回收失败:', error)
        } finally {
          this.recallLoading = false
        }
      })
    },

    // =================== 按钮显示逻辑 ===================

    // 判断是否为已回收状态
    isRecalledStatus(row) {
      const status = row.dispatchStatus || row.ticketStatus
      const isRecalled = status === 'RECALLED' || status === '已回收'
      console.log('🔍 [状态判断] isRecalledStatus检查', {
        ticketId: row.ticketId,
        dispatchStatus: row.dispatchStatus,
        ticketStatus: row.ticketStatus,
        finalStatus: status,
        isRecalled: isRecalled
      })
      return isRecalled
    },

    // =================== 工票修改功能 ===================

    // 判断是否可以修改工票（现在只在已回收状态下才显示）
    canEditTicket(row) {
      return this.isRecalledStatus(row)
    },

    // 判断是否可以删除工票（现在只在已回收状态下才显示）
    canDeleteTicket(row) {
      return this.isRecalledStatus(row)
    },

    // 处理修改工票
    handleEditTicket(row) {
      if (!this.canEditTicket(row)) {
        this.showStatusMessage('只有已回收状态的工票才能修改', 'warning')
        return
      }

      // console.log('handleEditTicket - 原始行数据完整结构:', row)
      // console.log('handleEditTicket - 行数据所有键:', Object.keys(row))
      // console.log('handleEditTicket - 关键字段值:', {
      //   ticketId: row.ticketId,
      //   dispatchId: row.dispatchId,
      //   teamId: row.teamId,
      //   teamName: row.teamName,
      //   personnelId: row.personnelId,
      //   personnelName: row.personnelName,
      //   workCenterId: row.workCenterId,
      //   processId: row.processId,
      //   processName: row.processName,
      //   machineryId: row.machineryId,
      //   machineName: row.machineName
      // })

      // 准备工票数据 - 修正字段映射问题
      const ticketData = {
        ticketId: row.ticketId || row.dispatchId,
        ticketCode: row.ticketCode || row.dispatchCode,
        ticketStatus: row.ticketStatus || row.dispatchStatus,
        taskId: row.taskId,
        taskCode: row.taskCode,
        workOrderCode: row.workorderCode,
        // 修正：如果ID字段为null，尝试通过名称字段推导或设置为null让组件自行处理
        workCenterId: row.workCenterId || null, // 工作中心ID，如果为null会在dialog中处理
        workCenterName: row.workCenterName, // 保留工作中心名称用于匹配和显示
        teamId: row.teamId || null, // 班组ID，如果为null会在dialog中处理
        teamName: row.teamName, // 保留班组名称用于匹配
        personnelId: row.personnelId,
        personnelName: row.personnelName, // 保留人员名称用于匹配
        phoneNumber: row.personnelPhone || row.phoneNumber,
        itemCode: row.itemCode || row.productCode,
        itemName: row.itemName || row.productName,
        processId: row.processId || null, // 工序ID，如果为null会在dialog中处理
        processName: row.processName, // 保留工序名称用于匹配
        machineryId: row.machineryId || null, // 设备ID，如果为null会在dialog中处理
        machineName: row.machineName, // 保留设备名称用于匹配
        planStartTime: row.planStartTime,
        planEndTime: row.planEndTime,
        planQuantity: row.planQuantity,
        dispatcherName: row.dispatcherName || row.issuerName,
        dispatcherPhone: row.dispatcherPhone,
        dispatchTime: row.dispatchTime || row.issueTime
      }

      // console.log('准备传递给子组件的ticketData:', ticketData)

      // 使用Vue.set确保响应性
      this.$set(this, 'currentEditTicket', ticketData)
      this.editDialogVisible = true
    },

    // 处理删除工票
    handleDeleteTicket(row) {
      if (!this.canDeleteTicket(row)) {
        this.showStatusMessage('只有已回收状态的工票才能删除', 'warning')
        return
      }

      this.$prompt('请输入删除原因：', '确认删除', {
        confirmButtonText: '确定删除',
        cancelButtonText: '取消',
        inputType: 'textarea',
        inputPlaceholder: '请输入删除原因（必填）',
        inputValidator: (value) => {
          if (!value || value.trim().length === 0) {
            return '删除原因不能为空'
          }
          if (value.trim().length > 200) {
            return '删除原因不能超过200个字符'
          }
          return true
        },
        inputErrorMessage: '请输入有效的删除原因'
      }).then(async({ value }) => {
        try {
          const ticketId = row.ticketId || row.id
          if (!ticketId) {
            throw new Error('无法获取工票ID')
          }

          await deleteWorkTicket(ticketId, value.trim())
          this.showStatusMessage(`工票 ${row.ticketCode || row.dispatchCode} 删除成功`, 'success')

          // 刷新数据
          await this.loadTaskData()
          if (this.$refs.ganttChart) {
            this.$refs.ganttChart.refreshGantt()
          }
        } catch (error) {
          this.showStatusMessage('删除失败: ' + (error.message || '未知错误'), 'error')
          // console.error('删除工票失败:', error)
        }
      }).catch(() => {
        // 用户取消删除
      })
    },

    // 处理修改成功
    handleEditSuccess() {
      this.showStatusMessage('工票修改成功', 'success')
      this.editDialogVisible = false
      // 刷新数据
      this.loadTaskData()
      this.$refs.ganttChart.refreshGantt()
    },

    /**
     * 设置选中任务（外部调用方法）
     * @param {String} taskCode - 任务编码
     * @param {Object} taskData - 任务完整数据
     */
    async setSelectedTask(taskCode, taskData) {
      // console.log('🔧 [iframe] setSelectedTask - 开始设置选中任务')
      // console.log('🔧 [iframe] 接收参数 - taskCode:', taskCode)
      // console.log('🔧 [iframe] 接收参数 - taskData:', JSON.stringify(taskData, null, 2))
      // console.log('🔧 [iframe] 接收参数 - workorder_code:', taskData?.workorder_code || taskData?.workorderCode)

      // 更新当前任务ID和工单编号
      this.currentTaskId = taskCode
      this.currentWorkorderCode = taskData?.workorder_code || taskData?.workorderCode
      // console.log('🔧 [iframe] 已更新currentTaskId为:', this.currentTaskId)
      // console.log('🔧 [iframe] 已更新currentWorkorderCode为:', this.currentWorkorderCode)

      // 重新加载任务数据
      this.loading = true
      // console.log('🔄 [iframe] 开始重新加载任务数据 - loading设为true')

      try {
        // console.log('🔄 [iframe] 调用loadTaskData方法')
        await this.loadTaskData()

        // console.log('🔄 [iframe] loadTaskData完成，检查数据状态')
        // console.log('🔄 [iframe] allTaskData长度:', this.allTaskData.length)
        // console.log('🔄 [iframe] displayTaskList长度:', this.displayTaskList.length)

        // 刷新甘特图，传递新的任务ID
        if (this.$refs.ganttChart) {
          // console.log('📊 [iframe] 刷新甘特图 - ganttChart引用存在')
          this.$refs.ganttChart.setCurrentTask(taskCode)
          // 甘特图会通过 task-data prop 自动接收到新数据，无需额外调用API
          this.$refs.ganttChart.refreshGantt()
          // console.log('📊 [iframe] 甘特图刷新完成')
        } else {
          // console.warn('⚠️ [iframe] ganttChart引用不存在，无法刷新甘特图')
        }

        this.showStatusMessage(`已切换到任务: ${taskData.taskName || taskCode}`, 'success')
        // console.log('✅ [iframe] 任务切换成功，当前任务数据条数:', this.displayTaskList.length)
      } catch (error) {
        // console.error('❌ [iframe] 切换任务失败:', error)
        this.showStatusMessage('加载任务数据失败', 'error')
      } finally {
        this.loading = false
        // console.log('🔧 [iframe] setSelectedTask完成 - loading设为false')
      }
    },

    /**
     * 刷新数据（外部调用方法）
     */
    async refreshData() {
      // console.log('PersonnelTaskCompleteView - 刷新数据')
      // console.log('当前任务上下文 - taskId:', this.currentTaskId, 'workorderCode:', this.currentWorkorderCode)

      // 如果有当前任务，保持任务上下文刷新
      if (this.currentTaskId) {
        // console.log('🔄 [iframe] 保持任务上下文刷新数据')
        await this.loadTaskData()

        // 刷新甘特图
        if (this.$refs.ganttChart) {
          this.$refs.ganttChart.refreshGantt()
        }
      } else {
        // 没有任务上下文，执行完整初始化
        // console.log('🔄 [iframe] 无任务上下文，执行完整初始化')
        await this.initData()
      }
    },

    /**
     * 更新任务数据（外部调用方法）
     */
    updateTaskData(data) {
      // console.log('PersonnelTaskCompleteView - 更新任务数据:', data)
      if (data && Array.isArray(data)) {
        this.allTaskData = data
        this.displayTaskList = [...data]
      }
    },

    /**
     * 更新人员数据（外部调用方法）
     */
    updatePersonnelData(data) {
      // console.log('PersonnelTaskCompleteView - 更新人员数据:', data)
      if (data && Array.isArray(data)) {
        this.personnelList = data
      }
    },

    /**
     * 更新所有数据源中对应任务的状态
     * @param {String|Number} taskId - 任务ID (dispatchId 或 ticketId)
     * @param {String} newStatus - 新状态
     */
    updateTaskStatusInAllSources(taskId, newStatus, additionalFields = {}) {
      console.log('🔄 [状态同步] 开始更新所有数据源中的任务状态', {
        taskId,
        newStatus,
        additionalFields,
        数据源: ['allTaskData', 'displayTaskList']
      })

      // 更新 allTaskData 中的任务状态
      const allTaskIndex = this.allTaskData.findIndex(task =>
        task.dispatchId === taskId || task.ticketId === taskId
      )
      if (allTaskIndex !== -1) {
        console.log('🔄 [状态同步] 在allTaskData中找到任务，索引:', allTaskIndex)

        if (newStatus) {
          this.$set(this.allTaskData[allTaskIndex], 'dispatchStatus', newStatus)
          this.$set(this.allTaskData[allTaskIndex], 'ticketStatus', newStatus)
        }

        // 更新额外字段
        Object.keys(additionalFields).forEach(field => {
          if (additionalFields[field] !== undefined) {
            this.$set(this.allTaskData[allTaskIndex], field, additionalFields[field])
          }
        })

        console.log('✅ [状态同步] allTaskData状态已更新', {
          dispatchStatus: this.allTaskData[allTaskIndex].dispatchStatus,
          ticketStatus: this.allTaskData[allTaskIndex].ticketStatus,
          updatedFields: additionalFields
        })
      }

      // 更新 displayTaskList 中的任务状态
      const displayIndex = this.displayTaskList.findIndex(task =>
        task.dispatchId === taskId || task.ticketId === taskId
      )
      if (displayIndex !== -1) {
        console.log('🔄 [状态同步] 在displayTaskList中找到任务，索引:', displayIndex)

        if (newStatus) {
          this.$set(this.displayTaskList[displayIndex], 'dispatchStatus', newStatus)
          this.$set(this.displayTaskList[displayIndex], 'ticketStatus', newStatus)
        }

        // 更新额外字段
        Object.keys(additionalFields).forEach(field => {
          if (additionalFields[field] !== undefined) {
            this.$set(this.displayTaskList[displayIndex], field, additionalFields[field])
          }
        })

        console.log('✅ [状态同步] displayTaskList状态已更新', {
          dispatchStatus: this.displayTaskList[displayIndex].dispatchStatus,
          ticketStatus: this.displayTaskList[displayIndex].ticketStatus,
          updatedFields: additionalFields
        })
      }

      console.log('🎯 [状态同步] 所有数据源状态同步完成')
    },

    /**
     * 从数据源获取最新的任务数据
     * @param {String|Number} taskId - 任务ID (dispatchId 或 ticketId)
     * @returns {Object|null} 最新的任务数据
     */
    getFreshTaskData(taskId) {
      console.log('🔍 [获取最新数据] 开始查找任务', {
        taskId,
        allTaskDataLength: this.allTaskData.length,
        displayTaskListLength: this.displayTaskList.length
      })

      // 优先从 allTaskData 获取
      let freshTask = this.allTaskData.find(task =>
        task.dispatchId === taskId || task.ticketId === taskId
      )

      if (freshTask) {
        console.log('✅ [获取最新数据] 从allTaskData中找到', {
          ticketStatus: freshTask.ticketStatus,
          dispatchStatus: freshTask.dispatchStatus
        })
        return freshTask
      }

      // 备选从 displayTaskList 获取
      freshTask = this.displayTaskList.find(task =>
        task.dispatchId === taskId || task.ticketId === taskId
      )

      if (freshTask) {
        console.log('✅ [获取最新数据] 从displayTaskList中找到', {
          ticketStatus: freshTask.ticketStatus,
          dispatchStatus: freshTask.dispatchStatus
        })
        return freshTask
      }

      console.warn('⚠️ [获取最新数据] 未找到匹配的任务数据')
      return null
    },

    // ===================== 批量操作方法 =====================

    /**
     * 处理表格选择变化
     */
    handleSelectionChange(selection) {
      this.selectedTickets = selection
    },

    /**
     * 清空选择
     */
    clearSelection() {
      this.selectedTickets = []
      if (this.$refs.taskTable) {
        this.$refs.taskTable.clearSelection()
      }
    },

    /**
     * 批量派工
     */
    async handleBatchDispatch() {
      console.log('🎫📦 [批量派工] 批量派工操作开始', {
        选中工票数量: this.selectedTickets.length,
        可派工工票数量: this.canBatchDispatchCount,
        选中工票: this.selectedTickets.map(t => ({
          ticketId: t.ticketId,
          taskCode: t.taskCode,
          status: t.dispatchStatus || t.ticketStatus
        }))
      })

      const dispatchableTickets = this.selectedTickets.filter(ticket => {
        const status = ticket.dispatchStatus || ticket.ticketStatus
        return ['PENDING', 'NOT_ISSUED', 'TICKET_GENERATED', 'DISPATCHED', 'CONFIRMED'].includes(status)
      })

      if (dispatchableTickets.length === 0) {
        this.$message.warning('所选工票中没有可派工的记录')
        return
      }

      try {
        await this.$confirm(`确定要批量派工确认选中的 ${dispatchableTickets.length} 张工票吗？`, '批量派工确认', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })

        // 构建批量派工确认数据 - 允许没有dispatchId的情况
        const batchDispatchData = {
          dispatchList: dispatchableTickets.map((ticket) => {
            return {
              dispatchId: ticket.dispatchId || null, // 派工单ID（可能为空）
              ticketId: ticket.ticketId || null, // 工票ID（可选）
              confirmQuantity: parseFloat(ticket.planQuantity || 1), // 确认数量
              planStartTime: this.formatDateToYMDHMS(ticket.planStartTime), // 计划开始时间
              planEndTime: this.formatDateToYMDHMS(ticket.planEndTime), // 计划结束时间
              dispatchRemark: `批量派工确认 - 工票${ticket.ticketCode || ticket.dispatchCode || ticket.ticketId}`
            }
          }),
          batchRemark: '人员任务一体化管理页面批量派工确认操作'
        }

        console.log('=== [前端批量派工确认] 准备发送请求 ===')
        console.log('[前端批量派工确认] 选中的工票数量:', dispatchableTickets.length)
        console.log('[前端批量派工确认] 选中的工票详情:', dispatchableTickets.map(t => ({
          ticketId: t.ticketId,
          dispatchId: t.dispatchId,
          ticketCode: t.ticketCode,
          dispatchStatus: t.dispatchStatus,
          ticketStatus: t.ticketStatus,
          planQuantity: t.planQuantity,
          planStartTime: t.planStartTime,
          planEndTime: t.planEndTime
        })))
        console.log('[前端批量派工确认] 构建的请求数据:', JSON.stringify(batchDispatchData, null, 2))

        // 调用批量派工确认API
        console.log('[前端批量派工确认] 开始调用后端API: /mes/dispatch/work-ticket/batch-confirm-dispatch')
        const response = await batchConfirmDispatch(batchDispatchData)
        console.log('[前端批量派工] 收到后端响应:', JSON.stringify(response, null, 2))
        
        if (response.code === 200) {
          const result = response.data || response
          const successCount = result.successCount || dispatchableTickets.length
          const failCount = result.failCount || 0
          
          console.log('[前端批量派工确认] 处理后端响应结果:', {
            successCount,
            failCount,
            total: result.total,
            successList: result.successList,
            failList: result.failList
          })
          
          if (failCount === 0) {
            this.$message.success(`批量派工确认成功！已确认 ${successCount} 张工票`)
            this.showStatusMessage(`批量派工确认成功：${successCount} 张工票`, 'success')
          } else if (successCount === 0) {
            // 全部失败 - 分析失败原因
            let errorMsg = `批量派工确认失败：${failCount}个派工单全部失败`
            if (result.failList && result.failList.length > 0) {
              const firstError = result.failList[0]
              if (firstError && firstError.message) {
                errorMsg += ` (${firstError.message})`
              }
            }
            this.$message.error(errorMsg)
            this.showStatusMessage(errorMsg, 'error')
          } else {
            // 部分成功
            this.$message.warning(`批量派工确认部分成功：成功 ${successCount} 张，失败 ${failCount} 张`)
            this.showStatusMessage(`批量派工确认部分成功：成功 ${successCount} 张，失败 ${failCount} 张`, 'warning')
          }
          
          // 高效更新：根据成功的派工单ID直接更新表格数据状态
          this.updateTicketStatusesAfterBatchDispatch(result.successList, result.failList)
        } else {
          throw new Error(response.msg || '批量派工确认失败')
        }

        console.log('✅ [批量派工] 批量派工完成', {
          处理人员数量: dispatchableTickets.length,
          派工人员: dispatchableTickets.map(t => ({
            personnelId: t.personnelId,
            personnelName: t.personnelName,
            taskCode: t.taskCode
          }))
        })

        // 清空选择
        this.clearSelection()
      } catch (error) {
        if (error !== 'cancel') {
          console.error('💥 [批量派工] 批量派工操作异常', error)
          this.showStatusMessage('批量派工操作失败', 'error')
        } else {
          console.log('🚫 [批量派工] 用户取消批量派工')
        }
      }
    },

    /**
     * 批量派工确认后高效更新表格数据状态
     * @param {Array} successList - 成功的派工单列表
     * @param {Array} failList - 失败的派工单列表
     */
    updateTicketStatusesAfterBatchDispatch(successList, failList) {
      console.log('🔄 [状态更新] 开始高效更新表格数据状态', {
        成功列表: successList,
        失败列表: failList
      })

      // 更新成功的工票状态为 CONFIRMED
      if (successList && successList.length > 0) {
        successList.forEach(successItem => {
          const dispatchId = successItem.dispatchId
          const ticketId = successItem.ticketId
          
          // 在 allTaskData 中查找并更新对应的工票
          this.allTaskData.forEach(task => {
            if ((dispatchId && task.dispatchId === dispatchId) || 
                (ticketId && task.ticketId === ticketId)) {
              // 更新状态为已确认
              task.dispatchStatus = 'CONFIRMED'
              console.log('✅ [状态更新] 工票状态已更新', {
                ticketId: task.ticketId,
                dispatchId: task.dispatchId,
                旧状态: task.dispatchStatus,
                新状态: 'CONFIRMED'
              })
            }
          })
          
          // 同时更新 displayTaskList
          this.displayTaskList.forEach(task => {
            if ((dispatchId && task.dispatchId === dispatchId) || 
                (ticketId && task.ticketId === ticketId)) {
              task.dispatchStatus = 'CONFIRMED'
            }
          })
        })
      }

      // 记录失败的工票（状态保持不变，但可以在控制台看到失败信息）
      if (failList && failList.length > 0) {
        failList.forEach(failItem => {
          console.log('❌ [状态更新] 派工确认失败', {
            dispatchId: failItem.dispatchId,
            ticketId: failItem.ticketId,
            错误信息: failItem.message
          })
        })
      }

      // 强制更新表格显示
      this.$forceUpdate()
      
      console.log('✅ [状态更新] 表格数据状态更新完成')
    },

    /**
     * 批量派工确认
     */
    async handleBatchConfirm() {
      console.log('🎫✅ [批量派工确认] 批量派工确认操作开始', {
        选中工票数量: this.selectedTickets.length,
        可确认工票数量: this.canBatchConfirmCount,
        选中工票: this.selectedTickets.map(t => ({
          ticketId: t.ticketId,
          taskCode: t.taskCode,
          status: t.dispatchStatus || t.ticketStatus
        }))
      })

      const confirmableTickets = this.selectedTickets.filter(ticket => {
        const status = ticket.dispatchStatus || ticket.ticketStatus
        return ['DISPATCHED'].includes(status)
      })

      if (confirmableTickets.length === 0) {
        this.$message.warning('所选工票中没有可确认的已派工记录')
        return
      }

      try {
        // 构建批量确认数据
        const batchConfirmData = {
          dispatchList: confirmableTickets.map(ticket => ({
            dispatchId: ticket.dispatchId || ticket.ticketId,
            ticketId: ticket.ticketId,
            confirmQuantity: ticket.planQuantity || 1,
            planStartTime: new Date().toISOString().slice(0, 19).replace('T', ' '),
            planEndTime: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString().slice(0, 19).replace('T', ' '),
            dispatchRemark: '批量派工确认'
          })),
          batchRemark: '批量派工确认操作'
        }

        console.log('📝 [批量派工确认] 准备发送确认数据', batchConfirmData)

        // 调用批量派工确认API
        const response = await batchConfirmDispatch(batchConfirmData)
        
        if (response.code === 200) {
          const result = response.data || response
          const successCount = result.successCount || confirmableTickets.length
          const failCount = result.failCount || 0
          
          if (failCount === 0) {
            this.$message.success(`批量派工确认成功！已确认 ${successCount} 张工票`)
            this.showStatusMessage(`批量派工确认成功：${successCount} 张工票`, 'success')
          } else {
            this.$message.warning(`批量派工确认部分成功：成功 ${successCount} 张，失败 ${failCount} 张`)
            this.showStatusMessage(`批量派工确认部分成功：成功 ${successCount} 张，失败 ${failCount} 张`, 'warning')
          }
        } else {
          throw new Error(response.msg || '批量派工确认失败')
        }

        // 刷新数据
        await this.loadTaskData()
        
        // 清空选择
        this.clearSelection()
        
      } catch (error) {
        if (error !== 'cancel') {
          console.error('💥 [批量派工确认] 批量派工确认操作异常', error)
          this.$message.error(`批量派工确认失败：${error.message || '未知错误'}`)
          this.showStatusMessage('批量派工确认操作失败', 'error')
        } else {
          console.log('🚫 [批量派工确认] 用户取消批量派工确认')
        }
      }
    },

    /**
     * 批量发放工票
     */
    handleBatchIssue() {
      console.log('🎫📦 [批量发放] 批量发放操作开始', {
        选中工票数量: this.selectedTickets.length,
        可发放工票数量: this.canIssueCount,
        选中工票: this.selectedTickets.map(t => ({
          ticketId: t.ticketId,
          dispatchStatus: t.dispatchStatus,
          ticketStatus: t.ticketStatus
        }))
      })

      if (this.selectedTickets.length === 0) {
        this.showStatusMessage('请先选择要发放的工票', 'warning')
        return
      }

      if (this.canIssueCount === 0) {
        this.showStatusMessage('选中的工票中没有可发放的工票（只有已回收状态的工票才能发放）', 'warning')
        return
      }

      // 显示批量发放对话框
      console.log('✅ [批量发放] 打开批量发放对话框')
      this.batchIssueDialogVisible = true
    },

    /**
     * 批量回收工票
     */
    async handleBatchRecall() {
      console.log('🔄📦 [批量回收] 批量回收操作开始', {
        选中工票数量: this.selectedTickets.length,
        选中工票: this.selectedTickets.map(t => ({
          ticketId: t.ticketId,
          dispatchId: t.dispatchId,
          ticketCode: t.ticketCode,
          dispatchStatus: t.dispatchStatus,
          ticketStatus: t.ticketStatus
        }))
      })

      if (this.selectedTickets.length === 0) {
        console.log('❌ [批量回收] 没有选中任何工票')
        this.showStatusMessage('请先选择要回收的工票', 'warning')
        return
      }

      // 过滤出可回收的工票（排除已完成、已回收、已取消状态）
      const canRecallTickets = this.selectedTickets.filter(ticket => {
        const status = ticket.dispatchStatus || ticket.ticketStatus
        // 可回收的状态：PENDING(待派工)、DISPATCHED(已派工)、ISSUED(已发放)、IN_PROGRESS(执行中)
        // 不可回收的状态：COMPLETED(已完成)、RECALLED(已回收)、CANCELLED(已取消)
        const canRecall = !['COMPLETED', 'RECALLED', 'CANCELLED'].includes(status)
        console.log('🔍 [批量回收] 工票回收状态检查', {
          ticketId: ticket.ticketId,
          status: status,
          canRecall: canRecall,
          不可回收状态: ['COMPLETED', 'RECALLED', 'CANCELLED'],
          当前状态是否可回收: canRecall
        })
        return canRecall
      })

      console.log('📊 [批量回收] 状态过滤结果', {
        原始选中数量: this.selectedTickets.length,
        可回收数量: canRecallTickets.length,
        不可回收数量: this.selectedTickets.length - canRecallTickets.length,
        可回收工票: canRecallTickets.map(t => ({
          ticketId: t.ticketId,
          status: t.dispatchStatus || t.ticketStatus
        }))
      })

      if (canRecallTickets.length === 0) {
        console.log('❌ [批量回收] 没有可回收的工票')
        this.showStatusMessage('选中的工票中没有可回收的工票（已完成、已回收、已取消状态的工票不能回收）', 'warning')
        return
      }

      // 确认回收
      try {
        console.log('🔄 [批量回收] 等待用户确认')
        await this.$confirm(
          `确定要回收 ${canRecallTickets.length} 张工票吗？`,
          '确认回收',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning'
          }
        )

        console.log('✅ [批量回收] 用户确认回收，开始执行批量回收操作')

        // 逐个执行回收操作
        let successCount = 0
        let failCount = 0
        const failedTickets = []

        for (let i = 0; i < canRecallTickets.length; i++) {
          const ticket = canRecallTickets[i]
          console.log(`🔄 [批量回收] 处理第 ${i + 1}/${canRecallTickets.length} 张工票`, {
            ticketId: ticket.ticketId,
            dispatchId: ticket.dispatchId,
            ticketCode: ticket.ticketCode
          })

          try {
            // 调用单个回收接口
            const response = await recallDispatchOrder(ticket.dispatchId)
            console.log(`📥 [批量回收] 第 ${i + 1} 张工票回收响应`, {
              ticketId: ticket.ticketId,
              response: response
            })

            if (response.code === 200) {
              console.log(`✅ [批量回收] 第 ${i + 1} 张工票回收成功`)

              // 更新前端状态
              const targetStatus = 'RECALLED'
              ticket.dispatchStatus = targetStatus
              ticket.ticketStatus = targetStatus
              this.$set(ticket, 'dispatchStatus', targetStatus)
              this.$set(ticket, 'ticketStatus', targetStatus)

              // 更新所有数据源
              this.updateTaskStatusInAllSources(ticket.dispatchId || ticket.ticketId, targetStatus)

              successCount++
            } else {
              console.error(`❌ [批量回收] 第 ${i + 1} 张工票回收失败`, response.msg)
              failCount++
              failedTickets.push({
                ticket: ticket,
                reason: response.msg
              })
            }
          } catch (error) {
            console.error(`💥 [批量回收] 第 ${i + 1} 张工票回收异常`, error)
            failCount++
            failedTickets.push({
              ticket: ticket,
              reason: error.message || '未知错误'
            })
          }

          // 添加小延迟避免过快请求
          if (i < canRecallTickets.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 100))
          }
        }

        console.log('📊 [批量回收] 批量回收操作完成', {
          总数: canRecallTickets.length,
          成功: successCount,
          失败: failCount,
          失败详情: failedTickets
        })

        // 强制刷新界面
        this.$forceUpdate()

        // 显示结果消息
        if (failCount === 0) {
          this.showStatusMessage(`批量回收成功，共回收 ${successCount} 张工票`, 'success')
        } else if (successCount === 0) {
          this.showStatusMessage(`批量回收失败，${failCount} 张工票回收失败`, 'error')
        } else {
          this.showStatusMessage(`批量回收部分成功：成功 ${successCount} 张，失败 ${failCount} 张`, 'warning')
        }

        // 清空选择
        this.clearSelection()
      } catch (error) {
        if (error !== 'cancel') {
          console.error('💥 [批量回收] 批量回收操作异常', error)
          this.showStatusMessage('批量回收操作失败', 'error')
        } else {
          console.log('🚫 [批量回收] 用户取消批量回收')
        }
      }
    },

    /**
     * 批量发放成功回调
     */
    handleBatchIssueSuccess(result) {
      console.log('📊 [批量发放] 批量发放成功回调', {
        result: result,
        successCount: result.successCount,
        successList: result.successList,
        validTickets: result.validTickets
      })

      // 立即更新本地数据状态
      if (result.success && result.successCount > 0) {
        console.log('🔄 [批量发放] 开始更新本地数据状态')

        // 如果有successList，使用successList
        if (result.successList && result.successList.length > 0) {
          result.successList.forEach(successItem => {
            console.log('✅ [批量发放] 从successList更新工票状态', successItem)

            // 发放成功后状态应该是 ISSUED
            const newStatus = successItem.currentStatus || 'ISSUED'
            this.updateLocalTicketStatus(successItem.ticketId, newStatus)
          })
        } else {
          // 如果没有successList，根据validTickets更新（发放成功的工票状态变为ISSUED）
          console.log('⚠️ [批量发放] 没有successList，使用validTickets更新状态')
          if (result.validTickets && result.validTickets.length > 0) {
            result.validTickets.forEach(ticket => {
              console.log('✅ [批量发放] 从validTickets更新工票状态', {
                ticketId: ticket.ticketId,
                oldStatus: ticket.dispatchStatus || ticket.ticketStatus,
                newStatus: 'ISSUED'
              })

              this.updateLocalTicketStatus(ticket.ticketId, 'ISSUED')
            })
          }
        }

        // 强制刷新界面
        this.$forceUpdate()
        console.log('🔄 [批量发放] 本地数据状态更新完成')
      }

      this.batchIssueDialogVisible = false
      this.showStatusMessage(
        `批量发放完成：成功 ${result.successCount} 张，失败 ${result.failedCount || 0} 张`,
        result.successCount > 0 ? 'success' : 'warning'
      )

      // 清空选择
      this.clearSelection()
    },

    /**
     * 更新本地工票状态的通用方法
     * @param {Number} ticketId 工票ID
     * @param {String} newStatus 新状态
     */
    updateLocalTicketStatus(ticketId, newStatus) {
      console.log('🔄 [状态更新] 更新本地工票状态', {
        ticketId: ticketId,
        newStatus: newStatus
      })

      // 1. 更新选中工票列表中的状态
      const selectedTicket = this.selectedTickets.find(t =>
        t.ticketId === ticketId || t.dispatchId === ticketId
      )
      if (selectedTicket) {
        console.log('✅ [状态更新] 更新selectedTickets中的状态')
        selectedTicket.dispatchStatus = newStatus
        selectedTicket.ticketStatus = newStatus
        this.$set(selectedTicket, 'dispatchStatus', newStatus)
        this.$set(selectedTicket, 'ticketStatus', newStatus)
      }

      // 2. 更新所有数据源中的状态
      this.updateTaskStatusInAllSources(ticketId, newStatus)

      console.log('✅ [状态更新] 工票状态更新完成', {
        ticketId: ticketId,
        newStatus: newStatus
      })
    },

    /**
     * 智能选择最佳报工类型
     * @param {Object} workTicket - 工票数据
     */
    selectBestReportType(workTicket) {
      try {
        console.log('🎯 [智能选择] 正在选择最佳报工类型', workTicket)

        // 如果没有工票数据，设置默认值
        if (!workTicket) {
          this.workReportForm.reportType = '1' // 默认开工
          console.log('📝 [智能选择] 无工票数据，默认选择开工')
          return
        }

        // 检查是否已有报工记录
        if (this.reportHistoryList && this.reportHistoryList.length > 0) {
          const lastReport = this.reportHistoryList[this.reportHistoryList.length - 1]

          // 根据最后一次报工类型智能选择下一个类型
          switch (lastReport.reportType) {
            case '1': // 开工
            case 'START':
              this.workReportForm.reportType = '2' // 继续报工或完工
              console.log('📝 [智能选择] 上次开工，建议继续报工')
              break
            case '2': // 继续报工
            case 'CONTINUE':
              this.workReportForm.reportType = '3' // 完工
              console.log('📝 [智能选择] 上次继续报工，建议完工')
              break
            case '3': // 完工
            case 'COMPLETE':
              this.workReportForm.reportType = '1' // 重新开工
              console.log('📝 [智能选择] 上次完工，建议重新开工')
              break
            default:
              this.workReportForm.reportType = '1' // 默认开工
              console.log('📝 [智能选择] 未知类型，默认开工')
          }
        } else {
          // 没有报工记录，默认选择开工
          this.workReportForm.reportType = '1'
          console.log('📝 [智能选择] 首次报工，选择开工')
        }

      } catch (error) {
        console.error('❌ [智能选择] 选择报工类型失败:', error)
        this.workReportForm.reportType = '1' // 出错时默认开工
      }
    },

    // ===================== 批量报工方法 =====================

    /**
     * 填充默认数量
     */
    fillDefaultQuantities() {
      this.batchReportForm.items.forEach(item => {
        if (item.reportQuantity === null || item.reportQuantity === 0) {
          item.reportQuantity = item.remainingQuantity || 0;
        }
      });
    },

    /**
     * 批量报工处理方法
     */
    handleBatchWorkReport() {
      const reportableTickets = this.selectedTickets.filter(ticket => this.canReport(ticket));

      if (reportableTickets.length === 0) {
        this.$message.warning('所选工票中没有可报工的记录');
        return;
      }

      this.batchReportableTickets = reportableTickets;
      this.initBatchReportForm();
      this.batchWorkReportDialogVisible = true;
    },

    /**
     * 初始化批量报工表单
     */
    initBatchReportForm() {
      // 初始化表单基础信息
      this.batchReportForm = {
        reportDate: this.formatDate(new Date()),
        operator: this.currentUser.userName || '',
        processMode: 'PARTIAL_SUCCESS',
        reportType: 'QUANTITY', // 默认数量报工
        batchRemark: '',
        items: []
      };

      // 为每个工票初始化批量报工字段
      this.batchReportableTickets.forEach(ticket => {
        // 确保工票有必要的批量报工字段
        this.$set(ticket, 'batchCompletedQuantity', 0);
        this.$set(ticket, 'batchQualifiedQuantity', 0);
        this.$set(ticket, 'batchDefectQuantity', 0);
        this.$set(ticket, 'batchActualHours', 0);
        this.$set(ticket, 'batchRemark', '');

        // 设置计划数量和已完成数量的显示
        this.$set(ticket, 'planQuantity', ticket.plannedQuantity || ticket.planQuantity || 0);
        this.$set(ticket, 'completedQuantity', ticket.completedQuantity || 0);
        this.$set(ticket, 'remainingQuantity',
          (ticket.plannedQuantity || ticket.planQuantity || 0) - (ticket.completedQuantity || 0));
      });

      console.log('批量报工表单初始化完成:', {
        reportForm: this.batchReportForm,
        ticketsCount: this.batchReportableTickets.length,
        tickets: this.batchReportableTickets
      });
    },

    /**
     * 提交批量报工
     */
    async submitBatchWorkReport() {
      if (this.batchReportLoading) return;

      try {
        await this.validateBatchData();

        this.batchReportLoading = true;
        this.batchReportProgress = 0;

        // 构建请求数据 - 使用正确的数据源和字段名
        const validTickets = this.batchReportableTickets.filter(ticket => {
          // 根据报工类型决定哪些工票需要提交
          if (this.batchReportForm.reportType === 'START') {
            return true; // 开始作业：所有选中的工票
          } else {
            return (ticket.batchCompletedQuantity || 0) > 0; // 数量报工：有完成数量的工票
          }
        });

        console.log('🚀 [批量报工] 准备提交数据:', {
          reportType: this.batchReportForm.reportType,
          totalTickets: this.batchReportableTickets.length,
          validTickets: validTickets.length,
          ticketData: validTickets.map(t => ({
            ticketCode: t.ticketCode,
            batchCompletedQuantity: t.batchCompletedQuantity,
            batchQualifiedQuantity: t.batchQualifiedQuantity,
            batchDefectQuantity: t.batchDefectQuantity
          }))
        });

        // 构建符合后端BatchWorkReportRequest格式的请求数据
        const requestData = {
          batchId: `BATCH_${Date.now()}`,
          batchMode: this.batchReportForm.processMode || "PARTIAL_SUCCESS",
          preValidate: true,
          batchRemark: this.batchReportForm.batchRemark || '',
          requests: validTickets.map(ticket => ({
            ticketId: ticket.ticketId || ticket.id,
            ticketCode: ticket.ticketCode,
            reportType: this.batchReportForm.reportType,
            completedQuantity: parseFloat(ticket.batchCompletedQuantity || 0),
            qualifiedQuantity: parseFloat(ticket.batchQualifiedQuantity || 0),
            defectQuantity: parseFloat(ticket.batchDefectQuantity || 0),
            actualStartTime: this.formatDateToISO(new Date()), // 使用当前时间作为开始时间
            actualEndTime: this.formatDateToISO(new Date()), // 使用当前时间作为结束时间
            actualHours: parseFloat(ticket.batchActualHours || 0),
            inspectionResult: null, // 批量报工时可选
            inspectionTime: null,
            workReportRemark: ticket.batchRemark || this.batchReportForm.batchRemark || '',
            reportPersonId: this.currentUser.userId,
            reportPersonName: this.batchReportForm.operator
          }))
        };

        console.log('🚀 [增强版批量报工请求] 发送数据:', JSON.stringify(requestData, null, 2));

        // 模拟进度更新
        const progressInterval = setInterval(() => {
          if (this.batchReportProgress < 90) {
            this.batchReportProgress += 10;
          }
        }, 200);

        const response = await enhancedBatchWorkReport(requestData);

        clearInterval(progressInterval);
        this.batchReportProgress = 100;

        console.log('📥 [增强版批量报工响应] 完整响应:', response);

        if (response.code === 200) {
          console.log('✅ [批量报工成功] 响应数据:', response.data);
          this.handleBatchReportSuccess(response.data);
        } else {
          console.error('❌ [批量报工失败] 错误信息:', response.msg);
          this.$message.error(response.msg || '批量报工失败');
        }
      } catch (error) {
        console.error('批量报工错误:', error);
        this.$message.error('批量报工失败: ' + (error.message || '未知错误'));
      } finally {
        this.batchReportLoading = false;
        setTimeout(() => {
          this.batchReportProgress = 0;
        }, 2000);
      }
    },

    /**
     * 验证批量数据
     */
    async validateBatchData() {
      // 表单验证
      if (!this.batchReportForm.reportDate) {
        throw new Error('请选择报工日期');
      }

      if (!this.batchReportForm.operator) {
        throw new Error('请输入操作人员');
      }

      // 检查是否有有效的报工数量 - 使用正确的数据源和字段名
      const validTickets = this.batchReportableTickets.filter(ticket => {
        const completedQty = ticket.batchCompletedQuantity || 0;
        const maxQty = ticket.planQuantity || ticket.plannedQuantity || 0;

        // 数量报工：完成数量 > 0 且 <= 计划数量
        if (this.batchReportForm.reportType === 'QUANTITY' || this.batchReportForm.reportType === 'COMPLETE') {
          return completedQty > 0 && completedQty <= maxQty;
        }

        // 开始作业：不需要检查数量
        if (this.batchReportForm.reportType === 'START') {
          return true;
        }

        return completedQty > 0;
      });

      console.log('🔍 [批量验证] 数量验证结果:', {
        reportType: this.batchReportForm.reportType,
        totalTickets: this.batchReportableTickets.length,
        validTickets: validTickets.length,
        ticketDetails: this.batchReportableTickets.map(t => ({
          ticketCode: t.ticketCode,
          batchCompletedQuantity: t.batchCompletedQuantity,
          planQuantity: t.planQuantity || t.plannedQuantity,
          isValid: validTickets.includes(t)
        }))
      });

      if (validTickets.length === 0) {
        if (this.batchReportForm.reportType === 'START') {
          throw new Error('请至少选择一张工票进行开始作业报工');
        } else {
          throw new Error('请至少输入一个有效的完成数量（完成数量 > 0 且不超过计划数量）');
        }
      }

      // 检查超量报工
      const overQuantityTickets = this.batchReportableTickets.filter(ticket => {
        const completedQty = ticket.batchCompletedQuantity || 0;
        const maxQty = ticket.planQuantity || ticket.plannedQuantity || 0;
        return completedQty > 0 && completedQty > maxQty;
      });

      if (overQuantityTickets.length > 0) {
        const ticketCodes = overQuantityTickets.map(ticket => ticket.ticketCode).join(', ');
        throw new Error(`以下工票完成数量超过计划数量: ${ticketCodes}`);
      }

      // 检查质量数量逻辑
      const qualityErrorTickets = this.batchReportableTickets.filter(ticket => {
        const completedQty = ticket.batchCompletedQuantity || 0;
        const qualifiedQty = ticket.batchQualifiedQuantity || 0;
        const defectQty = ticket.batchDefectQuantity || 0;

        if (completedQty > 0) {
          return (qualifiedQty + defectQty) > completedQty;
        }
        return false;
      });

      if (qualityErrorTickets.length > 0) {
        const ticketCodes = qualityErrorTickets.map(ticket => ticket.ticketCode).join(', ');
        throw new Error(`以下工票合格数量+不良数量超过完成数量: ${ticketCodes}`);
      }

      return true;
    },

    /**
     * 处理批量报工成功结果
     */
    handleBatchReportSuccess(result) {
      console.log('🔄 [处理批量报工结果] 开始处理:', result);

      // 兼容不同的返回数据格式
      let processedResult;
      if (result.batchId || result.successResponses || result.failures || (result.totalCount !== undefined && result.successCount !== undefined)) {
        // 新格式：BatchWorkReportResponse格式，包含 batchId, successResponses, failures 等字段
        processedResult = this.processBatchResultNewFormat(result);
      } else {
        // 旧格式：直接包含统计字段
        processedResult = this.processBatchResultOldFormat(result);
      }

      const { successCount, failureCount, totalCount, allSuccess, failures, message, processingTimeMs, successItems, failureItems } = processedResult;

      console.log('📊 [批量报工统计] 处理结果:', {
        总数: totalCount,
        成功: successCount,
        失败: failureCount,
        全部成功: allSuccess,
        处理耗时: processingTimeMs + 'ms'
      });

      // 存储批量报工结果，用于UI显示
      this.batchReportResult = {
        totalCount,
        successCount,
        failureCount,
        allSuccess,
        successRate: totalCount > 0 ? Math.round((successCount / totalCount) * 100) : 0,
        processingTimeMs,
        failures: failureItems || failures || [],
        successes: successItems || []
      };

      if (allSuccess || failureCount === 0) {
        this.$message.success(`批量报工全部成功！共处理 ${totalCount} 条记录，耗时 ${processingTimeMs}ms`);
      } else if (successCount > 0) {
        this.$message.warning(`批量报工部分成功！成功 ${successCount} 条，失败 ${failureCount} 条`);

        // 显示失败详情
        if (this.batchReportResult.failures && this.batchReportResult.failures.length > 0) {
          console.log('❌ [批量报工失败详情]:', this.batchReportResult.failures);
          this.showBatchErrorDetails(this.batchReportResult.failures);
        }
      } else {
        this.$message.error(`批量报工全部失败！${message || '请检查数据'}`);

        // 显示失败详情
        if (this.batchReportResult.failures && this.batchReportResult.failures.length > 0) {
          this.showBatchErrorDetails(this.batchReportResult.failures);
        }
      }

      // 不立即关闭对话框，让用户查看结果
      // this.batchWorkReportDialogVisible = false;
      this.refreshTicketList();
      this.selectedTickets = [];
    },

    /**
     * 处理新格式的批量报工结果 (基于BatchWorkReportResponse.java)
     * @param {Object} result - 后端返回的原始结果
     */
    processBatchResultNewFormat(result) {
      console.log('📝 [新格式解析] 处理数据:', result);
      
      // 根据BatchWorkReportResponse的结构解析数据
      const totalCount = result.totalCount || 0;
      const successCount = result.successCount || 0;
      const failureCount = result.failureCount || 0;
      const allSuccess = result.allSuccess || false;
      const processingTimeMs = result.processingTimeMs || 0;
      
      // 处理成功的响应列表
      const successItems = result.successResponses || [];
      
      // 处理失败的错误信息列表 - 基于BatchErrorInfo结构
      const failureItems = result.failures || [];
      const failures = failureItems.map(failure => ({
        ticketCode: failure.ticketCode || failure.ticketId || '未知',
        errorMessage: failure.errorMessage || failure.errorDetail || '未知错误',
        errorType: failure.errorType || 'UNKNOWN',
        errorTime: failure.errorTime
      }));
      
      // 处理统计信息
      const statistics = result.statistics || {};
      
      return {
        totalCount,
        successCount,
        failureCount,
        allSuccess,
        failures,
        successItems,
        failureItems,
        message: result.message || '批量报工处理完成',
        processingTimeMs,
        statistics,
        batchId: result.batchId,
        startTime: result.startTime,
        endTime: result.endTime,
        successRate: result.successRate || 0
      };
    },

    /**
     * 处理旧格式的批量报工结果
     * @param {Object} result - 后端返回的原始结果
     */
    processBatchResultOldFormat(result) {
      console.log('📝 [旧格式解析] 处理数据:', result);
      
      return {
        totalCount: result.totalCount || 0,
        successCount: result.successCount || 0,
        failureCount: result.failureCount || 0,
        allSuccess: result.allSuccess || false,
        failures: result.failures || [],
        successItems: result.successes || [],
        failureItems: result.failures || [],
        message: result.message || result.msg,
        processingTimeMs: result.processingTimeMs || result.duration || 0
      };
    },

    /**
     * 显示批量错误详情
     */
    showBatchErrorDetails(failures) {
      const errorMessages = failures.map(failure =>
        `工票 ${failure.ticketCode}: ${failure.errorMessage}`
      ).join('\n');

      this.$alert(errorMessages, '批量报工失败详情', {
        type: 'warning',
        dangerouslyUseHTMLString: false
      });
    },

    /**
     * 刷新工票列表
     */
    refreshTicketList() {
      // 刷新工票列表
      this.refreshTaskData();
    },

    /**
     * 格式化日期
     */
    formatDate(date) {
      if (!date) return '';
      const d = new Date(date);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    },

    /**
     * 关闭批量报工对话框
     */
    closeBatchWorkReportDialog() {
      this.batchWorkReportDialogVisible = false;
      this.batchReportForm = {
        reportDate: '',
        operator: '',
        processMode: 'PARTIAL_SUCCESS',
        reportType: 'QUANTITY',
        batchRemark: '',
        items: []
      };
      this.batchReportableTickets = [];
      this.batchReportResult = null; // 清空结果显示
    },

    /**
     * 处理批量对话框关闭事件
     */
    handleBatchDialogClose(done) {
      if (this.batchReportSubmitting) {
        this.$message.warning('批量报工正在进行中，请稍候...');
        return;
      }
      
      if (this.batchReportResult) {
        this.$confirm('确认关闭批量报工对话框？已完成的操作结果将被清空。', '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        }).then(() => {
          this.closeBatchWorkReportDialog();
          done();
        }).catch(() => {
          // 取消关闭
        });
      } else {
        this.closeBatchWorkReportDialog();
        done();
      }
    },

    /**
     * 处理批量报工数量变化
     * @param {Object} row - 工票行数据
     */
    handleQuantityChange(row) {
      // 当完成数量变化时，自动调整合格数量和不良数量的最大值
      if (row.batchCompletedQuantity != null) {
        // 确保合格数量不超过完成数量
        if (row.batchQualifiedQuantity > row.batchCompletedQuantity) {
          row.batchQualifiedQuantity = row.batchCompletedQuantity;
        }
        // 确保不良数量不超过完成数量
        if (row.batchDefectQuantity > row.batchCompletedQuantity) {
          row.batchDefectQuantity = row.batchCompletedQuantity;
        }

        // 如果合格数量+不良数量超过完成数量，自动调整
        const total = (row.batchQualifiedQuantity || 0) + (row.batchDefectQuantity || 0);
        if (total > row.batchCompletedQuantity) {
          // 优先保留合格数量，调整不良数量
          if (row.batchQualifiedQuantity <= row.batchCompletedQuantity) {
            row.batchDefectQuantity = row.batchCompletedQuantity - row.batchQualifiedQuantity;
          } else {
            // 如果合格数量已经超过完成数量，则重置
            row.batchQualifiedQuantity = row.batchCompletedQuantity;
            row.batchDefectQuantity = 0;
          }
        }
      }

      console.log('数量变化:', {
        ticketId: row.ticketId,
        completed: row.batchCompletedQuantity,
        qualified: row.batchQualifiedQuantity,
        defect: row.batchDefectQuantity
      });
    },

    /**
     * 处理批量报工质量数量变化
     * @param {Object} row - 工票行数据
     */
    handleQualityChange(row) {
      // 确保合格数量和不良数量的和不超过完成数量
      const completedQty = row.batchCompletedQuantity || 0;
      const qualifiedQty = row.batchQualifiedQuantity || 0;
      const defectQty = row.batchDefectQuantity || 0;

      const total = qualifiedQty + defectQty;

      if (total > completedQty) {
        // 如果总数超过完成数量，需要调整
        this.$message.warning(`合格数量与不良数量之和不能超过完成数量 ${completedQty}`);

        // 根据最后修改的字段来调整数量
        // 这里采用简单策略：将超出部分从当前修改的字段中减去
        const excess = total - completedQty;

        // 如果是修改合格数量导致的超出
        if (row.batchQualifiedQuantity + row.batchDefectQuantity > completedQty) {
          const originalQualified = row.batchQualifiedQuantity;
          row.batchQualifiedQuantity = Math.max(0, completedQty - (row.batchDefectQuantity || 0));

          // 如果调整后合格数量变化了，说明是合格数量超出
          if (row.batchQualifiedQuantity !== originalQualified) {
            this.$message.info(`已自动调整合格数量为 ${row.batchQualifiedQuantity}`);
          }
        }
      }

      console.log('质量数量变化:', {
        ticketId: row.ticketId,
        completed: completedQty,
        qualified: qualifiedQty,
        defect: defectQty,
        total: total
      });
    },

    /**
     * 处理批量对话框关闭
     */
    handleBatchDialogClose() {
      this.closeBatchWorkReportDialog();
    },

    /**
     * 处理报工类型变化
     */
    handleReportTypeChange() {
      // 当报工类型改变时的处理逻辑
      console.log('报工类型已改变');
    },

    /**
     * 获取批量表格行样式类名
     */
    getBatchTableRowClassName({ row, rowIndex }) {
      if (row.reportQuantity > row.remainingQuantity) {
        return 'error-row';
      }
      if (row.reportQuantity > 0) {
        return 'warning-row';
      }
      return '';
    }

    // 移除了全屏相关方法
  }
}
</script>

<style lang="scss">
.personnel-task-complete-view {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #f5f7fa;

  // 主状态信息显示区域样式
  .main-status-info-area {
    margin-bottom: 12px;
    min-height: 45px;
    padding: 10px 15px;
    background: linear-gradient(90deg, #f8f9fa 0%, #e9ecef 100%);
    border: 1px solid #dee2e6;
    border-radius: 8px;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);

    .status-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;
      padding-bottom: 6px;
      border-bottom: 1px solid #dee2e6;

      .status-title {
        font-size: 14px;
        font-weight: 600;
        color: #495057;
        display: flex;
        align-items: center;
        gap: 6px;

        i {
          color: #6c757d;
          font-size: 16px;
        }
      }

      .clear-all-btn {
        font-size: 12px;
        padding: 4px 8px;
        color: #6c757d;

        &:hover {
          color: #dc3545;
        }
      }
    }

    .status-messages {
      display: flex;
      flex-direction: column;
      gap: 6px;
      max-height: 120px;
      overflow-y: auto;
    }

    .status-message {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 12px;
      border-radius: 6px;
      font-size: 13px;
      line-height: 1.4;
      transition: all 0.3s ease;

      &.status-success {
        background: #f0f9ff;
        border: 1px solid #10b981;
        color: #065f46;

        i { color: #10b981; }
      }

      &.status-warning {
        background: #fffbeb;
        border: 1px solid #f59e0b;
        color: #92400e;

        i { color: #f59e0b; }
      }

      &.status-error {
        background: #fef2f2;
        border: 1px solid #ef4444;
        color: #991b1b;

        i { color: #ef4444; }
      }

      &.status-info {
        background: #eff6ff;
        border: 1px solid #3b82f6;
        color: #1e40af;

        i { color: #3b82f6; }
      }

      .message-text {
        flex: 1;
        font-weight: 500;
      }

      .message-time {
        font-size: 11px;
        opacity: 0.7;
        margin-left: auto;
        min-width: 60px;
        text-align: right;
      }

      .remove-btn {
        padding: 0 4px;
        margin-left: 6px;
        opacity: 0.6;
        font-size: 12px;

        &:hover {
          opacity: 1;
        }
      }
    }

    .no-status {
      display: flex;
      align-items: center;
      gap: 8px;
      color: #6b7280;
      font-size: 13px;
      font-style: italic;
      justify-content: center;
      padding: 8px;

      i {
        font-size: 16px;
        opacity: 0.7;
      }
    }
  }

  // 过滤条件区域样式
  // 批量操作区域样式
  .batch-operations {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 10px 15px;
    margin-bottom: 10px;
    background: #ffffff;
    border: 1px solid #e4e7ed;
    border-radius: 6px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);

    .batch-info {
      display: flex;
      align-items: center;
      font-size: 14px;

      .selected-count {
        color: #606266;
        font-weight: 500;
      }

      .can-issue-count {
        color: #67c23a;
        font-weight: 600;
        margin-left: 8px;
      }
    }

    .batch-buttons {
      display: flex;
      gap: 8px;

      .el-button {
        padding: 8px 12px;
        font-size: 13px;
      }
    }
  }

  .filter-section {
    background: white;
    padding: 16px;
    border-radius: 4px;
    margin-bottom: 10px;
    border: 1px solid #e4e7ed;

    .el-form {
      margin: 0;
    }

    .el-form-item {
      margin-right: 16px;
      margin-bottom: 8px;

      .el-form-item__label {
        font-weight: 500;
        color: #606266;
      }
    }

    .el-button {
      margin-left: 8px;
    }
  }

  // 合并视图样式
  .integrated-view-container {
    flex: 1;
    display: flex;
    flex-direction: column;
    padding: 10px;
    overflow: visible;

    .gantt-section {
      flex: 0 0 auto; // 改为不伸缩，使用甘特图的实际高度
      background: white;
      border-radius: 4px;
      padding: 10px;
      margin-bottom: 10px;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.08);
      overflow: visible;
      min-height: 200px; // 最小高度
      max-height: none; // 移除最大高度限制，让动态高度完全控制
      display: flex;
      flex-direction: column;

      // 确保甘特图组件使用内容高度
      :deep(.personnel-gantt-integration) {
        flex: 0 0 auto; // 不伸缩，使用内容高度
        height: auto;
        display: flex;
        flex-direction: column;

        .gantt-container {
          flex: 0 0 auto; // 不伸缩，使用内容高度
        }
      }
    }

    .table-section {
      flex: 1; // 表格区域占剩余空间
      background: white;
      border-radius: 4px;
      padding: 10px;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.08);
      overflow: auto; // 表格可滚动

      .section-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 10px;
        padding-bottom: 8px;
        border-bottom: 2px solid #409EFF;

        .section-title {
          font-size: 14px;
          font-weight: 600;
          color: #303133;
        }

        .section-tools {
          display: flex;
          gap: 10px;
          align-items: center;

          .el-select {
            width: 150px;
          }
        }
      }
    }
  }
}

// Element UI 样式覆盖
:deep(.el-table) {
  font-size: 13px;

  .el-table__header {
    font-weight: 600;
  }
}

:deep(.el-tag) {
  font-size: 12px;
}

// 回收对话框样式
.recall-info {
  padding: 10px;

  .el-descriptions {
    margin-bottom: 10px;
  }

  .warning-text {
    color: #E6A23C;
    font-weight: bold;
  }
}

.dialog-footer {
  text-align: right;
}

// 已回收行的样式 - 整行变色
.el-table .recalled-row {
  background-color: #fef0f0 !important;

  td {
    background-color: #fef0f0 !important;
    color: #909399 !important;
    text-decoration: line-through;
  }

  // 状态列不要删除线
  td:nth-last-child(2) span {
    text-decoration: none !important;
  }

  // 操作列不要删除线
  td:last-child {
    text-decoration: none !important;
  }
}

// 鼠标悬停效果
.el-table .recalled-row:hover td {
  background-color: #fde2e2 !important;
}

// 处理斑马纹
.el-table--striped .el-table__body tr.recalled-row.el-table__row--striped td {
  background-color: #fef0f0 !important;
}

// 表单分组样式
.form-section {
  margin: 20px 0;
  padding: 15px;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  background: #fafbfc;

  .section-title {
    font-size: 14px;
    font-weight: 600;
    color: #303133;
    margin-bottom: 15px;
    padding-bottom: 8px;
    border-bottom: 1px solid #e4e7ed;
  }
}

/* 统一报工管理对话框样式 */
.history-card .el-card__header,
.form-card .el-card__header {
  padding: 12px 20px;
  background-color: #f8f9fa;
  border-bottom: 1px solid #e4e7ed;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 500;
  color: #303133;
}

.history-card {
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  overflow: hidden;
}

.form-card {
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  overflow: hidden;
}

.work-report-form {
  padding: 10px;
}

.work-report-form .el-form-item {
  margin-bottom: 15px;
}

.work-report-form .el-form-item__label {
  font-weight: 500;
  color: #606266;
}

.work-report-form .el-input-number {
  width: 100%;
}

.work-report-form .el-date-editor.el-input {
  width: 100%;
}

/* 历史记录表格样式 */
.history-card .el-table {
  border: none;
}

.history-card .el-table th {
  background-color: #fafafa;
  font-weight: 500;
  color: #303133;
}

.history-card .el-table td {
  padding: 8px 0;
}

/* 工票信息描述样式 */
.work-report-info .el-descriptions {
  border: 1px solid #e4e7ed;
  border-radius: 4px;
}

.work-report-info .el-descriptions__header {
  background-color: #f8f9fa;
  padding: 12px 20px;
  font-weight: 500;
}

/* 响应式调整 */
@media (max-width: 1400px) {
  .history-card,
  .form-card {
    margin-bottom: 20px;
  }
}

/* 数量验证提示样式 */
.el-alert--small {
  padding: 6px 12px;
  font-size: 12px;
}

.el-alert--small .el-alert__title {
  font-size: 12px;
  line-height: 1.4;
}

/* 对话框布局优化 */
.el-dialog {
  margin: 0 auto !important;
}

.el-dialog__wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
}

/* 工作报工对话框专用样式 */
.work-report-dialog {
  z-index: 9999 !important;
  position: fixed !important;

  .el-dialog__wrapper {
    z-index: 9999 !important;
    position: fixed !important;
    top: 0 !important;
    left: 0 !important;
    width: 100vw !important;
    height: 100vh !important;
  }

  .el-dialog__body {
    max-height: 85vh !important;
    overflow-y: auto;
    padding: 20px;
  }

  /* 确保对话框整体高度适应内容 */
  .el-dialog {
    max-height: 90vh;
    display: flex;
    flex-direction: column;
    z-index: 9999 !important;
  }
}

/* 通用全屏对话框样式 */
.full-screen-dialog {
  z-index: 9999 !important;
  position: fixed !important;

  .el-dialog__wrapper {
    z-index: 9999 !important;
    position: fixed !important;
    top: 0 !important;
    left: 0 !important;
    width: 100vw !important;
    height: 100vh !important;
  }

  .el-dialog {
    z-index: 9999 !important;
  }
}

/* 小屏幕适配 */
@media (max-width: 768px) {
  .el-dialog {
    width: 90% !important;
    margin: 5vh auto !important;
  }

  .el-dialog__body {
    padding: 15px 20px;
  }

  .dispatch-form .el-form-item__label,
  .work-report-form .el-form-item__label {
    width: 100px !important;
  }
}

@media (max-width: 1024px) {
  .el-dialog {
    margin: 10vh auto !important;
  }

  .work-report-dialog .el-dialog {
    width: 95% !important;
  }

  .work-report-info .el-descriptions {
    font-size: 12px;
  }

  .work-report-form .el-form-item__label {
    width: 90px !important;
  }
}

@media (max-width: 768px) {
  .work-report-dialog .el-dialog {
    width: 98% !important;
    margin: 5vh auto !important;
  }

  .work-report-info .el-descriptions {
    font-size: 11px;
  }

  .work-report-form .el-input-number,
  .work-report-form .el-date-editor {
    width: 160px !important;
  }

  .work-report-form .el-form-item__label {
    width: 80px !important;
  }
}

// 批量报工对话框样式
/* 批量报工对话框全屏样式 */
.batch-work-report-dialog-full {
  z-index: 9999 !important;
  position: fixed !important;

  .el-dialog__wrapper {
    z-index: 9999 !important;
    position: fixed !important;
    top: 0 !important;
    left: 0 !important;
    width: 100vw !important;
    height: 100vh !important;
  }

  .el-dialog {
    z-index: 9999 !important;
  }

  .el-dialog__body {
    padding: 15px 20px;
    max-height: 85vh;
    overflow-y: auto;
  }
}

.batch-work-report-dialog {
  .el-dialog__body {
    padding: 15px 20px;
    max-height: 70vh;
    overflow-y: auto;
  }

  .batch-report-form {
    .form-section {
      margin-bottom: 20px;
      padding: 15px;
      background: #f8f9fa;
      border-radius: 6px;
      border: 1px solid #e9ecef;

      .section-title {
        font-size: 14px;
        font-weight: 600;
        color: #495057;
        margin-bottom: 12px;
        padding-bottom: 6px;
        border-bottom: 1px solid #dee2e6;
      }

      .form-row {
        display: flex;
        gap: 20px;
        align-items: center;

        .el-form-item {
          margin-bottom: 0;
          flex: 1;
        }
      }
    }

    .batch-items-section {
      .items-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 12px;

        .items-title {
          font-size: 14px;
          font-weight: 600;
          color: #495057;
        }

        .batch-actions {
          display: flex;
          gap: 8px;
        }
      }

      .items-table {
        border: 1px solid #e9ecef;
        border-radius: 6px;
        overflow: hidden;

        .el-table {
          font-size: 12px;

          .el-table__header {
            background: #f8f9fa;

            th {
              background: #f8f9fa !important;
              color: #495057;
              font-weight: 600;
              padding: 8px 0;
            }
          }

          .el-table__body {
            td {
              padding: 6px 0;
              vertical-align: middle;
            }

            .quantity-input {
              .el-input__inner {
                padding: 4px 8px;
                height: 28px;
                line-height: 28px;
                font-size: 12px;
              }
            }

            .quality-select {
              .el-select {
                width: 100%;
              }

              .el-input__inner {
                padding: 4px 8px;
                height: 28px;
                line-height: 28px;
                font-size: 12px;
              }
            }

            .remark-input {
              .el-input__inner {
                padding: 4px 8px;
                height: 28px;
                line-height: 28px;
                font-size: 12px;
              }
            }
          }
        }
      }
    }

    .progress-section {
      margin-top: 15px;
      padding: 12px;
      background: #e3f2fd;
      border-radius: 6px;
      border: 1px solid #bbdefb;

      .progress-title {
        font-size: 13px;
        font-weight: 600;
        color: #1976d2;
        margin-bottom: 8px;
      }

      .el-progress {
        .el-progress__text {
          font-size: 12px;
          color: #1976d2;
        }
      }
    }
  }

  .dialog-footer {
    text-align: right;
    padding: 12px 0 0;
    border-top: 1px solid #e9ecef;

    .el-button {
      margin-left: 8px;
      padding: 8px 16px;
      font-size: 12px;

      &.el-button--primary {
        background: #007bff;
        border-color: #007bff;

        &:hover {
          background: #0056b3;
          border-color: #0056b3;
        }

        &.is-loading {
          background: #6c757d;
          border-color: #6c757d;
        }
      }
    }
  }
}

// 批量操作工具栏样式
.batch-operations-toolbar {
  margin-bottom: 12px;
  padding: 12px;
  background: linear-gradient(90deg, #f8f9fa 0%, #e9ecef 100%);
  border: 1px solid #dee2e6;
  border-radius: 6px;

  .toolbar-title {
    font-size: 13px;
    font-weight: 600;
    color: #495057;
    margin-bottom: 8px;
  }

  .toolbar-content {
    display: flex;
    justify-content: space-between;
    align-items: center;

    .selection-info {
      font-size: 12px;
      color: #6c757d;

      .count-highlight {
        color: #007bff;
        font-weight: 600;
      }
    }

    .batch-actions {
      display: flex;
      gap: 8px;

      .el-button {
        padding: 6px 12px;
        font-size: 12px;

        &:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
      }
    }
  }
}

// 批量表格行样式
.el-table .warning-row {
  background: #fdf6ec;
}

.el-table .error-row {
  background: #fef0f0;
}

.el-table .warning-row:hover > td {
  background-color: #faecd8 !important;
}

.el-table .error-row:hover > td {
  background-color: #fde2e2 !important;
}
</style>
