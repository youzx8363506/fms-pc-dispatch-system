<template>
  <div class="app-container">
    <el-table :data="routeprocessList">
      <el-table-column label="所属工艺名称" width="150px"  align="center" prop="processName" />
      <el-table-column label="所属工艺编码" width="150px"  align="center" prop="processCode" />
      <el-table-column label="下一道工序" width="150px"  align="center" prop="nextName" />
      <el-table-column label="与下一道工序关系" width="150px" align="center" prop="linkType">
        <template slot-scope="scope">
          <dict-tag :options="dict.type.mes_link_type" :value="scope.row.linkType"/>
        </template>
      </el-table-column>
      <el-table-column label="关键工艺" width="100px" align="center" prop="keyFlag">
        <template slot-scope="scope">
          <dict-tag :options="dict.type.sys_yes_no" :value="scope.row.keyFlag"/>
        </template>
      </el-table-column>
      <el-table-column label="质检确认" width="100px" align="center" prop="isCheck">
        <template slot-scope="scope">
          <dict-tag :options="dict.type.sys_yes_no" :value="scope.row.isCheck"/>
        </template>
      </el-table-column>
      <el-table-column label="准备时间" align="center" prop="defaultPreTime" />
      <el-table-column label="等待时间" align="center" prop="defaultSufTime" />
    </el-table>
    <el-row :gutter="10" v-if="optType !='view'" class="mt10 mb8">
      <el-col :span="1.5">
        <el-button
          type="primary"
          plain
          icon="el-icon-plus"
          size="mini"
          @click="handleAdd"
          v-hasPermi="['mes:pro:protask:add']"
        >新增</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          type="success"
          plain
          icon="el-icon-edit"
          size="mini"
          :disabled="single"
          @click="handleUpdate"
          v-hasPermi="['mes:pro:protask:edit']"
        >修改</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          type="danger"
          plain
          icon="el-icon-delete"
          size="mini"
          :disabled="multiple"
          @click="handleDelete"
          v-hasPermi="['mes:pro:protask:remove']"
        >删除</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          type="warning"
          plain
          icon="el-icon-download"
          size="mini"
          @click="handleExport"
          v-hasPermi="['mes:pro:protask:export']"
        >导出</el-button>
      </el-col>
      <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="protaskList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center" />
      <el-table-column label="任务编号" align="center" width="100px" prop="taskCode" :show-overflow-tooltip="true">
        <template slot-scope="scope">
          <el-button
            size="mini"
            type="text"
            @click="handleView(scope.row)"
          >{{scope.row.taskCode}}</el-button>
        </template>
      </el-table-column>
      <el-table-column label="任务名称" align="center" width="120px" prop="taskName" :show-overflow-tooltip="true"/>
      <el-table-column label="工作中心编号" align="center" width="150px" prop="workstationCode" :show-overflow-tooltip="true"/>
      <el-table-column label="工作中心名称" align="center" width="150px" prop="workstationName" :show-overflow-tooltip="true"/>
      <el-table-column label="排产数量" align="center" prop="quantity" />
      <el-table-column label="已生产数量" align="center" width="100px" prop="quantityProduced" />
      <el-table-column label="开始生产时间" align="center" prop="expectStartTime" width="180">
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.expectStartTime,'{y}-{m}-{d} {h}') }}</span>
        </template>
      </el-table-column>
      <el-table-column label="生产时长" align="center" prop="duration" />
      <el-table-column label="预计完成时间" align="center" prop="expectEndTime" width="180">
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.expectEndTime,'{y}-{m}-{d} {h}') }}</span>
        </template>
      </el-table-column>
      <el-table-column label="显示颜色" align="center" prop="colorCode" >
        <template slot-scope="scope">
          <el-color-picker v-model="scope.row.colorCode" disabled></el-color-picker>
        </template>
      </el-table-column>
      <el-table-column fixed="right" v-if="optType !='view'" label="操作" align="center" width="120px" class-name="small-padding fixed-width">
        <template slot-scope="scope">
          <el-button
            size="mini"
            type="text"
            icon="el-icon-edit"
            @click="handleUpdate(scope.row)"
            v-hasPermi="['mes:pro:protask:edit']"
          >修改</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-delete"
            @click="handleDelete(scope.row)"
            v-hasPermi="['mes:pro:protask:remove']"
          >删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <pagination
      v-show="total>0"
      :total="total"
      :page.sync="queryParams.pageNum"
      :limit.sync="queryParams.pageSize"
      @pagination="getList"
    />

    <!-- 添加或修改生产任务对话框 -->
    <el-dialog :title="title" :visible.sync="open" width="1080px" append-to-body>
      <el-form ref="form" :model="form" :rules="rules" label-width="120px">
        <el-row>
          <el-col :span="12">
            <el-form-item label="工作中心" prop="workstationName">
              <el-input v-model="form.workstationName" placeholder="请选择工作中心" readonly>
                <el-button slot="append" :disabled="tOptType=='view'" icon="el-icon-search" @click="handleWorkstationSelect"></el-button>
              </el-input>
            </el-form-item>
            <WorkstationSelect ref="wsSelect" :processId="processId"  @onSelected="onWorkstationSelected"> </WorkstationSelect>
          </el-col>
          <el-col :span="5">
            <el-form-item label="甘特图显示颜色" prop="colorCode">
                <el-color-picker :disabled="tOptType=='view'" v-model="form.colorCode"></el-color-picker>
            </el-form-item>
          </el-col>
          <el-col :span="7">
            <el-input v-model="form.colorCode" maxlength="7" placeholder="请输入颜色编码在左侧选择颜色" readonly/>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="排产数量" prop="quantity">
              <el-input-number :disabled="tOptType=='view'" :min="1" v-model="form.quantity" placeholder="请输入排产数量" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="8">
            <el-form-item label="开始时间" prop="expectStartTime">
              <el-date-picker clearable :disabled="tOptType=='view'"
                v-model="form.expectStartTime"
                @change="calculateEndTime"
                type="datetime"
                value-format="yyyy-MM-dd HH"
                placeholder="请选择开始生产时间">
              </el-date-picker>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="生产时长" prop="duration">
              <el-input-number :disabled="tOptType=='view'" :min="1" :precision="0" :step="1" v-model="form.duration" @change="calculateEndTime" placeholder="请输入生产时长" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="完成时间" prop="expectEndTime">
              <el-date-picker clearable disabled
                v-model="form.expectEndTime"
                type="datetime"
                value-format="yyyy-MM-dd HH">
              </el-date-picker>
            </el-form-item>
          </el-col>
        </el-row>
        <div v-if="form.taskId">
          <el-divider content-position="center">选择设备</el-divider>
          <el-row :gutter="10" class="mb8">
            <el-col :span="1.5">
              <el-button
                v-if="tOptType!='view'"
                type="primary"
                plain
                icon="el-icon-plus"
                size="mini"
                @click="handleMAdd"
                v-hasPermi="['mes:pro:protask:edit']"
              >新增设备</el-button>
            </el-col>
            <right-toolbar :showSearch.sync="showSearch" @queryTable="getMList"></right-toolbar>
          </el-row>
          <el-table v-loading="mloading" :data="protaskMachineryList">
            <el-table-column label="设备编号" align="center" prop="machineryCode"/>
            <el-table-column label="设备名称" align="center" prop="machineryName"/>
            <el-table-column label="程序编号" align="center" prop="programCode"/>
            <el-table-column label="程序名称" align="center" prop="programName"/>
            <el-table-column label="子程序数量" align="center" prop="subProgramCount">
              <template slot-scope="scope">
                <el-button
                  type="text"
                  @click="handleViewBoms(scope.row)"
                >{{ scope.row.subProgramCount }}
                </el-button>
              </template>
            </el-table-column>
            <el-table-column label="对应宏变量值" align="center" prop="programNum"/>
            <el-table-column label="程序说明" align="center" prop="programDesc"/>
            <el-table-column v-if="tOptType!='view'" label="操作" align="center" width="100px" class-name="small-padding fixed-width">
              <template slot-scope="scope">
                <el-button
                  size="mini"
                  type="text"
                  icon="el-icon-edit"
                  @click="handleMUpdate(scope.row)"
                  v-hasPermi="['mes:pro:protask:edit']"
                >修改</el-button>
                <el-button
                  size="mini"
                  type="text"
                  icon="el-icon-delete"
                  @click="handleMDelete(scope.row)"
                  v-hasPermi="['mes:pro:protask:edit']"
                >删除</el-button>
              </template>
            </el-table-column>
          </el-table>
          <el-dialog title="加工设备信息" v-if="openM" :visible.sync="openM" width="960px" append-to-body>
            <el-form ref="mform" :model="mform" label-width="120px">
              <el-row>
                <el-col :span="12">
                  <el-form-item label="加工设备" prop="machineryName" :rules="[{ required: true, message: '请选择加工设备', trigger: 'change' }]">
                    <el-input v-model="mform.machineryName" placeholder="请选择加工设备" readonly>
                      <el-button slot="append" icon="el-icon-search" @click="handleMachineryAdd"></el-button>
                    </el-input>
                  </el-form-item>
                  <MachinerySelectSingle ref="machinerySelect" :workstationId="form.workstationId" :selectedIds="selectedMachineryIds" @onSelected="onMachineryAdd"></MachinerySelectSingle>
                </el-col>
                <el-col :span="12">
                  <el-form-item label="程序编码" prop="programCode" :rules="[{ required: true, message: '请选择程序', trigger: 'change' }]">
                    <el-input v-model="mform.programCode" placeholder="请选择程序" readonly>
                      <el-button slot="append" icon="el-icon-search" @click="handleMachineryProgramAdd"></el-button>
                    </el-input>
                  </el-form-item>
                  <Program ref="machineryProgramSelect" :productId="productId" :routeProcessId="routeProcessId" :machineryId="mform.machineryId" @onSelected="onMachineryProgramAdd"></Program>
                </el-col>
              </el-row>
              <el-row>
                <el-col :span="12">
                  <el-form-item label="程序名称" prop="programName">
                    <el-input v-model="mform.programName" placeholder="请选择程序" readonly/>
                  </el-form-item>
                </el-col>
                <el-col :span="12">
                  <el-form-item label="宏变量" prop="programNum">
                    <el-input v-model="mform.programNum" placeholder="请选择程序" readonly/>
                  </el-form-item>
                </el-col>
              </el-row>
              <el-row>
                <el-col :span="12">
                  <el-form-item label="程序说明" prop="programDesc">
                    <el-input type="textarea" v-model="mform.programDesc" placeholder="请选择程序" readonly/>
                  </el-form-item>
                </el-col>
              </el-row>
            </el-form>
            <div slot="footer" class="dialog-footer">
              <el-button type="primary" @click="submitMForm">确 定</el-button>
              <el-button @click="openM = false">取 消</el-button>
            </div>
          </el-dialog>
          <el-dialog title="子程序信息" v-if="openB" :visible.sync="openB" width="960px" append-to-body>
            <el-table v-loading="bloading" :data="protaskBomList">
              <el-table-column label="产品编号" align="center" prop="workorderBomCode"/>
              <el-table-column label="产品名称" align="center" prop="workorderBomName"/>
              <el-table-column label="子程序编号" align="center" prop="programCode"/>
              <el-table-column label="子程序名称" align="center" prop="programName"/>
              <el-table-column label="子程序号" align="center" prop="programNum"/>
              <el-table-column label="程序说明" align="center" prop="programDesc"/>
            </el-table>
          </el-dialog>
        </div>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button v-if="tOptType!='view'" type="primary" @click="submitForm">确 定</el-button>
        <el-button @click="cancel">取 消</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import {
  listProtask,
  getProtask,
  delProtask,
  addProtask,
  updateProtask,
  getProtaskMachineryList,
  getProtaskMachinery,
  addProtaskMachinery,
  delProtaskMachinery,
  getProtaskBoms,
  updateProtaskMachinery
} from "@/api/mes/pro/protask";
import WorkstationSelect from "@/components/workstationSelect/simpletableSingle.vue"
import MachinerySelectSingle from "@/components/machinerySelect/single.vue";
import Program from "./program.vue";
import {getRouteprocess} from "@/api/mes/pro/routeprocess";
import {listWorkorderbom} from "@/api/mes/pro/workorderbom";
export default {
  name: "Protask",
  dicts: ['mes_link_type','sys_yes_no'],
  components: {WorkstationSelect, MachinerySelectSingle, Program},
  data() {
    return {
      // 遮罩层
      loading: true,
      tOptType: undefined,
      mloading: false,
      bloading: false,
      // 选中数组
      ids: [],
      // 非单个禁用
      single: true,
      // 非多个禁用
      multiple: true,
      // 显示搜索条件
      showSearch: true,
      // 总条数
      total: 0,
      // 生产任务表格数据
      protaskList: [],
      // 弹出层标题
      title: "",
      // 是否显示弹出层
      open: false,
      openM: false,
      openB: false,
      // 查询参数
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        taskCode: null,
        taskName: null,
        workorderId: this.workorderId,
        workorderCode: null,
        workorderName: null,
        workstationId: null,
        workstationCode: null,
        workstationName: null,
        routeId: this.routeId,
        processId: this.processId,
        processCode: null,
        processName: null,
        routeProcessId: this.routeProcessId,
        routeProcessName: null,
        itemId: null,
        itemCode: null,
        itemName: null,
        specification: null,
        unitOfMeasure: null,
        quantity: null,
        quantityProduced: null,
        quantityChanged: null,
        clientId: null,
        clientCode: null,
        clientName: null,
        clientNick: null,
        startTime: null,
        duration: null,
        endTime: null,
        colorCode: null,
        requestDate: null,
      },
      // 表单参数
      form: {},
      mform: {},
      // 表单校验
      rules: {
        workstationName: [
          { required: true, message: "工作中心不能为空", trigger: "blur" }
        ],
        quantity: [
          { required: true, message: "排产数量不能为空", trigger: "blur" }
        ],
        startTime: [
          { required: true, message: "请选择开始生产日期",trigger: "blur"}
        ],
        duration: [
          { required: true, message: "清输入估算的生产用时",trigger: "blur"}
        ]
      },
      protaskMachineryList: [],
      selectedMachineryIds: [],
      canAdd: true,
      protaskBomList: [],
      routeprocessList: []
    };
  },
  props:{
    canOperation: null,
    productId: null,
    workorderId: null,
    colorCode: null,
    routeId: null,
    routeProcessId: null,
    routeProcessName: null,
    processId: null,
    optType: null
  },
  created() {
    this.getRouteProcess();
    this.getList();
  },
  methods: {
    /** 查询生产工艺 */
    getRouteProcess() {
      getRouteprocess(this.routeProcessId).then(response => {
        this.routeprocessList.push(response.data);
      });
    },
    /** 查询生产任务列表 */
    getList() {
      this.loading = true;
      listProtask(this.queryParams).then(response => {
        this.protaskList = response.rows;
        this.total = response.total;
      }).finally(() => {
        this.loading = false;
      });
    },
    getMList() {
      this.mloading = true;
      getProtaskMachineryList(this.form.taskId).then(response => {
        this.protaskMachineryList = response.data;
        this.selectedMachineryIds = this.protaskMachineryList.map(item => item.machineryId);
      }).finally(() => {
        this.mloading = false;
      });
    },
    //计算结束时间
    calculateEndTime(){
      if(this.form.expectStartTime !=null && this.form.duration !=null){
          let parts = this.form.expectStartTime.split(' ');
          let startDate = new Date(parts[0]);
          startDate = startDate.getFullYear() + '-'
              + (startDate.getMonth()+1) + '-'
              + startDate.getDate() + ' '
                  + parts[1].split(':')[0] + ':'
                  + '00' + ':'
                  + '00';
          this.form.expectStartTime = startDate;
          startDate = Date.parse(new Date(startDate))/1000;
          startDate += (3600)* 8 * this.form.duration; //这里以8小时为一个单位
          let endDate = new Date(parseInt(startDate) * 1000);
          this.form.expectEndTime =endDate.getFullYear() + '-'
                        + (endDate.getMonth()+1) + '-'
                        + endDate.getDate() + ' '
                          + endDate.getHours() + ':'
                          + endDate.getMinutes() + ':'
                          + endDate.getSeconds();


      }
    },
    // 取消按钮
    cancel() {
      this.open = false;
      this.reset();
    },
    // 表单重置
    reset() {
      this.form = {
        taskId: null,
        taskCode: null,
        taskName: null,
        productId: this.productId,
        workorderId: this.workorderId,
        workorderCode: null,
        workorderName: null,
        workstationId: null,
        workstationCode: null,
        workstationName: null,
        routeId: this.routeId,
        processId: this.processId,
        processCode: null,
        processName: null,
        routeProcessId: this.routeProcessId,
        routeProcessName: this.routeProcessName,
        itemId: null,
        itemCode: null,
        itemName: null,
        specification: null,
        unitOfMeasure: null,
        quantity: null,
        quantityProduced: null,
        quantityChanged: null,
        clientId: null,
        clientCode: null,
        clientName: null,
        clientNick: null,
        expectStartTime: null,
        duration: null,
        expectEndTime: null,
        colorCode: this.colorCode,
        requestDate: null,
        remark: null,
        attr1: null,
        attr2: null,
        attr3: null,
        attr4: null,
        createBy: null,
        createTime: null,
        updateBy: null,
        updateTime: null
      };
      this.canAdd = true;
      this.resetForm("form");
    },
    // 表单重置
    mreset() {
      this.mform = {
        recordId: null,
        taskId: this.form.taskId,
        taskCode: null,
        machineryId: null,
        machineryCode: null,
        machineryName: null,
        programId: null,
        programCode: null,
        programName: null,
        programFile: null,
        programNum: null,
        programDesc: null,
        programUrl: null,
        subProgramCount: null,
        createBy: null,
        createTime: null,
        updateBy: null,
        updateTime: null
      };
      this.resetForm("mform");
    },
    /** 搜索按钮操作 */
    handleQuery() {
      this.queryParams.pageNum = 1;
      this.getList();
    },
    /** 重置按钮操作 */
    resetQuery() {
      this.resetForm("queryForm");
      this.handleQuery();
    },
    // 多选框选中数据
    handleSelectionChange(selection) {
      this.ids = selection.map(item => item.taskId)
      this.single = selection.length!==1
      this.multiple = !selection.length
    },
    /** 修改按钮操作 */
    handleView(row) {
      this.reset();
      const taskId = row.taskId || this.ids
      getProtask(taskId).then(response => {
        this.form = response.data;
        this.open = true;
        this.title = "查看生产任务";
        this.tOptType = "view";
        this.getMList();
      });
    },
    /** 新增按钮操作 */
    handleAdd() {
      if (!this.canOperation) {
        this.$modal.msgWarning("工单产品发生变化请先保存工单后再操作");
        return;
      }
      this.reset();
      this.open = true;
      this.title = "添加生产任务";
      this.tOptType = "add";
    },
    /** 修改按钮操作 */
    handleUpdate(row) {
      this.reset();
      const taskId = row.taskId || this.ids
      getProtask(taskId).then(response => {
        this.form = response.data;
        // this.form.expectStartTime = new Date(response.data.startTime);
        // this.form.expectEndTime = new Date(response.data.endTime);
        this.open = true;
        this.title = "修改生产任务";
        this.tOptType="edit";
        this.getMList();
      });
    },
    /** 提交按钮 */
    submitForm() {
      this.$refs["form"].validate(valid => {
        if (valid) {
          if (this.form.taskId != null) {
            updateProtask(this.form).then(response => {
              this.$modal.msgSuccess("修改成功");
              // this.open = false;
              this.canAdd = true;
              this.getMList();
              this.getList();
            });
          } else {
            addProtask(this.form).then(response => {
              this.$modal.msgSuccess("新增成功");
              // this.open = false;
              this.form.taskId = response.data;
              this.getMList();
              this.getList();
            });
          }
        }
      });
    },
    /** 删除按钮操作 */
    handleDelete(row) {
      const taskIds = row.taskId || this.ids;
      this.$modal.confirm('是否确认删除生产任务编号为"' + taskIds + '"的数据项？').then(function() {
        return delProtask(taskIds);
      }).then(() => {
        this.getList();
        this.$modal.msgSuccess("删除成功");
      }).catch(() => {});
    },
    /** 导出按钮操作 */
    handleExport() {
      this.download('mes/pro/protask/export', {
        ...this.queryParams
      }, `protask_${new Date().getTime()}.xlsx`)
    },
    handleWorkstationSelect(){
      this.$refs.wsSelect.showFlag = true;
    },
    onWorkstationSelected(row){
      if(row != undefined && row != null){
        this.canAdd = !this.form.taskId || this.form.workstationId === row.workstationId;
        this.form.workstationId = row.workstationId;
        this.form.workstationCode = row.workstationCode;
        this.form.workstationName = row.workstationName;
      }
    },
    //设备资源选择弹出
    handleMachineryAdd(){
      this.$refs.machinerySelect.showFlag = true;
    },
    //设备资源程序选择弹出
    handleMachineryProgramAdd(){
      if (!this.mform.machineryId) {
        this.$modal.msgWarning("请先选择加工设备");
        return;
      }
      this.$refs.machineryProgramSelect.getList();
      this.$refs.machineryProgramSelect.showFlag = true;
    },
    //设备资源选择回调
    onMachineryAdd(rows){
      this.mform.machineryId = rows.machineryId;
      this.mform.machineryCode = rows.machineryCode;
      this.mform.machineryName = rows.machineryName;
      this.mform.programId = null;
      this.mform.programCode = null;
      this.mform.programName = null;
      this.mform.programFile = null;
      this.mform.programNum = null;
      this.mform.programDesc = null;
      this.mform.programUrl = null;
    },
    onMachineryProgramAdd(rows){
      this.mform.programId = rows.id;
      this.mform.programCode = rows.programCode;
      this.mform.programName = rows.programName;
      this.mform.programFile = rows.programFile;
      this.mform.programNum = rows.programNum;
      this.mform.programDesc = rows.programDesc;
      this.mform.programUrl = rows.programUrl;
    },
    handleMAdd() {
      if (!this.canAdd) {
        this.$modal.msgWarning("工作中心发生变化请先保存后再操作");
        return;
      }
      this.mreset();
      this.openM = true;
    },
    handleMUpdate(row) {
      if (!this.canAdd) {
        this.$modal.msgWarning("工作中心发生变化请先保存后再操作");
        return;
      }
      this.mreset();
      const recordId = row.recordId
      getProtaskMachinery(recordId).then(response => {
        this.mform = response.data;
        this.openM = true;
      });
    },
    /** 删除按钮操作 */
    handleMDelete(row) {
      const ids = row.recordId;
      this.$modal.confirm('是否确认删除设备"' + row.machineryCode + '"的数据项？').then(function() {
        return delProtaskMachinery(ids);
      }).then(() => {
        this.getMList();
        this.$modal.msgSuccess("删除成功");
      });
    },
    handleViewBoms(row) {
      this.openB = true;
      this.bloading = true;
      getProtaskBoms(row.recordId).then(response => {
        this.protaskBomList = response.data;
        let ids = this.protaskBomList.map(item => item.workorderBomId);
        listWorkorderbom({pageNum: 1, pageSize: 1000000, workorderId: this.workorderId}).then(response2 => {
          (response2.rows).forEach(item => {
            if (!ids.includes(item.itemId)) {
              this.protaskBomList.push({
                workorderBomCode: item.itemCode,
                workorderBomName: item.itemName
              })
            }
          });
        });
      }).finally(() => {
        this.bloading = false;
      });
    },
    submitMForm() {
      this.$refs["mform"].validate(valid => {
        if (valid) {
          if (this.mform.recordId != null) {
            updateProtaskMachinery(this.mform).then(response => {
              this.$modal.msgSuccess("修改成功");
              this.openM = false;
              this.getMList();
            });
          } else {
            addProtaskMachinery(this.mform).then(response => {
              this.$modal.msgSuccess("新增成功");
              this.openM = false;
              this.getMList();
            });
          }
        }
      });
    }
  }
};
</script>
