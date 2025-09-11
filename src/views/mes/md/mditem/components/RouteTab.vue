<template>
  <div class="route-tab-container">
    <!-- 操作按钮栏 -->
    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button
          type="primary"
          plain
          icon="el-icon-plus"
          size="mini"
          @click="handleAdd"
          :disabled="optType === 'view'"
          v-hasPermi="['mes:pro:proroute:add']"
        >关联工艺路线</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          type="success"
          plain
          icon="el-icon-edit"
          size="mini"
          :disabled="single || optType === 'view'"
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
          :disabled="multiple || optType === 'view'"
          @click="handleDelete"
          v-hasPermi="['mes:pro:proroute:remove']"
        >取消关联</el-button>
      </el-col>
    </el-row>

    <!-- 工艺路线列表 -->
    <el-table 
      v-loading="loading" 
      :data="routeList" 
      @selection-change="handleSelectionChange"
      height="300"
      size="mini"
    >
      <el-table-column type="selection" width="55" align="center" />
      <el-table-column label="工艺路线编号" align="center" prop="routeCode" />
      <el-table-column label="工艺路线名称" align="center" prop="routeName" />
      <el-table-column label="工艺路线说明" align="center" prop="routeDesc" />
      <el-table-column label="是否启用" align="center" prop="enableFlag">
        <template slot-scope="scope">
          <dict-tag :options="dict.type.sys_yes_no" :value="scope.row.enableFlag"/>
        </template>
      </el-table-column>
      <el-table-column label="是否使用" align="center" prop="useFlag">
        <template slot-scope="scope">
          <dict-tag :options="dict.type.sys_yes_no" :value="scope.row.useFlag"/>
        </template>
      </el-table-column>
      <el-table-column label="成品检验" align="center" prop="finalInspectFlag">
        <template slot-scope="scope">
          <dict-tag :options="dict.type.sys_yes_no" :value="scope.row.finalInspectFlag"/>
        </template>
      </el-table-column>
      <el-table-column label="检测模板编号" align="center" prop="inspectTemplateCode" />
      <el-table-column label="检测模板名称" align="center" prop="inspectTemplateName" />
      <el-table-column label="操作" align="center" class-name="small-padding fixed-width">
        <template slot-scope="scope">
          <el-button
            size="mini"
            type="text"
            icon="el-icon-edit"
            @click="handleUpdate(scope.row)"
            :disabled="optType === 'view'"
            v-hasPermi="['mes:pro:proroute:edit']"
          >修改</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-delete"
            @click="handleDelete(scope.row)"
            :disabled="optType === 'view'"
            v-hasPermi="['mes:pro:proroute:remove']"
          >取消关联</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 关联工艺路线选择弹窗 -->
    <el-dialog 
      title="选择工艺路线" 
      :visible.sync="selectRouteOpen" 
      width="1000px" 
      append-to-body
      :close-on-click-modal="false"
    >
      <!-- 工艺路线搜索 -->
      <el-form :model="routeQueryParams" ref="routeQueryForm" size="small" :inline="true" label-width="100px">
        <el-form-item label="工艺路线编号" prop="routeCode">
          <el-input
            v-model="routeQueryParams.routeCode"
            placeholder="请输入工艺路线编号"
            clearable
            @keyup.enter.native="getAvailableRouteList"
          />
        </el-form-item>
        <el-form-item label="工艺路线名称" prop="routeName">
          <el-input
            v-model="routeQueryParams.routeName"
            placeholder="请输入工艺路线名称"
            clearable
            @keyup.enter.native="getAvailableRouteList"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="el-icon-search" size="mini" @click="getAvailableRouteList">搜索</el-button>
          <el-button icon="el-icon-refresh" size="mini" @click="resetRouteQuery">重置</el-button>
          <el-button 
            type="success" 
            icon="el-icon-plus" 
            size="mini" 
            @click="handleAddNewRoute"
            v-hasPermi="['mes:pro:proroute:add']"
          >新增工艺路线</el-button>
        </el-form-item>
      </el-form>

      <!-- 可选工艺路线列表 -->
      <el-table 
        v-loading="routeLoading" 
        :data="availableRouteList" 
        @selection-change="handleRouteSelectionChange"
        height="300"
        size="mini"
      >
        <el-table-column type="selection" width="55" align="center" />
        <el-table-column label="工艺路线编号" align="center" prop="routeCode" />
        <el-table-column label="工艺路线名称" align="center" prop="routeName" />
        <el-table-column label="工艺路线说明" align="center" prop="routeDesc" />
        <el-table-column label="是否启用" align="center" prop="enableFlag">
          <template slot-scope="scope">
            <dict-tag :options="dict.type.sys_yes_no" :value="scope.row.enableFlag"/>
          </template>
        </el-table-column>
      </el-table>

      <div slot="footer" class="dialog-footer">
        <el-button type="primary" @click="confirmSelectRoute">确 定</el-button>
        <el-button @click="cancelSelectRoute">取 消</el-button>
      </div>
    </el-dialog>

    <!-- 修改工艺路线详细信息弹窗 -->
    <el-dialog 
      :title="routeEditMode === 'edit' ? '工艺路线详细信息 - 编辑模式' : '工艺路线详细信息 - 查看模式'" 
      :visible.sync="editRelationOpen" 
      width="1200px" 
      append-to-body
      :close-on-click-modal="false"
    >
      <!-- 工艺路线基本信息 -->
      <el-form ref="relationForm" :model="relationForm" :rules="relationRules" label-width="120px">
        <el-row>
          <el-col :span="8">
            <el-form-item label="工艺路线编号" prop="routeCode">
              <el-input v-model="relationForm.routeCode" :disabled="true" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="工艺路线名称" prop="routeName">
              <el-input v-model="relationForm.routeName" :disabled="true" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="是否启用" prop="enableFlag">
              <el-input v-model="relationForm.enableFlag" :disabled="true" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="24">
            <el-form-item label="工艺路线说明" prop="routeDesc">
              <el-input v-model="relationForm.routeDesc" type="textarea" :disabled="true" />
            </el-form-item>
          </el-col>
        </el-row>
        
        <!-- 关联参数设置 -->
        <el-divider content-position="left">关联参数设置</el-divider>
        <el-row>
          <el-col :span="8">
            <el-form-item label="是否使用" prop="useFlag">
              <el-radio-group v-model="relationForm.useFlag">
                <el-radio
                  v-for="dict in dict.type.sys_yes_no"
                  :key="dict.value"
                  :label="dict.value"
                >{{dict.label}}</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="成品检验" prop="finalInspectFlag">
              <el-radio-group v-model="relationForm.finalInspectFlag">
                <el-radio
                  v-for="dict in dict.type.sys_yes_no"
                  :key="dict.value"
                  :label="dict.value"
                >{{dict.label}}</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="检测模板编号" prop="inspectTemplateCode">
              <el-select 
                v-model="relationForm.inspectTemplateCode" 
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
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="检测模板名称" prop="inspectTemplateName">
              <el-input v-model="relationForm.inspectTemplateName" placeholder="根据模板编号自动填充" readonly />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="24">
            <el-form-item label="备注" prop="remark">
              <el-input v-model="relationForm.remark" type="textarea" placeholder="请输入备注" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>

      <!-- 工艺路线详细内容 -->
      <el-tabs type="border-card" v-if="relationForm.routeId">
        <el-tab-pane label="组成工艺">
          <RouteProcess v-if="relationForm.routeId" :optType="routeEditMode" :routeId="relationForm.routeId" />
        </el-tab-pane>
        <el-tab-pane label="关联产品">
          <RouteProduct v-if="relationForm.routeId" :optType="routeEditMode" :routeId="relationForm.routeId" />
        </el-tab-pane>
      </el-tabs>

      <div slot="footer" class="dialog-footer">
        <el-button type="primary" @click="submitRelationForm">保存关联参数</el-button>
        <el-button 
          v-if="routeEditMode === 'view' && canEditRoute" 
          type="success" 
          @click="enableRouteEdit"
        >编辑工艺路线</el-button>
        <el-button 
          v-if="routeEditMode === 'edit'" 
          type="warning" 
          @click="disableRouteEdit"
        >完成编辑</el-button>
        <el-button @click="cancelEditRelation">关 闭</el-button>
      </div>
    </el-dialog>

    <!-- 新增工艺路线弹窗 -->
    <el-dialog 
      title="新增工艺路线" 
      :visible.sync="addRouteOpen" 
      width="600px" 
      append-to-body
      :close-on-click-modal="false"
    >
      <el-form ref="newRouteForm" :model="newRouteForm" :rules="newRouteRules" label-width="120px">
        <el-row>
          <el-col :span="16">
            <el-form-item label="工艺路线编号" prop="routeCode">
              <el-input v-model="newRouteForm.routeCode" placeholder="请输入工艺路线编号" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label-width="80px">
              <el-switch 
                v-model="autoGenRouteFlag"
                active-color="#13ce66"
                active-text="自动生成"
                @change="handleAutoGenRouteChange"
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="24">
            <el-form-item label="工艺路线名称" prop="routeName">
              <el-input v-model="newRouteForm.routeName" placeholder="请输入工艺路线名称" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="24">
            <el-form-item label="是否启用" prop="enableFlag">
              <el-radio-group v-model="newRouteForm.enableFlag">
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
          <el-col :span="24">
            <el-form-item label="工艺路线说明" prop="routeDesc">
              <el-input v-model="newRouteForm.routeDesc" type="textarea" placeholder="请输入工艺路线说明" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="24">
            <el-form-item label="备注" prop="remark">
              <el-input v-model="newRouteForm.remark" type="textarea" placeholder="请输入备注" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>

      <div slot="footer" class="dialog-footer">
        <el-button type="primary" @click="submitNewRoute">确 定</el-button>
        <el-button @click="cancelAddRoute">取 消</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { listProroute, addProroute } from "@/api/mes/pro/proroute";
import { genCode } from "@/api/system/autocode/rule";
import { 
  listProRouteProductByItemId, 
  addProRouteProductBatch, 
  updateProRouteProduct, 
  delProRouteProduct 
} from "@/api/mes/pro/routeproduct";
import { listQctemplate } from "@/api/mes/qc/qctemplate";
import RouteProcess from "../../../pro/proroute/routeprocess.vue";
import RouteProduct from "../../../pro/proroute/product.vue";

export default {
  name: "RouteTab",
  dicts: ['sys_yes_no', 'mes_time_unit_type'],
  components: { RouteProcess, RouteProduct },
  props: {
    itemId: {
      type: [String, Number],
      required: true
    },
    itemCode: {
      type: String,
      default: ''
    },
    itemName: {
      type: String,
      default: ''
    },
    specification: {
      type: String,
      default: ''
    },
    unitOfMeasure: {
      type: String,
      default: ''
    },
    optType: {
      type: String,
      default: 'edit'
    }
  },
  data() {
    return {
      // 遮罩层
      loading: true,
      routeLoading: false,
      // 选中数组
      ids: [],
      selectedRouteIds: [],
      // 非单个禁用
      single: true,
      // 非多个禁用
      multiple: true,
      // 工艺路线关联列表
      routeList: [],
      // 可选工艺路线列表
      availableRouteList: [],
      // 质检模板列表
      qcTemplateList: [],
      // 质检模板加载状态
      templateLoading: false,
      // 搜索防抖定时器
      searchTimer: null,
      // 弹出层控制
      selectRouteOpen: false,
      editRelationOpen: false,
      addRouteOpen: false,
      // 工艺路线编辑模式
      routeEditMode: 'view',
      // 自动生成工艺路线编码标识
      autoGenRouteFlag: false,
      // 查询参数
      routeQueryParams: {
        routeCode: null,
        routeName: null,
        enableFlag: 'Y'
      },
      // 关联参数表单
      relationForm: {},
      // 新增工艺路线表单
      newRouteForm: {},
      // 表单校验
      relationRules: {
        useFlag: [
          { required: true, message: "是否使用不能为空", trigger: "change" }
        ],
        finalInspectFlag: [
          { required: true, message: "成品检验不能为空", trigger: "change" }
        ]
      },
      // 新增工艺路线表单校验
      newRouteRules: {
        routeCode: [
          { required: true, message: "工艺路线编号不能为空", trigger: "blur" }
        ],
        routeName: [
          { required: true, message: "工艺路线名称不能为空", trigger: "blur" }
        ],
        enableFlag: [
          { required: true, message: "是否启用不能为空", trigger: "blur" }
        ]
      }
    };
  },
  computed: {
    // 检查是否有编辑工艺路线的权限
    canEditRoute() {
      return this.$auth.hasPermi('mes:pro:proroute:edit') && this.optType !== 'view';
    }
  },
  watch: {
    itemId: {
      handler(newVal) {
        if (newVal) {
          this.getRouteRelationList();
        }
      },
      immediate: true
    }
  },
  beforeDestroy() {
    // 清理定时器
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
      this.searchTimer = null;
    }
  },
  methods: {
    /** 查询物料关联的工艺路线列表 */
    async getRouteRelationList() {
      if (!this.itemId) return;
      
      this.loading = true;
      try {
        const response = await listProRouteProductByItemId(this.itemId);
        this.routeList = response.data || [];
      } catch (error) {
        console.error('获取工艺路线关联列表失败:', error);
        this.routeList = [];
      }
      this.loading = false;
    },

    /** 查询可选工艺路线列表 */
    async getAvailableRouteList() {
      this.routeLoading = true;
      try {
        const response = await listProroute(this.routeQueryParams);
        // 过滤掉已关联的工艺路线
        const associatedRouteIds = this.routeList.map(item => item.routeId);
        this.availableRouteList = (response.rows || []).filter(route => 
          !associatedRouteIds.includes(route.routeId)
        );
      } catch (error) {
        console.error('获取可选工艺路线列表失败:', error);
        this.availableRouteList = [];
      }
      this.routeLoading = false;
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
          // 同时搜索模板编号和模板名称，提供更全面的搜索体验
          // 用户可以输入编号的一部分或名称的一部分进行搜索
          await this.getQcTemplateList({
            templateCode: searchKey,  // 模板编号模糊搜索
            templateName: searchKey   // 模板名称模糊搜索
          });
        } else {
          this.qcTemplateList = [];
        }
      }, 300);
    },

    /** 处理模板选择框获得焦点 */
    async handleTemplateFocus() {
      // 如果列表为空且没有选中值，加载默认的前20条数据
      if (this.qcTemplateList.length === 0 && !this.relationForm.inspectTemplateCode) {
        await this.getQcTemplateList();
      }
    },

    /** 处理检测模板选择变化 */
    handleTemplateChange(templateCode) {
      if (templateCode) {
        const selectedTemplate = this.qcTemplateList.find(template => template.templateCode === templateCode);
        if (selectedTemplate) {
          this.relationForm.inspectTemplateName = selectedTemplate.templateName;
        }
      } else {
        this.relationForm.inspectTemplateName = '';
      }
    },

    // 多选框选中数据
    handleSelectionChange(selection) {
      this.ids = selection.map(item => item.recordId);
      this.single = selection.length !== 1;
      this.multiple = !selection.length;
    },

    // 工艺路线选择框选中数据
    handleRouteSelectionChange(selection) {
      this.selectedRouteIds = selection.map(item => item.routeId);
    },

    /** 关联工艺路线按钮操作 */
    handleAdd() {
      this.selectRouteOpen = true;
      this.getAvailableRouteList();
    },

    /** 确认选择工艺路线 */
    async confirmSelectRoute() {
      if (this.selectedRouteIds.length === 0) {
        this.$modal.msgWarning("请选择要关联的工艺路线！");
        return;
      }

      try {
        const routeProductList = [];
        for (const routeId of this.selectedRouteIds) {
          const selectedRoute = this.availableRouteList.find(route => route.routeId === routeId);
          routeProductList.push({
            routeId: routeId,
            itemId: this.itemId,
            itemCode: this.itemCode,
            itemName: this.itemName,
            specification: this.specification,
            unitOfMeasure: this.unitOfMeasure,
            quantity: 1,
            productionTime: 1.00,
            timeUnitType: 'MINUTE',
            useFlag: 'Y',
            finalInspectFlag: 'N',
            inspectTemplateCode: '',
            inspectTemplateName: ''
          });
        }

        await addProRouteProductBatch(routeProductList);
        this.$modal.msgSuccess("关联成功");
        this.selectRouteOpen = false;
        this.getRouteRelationList();
      } catch (error) {
        console.error('关联工艺路线失败:', error);
        this.$modal.msgError("关联失败");
      }
    },

    /** 取消选择工艺路线 */
    cancelSelectRoute() {
      this.selectRouteOpen = false;
      this.selectedRouteIds = [];
    },

    /** 重置工艺路线查询 */
    resetRouteQuery() {
      this.routeQueryParams = {
        routeCode: null,
        routeName: null,
        enableFlag: 'Y'
      };
      this.getAvailableRouteList();
    },

    /** 修改关联参数 */
    handleUpdate(row) {
      const selectedRow = row || this.routeList.find(item => this.ids.includes(item.recordId));
      this.relationForm = { ...selectedRow };
      this.editRelationOpen = true;
      // 清空模板列表，等待用户搜索时按需加载
      this.qcTemplateList = [];
    },

    /** 提交关联参数修改 */
    submitRelationForm() {
      this.$refs["relationForm"].validate(async valid => {
        if (valid) {
          try {
            await updateProRouteProduct(this.relationForm);
            this.$modal.msgSuccess("修改成功");
            this.editRelationOpen = false;
            this.getRouteRelationList();
          } catch (error) {
            console.error('修改失败:', error);
            this.$modal.msgError("修改失败");
          }
        }
      });
    },

    /** 取消修改关联参数 */
    cancelEditRelation() {
      this.editRelationOpen = false;
      this.relationForm = {};
      this.routeEditMode = 'view'; // 重置编辑模式
    },

    /** 启用工艺路线编辑模式 */
    enableRouteEdit() {
      this.routeEditMode = 'edit';
      this.$modal.msgInfo("已进入工艺路线编辑模式，您可以修改组成工艺和关联产品信息");
    },

    /** 关闭工艺路线编辑模式 */
    disableRouteEdit() {
      this.routeEditMode = 'view';
      this.$modal.msgSuccess("工艺路线编辑完成");
    },

    /** 取消关联操作 */
    handleDelete(row) {
      const recordIds = row ? [row.recordId] : this.ids;
      const routeNames = row ? [row.routeName] : 
        this.routeList.filter(r => this.ids.includes(r.recordId)).map(r => r.routeName);
      
      this.$modal.confirm(`是否确认取消关联工艺路线"${routeNames.join('、')}"？`).then(async () => {
        try {
          await delProRouteProduct(recordIds);
          this.getRouteRelationList();
          this.$modal.msgSuccess("取消关联成功");
        } catch (error) {
          console.error('取消关联失败:', error);
          this.$modal.msgError("取消关联失败");
        }
      }).catch(() => {});
    },

    /** 新增工艺路线按钮操作 */
    handleAddNewRoute() {
      this.resetNewRouteForm();
      this.addRouteOpen = true;
    },

    /** 自动生成工艺路线编码开关 */
    handleAutoGenRouteChange(flag) {
      if (flag) {
        this.genRouteCode();
      } else {
        this.newRouteForm.routeCode = '';
      }
    },

    /** 生成工艺路线编码 */
    async genRouteCode() {
      try {
        const response = await genCode("route_code");
        this.newRouteForm.routeCode = response.data;
      } catch (error) {
        console.error('生成工艺路线编码失败:', error);
      }
    },

    /** 重置新增工艺路线表单 */
    resetNewRouteForm() {
      this.newRouteForm = {
        routeCode: '',
        routeName: '',
        enableFlag: 'Y',
        routeDesc: '',
        remark: ''
      };
      this.autoGenRouteFlag = false;
      if (this.$refs.newRouteForm) {
        this.$refs.newRouteForm.resetFields();
      }
    },

    /** 提交新增工艺路线 */
    submitNewRoute() {
      this.$refs["newRouteForm"].validate(async valid => {
        if (valid) {
          try {
            await addProroute(this.newRouteForm);
            this.$modal.msgSuccess("新增工艺路线成功");
            this.addRouteOpen = false;
            // 刷新可选工艺路线列表
            this.getAvailableRouteList();
          } catch (error) {
            console.error('新增工艺路线失败:', error);
            this.$modal.msgError("新增工艺路线失败");
          }
        }
      });
    },

    /** 取消新增工艺路线 */
    cancelAddRoute() {
      this.addRouteOpen = false;
      this.resetNewRouteForm();
    }
  }
};
</script>

<style scoped>
.route-tab-container {
  padding: 10px 0;
}
.mb8 {
  margin-bottom: 8px;
}
</style>