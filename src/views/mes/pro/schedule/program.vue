<template>
  <!-- 程序选择对话框 -->
  <el-dialog title="程序选择"
             v-if="showFlag"
             :visible.sync="showFlag"
             :modal=false
             width="960px"
             center
  >
    <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" label-width="68px">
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
        <el-button type="primary" icon="el-icon-search" size="mini" @click="handleQuery" :loading="loading">
          搜索
        </el-button>
        <el-button icon="el-icon-refresh" size="mini" @click="resetQuery" :loading="loading">重置</el-button>
      </el-form-item>
    </el-form>
    <el-table v-loading="loading" :data="programs"
              default-expand-all
              row-key="id"
              :tree-props="{children: 'programItems', hasChildren: 'hasChildren'}"
              @current-change="handleCurrent"
              @row-dblclick="handleRowDbClick">
      <el-table-column width="80" align="center">
        <template v-slot="scope">
          <el-radio :disabled="scope.row.parentId !== 0" v-model="selectedProgramId" :label="scope.row.id" @change="handleRowChange(scope.row)">{{""}}</el-radio>
        </template>
      </el-table-column>
      <el-table-column label="所属工艺" align="center" prop="processName"/>
      <el-table-column label="所属工序" align="center" prop="routeProcessName"/>
      <el-table-column label="程序编号" align="center" prop="programCode"/>
      <el-table-column label="程序名称" align="center" prop="programName"/>
      <el-table-column label="程序文件" align="center" prop="programFile"/>
      <el-table-column label="程序号" align="center" prop="programNum"/>
      <el-table-column label="程序说明" align="center" prop="programDesc"/>
    </el-table>
    <pagination
      v-show="total>0"
      :total="total"
      :page.sync="queryParams.pageNum"
      :limit.sync="queryParams.pageSize"
      @pagination="getList"
    />
    <div slot="footer" class="dialog-footer">
      <el-button type="primary" @click="confirmSelect">确 定</el-button>
      <el-button @click="showFlag=false">取 消</el-button>
    </div>
  </el-dialog>
</template>

<script>
import {getMachineryPrograms} from "@/api/mes/dv/program";

export default {
  name: "Program",
  data() {
    return {
      // 遮罩层
      loading: false,
      // 总条数
      total: 0,
      // 弹出层标题
      title: "",
      showFlag: false,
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
        routeProcessId: this.routeProcessId,
        productId: this.productId
      },
      programs: [],
      selectedProgramId: undefined,
      selectedProgramRow: undefined
    };
  },
  props: {
    machineryId: undefined,
    productId: undefined,
    routeProcessId: undefined,
    selectedProgramIds: []
  },
  created() {
    this.getList();
  },
  methods: {
    /** 查询程序列表 */
    getList() {
      if (this.loading || !this.machineryId) {
        return;
      }
      this.loading = true;
      getMachineryPrograms(this.machineryId, this.queryParams).then(response => {
        this.programs = this.handleTree(response.rows, 'id', 'parentId', 'programItems');
        this.total = response.total;
        this.loading = false;
      }).catch(() => {
        this.loading = false;
      });
    },
    handleQuery() {
      this.queryParams.pageNum = 1;
      this.getList();
    },
    resetQuery() {
      this.queryParams = {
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
        routeProcessId: this.routeProcessId,
        productId: this.productId
      }
      this.selectedProgramId = undefined;
      this.resetForm("queryForm");
      this.handleQuery();
    },
    handleCurrent(row) {
      if (row && row.parentId === 0) {
        this.selectedProgramId = row.id;
        this.selectedProgramRow = row;
      }
    },
    // 单选选中数据
    handleRowChange(row) {
      if (row && row.parentId === 0) {
        this.selectedProgramId = row.id;
        this.selectedProgramRow = row;
      }
    },
    //双击选中
    handleRowDbClick(row) {
      if (row && row.parentId === 0) {
        this.selectedProgramId = row.id;
        this.selectedProgramRow = row;
        this.$emit('onSelected',this.selectedProgramRow);
        this.showFlag = false;
      }
    },
    //确定选中
    confirmSelect() {
      if (!this.selectedProgramId) {
        this.$notify({
          title: '提示',
          type: 'warning',
          message: '请至少选择一条数据!'
        });
        return;
      }
      this.$emit('onSelected',this.selectedProgramRow);
      this.showFlag = false;
    }
  }
};
</script>
