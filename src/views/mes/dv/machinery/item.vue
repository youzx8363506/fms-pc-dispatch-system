<template>
  <div class="app-container">
    <el-row v-if="optType !='view'" :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button
          type="primary"
          plain
          icon="el-icon-plus"
          size="mini"
          @click="handleAdd"
          v-hasPermi="['mes:dv:program:add']"
        >新增
        </el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          v-if="optType !='add'"
          type="success"
          plain
          icon="el-icon-edit"
          size="mini"
          :disabled="single"
          @click="handleUpdate"
          v-hasPermi="['mes:dv:program:edit']"
        >修改
        </el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          v-if="optType !='add'"
          type="danger"
          plain
          icon="el-icon-delete"
          size="mini"
          :disabled="multiple"
          @click="handleDelete"
          v-hasPermi="['mes:dv:program:remove']"
        >删除
        </el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          v-if="optType !='add'"
          type="warning"
          plain
          icon="el-icon-download"
          size="mini"
          @click="handleExport"
          v-hasPermi="['mes:dv:program:export']"
        >导出
        </el-button>
      </el-col>
      <right-toolbar v-if="optType !='add'" :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="programList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center" v-if="optType !='add'"/>
      <el-table-column label="子程序编号" align="center" prop="programCode">
        <template slot-scope="scope">
          <el-button
            type="text"
            @click="handleView(scope.row)"
            v-hasPermi="['mes:dv:program:query']"
          >{{ scope.row.programCode }}
          </el-button>
        </template>
      </el-table-column>
      <el-table-column label="子程序名称" align="center" prop="programName"/>
      <el-table-column label="子程序文件" align="center" prop="programFile"/>
      <el-table-column label="子程序号" align="center" prop="programNum" :show-overflow-tooltip="true"/>
      <el-table-column label="子程序说明" align="center" prop="programDesc" :show-overflow-tooltip="true"/>
      <el-table-column label="产品名称" align="center" prop="productName"/>
      <el-table-column label="操作" width="100px" v-if="optType !='view'" align="center"
                       class-name="small-padding fixed-width">
        <template slot-scope="scope">
          <el-button
            size="mini"
            type="text"
            icon="el-icon-edit"
            @click="handleUpdate(scope.row)"
            v-hasPermi="['mes:dv:program:edit']"
          >修改
          </el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-delete"
            @click="handleDelete(scope.row)"
            v-hasPermi="['mes:dv:program:remove']"
          >删除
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

    <!-- 添加或修改子程序对话框 -->
    <el-dialog :title="title" :visible.sync="open" width="960px" append-to-body>
      <el-form ref="form" :model="form" :rules="rules" label-width="100px">
        <el-row>
          <el-col :span="8">
            <el-form-item label="子程序编码" prop="programCode">
              <el-input v-model="form.programCode" placeholder="请输入子程序编码" :readonly="iOptType=='view'"/>
            </el-form-item>
          </el-col>
          <el-col :span="3">
            <el-form-item label-width="80">
              <el-switch v-model="autoGenFlag"
                         active-color="#13ce66"
                         active-text="自动生成"
                         @change="handleAutoGenChange(autoGenFlag)" v-if="iOptType != 'view'">
              </el-switch>
            </el-form-item>
          </el-col>
          <el-col :span="13">
            <el-form-item label="子程序名称" prop="programName">
              <el-input v-model="form.programName" placeholder="请输入子程序名称" :readonly="iOptType=='view'"/>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="子程序号" prop="programNum">
              <el-input-number v-model="form.programNum" controls-position="right" placeholder="请输入子程序号" :min="0"
                               :max="10000" :disabled="iOptType=='view'"/>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="子程序文件" prop="programUrl">
              <el-input v-model="form.programFile" readonly v-show="false"/>
              <el-link :href="form.programUrl.includes('http') ? form.programUrl : `${baseUrl}${form.programUrl}`"
                       :underline="false" target="_blank" v-if="iOptType=='view'">
                <span class="el-icon-document"> {{ form.programFile }} </span>
              </el-link>
              <FileUpload :value="form.programUrl" :limit="1" :file-size="10" :file-type="fileType"
                          @input="handleFileChange" v-else/>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="产品编码" prop="productName">
              <el-input v-model="form.productName" readonly="readonly" placeholder="请选择产品">
                <el-button slot="append" @click="handleSelectProduct" icon="el-icon-search" :disabled="optType=='view'"></el-button>
              </el-input>
            </el-form-item>
            <ItemSelect ref="itemSelect" @onSelected="onItemSelected"/>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="子程序内容" prop="programCon">
              <el-input v-model="form.programCon" type="textarea" :autosize="{maxRows: 5}" readonly/>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="子程序说明" prop="programDesc">
              <el-input v-model="form.programDesc" type="textarea" placeholder="请输入内容"
                        :readonly="iOptType=='view'"/>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="图纸号" prop="drawingNum">
              <el-input v-model="form.drawingNum" :readonly="iOptType=='view'" placeholder="请输入图纸号"/>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="图纸名称" prop="drawingName">
              <el-input v-model="form.drawingName" :readonly="iOptType=='view'" placeholder="图纸名称"/>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="图纸附件" prop="drawingUrl">
              <el-input v-model="form.drawingUrl" readonly v-show="false"/>
              <div v-if="iOptType=='view'">
                <el-link :href="form.drawingUrl.includes('http') ? form.drawingUrl : `${baseUrl}${form.drawingUrl}`"
                         :underline="false" target="_blank" v-if="form.drawingUrl">
                  <span class="el-icon-document"> {{ form.drawingUrl ? form.drawingUrl.split('/')[form.drawingUrl.split('/').length - 1] : form.drawingUrl}} </span>
                </el-link>
              </div>
              <FileUpload :value="form.drawingUrl" :limit="1" :file-size="10" :file-type="fileType"
                          @input="handleDrowFileChange" v-else/>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" @click="submitForm" v-if="iOptType!='view'">确 定</el-button>
        <el-button @click="cancel">取 消</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import {addProgram, delProgram, getProgram, getProgramCon, listProgram, updateProgram} from "@/api/mes/dv/program";
import {genCode} from "@/api/system/autocode/rule";
import ItemSelect  from "@/components/itemSelect/single.vue";

export default {
  name: "ProgramItem",
  components: {ItemSelect},
  data() {
    return {
      baseUrl: process.env.VUE_APP_BASE_API,
      //自动生成编码
      autoGenFlag: false,
      iOptType: undefined,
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
        parentId: this.programId,
        processId: null,
        processCode: null,
        processName: null,
      },
      // 表单参数
      form: {},
      // 表单校验
      rules: {
        programCode: [
          {required: true, message: "子程序编码不能为空", trigger: "blur"}
        ],
        programName: [
          {required: true, message: "子程序名称不能为空", trigger: "blur"}
        ],
        programNum: [
          {required: true, message: "子程序号不能为空", trigger: "blur"}
        ],
        programUrl: [
          {required: true, message: "子程序文件不能为空", trigger: "change"}
        ],
        productName: [
          {required: true, message: "产品不能为空", trigger: "change"}
        ]
      },
      fileType: ['*'],
      editRow: null
    };
  },
  props: {
    programId: undefined,
    optType: undefined
  },
  created() {
    this.getList();
  },
  methods: {
    /** 查询生产工艺内容列表 */
    getList() {
      if (this.programId) {
        this.loading = true;
        listProgram(this.queryParams).then(response => {
          this.programList = response.rows;
          this.total = response.total;
          this.loading = false;
        });
      }
    },
    // 取消按钮
    cancel() {
      this.open = false;
      this.iOptType = undefined;
      this.reset();
    },
    // 表单重置
    reset() {
      this.form = {
        id: null,
        parentId: this.programId,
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
        createBy: null,
        createTime: null,
        updateBy: null,
        updateTime: null
      };
      this.autoGenFlag = false;
      this.resetForm("form");
      this.editRow = null;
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
        this.form = response.data;
        this.open = true;
        this.title = "查看子程序信息";
        this.iOptType = "view";
      });
    },
    /** 新增按钮操作 */
    handleAdd() {
      this.reset();
      this.open = true;
      this.title = "添加子程序";
      this.iOptType = "add";
    },
    /** 修改按钮操作 */
    handleUpdate(row) {
      if (!this.programId) {
        this.form = {...row};
        this.editRow = this.programList.indexOf(row);
        this.open = true;
        this.title = "修改子程序";
        this.iOptType = "edit";
        return;
      }
      this.reset();
      const programId = row.id || this.ids
      getProgram(programId).then(response => {
        this.form = response.data;
        this.open = true;
        this.title = "修改子程序";
        this.iOptType = "edit";
      });
    },
    /** 提交按钮 */
    submitForm() {
      this.$refs["form"].validate(valid => {
        if (valid) {
          if (!this.programId) {
            if (this.programList.filter(item => item.programName === this.form.programName).length > 0) {
              this.$modal.msgWarning("名称不能重复");
              return;
            }
            if (this.title.includes('添加')) {
              this.programList.push({...this.form});
            }
            if (this.title.includes('修改')) {
              this.programList.splice(this.editRow, 1, {...this.form});
            }
            this.open = false;
            return;
          }
          if (this.form.id != null) {
            updateProgram(this.form).then(response => {
              this.$modal.msgSuccess("修改成功");
              this.open = false;
              this.getList();
            });
          } else {
            addProgram(this.form).then(response => {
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
      if (!this.programId) {
        this.editRow = this.programList.indexOf(row);
        this.programList.splice(this.editRow, 1);
        return;
      }
      const programId = row.id || this.ids;
      this.$modal.confirm('是否确认删除操作步骤？').then(function () {
        return delProgram(row.machineryId,{programId: programId});
      }).then(() => {
        this.getList();
        this.$modal.msgSuccess("删除成功");
      }).catch(() => {
      });
    },
    /** 导出按钮操作 */
    handleExport() {
      this.download('mes/dv/program/export', {
        ...this.queryParams
      }, `programitem_${new Date().getTime()}.xlsx`)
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
    handleSelectProduct() {
      this.$refs.itemSelect.showFlag = true;
    },
    //物料选择弹出框
    onItemSelected(obj) {
      if (!!obj) {
        this.form.productId = obj.itemId;
        this.form.productCode = obj.itemCode;
        this.form.productName = obj.itemName;
      }
    }
  }
};
</script>
