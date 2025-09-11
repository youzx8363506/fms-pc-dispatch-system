<template>
  <div>
    <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" v-show="showSearch" label-width="68px">
      <el-form-item label="所属工艺" prop="processName">
        <el-select v-model="queryParams.processId" placeholder="请选择工艺" clearable>
          <el-option
            v-for="item in processOptions"
            :key="item.processId"
            :label="item.processName"
            :value="item.processId"
          ></el-option>
        </el-select>
      </el-form-item>
      <el-form-item label="程序编号" prop="programCode">
        <el-input
          v-model="queryParams.programCode"
          placeholder="请输入程序编号"
          clearable
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="程序名称" prop="programName">
        <el-input
          v-model="queryParams.programName"
          placeholder="请输入程序名称"
          clearable
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="el-icon-search" size="mini" @click="handleQuery" :loading="loading">搜索
        </el-button>
        <el-button icon="el-icon-refresh" size="mini" @click="resetQuery" :loading="loading">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button
          type="primary"
          plain
          icon="el-icon-plus"
          size="mini"
          @click="handleAdd"
          v-hasPermi="['mes:dv:program:choice']"
        >新增
        </el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          type="danger"
          plain
          icon="el-icon-delete"
          size="mini"
          :disabled="multiple"
          @click="handleDelete"
          v-hasPermi="['mes:dv:program:choice']"
        >删除
        </el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          type="warning"
          plain
          icon="el-icon-download"
          size="mini"
          @click="handleExport"
          v-hasPermi="['mes:dv:program:choice']"
        >导出
        </el-button>
      </el-col>
      <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="programList"
              default-expand-all
              row-key="id"
              :tree-props="{children: 'programItems', hasChildren: 'hasChildren'}"
              @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center"
                       :selectable="(row,index) => {return row.parentId == 0}"/>
      <el-table-column label="所属工艺" align="center" prop="processName"/>
      <el-table-column label="所属工序" align="center" prop="routeProcessName"/>
      <el-table-column label="程序编号" align="center" prop="programCode">
        <template slot-scope="scope">
          <el-button
            v-if="scope.row.parentId == 0"
            type="text"
            @click="handleView(scope.row)"
            v-hasPermi="['mes:dv:program:query']"
          >{{ scope.row.programCode }}
          </el-button>
          <span v-else>{{ scope.row.programCode }}</span>
        </template>
      </el-table-column>
      <el-table-column label="程序名称" align="center" prop="programName"/>
      <el-table-column label="程序文件" align="center" prop="programFile">
        <!--        <template slot-scope="scope">-->
        <!--          <el-link :href="scope.row.programUrl.includes('http') ? scope.row.programUrl : `${baseUrl}${scope.row.programUrl}`" :underline="false" target="_blank" v-if="scope.row.programUrl">-->
        <!--            <span class="el-icon-document"> {{ scope.row.programFile }} </span>-->
        <!--          </el-link>-->
        <!--        </template>-->
      </el-table-column>
      <el-table-column label="程序号" align="center" prop="programNum"/>
      <el-table-column label="程序说明" align="center" prop="programDesc"/>
      <el-table-column label="产品名称" align="center" prop="productName"/>
      <el-table-column label="标准人时" width="120px" align="center">
        <template slot-scope="scope">
          {{ formatTime(scope.row.standardManualTime) }}
        </template>
      </el-table-column>
      <el-table-column label="标准机时" width="120px" align="center">
        <template slot-scope="scope">
          {{ formatTime(scope.row.standardMachineTime) }}
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" class-name="small-padding fixed-width" width="190px">
        <template slot-scope="scope">
          <el-button
            v-if="scope.row.parentId == 0"
            size="mini"
            type="text"
            icon="el-icon-edit"
            @click="handleUpdate(scope.row)"
            v-hasPermi="['mes:dv:program:edit']"
          >修改
          </el-button>
          <el-button
            v-if="scope.row.parentId == 0"
            size="mini"
            type="text"
            icon="el-icon-delete"
            @click="handleDelete(scope.row)"
            v-hasPermi="['mes:dv:program:choice']"
          >删除
          </el-button>
          <el-button
            :loading="requesting"
            size="mini"
            type="text"
            icon="el-icon-edit"
            @click="sendProgramToCnc(scope.row)"
            v-hasPermi="['mes:machine:machine:iot']"
          >下发至CNC
          </el-button>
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

    <!-- 添加或修改程序对话框 -->
    <el-dialog :title="title" :visible.sync="open" width="960px" append-to-body>
      <el-form ref="form" :model="form" :rules="rules" label-width="100px">
        <el-row>
          <el-col :span="8">
            <el-form-item label="程序编码" prop="programCode">
              <el-input v-model="form.programCode" placeholder="请输入程序编码" :readonly="optType=='view'"/>
            </el-form-item>
          </el-col>
          <el-col :span="4">
            <el-form-item label-width="80">
              <el-switch v-model="autoGenFlag"
                         active-color="#13ce66"
                         active-text="自动生成"
                         @change="handleAutoGenChange(autoGenFlag)" v-if="optType != 'view'">
              </el-switch>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="程序名称" prop="programName">
              <el-input v-model="form.programName" placeholder="请输入程序名称" :readonly="optType=='view'"/>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="程序号" prop="programNum">
              <el-input-number v-model="form.programNum" controls-position="right" placeholder="请输入程序号" :min="0"
                               :max="10000" :disabled="optType=='view'"/>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="产品编码" prop="productName">
              <el-input v-model="form.productName" readonly="readonly" placeholder="请选择产品">
                <el-button slot="append" @click="handleSelectProduct" icon="el-icon-search"
                           :disabled="optType=='view'"></el-button>
              </el-input>
            </el-form-item>
            <ItemSelect ref="itemSelect" @onSelected="onItemSelected"/>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="所属工艺" prop="processId">
              <el-select v-model="form.processId" placeholder="请选择工艺" :disabled="optType=='view'"
                         @change="processIdChange">
                <el-option
                  v-for="item in processOptions"
                  :key="item.processId"
                  :label="item.processName"
                  :value="item.processId"
                ></el-option>
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="所属工序" prop="routeProcessId">
              <el-select v-model="form.routeProcessId" placeholder="请选择工序" :disabled="optType=='view'">
                <el-option
                  v-for="item in routeProcessOptions"
                  :key="item.recordId"
                  :label="item.name"
                  :value="item.recordId"
                ></el-option>
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="程序文件" prop="programUrl">
              <el-input v-model="form.programFile" readonly v-show="false"/>
              <el-link :href="form.programUrl.includes('http') ? form.programUrl : `${baseUrl}${form.programUrl}`"
                       :underline="false" target="_blank" v-if="optType=='view'">
                <span class="el-icon-document"> {{ form.programFile }} </span>
              </el-link>
              <FileUpload :value="form.programUrl" :limit="1" :file-size="10" :file-type="fileType"
                          @input="handleFileChange" v-else/>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="程序内容" prop="programCon">
              <el-input v-model="form.programCon" type="textarea" :autosize="{maxRows: 5}" readonly/>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="程序说明" prop="programDesc">
              <el-input v-model="form.programDesc" type="textarea" placeholder="请输入内容"
                        :readonly="optType=='view'"/>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="图纸号" prop="drawingNum">
              <el-input v-model="form.drawingNum" :readonly="optType=='view'" placeholder="请输入图纸号"/>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="图纸名称" prop="drawingName">
              <el-input v-model="form.drawingName" :readonly="optType=='view'" placeholder="图纸名称"/>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="图纸附件" prop="drawingUrl">
              <el-input v-model="form.drawingUrl" readonly v-show="false"/>
              <div v-if="optType=='view'">
                <el-link :href="form.drawingUrl.includes('http') ? form.drawingUrl : `${baseUrl}${form.drawingUrl}`"
                         :underline="false" target="_blank" v-if="form.drawingUrl">
                <span
                  class="el-icon-document"> {{
                    form.drawingUrl.split('/')[form.drawingUrl.split('/').length - 1]
                  }} </span>
                </el-link>
              </div>
              <FileUpload :value="form.drawingUrl" :limit="1" :file-size="10" :file-type="fileType"
                          @input="handleDrowFileChange" v-else/>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="标准人时">
              <el-input 
                v-model="form.standardManualTimeDisplay"
                placeholder="支持HH:mm:ss、MM:ss或秒数"
                @blur="handleStandardManualTimeChange"
                @input="handleStandardManualTimeInput"
                :readonly="optType=='view'"
                clearable
              />
              <span class="input-help">支持多种格式：01:30:45、30:45、3600等</span>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="标准机时">
              <el-input 
                v-model="form.standardMachineTimeDisplay"
                placeholder="支持HH:mm:ss、MM:ss或秒数"
                @blur="handleStandardMachineTimeChange"
                @input="handleStandardMachineTimeInput"
                :readonly="optType=='view'"
                clearable
              />
              <span class="input-help">支持多种格式：01:30:45、30:45、3600等</span>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <ProgramItem v-if="open" ref="item" :optType="optType" :programId="form.id"
                   :processId="form.processId"></ProgramItem>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" @click="submitForm" v-if="optType!='view'">确 定</el-button>
        <el-button @click="cancel">取 消</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import {
  addProgram,
  delProgram,
  getMachineryPrograms,
  getProgram,
  getProgramCon,
  updateProgram
} from "@/api/mes/dv/program";
import ProgramItem from "./item.vue";
import {sendProgramToCnc} from "@/api/mes/dv/machine";
import {genCode} from "@/api/system/autocode/rule";
import ItemSelect from "@/components/itemSelect/single.vue";
import {listProductprocess, listRouteprocess} from "@/api/mes/pro/routeprocess";

export default {
  name: "MachineryProgram",
  components: {ProgramItem, ItemSelect},
  data() {
    return {
      baseUrl: process.env.VUE_APP_BASE_API,
      //自动生成编码
      autoGenFlag: false,
      optType: undefined,
      // 遮罩层
      loading: false,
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
      // 程序表格数据
      programList: [],
      //工艺选项
      processOptions: [],
      //工序选项
      routeProcessOptions: [],
      // 弹出层标题
      title: "",
      // 是否显示弹出层
      open: false,
      // 查询参数
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        programCode: null,
        programName: null,
        programFile: null,
        programUrl: null,
        programNum: null,
        programDesc: null,
        programCon: null,
        parentId: 0,
        processId: null,
        processCode: null,
        processName: null,
      },
      // 表单参数
      form: {
        standardManualTimeDisplay: "",
        standardMachineTimeDisplay: ""
      },
      // 表单校验
      rules: {
        programCode: [
          {required: true, message: "程序编码不能为空", trigger: "blur"}
        ],
        programName: [
          {required: true, message: "程序名称不能为空", trigger: "blur"}
        ],
        programNum: [
          {required: true, message: "程序号不能为空", trigger: "blur"}
        ],
        programUrl: [
          {required: true, message: "程序文件不能为空", trigger: "change"}
        ],
        processId: [
          {required: true, message: "所属工艺不能为空", trigger: "change"}
        ],
        productName: [
          {required: true, message: "产品不能为空", trigger: "change"}
        ],
        routeProcessId: [
          {required: true, message: "工序不能为空", trigger: "change"}
        ]
      },
      fileType: ['*'],
      showFlag: false,
      squeryParams: {
        pageNum: 1,
        pageSize: 10,
        programCode: null,
        programName: null,
        programFile: null,
        programUrl: null,
        programNum: null,
        programDesc: null,
        programCon: null,
        parentId: 0,
        processId: null,
        processCode: null,
        processName: null,
      },
      requesting: false
    };
  },
  props: {
    machineryId: undefined
  },
  created() {
    this.getList();
  },
  methods: {
    /** 查询程序列表 */
    getList() {
      if (this.loading) {
        return;
      }
      this.loading = true;
      getMachineryPrograms(this.machineryId, this.queryParams).then(response => {
        this.programList = this.handleTree(response.rows, 'id', 'parentId', 'programItems');
        this.total = response.total;
        this.loading = false;
      }).finally(() => {
        this.loading = false;
      });
    },
    //查询工艺信息
    getProcess() {
      this.processOptions = [];
      this.routeProcessOptions = [];
      listProductprocess(this.form.productId).then(response => {
        let processIds = [];
        response.data.forEach(item => {
          let obj = {
            processId: item.processId,
            processCode: item.processCode,
            processName: item.processName,
          };
          if (!processIds.includes(item.processId)) {
            this.processOptions.push(obj);
          }
          processIds.push(item.processId);
        });
      });
    },
    processIdChange(val) {
      this.routeProcessOptions = [];
      this.form.routeProcessId = null;
      listRouteprocess({processId: this.form.processId}).then(response => {
        this.routeProcessOptions = response.rows;
      });
    },
    // 取消按钮
    cancel() {
      this.open = false;
      this.optType = undefined;
      this.reset();
    },
    // 表单重置
    reset() {
      this.form = {
        id: null,
        machineryId: this.machineryId,
        parentId: 0,
        programCode: null,
        programName: null,
        programFile: null,
        programUrl: null,
        programNum: null,
        programDesc: null,
        programCon: null,
        drawingNum: null,
        drawingName: null,
        drawingUrl: null,
        productId: null,
        productCode: null,
        productName: null,
        processId: null,
        processCode: null,
        processName: null,
        routeProcessId: null,
        routeProcessName: null,
        standardManualTime: 0,
        standardMachineTime: 0,
        standardManualTimeDisplay: "",
        standardMachineTimeDisplay: "",
        createBy: null,
        createTime: null,
        updateBy: null,
        updateTime: null
      };
      this.autoGenFlag = false;
      this.resetForm("form");
      this.routeProcessOptions = [];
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
      this.ids = selection.map(item => item.id)
      this.single = selection.length !== 1
      this.multiple = !selection.length
    },
    // 查询明细按钮操作
    handleView(row) {
      this.reset();
      const programId = row.id || this.ids;
      getProgram(programId).then(response => {
        // 不能直接赋值 this.form = response.data，会破坏响应式绑定
        // 使用Object.assign合并数据，保持响应式字段
        Object.assign(this.form, response.data);
        this.form.programItems = !!row.programItems;
        // 确保标准工时字段有默认值
        this.form.standardManualTime = this.form.standardManualTime || 0;
        this.form.standardMachineTime = this.form.standardMachineTime || 0;
        // 设置标准工时显示字段
        this.form.standardManualTimeDisplay = this.formatTime(this.form.standardManualTime);
        this.form.standardMachineTimeDisplay = this.formatTime(this.form.standardMachineTime);
        this.open = true;
        this.title = "查看程序信息";
        this.optType = "view";
        this.getProcess();
        listRouteprocess({processId: this.form.processId}).then(response => {
          this.routeProcessOptions = response.rows;
        });
      });
    },
    /** 修改按钮操作 */
    handleUpdate(row) {
      this.reset();
      const programId = row.id || this.ids
      getProgram(programId).then(response => {
        // 不能直接赋值 this.form = response.data，会破坏响应式绑定
        // 使用Object.assign合并数据，保持响应式字段
        Object.assign(this.form, response.data);
        // 确保标准工时字段有默认值
        this.form.standardManualTime = this.form.standardManualTime || 0;
        this.form.standardMachineTime = this.form.standardMachineTime || 0;
        // 设置标准工时显示字段 - 如果是0则设为空字符串便于输入
        if (this.form.standardManualTime > 0) {
          this.form.standardManualTimeDisplay = this.formatTime(this.form.standardManualTime);
        } else {
          this.form.standardManualTimeDisplay = "";
        }
        if (this.form.standardMachineTime > 0) {
          this.form.standardMachineTimeDisplay = this.formatTime(this.form.standardMachineTime);
        } else {
          this.form.standardMachineTimeDisplay = "";
        }
        this.open = true;
        this.title = "修改程序";
        this.optType = "edit";
        this.getProcess();
        listRouteprocess({processId: this.form.processId}).then(response => {
          this.routeProcessOptions = response.rows;
        });
      });
    },
    /** 新增按钮操作 */
    handleAdd() {
      this.reset();
      this.open = true;
      this.title = "添加程序";
      this.optType = "add";
    },
    /** 提交按钮 */
    submitForm() {
      this.$refs["form"].validate(valid => {
        if (valid) {
          this.form.routeProcessName = this.routeProcessOptions.filter(item => item.recordId === this.form.routeProcessId)[0].name || null;
          if (this.form.id != null) {
            updateProgram(this.form).then(response => {
              this.$modal.msgSuccess("修改成功");
              this.open = false;
              this.getList();
            });
          } else {
            this.form.programItems = this.$refs["item"].programList;
            addProgram(this.form).then(response => {
              this.$modal.msgSuccess("新增成功");
              this.open = false;
              this.getList();
            });
          }
        }
      });
    },
    /** 导出按钮操作 */
    handleExport() {
      this.download('mes/dv/program/export', {
        ...this.queryParams
      }, `program_${new Date().getTime()}.xlsx`)
    },
    //自动生成编码
    handleAutoGenChange(autoGenFlag) {
      if (autoGenFlag) {
        genCode('PROGRAM_CODE').then(response => {
          this.form.programCode = response;
        });
      } else {
        this.form.programCode = null;
      }
    },
    handleFileChange(files) {
      if (files && files.length > 0) {
        let file = files[files.length - 1];
        this.form.programUrl = file.url;
        this.form.programFile = file.fileName;
        getProgramCon(this.form.programUrl).then(response => {
          this.form.programCon = response;
        })
      } else {
        this.form.programUrl = null;
        this.form.programCon = null;
        this.form.programFile = null;
      }
    },
    handleDrowFileChange(files) {
      if (files && files.length > 0) {
        let file = files[files.length - 1];
        this.form.drawingUrl = file.url;
      } else {
        this.form.drawingUrl = null;
      }
    },
    handleDelete(row) {
      const programId = row.id || this.ids.join(',');
      const machineryId = this.machineryId;
      this.$modal.confirm('是否确认删除操作步骤？').then(function () {
        return delProgram(machineryId, {programId: programId});
      }).then(() => {
        this.getList();
        this.$modal.msgSuccess("删除成功");
      });
    },
    sendProgramToCnc(row) {
      if (this.requesting) {
        return;
      }
      this.requesting = true;
      sendProgramToCnc(this.machineryId, {programId: row.id}).then(response => {
        this.$modal.msgSuccess("下发成功");
      }).finally(() => {
        this.requesting = false;
      });
    },
    handleSelectProduct() {
      this.$refs.itemSelect.showFlag = true;
    },
    //物料选择弹出框
    onItemSelected(obj) {
      if (!!obj) {
        this.form.productId = obj.itemId;
        this.form.productCode = obj.itemCode;
        this.form.productName = obj.itemName;
        this.form.processId = null;
        this.form.routeProcessId = null;
        this.getProcess();
      }
    },
    // 处理标准人时输入
    handleStandardManualTimeInput(value) {
      console.log('标准人时输入：', value);
      console.log('当前表单状态：', this.form);
      console.log('optType：', this.optType);
    },
    // 处理标准机时输入  
    handleStandardMachineTimeInput(value) {
      console.log('标准机时输入：', value);
      console.log('当前表单状态：', this.form);
      console.log('optType：', this.optType);
    },
    // 处理标准人时改变
    handleStandardManualTimeChange() {
      const seconds = this.parseTimeStringToSeconds(this.form.standardManualTimeDisplay);
      this.form.standardManualTime = seconds;
      console.log('标准人时转换：', this.form.standardManualTimeDisplay, '->', seconds);
    },
    // 处理标准机时改变
    handleStandardMachineTimeChange() {
      const seconds = this.parseTimeStringToSeconds(this.form.standardMachineTimeDisplay);
      this.form.standardMachineTime = seconds;
      console.log('标准机时转换：', this.form.standardMachineTimeDisplay, '->', seconds);
    },
    // 格式化秒为时间显示格式
    formatTime(seconds) {
      if (!seconds || seconds <= 0) {
        return "00:00:00";
      }
      const hours = Math.floor(seconds / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      const secs = seconds % 60;
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    },
    // 格式化时间字符串为秒数
    parseTimeStringToSeconds(timeString) {
      if (!timeString || timeString === '00:00:00') return 0;
      try {
        // 移除可能的空格和特殊字符
        const cleanedTime = timeString.trim();
        const parts = cleanedTime.split(':');
        if (parts.length === 3) {
          const hours = Math.max(0, parseInt(parts[0]) || 0);
          const minutes = Math.max(0, Math.min(59, parseInt(parts[1]) || 0));
          const seconds = Math.max(0, Math.min(59, parseInt(parts[2]) || 0));
          return hours * 3600 + minutes * 60 + seconds;
        } else if (parts.length === 2) {
          // 支持 MM:SS 格式
          const minutes = Math.max(0, Math.min(59, parseInt(parts[0]) || 0));
          const seconds = Math.max(0, Math.min(59, parseInt(parts[1]) || 0));
          return minutes * 60 + seconds;
        } else if (parts.length === 1 && !isNaN(cleanedTime)) {
          // 支持纯数字秒数输入
          return Math.max(0, parseInt(cleanedTime));
        }
      } catch (e) {
        console.warn('时间字符串格式解析失败:', timeString);
      }
      return 0;
    }
  }
};
</script>

<style scoped>
.input-help {
  font-size: 12px;
  color: #999;
  margin-left: 8px;
}
</style>
