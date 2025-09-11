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
          v-hasPermi="['mes:pro:line:edit']"
        >新增</el-button>
      </el-col>
    </el-row>
    <el-table v-loading="wloading" :data="workstations">
      <el-table-column label="工作中心编号" align="center" prop="workstationCode"/>
      <el-table-column label="工作中心类型" align="center" prop="workstationType">
        <template slot-scope="scope">
          <dict-tag :options="dict.type.mes_machinery_type" :value="scope.row.workstationType"/>
        </template>
      </el-table-column>
      <el-table-column label="工作中心名称" align="center" prop="workstationName"/>
      <el-table-column label="工作中心地点" align="center" prop="workstationAddress"/>
      <el-table-column label="所在车间名称" align="center" prop="workshopName"/>
      <el-table-column label="所属工艺" align="center" prop="processName"/>
      <el-table-column label="备注" align="center" prop="remark"/>
      <el-table-column label="操作" align="center" width="100px" class-name="small-padding fixed-width">
        <template slot-scope="scope">
          <el-button
            size="mini"
            type="text"
            icon="el-icon-delete"
            @click="handleDelete(scope.row)"
            v-hasPermi="['mes:pro:line:edit']"
          >移除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <pagination
      v-show="wtotal>0"
      :total="wtotal"
      :page.sync="wqueryParams.pageNum"
      :limit.sync="wqueryParams.pageSize"
      @pagination="getwList"
    />
    <el-dialog title="工作中心选择"
               v-if="showFlag"
               :visible.sync="showFlag"
               :modal=false
               width="80%"
               center
    >
      <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" v-show="showSearch" label-width="90px">
        <el-row>
          <el-col :span="7">
            <el-form-item label="工作中心编号" prop="workstationCode" label-width="100px">
              <el-input
                v-model="queryParams.workstationCode"
                placeholder="请输入工作中心编号"
                clearable
                @keyup.enter.native="handleQuery"
              />
            </el-form-item>
          </el-col>
          <el-col :span="7">
            <el-form-item label="工作中心类型" prop="workstationType" label-width="100px">
              <el-select v-model="queryParams.workstationType" placeholder="请选择工作中心类型">
                <el-option
                  v-for="item in dict.type.mes_machinery_type"
                  :key="item.value"
                  :label="item.label"
                  :value="parseInt(item.value)"
                ></el-option>
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="所在车间" prop="workshopName">
              <el-select v-model="queryParams.workshopId" placeholder="请选择车间">
                <el-option
                  v-for="item in workshopOptions"
                  :key="item.workshopId"
                  :label="item.workshopName"
                  :value="item.workshopId"
                ></el-option>
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="4">
            <el-form-item>
              <el-button type="primary" icon="el-icon-search" size="mini" @click="handleQuery">搜索</el-button>
              <el-button icon="el-icon-refresh" size="mini" @click="resetQuery">重置</el-button>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <el-table v-loading="loading" :data="workstationList" @current-change="handleCurrent"
                @row-dblclick="handleRowDbClick">
        <el-table-column width="55" align="center">
          <template v-slot="scope">
            <el-radio :disabled="!!scope.row.lineId" v-model="selectedWorkstationId" :label="scope.row.workstationId"
                      @change="handleRowChange(scope.row)">{{ "" }}
            </el-radio>
          </template>
        </el-table-column>
        <el-table-column label="工作中心编号" align="center" prop="workstationCode"/>
        <el-table-column label="工作中心类型" align="center" prop="workstationType">
          <template slot-scope="scope">
            <dict-tag :options="dict.type.mes_machinery_type" :value="scope.row.workstationType"/>
          </template>
        </el-table-column>
        <el-table-column label="工作中心名称" align="center" prop="workstationName"/>
        <el-table-column label="工作中心地点" align="center" prop="workstationAddress"/>
        <el-table-column label="所在车间名称" align="center" prop="workshopName"/>
        <el-table-column label="所属工艺" align="center" prop="processName"/>
        <el-table-column label="备注" align="center" prop="remark"/>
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
  </div>
</template>

<script>
import {listWorkstation} from "@/api/mes/md/workstation";
import {listAllWorkshop} from "@/api/mes/md/workshop";
import {addLineWorkstation, delLineWorkstation} from "@/api/mes/pro/line";

export default {
  name: "WorkstationSelect",
  dicts: ['sys_yes_no', 'mes_machinery_type'],
  data() {
    return {
      showFlag: false,
      // 遮罩层
      wloading: false,
      loading: true,
      // 选中数组
      selectedWorkstationId: undefined,
      selectedRows: undefined,
      // 显示搜索条件
      showSearch: true,
      // 总条数
      wtotal: 0,
      total: 0,
      // 工作中心表格数据
      workstations: [],
      workstationList: [],
      //车间选项
      workshopOptions: [],
      wqueryParams: {
        pageNum: 1,
        pageSize: 10,
        lineId: this.lineId
      },
      // 查询参数
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        workstationCode: null,
        workstationName: null,
        workstationAddress: null,
        workstationType: null,
        workshopId: null,
        workshopCode: null,
        workshopName: null,
        processId: null,
        processCode: null,
        processName: null,
        enableFlag: null,
      }
    };
  },
  props: {
    optType: undefined,
    lineId: undefined
  },
  created() {
    this.getwList();
    this.getWorkshops();
  },
  methods: {
    /** 查询工作中心列表 */
    getwList() {
      if (this.optType !='add') {
        this.wloading = true;
        listWorkstation(this.wqueryParams).then(response => {
          this.workstations = response.rows;
          this.wtotal = response.total;
          this.wloading = false;
        });
      }
    },
    getList() {
      this.loading = true;
      listWorkstation(this.queryParams).then(response => {
        this.workstationList = response.rows;
        this.total = response.total;
        this.loading = false;
        if (this.optType =='add') {
          let wids = this.workstations.map(item => item.workstationId);
          this.workstationList.forEach(item => {
            item.lineId = wids.includes(item.workstationId) ? -1 : item.lineId;
          });
        }
      });
    },
    //查询车间信息
    getWorkshops() {
      listAllWorkshop().then(response => {
        this.workshopOptions = response.data;
      });
    },
    handleAdd() {
      this.showFlag = true;
      this.getList();
    },
    /** 搜索按钮操作 */
    handleQuery() {
      this.queryParams.pageNum = 1;
      this.getList();
    },
    /** 重置按钮操作 */
    resetQuery() {
      this.queryParams = {
        pageNum: 1,
        pageSize: 10,
        workstationCode: null,
        workstationName: null,
        workstationAddress: null,
        workshopId: null,
        workshopCode: null,
        workshopName: null,
        processId: null,
        processCode: null,
        processName: null,
        enableFlag: null,
      };
      this.selectedWorkstationId = undefined;
      this.selectedRows = undefined;
      this.resetForm("queryForm");
      this.handleQuery();
    },
    handleCurrent(row) {
      if (row) {
        this.selectedRows = row;
      }
    },
    // 单选选中数据
    handleRowChange(row) {
      if (row) {
        this.selectedRows = row;
      }
    },
    //双击选中
    handleRowDbClick(row) {
      if (row && !row.lineId) {
        this.selectedWorkstationId = row.workstationId;
        this.selectedRows = row;
        this.saveSelect();
      }
    },
    //确定选中
    confirmSelect() {
      if (this.selectedWorkstationId == null || this.selectedWorkstationId == 0) {
        this.$notify({
          title: '提示',
          type: 'warning',
          message: '请至少选择一条数据!'
        });
        return;
      }
      this.saveSelect();
    },
    saveSelect() {
      this.selectedRows.lineId = -1;
      if (this.optType =='add') {
        this.workstations.push(this.selectedRows);
        this.showFlag = false;
        this.$emit('onSelected',this.selectedRows, 1);
        this.selectedWorkstationId = undefined;
        this.selectedRows = undefined;
        return;
      }
      addLineWorkstation(this.selectedWorkstationId, {lineId: this.lineId}).then(response => {
        this.$modal.msgSuccess("添加成功");
        this.showFlag = false;
        this.$emit('onSelected',this.selectedRows, 1);
        this.selectedWorkstationId = undefined;
        this.selectedRows = undefined;
        this.getwList();
      });
    },
    handleDelete(row) {
      if (this.optType =='add') {
        this.workstations.splice(this.workstations.indexOf(row), 1);
        this.$emit('onSelected', row, 2);
        return;
      }
      const workstationId = row.workstationId;
      const lineId = this.lineId;
      this.$modal.confirm('是否确认移除操作步骤？').then(function() {
        return delLineWorkstation(workstationId, {lineId: lineId});
      }).then(() => {
        this.getwList();
        this.$emit('onSelected', row, 2);
        this.$modal.msgSuccess("移除成功");
      }).catch(() => {});
    }
  }
};
</script>
