<template>
  <div class="app-container">
    <el-row style="overflow: hidden;display: flex;flex: 1" :gutter="10">
      <el-col :span="6" style="display: flex;flex-direction: column;">
        <el-tabs v-model="queryParams.status" @tab-click="handleTabClick">
          <el-tab-pane label="未完成" name="CONFIRMED"></el-tab-pane>
          <el-tab-pane label="已完成" name="FINISHED"></el-tab-pane>
        </el-tabs>
        <el-form :model="queryParams" ref="queryForm" size="small" v-show="showSearch"
                 label-width="68px">
          <el-form-item label="产线选择" prop="lineName" style="margin-right: 0">
            <el-select size="mini" v-model="queryParams.lineId" placeholder="请选择产线" clearable
                       @change="handleLineChange">
              <el-option
                v-for="item in lineOptions"
                :key="item.lineId"
                :label="item.lineName"
                :value="item.lineId"
              ></el-option>
            </el-select>
          </el-form-item>
        </el-form>
        <el-table
          ref="workorder"
          highlight-current-row
          @row-click="handleCurrent"
          height="100%"
          v-loading="loading"
          :data="workorderList"
          row-key="workorderId"
          default-expand-all
          :tree-props="{children: 'children', hasChildren: 'hasChildren'}"
        >
          <el-table-column label="产线名称" width="100" align="center" prop="lineName" :show-overflow-tooltip="true"/>
          <el-table-column label="工单编码" width="180" prop="workorderCode">
            <template slot-scope="scope">
              <el-button
                size="mini"
                type="text"
              >{{ scope.row.workorderCode }}
              </el-button>
            </template>
          </el-table-column>
          <el-table-column label="工单名称" width="200" align="center" prop="workorderName"
                           :show-overflow-tooltip="true"/>
          <el-table-column label="单据状态" align="center" prop="status">
            <template slot-scope="scope">
              <dict-tag :options="dict.type.mes_order_status" :value="scope.row.status"/>
            </template>
          </el-table-column>
          <el-table-column label="预计开始时间" align="center" prop="expectStartDate" width="160"/>
          <el-table-column label="预计结束时间" align="center" prop="expectFinishDate" width="160"/>
          <el-table-column label="开始时间" align="center" prop="startDate" width="160"/>
          <el-table-column label="完成时间" align="center" prop="finishDate" width="160"/>
          <el-table-column label="工单数量" align="center" prop="quantity"/>
          <el-table-column label="已生产数量" align="center" width="100px" prop="quantityProduced"/>
          <el-table-column label="客户编码" align="center" prop="clientCode"/>
          <el-table-column label="客户名称" align="center" prop="clientName" :show-overflow-tooltip="true"/>
          <el-table-column label="订单编号" width="140" align="center" prop="sourceCode"/>
          <el-table-column label="产品编号" width="120" align="center" prop="productCode"/>
          <el-table-column label="产品名称" width="200" align="center" prop="productName"
                           :show-overflow-tooltip="true"/>
          <el-table-column label="规格型号" align="center" prop="productSpc" :show-overflow-tooltip="true"/>
          <el-table-column label="单位" align="center" prop="unitOfMeasure"/>
        </el-table>
        <pagination
          small
          layout="prev, pager, next"
          :pager-count="7"
          v-show="total>0"
          :total="total"
          :page.sync="queryParams.pageNum"
          :limit.sync="queryParams.pageSize"
          @pagination="getList"
        />
      </el-col>
      <el-col :span="18" style="overflow-y: scroll;flex: 1">
        <el-row>
          <el-col :span="24">
            <el-steps :active="4" align-center>
              <el-step title="小车送料(工单领料)"></el-step>
              <el-step title="CNC加工生产(加工单)"></el-step>
              <el-step title="自动报工(生成报工单)"></el-step>
              <el-step title="小车回料(生产入库)"></el-step>
            </el-steps>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="24">
            <el-table
              height="200px"
              ref="workordertask"
              highlight-current-row
              @row-click="handleTaskCurrent"
              v-loading="tloading"
              :data="workorderTaskList"
              row-key="taskId"
            >
              <el-table-column label="生产任务编号" width="100" prop="taskCode">
                <template slot-scope="scope">
                  <el-button
                    size="mini"
                    type="text"
                  >{{ scope.row.taskCode }}
                  </el-button>
                </template>
              </el-table-column>
              <el-table-column label="生产任务名称" width="160" align="center" prop="taskName"
                               :show-overflow-tooltip="true"/>
              <el-table-column label="工艺编号" width="120" align="center" prop="processCode"/>
              <el-table-column label="工艺名称" width="160" align="center" prop="processName"
                               :show-overflow-tooltip="true"/>
              <el-table-column label="工序名称" width="160" align="center" prop="routeProcessName"
                               :show-overflow-tooltip="true"/>
              <el-table-column label="工作中心编号" width="120" align="center" prop="workstationCode"/>
              <el-table-column label="工作中心名称" width="120" align="center" prop="workstationName"
                               :show-overflow-tooltip="true"/>
              <el-table-column label="排产数量" align="center" prop="quantity"/>
              <el-table-column label="已加工数量" align="center" width="100px" prop="quantityMake"/>
              <el-table-column label="已生产数量" align="center" width="90px" prop="quantityProduced"/>
              <el-table-column label="预计开始时间" align="center" prop="expectStartTime" width="160"/>
              <el-table-column label="预计结束时间" align="center" prop="expectEndTime" width="160"/>
              <el-table-column label="实际开始时间" align="center" prop="startTime" width="160"/>
              <el-table-column label="实际结束时间" align="center" prop="endTime" width="160"/>
            </el-table>
          </el-col>
        </el-row>
        <el-row :gutter="20" style="margin-right: 0">
          <el-col :span="10">
            <el-form :model="machineryInfo" size="mini" :show-message="false" label-position="left" label-width="86px">
              <el-row style="margin-bottom: 0">
                <el-col :span="24">
                  <el-form-item label="选择设备" prop="machineryId">
                    <el-select style="width: 100%" v-model="machineryInfo.machineryId" placeholder="请选择设备"
                               clearable
                               @change="handleMachineryChange">
                      <el-option
                        v-for="item in machineryList"
                        :key="item.machineryId"
                        :label="item.machineryName"
                        :value="item.machineryId"
                      ></el-option>
                    </el-select>
                  </el-form-item>
                </el-col>
              </el-row>
              <el-row type="flex" :gutter="20">
                <el-col :span="14">
                  <el-image style="width: 100%; height: 100%"
                            :src="machineryInfo.imgUrl"
                            fit="contain"></el-image>
                </el-col>
                <el-col :span="10">
                  <el-form-item label="设备编号" prop="machineryCode">
                    <el-input v-model="machineryInfo.machineryCode" placeholder="设备编号" readonly/>
                  </el-form-item>
                  <el-form-item label="设备名称" prop="machineryName">
                    <el-input v-model="machineryInfo.machineryName" placeholder="设备编号" readonly/>
                  </el-form-item>
                  <el-form-item label="品牌" prop="machineryBrand">
                    <el-input v-model="machineryInfo.machineryBrand" placeholder="品牌" readonly/>
                  </el-form-item>
                  <el-form-item label="规格型号" prop="machinerySpec">
                    <el-input v-model="machineryInfo.machinerySpec" placeholder="规格型号" readonly/>
                  </el-form-item>
                  <el-form-item label="控制系统" prop="machineNcType">
                    <el-select v-model="machineryInfo.machineNcType" disabled placeholder="控制系统">
                      <el-option
                        v-for="item in dict.type.mes_machinery_nctype"
                        :key="item.value"
                        :label="item.label"
                        :value="parseInt(item.value)"
                      ></el-option>
                    </el-select>
                  </el-form-item>
                  <el-form-item label="IP地址" prop="machineIP">
                    <el-input v-model="machineryInfo.machineIP" placeholder="IP地址" readonly/>
                  </el-form-item>
                  <el-form-item label="端口号" prop="machinePort">
                    <el-input v-model="machineryInfo.machinePort" placeholder="端口号" readonly/>
                  </el-form-item>
                  <el-form-item label="参考日机时" prop="workHour">
                    <el-input v-model="machineryInfo.workHour" placeholder="参考日机时" readonly/>
                  </el-form-item>
                  <el-form-item label="参考日产能" prop="workCapacity">
                    <el-input v-model="machineryInfo.workCapacity" placeholder="参考日产能" readonly/>
                  </el-form-item>
                  <el-form-item label="采购日期" prop="buyTime">
                    <el-input v-model="machineryInfo.buyTime" placeholder="采购日期" readonly/>
                  </el-form-item>
                  <el-form-item label="负责人姓名" prop="responsibleName">
                    <el-input v-model="machineryInfo.responsibleName" placeholder="负责人姓名" readonly/>
                  </el-form-item>
                  <el-form-item label="负责人电话" prop="responsiblePhone">
                    <el-input v-model="machineryInfo.responsiblePhone" placeholder="负责人电话" readonly/>
                  </el-form-item>
                </el-col>
              </el-row>
            </el-form>
          </el-col>
          <el-col :span="14">
            <el-row>
              <el-col :span="24">
                <el-form :model="machineInfo" size="mini" :show-message="false" label-position="left"
                         label-width="96px">
                  <el-row :gutter="20">
                    <el-col :span="8">
                      <el-form-item label="当前日期" prop="curDay">
                        <el-input v-model="machineInfo.curDay" placeholder="当前日期" readonly/>
                      </el-form-item>
                      <el-form-item label="今日机器产量" prop="dayCount">
                        <el-input v-model="machineInfo.dayCount" placeholder="今日机器产量" readonly/>
                      </el-form-item>
                      <el-form-item label="今日工单产量" prop="dayWorkOrderCount">
                        <el-input v-model="machineInfo.dayWorkOrderCount" placeholder="今日工单产量" readonly/>
                      </el-form-item>
                      <el-form-item label="当前状态" prop="status">
                        <el-input v-model="machineInfo.status" placeholder="当前状态" readonly/>
                      </el-form-item>
                      <el-form-item label="当前程序号" prop="programNum">
                        <el-input v-model="machineInfo.programNum" placeholder="当前程序号" readonly/>
                      </el-form-item>
                    </el-col>
                    <el-col :span="8">
                      <el-form-item label="开机时间" prop="workStartTime">
                        <el-input v-model="machineInfo.workStartTime" placeholder="开机时间" readonly/>
                      </el-form-item>
                      <el-form-item label="空闲时长" prop="stopTimes">
                        <el-input v-model="machineInfo.stopTimes" placeholder="空闲时长" readonly/>
                      </el-form-item>
                      <el-form-item label="开机时长" prop="openTimes">
                        <el-input v-model="machineInfo.openTimes" placeholder="开机时长" readonly/>
                      </el-form-item>
                      <el-form-item label="离线时长" prop="offlineTimes">
                        <el-input v-model="machineInfo.offlineTimes" placeholder="离线时长" readonly/>
                      </el-form-item>
                      <el-form-item label="实时利用率" prop="timeUsage">
                        <el-input v-model="machineInfo.timeUsage" placeholder="实时利用率" readonly>
                          <template slot="suffix">%</template>
                        </el-input>
                      </el-form-item>
                    </el-col>
                    <el-col :span="8">
                      <el-form-item label="运行时长" prop="runTimes">
                        <el-input v-model="machineInfo.runTimes" placeholder="运行时长" readonly/>
                      </el-form-item>
                      <el-form-item label="报警时长" prop="alarmTimes">
                        <el-input v-model="machineInfo.alarmTimes" placeholder="报警时长" readonly/>
                      </el-form-item>
                      <el-form-item label="离线次数" prop="offlineCount">
                        <el-input v-model="machineInfo.offlineCount" placeholder="离线次数" readonly/>
                      </el-form-item>
                      <el-form-item label="总离线时长" prop="allOfflineTimes">
                        <el-input v-model="machineInfo.allOfflineTimes" placeholder="总离线时长" readonly/>
                      </el-form-item>
                      <el-form-item label="当日利用率" prop="dayUsage">
                        <el-input v-model="machineInfo.dayUsage" placeholder="当日利用率" readonly>
                          <template slot="suffix">%</template>
                        </el-input>
                      </el-form-item>
                    </el-col>
                  </el-row>
                </el-form>
              </el-col>
            </el-row>
            <el-divider></el-divider>
            <el-row type="flex" align="middle" :gutter="20">
              <el-col :span="16">
                <el-form :model="currentWorkorderTaskRow" size="mini" :show-message="false" label-position="left"
                         label-width="86px">
                  <el-row style="margin-bottom: 5px">
                    <el-col :span="24">
                      <el-form-item label="生产任务" prop="taskName">
                        <el-input v-model="currentWorkorderTaskRow.taskName" placeholder="生产任务" readonly/>
                      </el-form-item>
                    </el-col>
                  </el-row>
                  <el-row style="margin-bottom: 5px">
                    <el-col :span="24">
                      <el-form-item label="任务进度" prop="taskName">
                        <el-progress
                          v-if="parseFloat(((currentWorkorderTaskRow.quantityProduced/currentWorkorderTaskRow.quantity*100).toFixed(2))) >= '100'"
                          :text-inside="true" :stroke-width="26" :percentage="100" status="success"></el-progress>
                        <el-progress v-else :text-inside="true" :stroke-width="26"
                                     :percentage="currentWorkorderTaskRow.quantity ? parseFloat(((currentWorkorderTaskRow.quantityProduced/currentWorkorderTaskRow.quantity*100).toFixed(2))) : 0"></el-progress>
                      </el-form-item>
                    </el-col>
                  </el-row>
                  <el-divider style="margin: 12px 0;"></el-divider>
                  <el-row :gutter="20" style="margin-bottom: 5px">
                    <el-col :span="12">
                      <el-form-item label="程序编号">
                        <el-input v-model="currentMachineryInfo.programCode" placeholder="程序编号" readonly/>
                      </el-form-item>
                      <el-form-item label="程序名称">
                        <el-input v-model="currentMachineryInfo.programName" placeholder="程序名称" readonly/>
                      </el-form-item>
                      <el-form-item label="程序号">
                        <el-input v-model="currentMachineryInfo.programNum" placeholder="程序号" readonly/>
                      </el-form-item>
                    </el-col>
                    <el-col :span="12">
                      <el-form-item label="工艺编号" prop="processCode">
                        <el-input v-model="currentWorkorderTaskRow.processCode" placeholder="工艺编号" readonly/>
                      </el-form-item>
                      <el-form-item label="工艺名称" prop="processName">
                        <el-input v-model="currentWorkorderTaskRow.processName" placeholder="工艺名称" readonly/>
                      </el-form-item>
                      <el-form-item label="工序名称" prop="routeProcessName">
                        <el-input v-model="currentWorkorderTaskRow.routeProcessName" placeholder="工序名称" readonly/>
                      </el-form-item>
                    </el-col>
                  </el-row>
                  <el-row>
                    <el-col :span="24">
                      <el-button v-hasPermi="['mes:pro:workorderimplement:implement']" @click="implementTaskClick" :type="canImplement? 'success' : 'info'" round style="width: 100%" :disabled="!canImplement" :loading="implementLoading">
                        {{btnInfo}}
                      </el-button>
                    </el-col>
                  </el-row>
                </el-form>
              </el-col>
              <el-col :span="8">
                <div class="textwarning">
                  注意事项：<br> 1、请先选择要执行的任务<br> 2、执行任务前一定确保上下料完成<br> 3、时刻注意生产安全
                </div>
              </el-col>
            </el-row>
          </el-col>
        </el-row>
      </el-col>
    </el-row>
  </div>
</template>

<script>
import {listWorkorder} from "@/api/mes/pro/workorder";
import {listAllLine} from "@/api/mes/pro/line";
import {listProductprocess} from "@/api/mes/pro/routeprocess";
import {getProtaskMachineryList, listProtask} from "@/api/mes/pro/protask";
import {getMachinery} from "@/api/mes/dv/machinery";
import {getInfo, implementTask} from "@/api/mes/dv/machine";

export default {
  name: "Workorderimplement",
  dicts: ['mes_order_status', 'mes_machinery_nctype'],
  data() {
    return {
      // 遮罩层
      loading: true,
      tloading: false,
      // 显示搜索条件
      showSearch: true,
      // 总条数
      total: 0,
      // 生产工单表格数据
      workorderList: [],
      currentWorkorderRow: {},
      workorderTaskList: [],
      currentWorkorderTaskRow: {},
      machineryList: [],
      currentMachineryInfo: {},
      machineryInfo: {},
      machineInfo: {},
      // 产线选项
      lineOptions: [],
      // 查询参数
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        workorderCode: null,
        workorderName: null,
        orderSource: null,
        sourceCode: null,
        productId: null,
        productCode: null,
        productName: null,
        productSpc: null,
        unitOfMeasure: null,
        quantity: null,
        quantityProduced: null,
        quantityChanged: null,
        quantityScheduled: null,
        clientId: null,
        clientCode: null,
        clientName: null,
        requestDate: null,
        parentId: null,
        ancestors: null,
        status: 'CONFIRMED',
        lineId: null
      },
      listInterval: null,
      machineInterval: null,
      implementStatus: false
    };
  },
  created() {
    this.getList();
    this.getLine();
  },
  destroyed() {
    clearInterval(this.listInterval);
    clearInterval(this.machineInterval);
  },
  computed: {
    canImplement: function () {
      return this.currentWorkorderTaskRow.taskId && this.currentMachineryInfo.machineryId && this.machineInfo.status === 'stop' && (Date.now() - new Date(this.machineInfo.dataTime).getTime()) <= 60000 && !this.implementLoading;
    },
    implementLoading: function () {
      return this.implementStatus || this.machineInfo.workingCount > 0;
    },
    btnInfo: function () {
      if (!this.currentWorkorderTaskRow.taskId) {
        return '暂无可执行任务';
      }
      if (!this.currentMachineryInfo.machineryId) {
        return '未选择设备';
      }
      if ((Date.now() - new Date(this.machineInfo.dataTime).getTime()) > 60000) {
        return '获取设备状态超时';
      }
      if (this.machineInfo.status === 'run' && this.implementLoading) {
        return '执行任务 ' + (this.machineInfo.workingTaskCode || '') + ' 中...';
      }
      if (this.machineInfo.status !== 'stop') {
        return '设备未就绪';
      }
      if (this.implementLoading) {
        return '执行任务 ' + (this.machineInfo.workingTaskCode || '') + ' 中...';
      }
      return '执行当前生产任务';
    }
  },
  methods: {
    /** 查询生产工单列表 */
    getList() {
      this.currentWorkorderRow = {};
      this.workorderTaskList = [];
      this.currentWorkorderTaskRow = {};
      this.machineryList = [];
      this.machineryInfo = {};
      this.machineInfo = {};
      this.currentMachineryInfo = {};
      if (this.workorderList.length > 0) {
        this.$refs.workorder.setCurrentRow();
      }
      if (this.workorderTaskList.length > 0) {
        this.$refs.workordertask.setCurrentRow();
      }

      clearInterval(this.listInterval);
      clearInterval(this.machineInterval);
      this.loading = true;
      listWorkorder(this.queryParams).then(response => {
        this.workorderList = this.handleTree(response.rows, "workorderId", "parentId");
        this.total = response.total;
        this.loading = false;
        if (this.queryParams.status === 'CONFIRMED') {
          this.listInterval = setInterval(() => {
            listWorkorder(this.queryParams).then(response => {
              this.workorderList = this.handleTree(response.rows, "workorderId", "parentId");
              this.total = response.total;
              this.currentWorkorderRow = this.workorderList.filter(item => item.workorderId == this.currentWorkorderRow.workorderId)[0] || {};
              if (!this.currentWorkorderRow.workorderId) {
                clearInterval(this.machineInterval);
                this.workorderTaskList = [];
                this.currentWorkorderTaskRow = {};
                this.machineryList = [];
                this.machineryInfo = {};
                this.machineInfo = {};
                this.currentMachineryInfo = {};
              }
            });
            if (!!this.currentWorkorderRow.workorderId) {
              listProtask({pageNum: 1, pageSize: 1000000, workorderId: this.currentWorkorderRow.workorderId}).then(response => {
                this.workorderTaskList = response.rows;
                this.currentWorkorderTaskRow = this.workorderTaskList.filter(item => item.taskId == this.currentWorkorderTaskRow.taskId)[0] || {};
              });
            }
          }, 3000);
        }
      });
    },
    /** 查询产线列表 */
    getLine() {
      listAllLine().then(response => {
        this.lineOptions = response.data;
      });
    },
    getGanttTasks() {
      this.tloading = true;
      listProtask({pageNum: 1, pageSize: 1000000, workorderId: this.currentWorkorderRow.workorderId}).then(response => {
        this.workorderTaskList = response.rows;
      }).finally(() => {
        this.tloading = false;
      });
    },
    getMachineryList() {
      getProtaskMachineryList(this.currentWorkorderTaskRow.taskId).then(response => {
        this.machineryList = response.data;
      });
    },
    getMachinery() {
      getMachinery(this.machineryInfo.machineryId).then(response => {
        this.machineryInfo = response.data;
      });
    },
    getMachine() {
      getInfo(this.machineryInfo.machineryId).then(response => {
        this.machineInfo = response.data ? response.data : {};
        if (this.implementStatus && this.machineInfo.workingCount === 0) {
          this.implementStatus = false;
        }
      });
    },
    handleLineChange() {
      this.getList();
    },
    handleMachineryChange(machineryId) {
      clearInterval(this.machineInterval);
      if (!machineryId) {
        this.machineryInfo = {};
        this.machineInfo = {};
        this.currentMachineryInfo = {};
        return;
      }
      this.currentMachineryInfo = this.machineryList.filter(item => item.machineryId == machineryId)[0] || {};
      this.getMachinery();
      this.getMachine();
      this.machineInterval = setInterval(() => {
        this.getMachine();
      }, 3000);
    },
    handleTabClick(tab, event) {
      this.getList();
    },
    handleCurrent(row) {
      if (this.currentWorkorderRow.workorderId === row.workorderId) {
        return;
      }
      clearInterval(this.machineInterval);
      this.currentWorkorderRow = row;
      this.machineryList = [];
      this.currentWorkorderTaskRow = {};
      this.machineryInfo = {};
      this.machineInfo = {};
      this.currentMachineryInfo = {};
      this.getGanttTasks();
    },
    handleTaskCurrent(row) {
      if (this.currentWorkorderTaskRow.taskId === row.taskId) {
        return;
      }
      clearInterval(this.machineInterval);
      this.currentWorkorderTaskRow = row;
      this.machineryInfo = {};
      this.machineInfo = {};
      this.currentMachineryInfo = {};
      this.getMachineryList();
    },
    //获取当前产品对应的生产工艺
    getProcess() {
      listProductprocess(this.form.productId).then(response => {
        this.processOptions = response.data;
      });
    },
    implementTask() {
      this.implementStatus = true;
      implementTask(this.machineryInfo.machineryId, {taskId: this.currentWorkorderTaskRow.taskId}).then(response => {
        this.$modal.msgSuccess(response.msg);
      }).catch(() => {
        this.implementStatus = false;
      })
    },
    implementTaskClick() {
      if (this.currentWorkorderTaskRow.quantityMake >= this.currentWorkorderTaskRow.quantity) {
        this.$modal.confirm('任务可能已加工完是否确认执行？').then(function() {
          this.implementTask();
        }).catch(() => {});
      } else {
        this.implementTask();
      }
    }
  }
};
</script>
<style lang="scss" scoped>
.app-container {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: calc(100vh - 50px);
}

.hasTagsView {
  .app-container {
    height: calc(100vh - 84px);
  }
}

.el-row {
  margin-bottom: 20px;

  &:last-child {
    margin-bottom: 0;
  }
}

.el-form-item--mini.el-form-item {
  margin-bottom: 5px;
}

.el-divider--horizontal {
  margin: 12px 0;
}

.textwarning {
  padding: 8px 16px;
  background-color: #fff6f7;
  border-radius: 4px;
  border-left: 5px solid #fe6c6f;
  margin: 20px 0;
  font-size: 14px;
  color: #fe6c6f;
}
</style>
