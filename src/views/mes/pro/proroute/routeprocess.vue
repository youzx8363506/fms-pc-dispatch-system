<template>
  <div class="app-container">
    <el-row :gutter="10" v-if="optType !='view'" class="mb8">
      <el-col :span="1.5">
        <el-button
          type="primary"
          plain
          icon="el-icon-plus"
          size="mini"
          @click="handleAdd"
          v-hasPermi="['mes:pro:proroute:add']"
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
          v-hasPermi="['mes:pro:proroute:edit']"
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
          v-hasPermi="['mes:pro:proroute:remove']"
        >删除</el-button>
      </el-col>
      <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="routeprocessList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center" />
      <el-table-column label="序号" align="center" fixed prop="orderNum" />
      <el-table-column label="工序名称" width="120px" fixed align="center" prop="name" />
      <el-table-column label="所属工艺编码" width="120px" fixed align="center" prop="processCode" />
      <el-table-column label="所属工艺名称" width="150px" fixed align="center" prop="processName" />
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
      <el-table-column label="检测模板编号" width="120px" align="center" prop="inspectTemplateCode" />
      <el-table-column label="检测模板名称" width="150px" align="center" prop="inspectTemplateName" />
      <el-table-column label="SOP文件" width="120px" align="center" prop="sopFileName" />
      <el-table-column label="准备时间" align="center" prop="defaultPreTime" />
      <el-table-column label="等待时间" align="center" prop="defaultSufTime" />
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
      <el-table-column label="甘特图显示颜色" align="center" prop="colorCode" >
        <template slot-scope="scope">
            <el-color-picker v-model="scope.row.colorCode" disabled></el-color-picker>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" fixed="right" width="150px" v-if="optType !='view'" class-name="small-padding fixed-width">
        <template slot-scope="scope">
          <el-button
            size="mini"
            type="text"
            icon="el-icon-edit"
            @click="handleUpdate(scope.row)"
            v-hasPermi="['mes:pro:proroute:edit']"
          >修改</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-delete"
            @click="handleDelete(scope.row)"
            v-hasPermi="['mes:pro:proroute:remove']"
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

    <!-- 添加或修改工艺组成对话框 -->
    <el-dialog :title="title" :visible.sync="open" width="1100px" append-to-body>
      <el-form ref="form" :model="form" :rules="rules" label-width="150px">
        <el-row>
            <el-col :span="8">
                <el-form-item label="序号" prop="orderNum">
                    <el-input-number :min="1" v-model="form.orderNum" placeholder="请输入序号" />
                </el-form-item>
            </el-col>
            <el-col :span="8">
                <el-form-item label="工艺" prop="processId">
                    <el-select v-model="form.processId" placeholder="请选择工艺">
                        <el-option
                        v-for="item in processOptions"
                        :key="item.processId"
                        :label="item.processName"
                        :value="item.processId"
                        ></el-option>
                    </el-select>
                </el-form-item>
            </el-col>
          <el-col :span="8">
            <el-form-item label="工序名称" prop="name">
              <el-input v-model="form.name" maxlength="50" placeholder="请输入工序名称" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
            <el-col :span="12">
                <el-form-item label="与下一道工序关系" prop="linkType">
                    <el-tooltip effect="dark" placement="right">
                    <div slot="content">
                        S-to-S：当前工序开始生产，下一道工序才可开始生产 <br>
                        F-to-F：当前工序结束生产，下一道工序才可结束生产 <br>
                        S-to-F：当前工序开始生产，下一道工序才可结束生产 <br>
                        F-to-S：当前工序结束生产，下一道工序才可开始生产
                    </div>
                    <el-select v-model="form.linkType" placeholder="请选择与下一道工序关系">
                        <el-option
                        v-for="dict in dict.type.mes_link_type"
                        :key="dict.value"
                        :label="dict.label"
                        :value="dict.value"
                        ></el-option>
                    </el-select>
                    </el-tooltip>
                </el-form-item>
            </el-col>
            <el-col :span="5">
                <el-form-item label="甘特图显示颜色" prop="colorCode">
                    <el-color-picker v-model="form.colorCode"></el-color-picker>
                </el-form-item>
            </el-col>
            <el-col :span="7">
                    <el-input v-model="form.colorCode" maxlength="7" placeholder="请输入颜色编码在左侧选择颜色" />
            </el-col>
        </el-row>
        <el-row>
            <el-col :span="8">
              <el-form-item label="是否关键工艺" prop="keyFlag">
                    <el-tooltip effect="dark" placement="right">
                    <div slot="content">
                        是：整个工单的生产进度将根据当前工艺的生产报工数量进行更新<br>
                        每个工艺流程只能有一个关键工艺
                    </div>
                    <el-select v-model="form.keyFlag">
                        <el-option
                        v-for="dict in dict.type.sys_yes_no"
                        :key="dict.value"
                        :label="dict.label"
                        :value="dict.value"
                        ></el-option>
                    </el-select>
                    </el-tooltip>
                </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item label="是否需要质检确认" prop="isCheck">
                    <el-tooltip effect="dark" placement="right">
                    <div slot="content">
                        是：当前工艺报工时需要进行质检确认<br>
                        质检合格数量作为最终生产数量
                    </div>
                    <el-select v-model="form.isCheck">
                        <el-option
                        v-for="dict in dict.type.sys_yes_no"
                        :key="dict.value"
                        :label="dict.label"
                        :value="dict.value"
                        ></el-option>
                    </el-select>
                    </el-tooltip>
                </el-form-item>
            </el-col>
        </el-row>
        <el-row>
          <el-col :span="8">
                <el-form-item label="检测模板编号" prop="inspectTemplateCode">
                    <el-select 
                        v-model="form.inspectTemplateCode" 
                        placeholder="输入模板名称关键字搜索，如：温度、压力等" 
                        clearable 
                        filterable
                        remote
                        reserve-keyword
                        :remote-method="remoteSearchTemplates"
                        :loading="templateLoading"
                        @change="handleTemplateChange"
                        @focus="handleTemplateFocus"
                    >
                        <el-option
                            v-for="template in qcTemplateList"
                            :key="template.templateCode"
                            :label="template.templateCode"
                            :value="template.templateCode"
                        >
                            <span style="float: left">{{ template.templateCode }}</span>
                            <span style="float: right; color: #8492a6; font-size: 13px">{{ template.templateName }}</span>
                        </el-option>
                    </el-select>
                </el-form-item>
            </el-col>
            <el-col :span="8">
                <el-form-item label="检测模板名称" prop="inspectTemplateName">
                    <el-input v-model="form.inspectTemplateName" placeholder="根据模板编号自动填充" readonly />
                </el-form-item>
            </el-col>
            <el-col :span="8">
                <el-form-item label="工序指导说明书SOP" prop="sopFileName">
                    <el-input v-model="form.sopFileName" placeholder="请选择SOP文件" readonly>
                        <el-button slot="append" icon="el-icon-folder-opened" @click="handleSelectSopFile">...</el-button>
                    </el-input>
                </el-form-item>
            </el-col>
        </el-row>
        <el-row>
          <el-col :span="8">
                <el-form-item label="准备时间" prop="defaultPreTime">
                    <el-tooltip effect="dark" content="当前系统支持的最小时间粒度为1小时" placement="right">
                        <el-input-number :min="0" :step="1" v-model="form.defaultPreTime" placeholder="请输入准备时间" />
                    </el-tooltip>
                </el-form-item>
            </el-col>
            <el-col :span="8">
                <el-form-item label="等待时间" prop="defaultSufTime">
                    <el-input-number :min="0" :step="1" v-model="form.defaultSufTime" placeholder="请输入等待时间" />
                </el-form-item>
            </el-col>
        </el-row>
        <el-row>
            <el-col :span="8">
                <el-form-item label="标准人时" prop="standardManualTimeDisplay">
                    <el-input 
                        v-model="form.standardManualTimeDisplay"
                        placeholder="支持HH:mm:ss、MM:ss或秒数"
                        @blur="handleStandardManualTimeChange"
                    />
                    <span class="input-help">支持多种格式：01:30:45、30:45、3600等</span>
                </el-form-item>
            </el-col>
            <el-col :span="8">
                <el-form-item label="标准机时" prop="standardMachineTimeDisplay">
                    <el-input 
                        v-model="form.standardMachineTimeDisplay"
                        placeholder="支持HH:mm:ss、MM:ss或秒数"
                        @blur="handleStandardMachineTimeChange"
                    />
                    <span class="input-help">支持多种格式：01:30:45、30:45、3600等</span>
                </el-form-item>
            </el-col>
        </el-row>
        <el-row>
            <el-col :span="24">
                <el-form-item label="备注" prop="remark">
                    <el-input v-model="form.remark" type="textarea" placeholder="请输入内容" />
                </el-form-item>
            </el-col>
        </el-row>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" @click="cancel" v-if="optType =='view'">返回</el-button>
        <el-button type="primary" @click="submitForm" v-else>确 定</el-button>
        <el-button @click="cancel">取 消</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { listRouteprocess, getRouteprocess, delRouteprocess, addRouteprocess, updateRouteprocess } from "@/api/mes/pro/routeprocess";
import {listAllProcess} from "@/api/mes/pro/process";
import { listQctemplate } from "@/api/mes/qc/qctemplate";
export default {
  name: "Routeprocess",
  dicts: ['mes_link_type','sys_yes_no'],
  data() {
    return {
      // 遮罩层
      loading: true,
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
      // 工艺组成表格数据
      routeprocessList: [],
      //工艺选项
      processOptions:[],
      // 质检模板列表
      qcTemplateList: [],
      // 质检模板加载状态
      templateLoading: false,
      // 搜索防抖定时器
      searchTimer: null,
      // 弹出层标题
      title: "",
      // 是否显示弹出层
      open: false,
      // 查询参数
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        routeId: this.routeId,
        processId: null,
        processCode: null,
        processName: null,
        orderNum: null,
        nextProcessId: null,
        nextProcessCode: null,
        nextProcessName: null,
        linkType: null,
        defaultPreTime: null,
        defaultSufTime: null,
        colorCode: null,
      },
      // 表单参数
      form: {
        standardManualTimeDisplay: "",
        standardMachineTimeDisplay: ""
      },
      // 表单校验
      rules: {
        name: [
          { required: true, message: "工序名称不能为空", trigger: "blur" }
        ],
        routeId: [
          { required: true, message: "工艺路线ID不能为空", trigger: "blur" }
        ],
        processId: [
          { required: true, message: "工艺ID不能为空", trigger: "blur" }
        ],
        nextProcessId: [
          { required: true, message: "工艺ID不能为空", trigger: "blur" }
        ],
        keyFlag: [
        { required: true, message: "请指定当前工艺是否关键工艺", trigger: "blur" }
        ],
        isCheck: [
        { required: true, message: "请指定当前工艺是否需要质检确认", trigger: "blur" }
        ]
      }
    };
  },
  props :{
      routeId: undefined,
      optType: undefined
  },
  created() {
    this.getList();
    this.getProcess();
  },
  beforeDestroy() {
    // 清理定时器
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
      this.searchTimer = null;
    }
  },
  methods: {
    /** 查询工艺组成列表 */
    getList() {
      this.loading = true;
      listRouteprocess(this.queryParams).then(response => {
        this.routeprocessList = response.rows;
        this.total = response.total;
        this.loading = false;
      });
    },
    //查询工艺信息
    getProcess(){
      listAllProcess().then( response =>{
        this.processOptions = response.data;
      });
    },
    /** 查询质检模板列表 */
    async getQcTemplateList(query = {}) {
      this.templateLoading = true;
      try {
        const params = {
          pageSize: 20, // 限制每次最多返回20条
          ...query
        };
        const response = await listQctemplate(params);
        this.qcTemplateList = response.rows || [];
      } catch (error) {
        console.error('获取质检模板列表失败:', error);
        this.qcTemplateList = [];
      }
      this.templateLoading = false;
    },
    /** 远程搜索质检模板 */
    remoteSearchTemplates(query) {
      // 清除之前的定时器
      if (this.searchTimer) {
        clearTimeout(this.searchTimer);
      }
      
      // 设置防抖延迟300ms
      this.searchTimer = setTimeout(async () => {
        if (query !== '') {
          const searchKey = query.trim();
          // 同时搜索模板编号和模板名称
          await this.getQcTemplateList({
            templateCode: searchKey,
            templateName: searchKey
          });
        } else {
          this.qcTemplateList = [];
        }
      }, 300);
    },
    /** 处理模板选择框获得焦点 */
    async handleTemplateFocus() {
      // 如果列表为空且没有选中值，加载默认的前20条数据
      if (this.qcTemplateList.length === 0 && !this.form.inspectTemplateCode) {
        await this.getQcTemplateList();
      }
    },
    /** 处理检测模板选择变化 */
    handleTemplateChange(templateCode) {
      if (templateCode) {
        const selectedTemplate = this.qcTemplateList.find(template => template.templateCode === templateCode);
        if (selectedTemplate) {
          this.form.inspectTemplateName = selectedTemplate.templateName;
        }
      } else {
        this.form.inspectTemplateName = '';
      }
    },
    /** 选择SOP文件 */
    handleSelectSopFile() {
      // 创建文件输入元素
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.pdf,.doc,.docx';
      input.onchange = (e) => {
        const file = e.target.files[0];
        if (file) {
          // 这里应该上传文件到服务器，暂时只显示文件名
          this.form.sopFileName = file.name;
          this.form.sopFilePath = '/uploads/' + file.name; // 实际路径需要从服务器返回
          this.$message.success('文件选择成功！实际项目中需要上传到服务器。');
        }
      };
      input.click();
    },
    // 取消按钮
    cancel() {
      this.open = false;
      this.reset();
    },
    // 表单重置
    reset() {
      this.form = {
        recordId: null,
        name: null,
        routeId: this.routeId,
        processId: null,
        processCode: null,
        processName: null,
        isCheck: 'N',
        inspectTemplateCode: null,
        inspectTemplateName: null,
        sopFileName: null,
        sopFilePath: null,
        orderNum: 1,
        nextProcessId: null,
        nextProcessCode: null,
        nextProcessName: null,
        linkType: null,
        defaultPreTime: 0,
        defaultSufTime: 0,
        colorCode: '#00AEF3',
        remark: null,
        standardManualTime: null,
        standardMachineTime: null,
        standardManualTimeDisplay: null,
        standardMachineTimeDisplay: null,
        attr1: null,
        attr2: null,
        attr3: null,
        attr4: null,
        createBy: null,
        createTime: null,
        updateBy: null,
        updateTime: null
      };
      this.resetForm("form");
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
      this.ids = selection.map(item => item.recordId)
      this.single = selection.length!==1
      this.multiple = !selection.length
    },
    /** 新增按钮操作 */
    handleAdd() {
      this.reset();
      this.open = true;
      this.title = "添加工艺组成";
    },
    /** 修改按钮操作 */
    handleUpdate(row) {
      this.reset();
      const recordId = row.recordId || this.ids
      getRouteprocess(recordId).then(response => {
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
        this.title = "修改工艺组成";
      });
    },
    /** 提交按钮 */
    submitForm() {
      this.$refs["form"].validate(valid => {
        if (valid) {
          // 在提交前确保标准工时字段被正确转换为秒数
          if (this.form.standardManualTimeDisplay) {
            this.form.standardManualTime = this.parseTimeStringToSeconds(this.form.standardManualTimeDisplay);
          }
          if (this.form.standardMachineTimeDisplay) {
            this.form.standardMachineTime = this.parseTimeStringToSeconds(this.form.standardMachineTimeDisplay);
          }
          
          if (this.form.recordId != null) {
            updateRouteprocess(this.form).then(response => {
              this.$modal.msgSuccess("修改成功");
              this.open = false;
              this.getList();
            });
          } else {
            addRouteprocess(this.form).then(response => {
              this.$modal.msgSuccess("新增成功");
              this.open = false;
              this.getList();
            });
          }
        }
      });
    },
    /** 删除按钮操作 */
    handleDelete(row) {
      const recordIds = row.recordId || this.ids;
      this.$modal.confirm('是否确认删除工艺组成编号为"' + recordIds + '"的数据项？').then(function() {
        return delRouteprocess(recordIds);
      }).then(() => {
        this.getList();
        this.$modal.msgSuccess("删除成功");
      }).catch(() => {});
    },
    /** 导出按钮操作 */
    handleExport() {
      this.download('mes/pro/routeprocess/export', {
        ...this.queryParams
      }, `routeprocess_${new Date().getTime()}.xlsx`)
    },
    // 处理标准人时改变
    handleStandardManualTimeChange() {
      this.form.standardManualTime = this.parseTimeStringToSeconds(this.form.standardManualTimeDisplay);
    },
    // 处理标准机时改变
    handleStandardMachineTimeChange() {
      this.form.standardMachineTime = this.parseTimeStringToSeconds(this.form.standardMachineTimeDisplay);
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
