<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" v-show="showSearch" label-width="68px">
      <el-form-item label="产线编号" prop="lineCode">
        <el-input
          v-model="queryParams.lineCode"
          placeholder="请输入产线编号"
          clearable
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="产线名称" prop="lineName">
        <el-input
          v-model="queryParams.lineName"
          placeholder="请输入产线名称"
          clearable
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="el-icon-search" size="mini" @click="handleQuery">搜索</el-button>
        <el-button icon="el-icon-refresh" size="mini" @click="resetQuery">重置</el-button>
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
          v-hasPermi="['mes:pro:line:add']"
        >新增
        </el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          type="success"
          plain
          icon="el-icon-edit"
          size="mini"
          :disabled="single"
          @click="handleUpdate"
          v-hasPermi="['mes:pro:line:edit']"
        >修改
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
          v-hasPermi="['mes:pro:line:remove']"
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
          v-hasPermi="['mes:pro:line:export']"
        >导出
        </el-button>
      </el-col>
      <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="lineList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center"/>
      <el-table-column label="产线编号" align="center" prop="lineCode">
        <template slot-scope="scope">
          <el-button
            type="text"
            @click="handleView(scope.row)"
            v-hasPermi="['mes:pro:line:query']"
          >{{scope.row.lineCode}}</el-button>
        </template>
      </el-table-column>
      <el-table-column label="产线名称" align="center" prop="lineName"/>
      <el-table-column label="产线说明" align="center" prop="lineDesc"/>
      <el-table-column label="产线类型" align="center" prop="lineType">
        <template slot-scope="scope">
          <dict-tag :options="dict.type.mes_pro_linetype" :value="scope.row.lineType"/>
        </template>
      </el-table-column>
      <el-table-column label="是否启用" align="center" prop="enableFlag">
        <template slot-scope="scope">
          <dict-tag :options="dict.type.sys_yes_no" :value="scope.row.enableFlag"/>
        </template>
      </el-table-column>
      <el-table-column label="备注" align="center" prop="remark"/>
      <el-table-column label="操作" align="center" class-name="small-padding fixed-width">
        <template slot-scope="scope">
          <el-button
            size="mini"
            type="text"
            icon="el-icon-edit"
            @click="handleUpdate(scope.row)"
            v-hasPermi="['mes:pro:line:edit']"
          >修改
          </el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-delete"
            @click="handleDelete(scope.row)"
            v-hasPermi="['mes:pro:line:remove']"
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

    <!-- 添加或修改产线对话框 -->
    <el-dialog :title="title" :visible.sync="open" width="960px" append-to-body>
      <el-form ref="form" :model="form" :rules="rules" label-width="100px">
        <el-row>
          <el-col :span="8">
            <el-form-item label="产线编号" prop="lineCode">
              <el-input v-model="form.lineCode" placeholder="请输入产线编号"/>
            </el-form-item>
          </el-col>
          <el-col :span="4">
            <el-form-item  label-width="80">
              <el-switch v-model="autoGenFlag"
                         active-color="#13ce66"
                         active-text="自动生成"
                         @change="handleAutoGenChange(autoGenFlag)" v-if="optType != 'view'">
              </el-switch>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="产线名称" prop="lineName">
              <el-input v-model="form.lineName" placeholder="请输入产线名称"/>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="产线类型"  prop="lineType">
              <el-select v-model="form.lineType" placeholder="请选产线类型" :disabled="optType=='view'">
                <el-option
                  v-for="item in dict.type.mes_pro_linetype"
                  :key="item.value"
                  :label="item.label"
                  :value="parseInt(item.value)"
                  :disabled="!(driveCount > 0)"
                ></el-option>
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="是否启用" prop="enableFlag">
              <el-radio-group v-model="form.enableFlag" :disabled="optType=='view'">
                <el-radio
                  v-for="dict in dict.type.sys_yes_no"
                  :key="dict.value"
                  :label="dict.value"
                >{{dict.label}}</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="产线说明" prop="lineDesc">
              <el-input v-model="form.lineDesc" type="textarea" placeholder="请输入内容"/>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="备注" prop="remark">
              <el-input v-model="form.remark" type="textarea" placeholder="请输入内容"/>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="产线布局图" prop="imgUrl">
              <ImageUpload :limit="1" :value="form.imgUrl" :fileSize="5" @onUploaded="handleImgUplaoded" @onRemoved="handleImgRemoved" ></ImageUpload>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <el-divider content-position="center">工作中心</el-divider>
      <Selectworkstation v-if="open" ref="workstation" :optType="optType" :lineId="form.lineId" @onSelected="onWorkstationSelected"></Selectworkstation>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" @click="submitForm">确 定</el-button>
        <el-button @click="cancel">取 消</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import {addLine, delLine, getLine, listLine, updateLine, driveWorkstationCount} from "@/api/mes/pro/line";
import {genCode} from "@/api/system/autocode/rule";
import ImageUpload from "@/components/ImageUpload/index.vue"
import Selectworkstation from "./workstation.vue";
import {getProcess} from "@/api/mes/pro/process";

export default {
  name: "Proline",
  components: {ImageUpload,Selectworkstation},
  dicts: ['sys_yes_no', 'mes_pro_linetype'],
  data() {
    return {
      optType: undefined,
      workstationIds: [],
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
      // 产线表格数据
      lineList: [],
      // 弹出层标题
      title: "",
      // 是否显示弹出层
      open: false,
      //自动生成物料编码标识
      autoGenFlag: false,
      // 查询参数
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        lineCode: null,
        lineName: null,
        lineDesc: null,
        lineType: null,
        imgUrl: null,
        enableFlag: null,
        attr1: null,
        attr2: null,
        attr3: null,
        attr4: null,
      },
      // 表单参数
      form: {},
      // 表单校验
      rules: {
        lineCode: [
          {required: true, message: "产线编号不能为空", trigger: "blur"}
        ],
        lineName: [
          {required: true, message: "产线名称不能为空", trigger: "blur"}
        ],
        enableFlag: [
          {required: true, message: "是否启用不能为空", trigger: "blur"}
        ],
      },
      driveCount: 0
    };
  },
  created() {
    this.getList();
  },
  methods: {
    /** 查询产线列表 */
    getList() {
      this.loading = true;
      listLine(this.queryParams).then(response => {
        this.lineList = response.rows;
        this.total = response.total;
        this.loading = false;
      });
    },
    // 取消按钮
    cancel() {
      this.open = false;
      this.reset();
    },
    // 表单重置
    reset() {
      this.form = {
        lineId: null,
        lineCode: null,
        lineName: null,
        lineDesc: null,
        lineType: 1,
        imgUrl: null,
        enableFlag: null,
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
      this.autoGenFlag = false;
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
      this.ids = selection.map(item => item.lineId)
      this.single = selection.length !== 1
      this.multiple = !selection.length
    },
    // 查询明细按钮操作
    handleView(row){
      this.reset();
      const lineId = row.lineId || this.ids;
      getLine(lineId).then(response => {
        this.form = response.data;
        this.open = true;
        this.title = "查看产线";
        this.optType = "view";
      });
    },
    /** 新增按钮操作 */
    handleAdd() {
      this.reset();
      this.open = true;
      this.title = "添加产线";
      this.optType = "add";
    },
    /** 修改按钮操作 */
    handleUpdate(row) {
      this.reset();
      const lineId = row.lineId || this.ids
      getLine(lineId).then(response => {
        this.form = response.data;
        this.open = true;
        this.title = "修改产线";
        this.optType = "edit";
      });
      driveWorkstationCount(lineId).then(response => {
        this.driveCount = response.data;
      });
    },
    /** 提交按钮 */
    submitForm() {
      this.$refs["form"].validate(valid => {
        if (valid) {
          if (this.form.lineId != null) {
            updateLine(this.form).then(response => {
              this.$modal.msgSuccess("修改成功");
              this.open = false;
              this.getList();
            });
          } else {
            if (this.form.lineType == 2 && this.driveCount <= 0) {
              this.$modal.msgSuccess("产线为Auto自动时必须包含Drive类型的工作中心");
            }
            this.form.wids = this.$refs["workstation"].workstations.map(item => item.workstationId);
            addLine(this.form).then(response => {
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
      const lineIds = row.lineId || this.ids;
      this.$modal.confirm('是否确认删除产线编号为"' + lineIds + '"的数据项？').then(function () {
        return delLine(lineIds);
      }).then(() => {
        this.getList();
        this.$modal.msgSuccess("删除成功");
      }).catch(() => {
      });
    },
    /** 导出按钮操作 */
    handleExport() {
      this.download('mes/pro/line/export', {
        ...this.queryParams
      }, `line_${new Date().getTime()}.xlsx`)
    },
    //自动生成编码
    handleAutoGenChange(autoGenFlag){
      if(autoGenFlag){
        genCode('LINE_CODE').then(response =>{
          this.form.lineCode = response;
        });
      }else{
        this.form.lineCode = null;
      }
    },
    //图片上传成功
    handleImgUplaoded(imgUrl){
      this.form.imgUrl = imgUrl;
    },
    //图片移除
    handleImgRemoved(imgUrl){
      this.form.imgUrl = null;
    },
    onWorkstationSelected(row, type){
      if(row != undefined && row != null && row.workstationType == 2){
        type == 1 ? this.driveCount++ : this.driveCount--;
      }
    }
  }
};
</script>
