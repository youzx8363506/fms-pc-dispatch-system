<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" v-show="showSearch" label-width="68px">
      <el-form-item label="打印机名称" prop="printerName">
        <el-input
          v-model="queryParams.printerName"
          placeholder="请输入打印机名称"
          clearable
          style="width: 200px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="打印机编码" prop="clientSid">
        <el-input
          v-model="queryParams.clientSid"
          placeholder="请输入打印机编码"
          clearable
          style="width: 200px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="状态" prop="enableFlag">
        <el-select v-model="queryParams.enableFlag" placeholder="请选择启用状态" clearable style="width: 200px">
          <el-option
            v-for="dict in dict.type.sys_yes_no"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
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
          v-hasPermi="['mes:print:config:add']"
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
          v-hasPermi="['mes:print:config:edit']"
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
          v-hasPermi="['mes:print:config:remove']"
        >删除</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          type="warning"
          plain
          icon="el-icon-download"
          size="mini"
          @click="handleExport"
          v-hasPermi="['mes:print:config:export']"
        >导出</el-button>
      </el-col>
      <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="printerConfigList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center" />
      <el-table-column label="打印机ID" align="center" prop="printerId" />
      <el-table-column label="打印机名称" align="center" prop="printerName" :show-overflow-tooltip="true" />
      <el-table-column label="打印机编码" align="center" prop="clientSid" />
      <el-table-column label="打印机类型" align="center" prop="printerType" />
      <el-table-column label="品牌" align="center" prop="brand" />
      <el-table-column label="型号" align="center" prop="printerModel" />
      <el-table-column label="连接方式" align="center" prop="connectionType">
        <template slot-scope="scope">
          <dict-tag :options="dict.type.mes_printer_connection" :value="scope.row.connectionType"/>
        </template>
      </el-table-column>
      <el-table-column label="打印机IP" align="center" prop="printerIp" />
      <el-table-column label="客户端IP" align="center" prop="clientIp" />
      <el-table-column label="启用状态" align="center" prop="enableFlag">
        <template slot-scope="scope">
          <dict-tag :options="dict.type.sys_yes_no" :value="scope.row.enableFlag"/>
        </template>
      </el-table-column>
      <el-table-column label="在线状态" align="center" prop="status">
        <template slot-scope="scope">
          <el-tag :type="scope.row.status === 'ONLINE' ? 'success' : 'danger'">
            {{ scope.row.status === 'ONLINE' ? '在线' : '离线' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" class-name="small-padding fixed-width">
        <template slot-scope="scope">
          <el-button
            size="mini"
            type="text"
            icon="el-icon-edit"
            @click="handleUpdate(scope.row)"
            v-hasPermi="['mes:print:config:edit']"
          >修改</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-delete"
            @click="handleDelete(scope.row)"
            v-hasPermi="['mes:print:config:remove']"
          >删除</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-printer"
            @click="handleTestPrint(scope.row)"
            v-hasPermi="['mes:print:test']"
          >测试</el-button>
        </template>
      </el-table-column>
    </el-table>
    
    <pagination
      v-show="total > 0"
      :total="total"
      :page.sync="queryParams.pageNum"
      :limit.sync="queryParams.pageSize"
      @pagination="getList"
    />

    <!-- 添加或修改打印机配置对话框 -->
    <el-dialog :title="title" :visible.sync="open" width="600px" append-to-body>
      <el-form ref="form" :model="form" :rules="rules" label-width="120px">
        <el-row>
          <el-col :span="12">
            <el-form-item label="打印机名称" prop="printerName">
              <el-input v-model="form.printerName" placeholder="请输入打印机名称" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="打印机编码" prop="clientSid">
              <el-input v-model="form.clientSid" placeholder="请输入打印机编码" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="打印机类型" prop="printerType">
              <el-select v-model="form.printerType" placeholder="请选择打印机类型" style="width: 100%">
                <el-option label="标签打印机" value="LABEL" />
                <el-option label="票据打印机" value="RECEIPT" />
                <el-option label="激光打印机" value="LASER" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="品牌" prop="brand">
              <el-input v-model="form.brand" placeholder="请输入品牌" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="型号" prop="printerModel">
              <el-input v-model="form.printerModel" placeholder="请输入型号" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="连接方式" prop="connectionType">
              <el-select v-model="form.connectionType" placeholder="请选择连接方式" style="width: 100%">
                <el-option label="网络连接" value="NETWORK" />
                <el-option label="USB连接" value="USB" />
                <el-option label="串口连接" value="SERIAL" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="打印机IP" prop="printerIp">
              <el-input v-model="form.printerIp" placeholder="请输入打印机IP" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="打印机端口" prop="printerPort">
              <el-input-number v-model="form.printerPort" placeholder="请输入端口" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="客户端IP" prop="clientIp">
              <el-input v-model="form.clientIp" placeholder="请输入客户端IP" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="客户端端口" prop="clientPort">
              <el-input-number v-model="form.clientPort" placeholder="请输入端口" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="启用状态" prop="enableFlag">
              <el-radio-group v-model="form.enableFlag">
                <el-radio
                  v-for="dict in dict.type.sys_yes_no"
                  :key="dict.value"
                  :label="dict.value"
                >{{ dict.label }}</el-radio>
              </el-radio-group>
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
        <el-button type="primary" @click="submitForm">确 定</el-button>
        <el-button @click="cancel">取 消</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { listPrinterConfig, getPrinterConfig, delPrinterConfig, addPrinterConfig, updatePrinterConfig } from "@/api/print/printerConfig";
import { testPrint } from "@/api/print/barcode";

export default {
  name: "PrinterConfig",
  dicts: ['sys_yes_no', 'mes_printer_connection'],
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
      // 打印机配置表格数据
      printerConfigList: [],
      // 弹出层标题
      title: "",
      // 是否显示弹出层
      open: false,
      // 查询参数
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        printerName: null,
        clientSid: null,
        enableFlag: null
      },
      // 表单参数
      form: {},
      // 表单校验
      rules: {
        printerName: [
          { required: true, message: "打印机名称不能为空", trigger: "blur" }
        ],
        clientSid: [
          { required: true, message: "打印机编码不能为空", trigger: "blur" }
        ],
        printerType: [
          { required: true, message: "打印机类型不能为空", trigger: "change" }
        ],
        connectionType: [
          { required: true, message: "连接方式不能为空", trigger: "change" }
        ],
        enableFlag: [
          { required: true, message: "启用状态不能为空", trigger: "change" }
        ]
      }
    };
  },
  created() {
    this.getList();
  },
  methods: {
    /** 查询打印机配置列表 */
    getList() {
      this.loading = true;
      listPrinterConfig(this.queryParams).then(response => {
        this.printerConfigList = response.rows;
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
        printerId: null,
        printerName: null,
        clientSid: null,
        printerType: null,
        brand: null,
        printerModel: null,
        connectionType: null,
        printerIp: null,
        printerPort: null,
        clientIp: null,
        clientPort: null,
        enableFlag: "Y",
        remark: null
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
      this.ids = selection.map(item => item.printerId)
      this.single = selection.length !== 1
      this.multiple = !selection.length
    },
    /** 新增按钮操作 */
    handleAdd() {
      this.reset();
      this.open = true;
      this.title = "添加打印机配置";
    },
    /** 修改按钮操作 */
    handleUpdate(row) {
      this.reset();
      const printerId = row.printerId || this.ids
      getPrinterConfig(printerId).then(response => {
        this.form = response.data;
        this.open = true;
        this.title = "修改打印机配置";
      });
    },
    /** 提交按钮 */
    submitForm() {
      this.$refs["form"].validate(valid => {
        if (valid) {
          if (this.form.printerId != null) {
            updatePrinterConfig(this.form).then(response => {
              this.$modal.msgSuccess("修改成功");
              this.open = false;
              this.getList();
            });
          } else {
            addPrinterConfig(this.form).then(response => {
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
      const printerIds = row.printerId || this.ids;
      this.$modal.confirm('是否确认删除打印机配置编号为"' + printerIds + '"的数据项？').then(function() {
        return delPrinterConfig(printerIds);
      }).then(() => {
        this.getList();
        this.$modal.msgSuccess("删除成功");
      }).catch(() => {});
    },
    /** 导出按钮操作 */
    handleExport() {
      this.download('print/printerConfig/export', {
        ...this.queryParams
      }, `printer_config_${new Date().getTime()}.xlsx`)
    },
    /** 测试打印 */
    handleTestPrint(row) {
      this.$modal.confirm('确认对打印机"' + row.printerName + '"进行测试打印？').then(function() {
        return testPrint(row.clientSid);
      }).then(() => {
        this.$modal.msgSuccess("测试打印任务已发送");
      }).catch(() => {});
    }
  }
};
</script>