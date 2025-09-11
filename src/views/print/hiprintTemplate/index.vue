<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" v-show="showSearch" label-width="68px">
      <el-form-item label="模板名称" prop="templateName">
        <el-input
          v-model="queryParams.templateName"
          placeholder="请输入模板名称"
          clearable
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="业务类型" prop="businessType">
        <el-select
          v-model="queryParams.businessType"
          placeholder="请选择业务类型"
          clearable
        >
          <el-option label="物料标签" value="item" />
          <el-option label="工单流转卡" value="workorder" />
          <el-option label="任务单" value="task" />
          <el-option label="设备标签" value="equipment" />
        </el-select>
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="请选择状态" clearable>
          <el-option
            v-for="dict in dict.type.sys_normal_disable"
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
          v-hasPermi="['print:template:add']"
        >新增模板</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          type="success"
          plain
          icon="el-icon-edit"
          size="mini"
          :disabled="single"
          @click="handleUpdate"
          v-hasPermi="['print:template:edit']"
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
          v-hasPermi="['print:template:remove']"
        >删除</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          type="warning"
          plain
          icon="el-icon-download"
          size="mini"
          @click="handleExport"
          v-hasPermi="['print:template:export']"
        >导出</el-button>
      </el-col>
      <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="templateList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center" />
      <el-table-column label="模板ID" prop="templateId" width="80" />
      <el-table-column label="模板编码" prop="templateCode" width="150" />
      <el-table-column label="模板名称" prop="templateName" width="160" />
      <el-table-column label="业务类型" prop="businessType" width="120">
        <template slot-scope="scope">
          <el-tag v-if="scope.row.businessType === 'item'" type="primary">物料标签</el-tag>
          <el-tag v-else-if="scope.row.businessType === 'workorder'" type="success">工单流转卡</el-tag>
          <el-tag v-else-if="scope.row.businessType === 'task'" type="warning">任务单</el-tag>
          <el-tag v-else-if="scope.row.businessType === 'equipment'" type="info">设备标签</el-tag>
          <el-tag v-else type="default">{{ scope.row.businessType }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="纸张类型" prop="paperType" width="100" />
      <el-table-column label="是否默认" prop="isDefault" width="100" align="center">
        <template slot-scope="scope">
          <el-tag v-if="scope.row.isDefault === 'Y'" type="success">默认</el-tag>
          <el-tag v-else type="info">否</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="状态" prop="status" width="80">
        <template slot-scope="scope">
          <dict-tag :options="dict.type.sys_normal_disable" :value="scope.row.status"/>
        </template>
      </el-table-column>
      <el-table-column label="创建时间" prop="createTime" width="160" />
      <el-table-column label="操作" align="center" class-name="small-padding fixed-width">
        <template slot-scope="scope">
          <el-button
            size="mini"
            type="text"
            icon="el-icon-edit"
            @click="handleDesign(scope.row)"
            v-hasPermi="['print:template:edit']"
          >设计</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-view"
            @click="handlePreview(scope.row)"
            v-hasPermi="['print:template:query']"
          >预览</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-setting"
            @click="handleSetDefault(scope.row)"
            v-hasPermi="['print:template:edit']"
            v-if="scope.row.isDefault !== 'Y'"
          >设为默认</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-delete"
            @click="handleDelete(scope.row)"
            v-hasPermi="['print:template:remove']"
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

    <!-- 添加或修改hiprint打印模板对话框 -->
    <el-dialog :title="title" :visible.sync="open" width="500px" append-to-body>
      <el-form ref="form" :model="form" :rules="rules" label-width="80px">
        <el-form-item label="模板编码" prop="templateCode">
          <el-input v-model="form.templateCode" placeholder="请输入模板编码" />
        </el-form-item>
        <el-form-item label="模板名称" prop="templateName">
          <el-input v-model="form.templateName" placeholder="请输入模板名称" />
        </el-form-item>
        <el-form-item label="业务类型" prop="businessType">
          <el-select v-model="form.businessType" placeholder="请选择业务类型">
            <el-option label="物料标签" value="item" />
            <el-option label="工单流转卡" value="workorder" />
            <el-option label="任务单" value="task" />
            <el-option label="设备标签" value="equipment" />
          </el-select>
        </el-form-item>
        <el-form-item label="纸张类型" prop="paperType">
          <el-select v-model="form.paperType" placeholder="请选择纸张类型">
            <el-option label="A4" value="A4" />
            <el-option label="A5" value="A5" />
            <el-option label="标签纸" value="LABEL" />
            <el-option label="自定义" value="CUSTOM" />
          </el-select>
        </el-form-item>
        <el-form-item label="是否默认">
          <el-radio-group v-model="form.isDefault">
            <el-radio label="Y">是</el-radio>
            <el-radio label="N">否</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="form.status">
            <el-radio
              v-for="dict in dict.type.sys_normal_disable"
              :key="dict.value"
              :label="dict.value"
            >{{dict.label}}</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="form.remark" type="textarea" placeholder="请输入内容" />
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" @click="submitForm">确 定</el-button>
        <el-button @click="cancel">取 消</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { listHiprintTemplate, getHiprintTemplate, delHiprintTemplate, addHiprintTemplate, updateHiprintTemplate, setDefaultTemplate } from "@/api/print/hiprintTemplate";

export default {
  name: "HiprintTemplate",
  dicts: ['sys_normal_disable'],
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
      // hiprint打印模板表格数据
      templateList: [],
      // 弹出层标题
      title: "",
      // 是否显示弹出层
      open: false,
      // 查询参数
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        templateName: null,
        businessType: null,
        status: null
      },
      // 表单参数
      form: {},
      // 表单校验
      rules: {
        templateCode: [
          { required: true, message: "模板编码不能为空", trigger: "blur" },
          { validator: this.checkTemplateCodeUnique, trigger: "blur" }
        ],
        templateName: [
          { required: true, message: "模板名称不能为空", trigger: "blur" }
        ],
        businessType: [
          { required: true, message: "业务类型不能为空", trigger: "change" }
        ]
      },
      // 业务类型选项
      businessTypeOptions: [
        { label: "物料标签", value: "item" },
        { label: "工单流转卡", value: "workorder" },
        { label: "任务单", value: "task" },
        { label: "设备标签", value: "equipment" }
      ]
    };
  },
  created() {
    this.getList();
  },
  methods: {
    /** 查询hiprint打印模板列表 */
    getList() {
      this.loading = true;
      listHiprintTemplate(this.queryParams).then(response => {
        console.log('模板列表API响应:', response);
        this.templateList = response.rows || response.data || [];
        this.total = response.total || (response.data ? response.data.length : 0);
        this.loading = false;
      }).catch(error => {
        console.error('获取模板列表失败:', error);
        this.templateList = [];
        this.total = 0;
        this.loading = false;
        this.$modal.msgError('获取模板列表失败: ' + error.message);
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
        templateId: null,
        templateCode: null,
        templateName: null,
        businessType: null,
        paperType: "A4",
        isDefault: "N",
        status: "0",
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
      this.ids = selection.map(item => item.templateId)
      this.single = selection.length!==1
      this.multiple = !selection.length
    },
    /** 新增按钮操作 */
    handleAdd() {
      this.reset();
      this.open = true;
      this.title = "添加hiprint打印模板";
    },
    /** 修改按钮操作 */
    handleUpdate(row) {
      this.reset();
      const templateId = row.templateId || this.ids
      getHiprintTemplate(templateId).then(response => {
        this.form = response.data;
        this.open = true;
        this.title = "修改hiprint打印模板";
      });
    },
    /** 设计模板 */
    handleDesign(row) {
      this.$router.push({
        path: '/print/hiprintTemplate/designer',
        query: { 
          templateId: row.templateId,
          businessType: row.businessType 
        }
      })
    },
    /** 预览模板 */
    handlePreview(row) {
      // 获取业务数据进行预览
      const mockData = this.getMockDataByBusinessType(row.businessType)
      
      if (row.templateJson) {
        try {
          const template = JSON.parse(row.templateJson)
          this.$hiprintPreview(template, mockData)
        } catch (error) {
          this.$modal.msgError("模板数据格式错误")
        }
      } else {
        this.$modal.msgError("模板数据为空，请先设计模板")
      }
    },
    /** 设置默认模板 */
    handleSetDefault(row) {
      this.$modal.confirm('是否确认将"' + row.templateName + '"设置为默认模板？').then(() => {
        return setDefaultTemplate(row.templateId);
      }).then(() => {
        this.getList();
        this.$modal.msgSuccess("设置成功");
      }).catch(() => {});
    },
    /** 提交按钮 */
    submitForm() {
      this.$refs["form"].validate(valid => {
        if (valid) {
          if (this.form.templateId != null) {
            updateHiprintTemplate(this.form).then(response => {
              this.$modal.msgSuccess("修改成功");
              this.open = false;
              this.getList();
            });
          } else {
            // 新增时设置默认的空模板
            this.form.templateJson = JSON.stringify({
              template: {
                width: this.form.businessType === 'item' ? 100 : 210,
                height: this.form.businessType === 'item' ? 60 : 297,
                panels: []
              }
            })
            
            addHiprintTemplate(this.form).then(response => {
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
      const templateIds = row.templateId || this.ids;
      this.$modal.confirm('是否确认删除hiprint打印模板编号为"' + templateIds + '"的数据项？').then(function() {
        return delHiprintTemplate(templateIds);
      }).then(() => {
        this.getList();
        this.$modal.msgSuccess("删除成功");
      }).catch(() => {});
    },
    /** 导出按钮操作 */
    handleExport() {
      this.download('print/template/export', {
        ...this.queryParams
      }, `template_${new Date().getTime()}.xlsx`)
    },
    /** 校验模板编码唯一性 */
    checkTemplateCodeUnique(rule, value, callback) {
      if (value) {
        import('@/api/print/template').then(({ checkTemplateCodeUnique }) => {
          checkTemplateCodeUnique(value).then(response => {
            if (!response.data) {
              callback(new Error('模板编码已存在'));
            } else {
              callback();
            }
          });
        });
      } else {
        callback();
      }
    },
    /** 根据业务类型获取模拟数据 */
    getMockDataByBusinessType(businessType) {
      const mockDataMap = {
        item: {
          itemCode: 'ITEM001',
          itemName: '测试物料',
          specification: '100*50*20',
          unitOfMeasure: '个',
          createTime: new Date()
        },
        workorder: {
          workorderCode: 'WO001',
          workorderName: '测试工单',
          itemCode: 'ITEM001',
          itemName: '测试物料',
          quantity: 100,
          createTime: new Date()
        },
        task: {
          taskCode: 'TASK001',
          taskName: '测试任务',
          createTime: new Date()
        },
        equipment: {
          equipmentCode: 'EQ001',
          equipmentName: '测试设备',
          specification: '型号A',
          createTime: new Date()
        }
      }
      
      return mockDataMap[businessType] || {}
    }
  }
};
</script>