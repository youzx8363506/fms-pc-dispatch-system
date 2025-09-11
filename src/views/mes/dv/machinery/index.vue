<template>
  <div class="app-container">
    <el-row :gutter="20">
      <!--分类数据-->
      <el-col :span="4" :xs="24">
        <div class="head-container">
          <el-input
            v-model="machineryTypeName"
            placeholder="请输入分类名称"
            clearable
            size="small"
            prefix-icon="el-icon-search"
            style="margin-bottom: 20px"
          />
        </div>
        <div class="head-container">
          <el-tree
            :data="machineryTypeOptions"
            :props="defaultProps"
            :expand-on-click-node="false"
            :filter-node-method="filterNode"
            ref="tree"
            default-expand-all
            @node-click="handleNodeClick"
          />
        </div>
      </el-col>
      <!--设备数据-->
      <el-col :span="20" :xs="24">
        <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" v-show="showSearch" label-width="68px">
          <el-form-item label="设备编码" prop="machineryCode">
            <el-input
              v-model="queryParams.machineryCode"
              placeholder="请输入设备编码"
              clearable
              style="width: 240px"
              @keyup.enter.native="handleQuery"
            />
          </el-form-item>
          <el-form-item label="设备名称" prop="machineryName">
            <el-input
              v-model="queryParams.machineryName"
              placeholder="请输入设备名称"
              clearable
              style="width: 240px"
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
              v-hasPermi="['mes:dv:machinery:add']"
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
              v-hasPermi="['mes:dv:machinery:edit']"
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
              v-hasPermi="['mes:dv:machinery:remove']"
            >删除</el-button>
          </el-col>
          <el-col :span="1.5">
            <el-button
              type="info"
              plain
              icon="el-icon-upload2"
              size="mini"
              @click="handleImport"
              v-hasPermi="['mes:dv:machinery:import']"
            >导入</el-button>
          </el-col>
          <el-col :span="1.5">
            <el-button
              type="warning"
              plain
              icon="el-icon-download"
              size="mini"
              @click="handleExport"
              v-hasPermi="['mes:dv:machinery:export']"
            >导出</el-button>
          </el-col>
          <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
        </el-row>

        <el-table v-loading="loading" :data="machineryList" @selection-change="handleSelectionChange">
          <el-table-column type="selection" width="50" align="center" />
          <el-table-column label="设备编码" width = "120" align="center" key="machineryCode" prop="machineryCode">
              <template slot-scope="scope">
                <el-button
                  size="mini"
                  type="text"
                  @click="handleView(scope.row)"
                  v-hasPermi="['mes:dv:machinery:query']"
                >{{scope.row.machineryCode}}</el-button>
              </template>
          </el-table-column>
          <el-table-column label="设备名称" min-width="120" align="left" key="machineryName" prop="machineryName" :show-overflow-tooltip="true" />
          <el-table-column label="设备类型" min-width="120" align="center" key="type" prop="type" :show-overflow-tooltip="true">
            <template slot-scope="scope">
              <dict-tag :options="dict.type.mes_machinery_type" :value="scope.row.type"/>
            </template>
          </el-table-column>
          <el-table-column label="品牌" align="left" key="machineryBrand" prop="machineryBrand" :show-overflow-tooltip="true" />
          <el-table-column label="规格型号" align="left" key="machinerySpec" prop="machinerySpec" :show-overflow-tooltip="true" />
          <el-table-column label="所属车间" align="center" key="workshopName" prop="workshopName"  :show-overflow-tooltip="true" />
          <el-table-column label="设备状态" align="center" key="status" prop="status" >
            <template slot-scope="scope">
              <dict-tag :options="dict.type.mes_machinery_status" :value="scope.row.status"/>
            </template>
          </el-table-column>
          <el-table-column label="创建时间" align="center" prop="createTime" width="160">
            <template slot-scope="scope">
              <span>{{ parseTime(scope.row.createTime) }}</span>
            </template>
          </el-table-column>
          <el-table-column
            label="操作"
            align="center"
            width="180"
            class-name="small-padding fixed-width"
          >
            <template slot-scope="scope">
              <el-button
                size="mini"
                type="text"
                icon="el-icon-edit"
                @click="handleUpdate(scope.row)"
                v-hasPermi="['mes:dv:machinery:edit']"
              >修改</el-button>
              <el-button
                size="mini"
                type="text"
                icon="el-icon-delete"
                @click="handleDelete(scope.row)"
                v-hasPermi="['mes:dv:machinery:remove']"
              >删除</el-button>
              <el-button
                size="mini"
                type="text"
                icon="el-icon-edit"
                @click="handleProgramEdit(scope.row)"
                v-hasPermi="['mes:dv:program:choice']"
              >程序</el-button>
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
      </el-col>
    </el-row>

    <!-- 添加或修改设备对话框 -->
    <el-dialog :title="title" :visible.sync="open" width="960px" append-to-body>
      <el-form class="machinery-form" ref="form" :model="form" :rules="rules" label-width="120px">
        <h3 style="margin-top: 0"><b>设备资产信息</b></h3>
        <el-row>
          <el-col :span="8">
            <el-form-item label="设备编码" prop="machineryCode">
              <el-input v-model="form.machineryCode" readonly="readonly" maxlength="64" v-if="optType == 'view'"/>
              <el-input v-model="form.machineryCode" placeholder="请输入设备编码" maxlength="64" v-else/>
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
            <el-form-item label="设备名称" prop="machineryName">
              <el-input v-model="form.machineryName"  maxlength="255" readonly="readonly" v-if="optType=='view'" />
              <el-input v-model="form.machineryName" placeholder="请输入设备名称" maxlength="255" v-else/>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="品牌" prop="machineryBrand">
              <el-input v-model="form.machineryBrand"  maxlength="255" readonly="readonly" v-if="optType=='view'" />
              <el-input v-model="form.machineryBrand"  placeholder="请输入品牌" maxlength="255" v-else/>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item  label="设备分类" prop="machineryTypeId">
              <treeselect v-model="form.machineryTypeId" :options="machineryTypeOptions" :normalizer="normalizer" disabled v-if="optType=='view'"  />
              <treeselect v-model="form.machineryTypeId" @input="machineryTypeIdChange" @select="machineryTypeIdSelect" :options="machineryTypeOptions" :normalizer="normalizer" placeholder="请选择所属分类" v-else :disable-branch-nodes='true' />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="规格型号" prop="machinerySpec">
              <el-input v-model="form.machinerySpec" type="textarea" autosize maxlength="255" readonly="readonly" v-if="optType=='view'" />
              <el-input v-model="form.machinerySpec" type="textarea" autosize placeholder="请输入规格型号" maxlength="255" v-else/>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="所属车间" prop="workshopId">
            <el-select v-model="form.workshopId" @change="workshopIdChange" placeholder="请选择车间" :disabled="optType=='view'">
              <el-option
                v-for="item in workshopOptions"
                :key="item.workshopId"
                :label="item.workshopName"
                :value="item.workshopId"
              ></el-option>
            </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="采购时间" prop="buyTime">
              <el-date-picker v-model="form.buyTime" type="datetime" align="right" readonly :picker-options="pickerOptions" v-if="optType=='view'" />
              <el-date-picker v-model="form.buyTime" type="datetime" placeholder="选择日期时间" align="right" :picker-options="pickerOptions" v-else />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="设备类型"  prop="type">
              <el-select v-model="form.type" placeholder="请选设备类型" :disabled="optType=='view'">
                <el-option
                  v-for="item in dict.type.mes_machinery_type"
                  :key="item.value"
                  :label="item.label"
                  :value="parseInt(item.value)"
                ></el-option>
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="负责人姓名" prop="responsibleName">
              <el-input v-model="form.responsibleName" readonly="readonly" v-if="optType=='view'" />
              <el-input v-model="form.responsibleName" placeholder="请输入负责人姓名" maxlength="50" v-else/>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item  label="负责人电话" prop="responsiblePhone">
              <el-input v-model="form.responsiblePhone" autocomplete="off" readonly="readonly" v-if="optType=='view'" />
              <el-input v-model="form.responsiblePhone" autocomplete="off" placeholder="请输入负责人电话" maxlength="11" v-else/>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="参考机时" prop="workHour">
              <el-input-number v-model="form.workHour" controls-position="right" disabled v-if="optType=='view'" />
              <el-input-number v-model="form.workHour" controls-position="right" placeholder="每天工作小时数" :min="1" :max="24" v-else/>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item  label="参考产能" prop="workCapacity">
              <el-input-number v-model="form.workCapacity" controls-position="right" disabled v-if="optType=='view'" />
              <el-input-number v-model="form.workCapacity" controls-position="right" placeholder="每天工作产能数" :min="1" :max="999999999" v-else/>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="图片" prop="imgUrl">
              <el-image style="width: 150px; height: 150px" :src="form.imgUrl" :previewSrcList="[form.imgUrl]" fit="contain" v-if="optType=='view'" />
              <ImageUpload :limit="1" :value="form.imgUrl" :fileSize="5" @onUploaded="handleImgUplaoded" @onRemoved="handleImgRemoved" v-else></ImageUpload>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="备注">
              <el-input v-model="form.remark" type="textarea" readonly v-if="optType=='view'"></el-input>
              <el-input v-model="form.remark" type="textarea" placeholder="请输入内容" v-else></el-input>
            </el-form-item>
          </el-col>
        </el-row>
        <h3 style="margin-top: 0;"><b>设备技术参数</b></h3>
        <h3 style="margin-top: 0;padding-left: 32px"><b><i>连接参数</i></b></h3>
        <el-row>
          <el-col :span="24">
            <el-form-item label="NC类型" prop="machineNcType">
              <el-select v-model="form.machineNcType" :disabled="optType=='view'" placeholder="请选NC类型">
                <el-option
                  v-for="item in dict.type.mes_machinery_nctype"
                  :key="item.value"
                  :label="item.label"
                  :value="parseInt(item.value)"
                ></el-option>
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="IP" prop="machineIP">
              <el-input v-model="form.machineIP"  maxlength="50" readonly="readonly" v-if="optType=='view'" />
              <el-input v-model="form.machineIP"  placeholder="请输入IP" maxlength="50" v-else/>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="Port" prop="machinePort">
              <el-input-number v-model="form.machinePort" controls-position="right" disabled v-if="optType=='view'" />
              <el-input-number v-model="form.machinePort" controls-position="right" placeholder="请输入Port" :min="0" :max="65535" v-else/>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="24">
            <el-form-item label="PLC寄存器地址" prop="machinePLCData">
              <el-input v-model="form.machinePLCData" type="textarea" readonly v-if="optType=='view'"></el-input>
              <el-input v-model="form.machinePLCData" type="textarea" placeholder="含义:上报key寄存器地址:数据类型" maxlength="1000" show-word-limit v-else></el-input>
            </el-form-item>
          </el-col>
        </el-row>
        <h3 style="margin-top: 0;padding-left: 32px"><b><i>采集配置</i></b></h3>
        <el-row>
          <el-col :span="12">
            <el-form-item label="主程序采集方式" prop="mainProgramNumType">
              <el-select v-model="form.mainProgramNumType" @change="mainProgramNumTypeChange" :disabled="optType=='view'" placeholder="请选主程序号采集方式">
                <el-option
                  v-for="item in dict.type.mes_machinery_counttype"
                  :key="item.value"
                  :label="item.label"
                  :value="parseInt(item.value)"
                ></el-option>
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="主程序宏变量" prop="mainProgramNumVariable" v-if="form.mainProgramNumType == 2">
              <el-input v-model="form.mainProgramNumVariable" placeholder="请输入主程序宏变量" maxlength="50" :readonly="optType=='view'"></el-input>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="子程序采集方式" prop="subProgramNumType">
              <el-select v-model="form.subProgramNumType" @change="subProgramNumTypeChange" :disabled="optType=='view'" placeholder="请选子程序号采集方式">
                <el-option
                  v-for="item in dict.type.mes_machinery_counttype"
                  :key="item.value"
                  :label="item.label"
                  :value="parseInt(item.value)"
                ></el-option>
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="子程序宏变量" prop="subProgramNumVariable" v-if="form.subProgramNumType == 2">
              <el-input v-model="form.subProgramNumVariable" placeholder="请输入子程序宏变量" maxlength="50" :readonly="optType=='view'"></el-input>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="加工数采集方式" prop="countType">
              <el-select v-model="form.countType" @change="countTypeChange" :disabled="optType=='view'" placeholder="请选加工数采集方式">
                <el-option
                  v-for="item in dict.type.mes_machinery_counttype"
                  :key="item.value"
                  :label="item.label"
                  :value="parseInt(item.value)"
                ></el-option>
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="工件计数宏变量" prop="countVariable" v-if="form.countType == 2">
              <el-input v-model="form.countVariable" placeholder="请输入工件计数宏变量" maxlength="50" :readonly="optType=='view'"></el-input>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row v-if="optType=='view' && form.countType == 2">
          <el-col :span="12">
            <el-form-item label="">
              <el-button size="medium" :disabled="hblreadLoad" @click="getCountValue" v-hasPermi="['mes:machine:machine:iot']">读取工件计数宏变量值</el-button> {{countValue}}
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="">
              <el-button size="medium" :disabled="hblreadLoad" @click="clearCountValue" v-hasPermi="['mes:machine:machine:iot']">工件计数清零</el-button>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="子加工数采集方式" prop="subCountType" label-width="140px">
              <el-select v-model="form.subCountType" @change="subCountTypeChange" :disabled="optType=='view'" placeholder="请选子加工数采集方式">
                <el-option
                  v-for="item in dict.type.mes_machinery_counttype"
                  :key="item.value"
                  :label="item.label"
                  :value="parseInt(item.value)"
                ></el-option>
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="子工件计数宏变量" prop="subCountVariable" v-if="form.subCountType == 2" label-width="140px">
              <el-input v-model="form.subCountVariable" placeholder="请输入子工件计数宏变量" maxlength="50" :readonly="optType=='view'"></el-input>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row v-if="optType=='view' && form.subCountType == 2">
          <el-col :span="12">
            <el-form-item label="">
              <el-button size="medium" :disabled="hblreadLoad" @click="getSubCountValue" v-hasPermi="['mes:machine:machine:iot']">读取子工件计数宏变量值</el-button> {{subCountValue}}
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="">
              <el-button size="medium" :disabled="hblreadLoad" @click="clearSubCountValue" v-hasPermi="['mes:machine:machine:iot']">子工件计数清零</el-button>
            </el-form-item>
          </el-col>
        </el-row>
        <h3 style="margin-top: 0;padding-left: 32px"><b><i>DNC配置</i></b></h3>
        <el-row>
          <el-col :span="12">
            <el-form-item label="DNC传输方式" prop="dncTransmissionType">
              <el-select v-model="form.dncTransmissionType" @change="dncTransmissionTypeChange" :disabled="optType=='view'" placeholder="请选DNC传输方式">
                <el-option
                  v-for="item in dict.type.mes_machinery_dnctrantype"
                  :key="item.value"
                  :label="item.label"
                  :value="parseInt(item.value)"
                ></el-option>
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="CNC程序目录" prop="cncDirectory" v-if="form.dncTransmissionType == 1">
              <el-input v-model="form.cncDirectory" placeholder="请输入CNC程序目录" maxlength="150" :readonly="optType=='view'"></el-input>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row v-if="form.dncTransmissionType == 2">
          <el-col :span="12">
            <el-form-item label="FTP的IP" prop="ftpIp">
              <el-input v-model="form.ftpIp" placeholder="请输入IP" maxlength="50" :readonly="optType=='view'"></el-input>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="FTP的Port" prop="ftpPort">
              <el-input-number v-model="form.ftpPort" controls-position="right" placeholder="请输入Port" :min="0" :max="65535" :disabled="optType=='view'"></el-input-number>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row v-if="form.dncTransmissionType == 2">
          <el-col :span="12">
            <el-form-item label="FTP的用户名" prop="ftpUsername">
              <el-input v-model="form.ftpUsername" maxlength="50" placeholder="请输入的用户名" :readonly="optType=='view'"></el-input>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="FTP的密码" prop="ftpPassword">
              <el-input type="password" v-model="form.ftpPassword" maxlength="50" controls-position="right" placeholder="请输入密码" :disabled="optType=='view'"></el-input>
            </el-form-item>
          </el-col>
        </el-row>
        <h3 style="margin-top: 0;padding-left: 32px"><b><i>驱动参数</i></b></h3>
        <el-row>
          <el-col :span="24">
            <el-form-item label="是否自动驱动" prop="isAutoDrive">
              <el-radio-group v-model="form.isAutoDrive" :disabled="optType=='view'">
                <el-radio :label="1">是</el-radio>
                <el-radio :label="2">否</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="缺省驱动类型" prop="driveType">
              <el-select v-model="form.driveType" @change="driveTypeChange" clearable :disabled="optType=='view'" placeholder="无驱动类型">
                <el-option
                  v-for="item in dict.type.mes_machinery_drivetype"
                  :key="item.value"
                  :label="item.label"
                  :value="parseInt(item.value)"
                ></el-option>
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12" v-if="form.driveType">
            <el-form-item label="程序切换宏变量" prop="programChangeVariable">
              <el-input v-model="form.programChangeVariable" placeholder="请输入程序切换宏变量" maxlength="50" :readonly="optType=='view'"></el-input>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row v-if="form.driveType">
          <el-col :span="24">
            <el-form-item label="开关门控制器" prop="isDoorControl">
              <el-radio-group v-model="form.isDoorControl" :disabled="optType=='view'" @change="isDoorControlChange">
                <el-radio v-for="item in dict.type.mes_machinery_switch" :label="parseInt(item.value)">{{item.label}}</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row v-if="form.isDoorControl == 1">
          <el-col :span="24">
            <el-form-item :label="form.driveType == 1 ? '开关门宏变量' : '开关门状态地址'" prop="doorVariable">
              <el-input v-model="form.doorVariable" placeholder="请输入值" maxlength="50" :readonly="optType=='view'"></el-input>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row v-if="form.isDoorControl == 1">
          <el-col :span="12">
            <span>程序启动前进行开门检测(判断CNC是否开着门)</span>
            <el-form-item prop="programStartCheck">
              <el-radio-group v-model="form.programStartCheck" :disabled="optType=='view'">
                <el-radio v-for="item in dict.type.mes_machinery_switch" :label="parseInt(item.value)">{{item.label}}</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <span>程序启动前进行开门检测(判断CNC是否开着门)</span>
            <el-form-item prop="programEndCheck">
              <el-radio-group v-model="form.programEndCheck" :disabled="optType=='view'">
                <el-radio v-for="item in dict.type.mes_machinery_switch" :label="parseInt(item.value)">{{item.label}}</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="24" v-if="form.driveType == 1">
            <el-form-item label-width="170px" label="虚拟梯形图控制宏变量" prop="softdriveControlVariable">
              <el-input v-model="form.softdriveControlVariable" placeholder="请输入虚拟梯形图控制宏变量" maxlength="50" :readonly="optType=='view'"></el-input>
            </el-form-item>
          </el-col>
          <el-col :span="24" v-if="form.driveType == 2">
            <el-form-item label-width="240px" label="程序执行动作地址(闭路检查 50ms)" prop="programExecuteVariable">
              <el-input v-model="form.programExecuteVariable" placeholder="请输入程序执行动作地址" maxlength="50" :readonly="optType=='view'"></el-input>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row v-if="form.driveType == 1">
          <span>虚拟梯形图程序内容(O0001)</span><span style="color: red;"> 注意：请将“加工数采集方式”设为“宏变量”，并设置好“工件计数宏变量”，否则将无法进行工件计数采集！<br><br></span>
          <div v-if="optType=='view'"><el-button size="medium" :disabled="requestLoad" @click="createProgram">生成虚拟梯形图程序</el-button>
            <el-button size="medium" :disabled="requestLoad" @click="sendProgramToCnc" v-hasPermi="['mes:machine:machine:iot']">下发至CNC</el-button>
          </div>
          <el-col :span="24">
            <div class="el-textarea__inner">
              O0001;<br>
              G5.1Q0;<br>
              {{form.softdriveControlVariable}}=1;<br>
              {{form.programChangeVariable}}=0;<br>
              <span v-if="form.isDoorControl == 1">{{form.doorVariable}}=0;<br></span>
              N1;<br>
              IF[{{form.programChangeVariable}}EQ0]GOTO2;<br>
              <span v-if="form.isDoorControl == 1">{{form.doorVariable}}=1;<br></span>
              G65 P{{form.programChangeVariable}};<br>
              {{form.programChangeVariable}}=0;<br>
              <span v-if="form.isDoorControl == 1">{{form.doorVariable}}=0;<br></span>
              <span v-if="form.countType == 2">{{form.countVariable}}={{form.countVariable}}+1;<br></span>
              N2;<br>
              IF[{{form.softdriveControlVariable}}EQ1]GOTO1;<br>
              <span v-if="form.isDoorControl == 1">{{form.doorVariable}}=0;<br></span>
              {{form.programChangeVariable}}=0;<br>
              {{form.softdriveControlVariable}}=1;<br>
              <span v-if="form.countType == 2">{{form.countVariable}}={{form.countVariable}}-1;<br></span>
              G5.1Q1;<br>
              M30;
            </div>
          </el-col>
        </el-row>
        <el-row v-if="form.driveType == 2">
          <el-col :span="12">
            <el-form-item label="执行状态地址" prop="programExecuteStstusVariable">
              <el-input v-model="form.programExecuteStstusVariable" placeholder="请输入执行状态地址" maxlength="50" :readonly="optType=='view'"></el-input>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="急停状态地址" prop="programStopStstusVariable">
              <el-input v-model="form.programStopStstusVariable" placeholder="请输入急停状态地址" maxlength="50" :readonly="optType=='view'"></el-input>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row v-if="form.driveType == 2">
          <el-col :span="12">
            <el-form-item label="驱动方式" prop="driveMode">
              <el-select v-model="form.driveMode" @change="driveModeChange" :disabled="optType=='view'" placeholder="请选择驱动方式">
                <el-option
                  v-for="item in dict.type.mes_machinery_drivemode"
                  :key="item.value"
                  :label="item.label"
                  :value="parseInt(item.value)"
                ></el-option>
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="PLC类型" prop="plcType" v-if="form.driveType == 2 && form.driveMode == 2">
              <el-select v-model="form.plcType" clearable :disabled="optType=='view'" placeholder="请选择PLC类型">
                <el-option
                  v-for="item in dict.type.mes_machinery_plctype"
                  :key="item.value"
                  :label="item.label"
                  :value="parseInt(item.value)"
                ></el-option>
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row v-if="form.driveType == 2 && form.driveMode == 2">
          <el-col :span="12">
            <el-form-item label="PLC的IP" prop="plcIp">
              <el-input v-model="form.plcIp" placeholder="请输入PLC的IP" maxlength="50" :readonly="optType=='view'"></el-input>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="PLC的Port" prop="plcPort">
              <el-input-number v-model="form.plcPort" controls-position="right" placeholder="请输入PLC的Port" :min="0" :max="65535" :disabled="optType=='view'"></el-input-number>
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

    <!-- 物料导入对话框 -->
    <el-dialog :title="upload.title" :visible.sync="upload.open" width="400px" append-to-body>
      <el-upload
        ref="upload"
        :limit="1"
        accept=".xlsx, .xls"
        :headers="upload.headers"
        :action="upload.url + '?updateSupport=' + upload.updateSupport"
        :disabled="upload.isUploading"
        :on-progress="handleFileUploadProgress"
        :on-success="handleFileSuccess"
        :auto-upload="false"
        drag
      >
        <i class="el-icon-upload"></i>
        <div class="el-upload__text">将文件拖到此处，或<em>点击上传</em></div>
        <div class="el-upload__tip text-center" slot="tip">
          <div class="el-upload__tip" slot="tip">
            <el-checkbox v-model="upload.updateSupport" /> 是否更新已经存在的设备数据
          </div>
          <span>仅允许导入xls、xlsx格式文件。</span>
          <el-link type="primary" :underline="false" style="font-size:12px;vertical-align: baseline;" @click="importTemplate">下载模板</el-link>
        </div>
      </el-upload>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" @click="submitFileForm">确 定</el-button>
        <el-button @click="upload.open = false">取 消</el-button>
      </div>
    </el-dialog>
    <!-- 程序选择对话框 -->
    <el-dialog title="程序管理" :visible.sync="openProgram" width="1080px" append-to-body>
      <MachineryProgram v-if="openProgram" :machineryId="machineryId"></MachineryProgram>
      <div slot="footer" class="dialog-footer">
        <el-button @click="openProgram = false">关 闭</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import {addMachinery, delMachinery, getMachinery, listMachinery, updateMachinery} from "@/api/mes/dv/machinery";
import {setValue, createProgram, getValue, sendProgramToCnc} from "@/api/mes/dv/machine";
import {listMachinerytype} from "@/api/mes/dv/machinerytype";
import {listAllWorkshop} from "@/api/mes/md/workshop";
import {genCode} from "@/api/system/autocode/rule"
import {getToken} from "@/utils/auth";
import {validPhone} from "@/utils/validate";
import Treeselect from "@riophae/vue-treeselect";
import ImageUpload from "@/components/ImageUpload/index.vue"
import "@riophae/vue-treeselect/dist/vue-treeselect.css";
import MachineryProgram from "./program.vue";

export default {
  name: "Machinery",
  dicts: ['sys_yes_no','mes_machinery_status','mes_machinery_type','mes_machinery_nctype','mes_machinery_dnctrantype','mes_machinery_drivetype', 'mes_machinery_switch','mes_machinery_counttype','mes_machinery_drivemode','mes_machinery_plctype'],
  components: { Treeselect, ImageUpload, MachineryProgram },
  data() {
    return {
      pickerOptions: {
        shortcuts: [{
          text: '今天',
          onClick(picker) {
            picker.$emit('pick', new Date());
          }
        }, {
          text: '昨天',
          onClick(picker) {
            const date = new Date();
            date.setTime(date.getTime() - 3600 * 1000 * 24);
            picker.$emit('pick', date);
          }
        }, {
          text: '一周前',
          onClick(picker) {
            const date = new Date();
            date.setTime(date.getTime() - 3600 * 1000 * 24 * 7);
            picker.$emit('pick', date);
          }
        }]
      },
      optType: undefined,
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
      // 物料产品表格数据
      machineryList: [],
      // 弹出层标题
      title: "",
      // 设备类型树选项
      machineryTypeOptions: [],
      //车间选项
      workshopOptions:[],
      // 是否显示弹出层
      open: false,
      // 设备类型名称
      machineryTypeName: undefined,
      //自动生成物料编码标识
      autoGenFlag: false,
      // 表单参数
      form: {},
      defaultProps: {
        children: "children",
        label: "machineryTypeName"
      },
      // 用户导入参数
      upload: {
        // 是否显示弹出层（用户导入）
        open: false,
        // 弹出层标题（用户导入）
        title: "",
        // 是否禁用上传
        isUploading: false,
        // 是否更新已经存在的用户数据
        updateSupport: 0,
        // 设置上传的请求头部
        headers: { Authorization: "Bearer " + getToken() },
        // 上传的地址
        url: process.env.VUE_APP_BASE_API + "/mes/dv/machinery/importData"
      },
      // 查询参数
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        machineryCode: null,
        machineryName: null,
        machineryBrand: null,
        machinerySpec: null,
        machineryTypeId: null,
        machineryTypeCode: null,
        machineryTypeName: null,
        workshopId: null,
        workshopCode: null,
        workshopName: null,
        status: null,
        buyTime: null,
        type: null
      },

      // 表单校验
      rules: {
        machineryCode: [
          { required: true, message: "设备编码不能为空", trigger: "blur" },
          { max: 64, message: '设备编码长度必须小于64个字符', trigger: 'blur' }
        ],
        machineryName: [
          { required: true, message: "设备名称不能为空", trigger: "blur" }
        ],
        workshopId: [
          { required: true, message: "车间不能为空",trigger: "change"}
        ],
        machineryTypeId: [
          { required: true, message: "设备分类不能为空", trigger: "change" }
        ],
        responsiblePhone: [
          { validator: validPhone.bind(this), trigger: "blur" }
        ],
        workHour: [
          { required: true, message: "参考机时不能为空", trigger: "blur" }
        ],
        workCapacity: [
          { required: true, message: "参考产能不能为空", trigger: "blur" }
        ],
        machineNcType: [
          { required: true, message: '请选择NC类型', trigger: 'change' }
        ],
        machineIP: [
          { required: true, message: "IP不能为空", trigger: "blur" }
        ],
        machinePort: [
          { required: true, message: "Port不能为空", trigger: "blur" }
        ],
        mainProgramNumType: [
          { required: true, message: '请选择主程序号采集方式', trigger: 'change' }
        ],
        mainProgramNumVariable: [
          { required: true, message: "主程序号宏变量不能为空", trigger: "blur" }
        ],
        subProgramNumType: [
          { required: true, message: '请选择子程序号采集方式', trigger: 'change' }
        ],
        subProgramNumVariable: [
          { required: true, message: "子程序号宏变量不能为空", trigger: "blur" }
        ],
        countType: [
          { required: true, message: '请选择加工数采集方式', trigger: 'change' }
        ],
        countVariable: [
          { required: true, message: "工件计数宏变量不能为空", trigger: "blur" }
        ],
        subCountType: [
          { required: true, message: '请选择子加工数采集方式', trigger: 'change' }
        ],
        subCountVariable: [
          { required: true, message: "子工件计数宏变量不能为空", trigger: "blur" }
        ],
        dncTransmissionType: [
          { required: true, message: '请选择DNC传输方式', trigger: 'change' }
        ],
        cncDirectory: [
          { required: true, message: "CNC程序目录不能为空", trigger: "blur" }
        ],
        ftpIp: [
          { required: true, message: "FTP的IP不能为空", trigger: "blur" }
        ],
        ftpPort: [
          { required: true, message: "FTP的Port不能为空", trigger: "blur" }
        ],
        ftpUsername: [
          { required: true, message: "FTP的用户名不能为空", trigger: "blur" }
        ],
        ftpPassword: [
          { required: true, message: "FTP的密码不能为空", trigger: "blur" }
        ],
        programChangeVariable: [
          { required: true, message: "程序切换宏变量不能为空", trigger: "blur" }
        ],
        isDoorControl: [
          { required: true, message: '请选择开关门控制器', trigger: 'change' }
        ],
        doorVariable: [
          { required: true, message: "开关门信息不能为空", trigger: "blur" }
        ],
        programStartCheck: [
          { required: true, message: '请选择开关门信息', trigger: 'change' }
        ],
        programEndCheck: [
          { required: true, message: '请选择开关门信息', trigger: 'change' }
        ],
        softdriveControlVariable: [
          { required: true, message: "虚拟梯形图控制宏变量不能为空", trigger: "blur" }
        ],
        programExecuteVariable: [
          { required: true, message: "程序执行动作地址不能为空", trigger: "blur" }
        ],
        programExecuteStstusVariable: [
          { required: true, message: "执行状态地址不能为空", trigger: "blur" }
        ],
        programStopStstusVariable: [
          { required: true, message: "急停状态地址不能为空", trigger: "blur" }
        ],
        driveMode: [
          { required: true, message: '请选择驱动方式', trigger: 'change' }
        ],
        plcType: [
          { required: true, message: '请选择PLC类型', trigger: 'change' }
        ],
        plcIp: [
          { required: true, message: "PLC的IP不能为空", trigger: "blur" }
        ],
        plcPort: [
          { required: true, message: "PLC的Port不能为空", trigger: "blur" }
        ],
        isAutoDrive: [
          { required: true, message: "请选择是否自动驱动", trigger: "change" }
        ]
      },
      countValue: null,
      requestLoad: false,
      hblreadLoad: false,
      openProgram: false,
      machineryId: undefined
    };
  },
  watch: {
    // 根据设备分类名称筛选分类树
    machineryTypeName(val) {
      this.$refs.tree.filter(val);
    }
  },
  created() {
    this.getList();
    this.getTreeselect();
  },
  methods: {
    /** 查询物料编码列表 */
    getList() {
      this.loading = true;
      listMachinery(this.queryParams).then(response => {
          this.machineryList = response.rows;
          this.total = response.total;
          this.loading = false;
        }
      );
    },
    getWorkshops(){
      listAllWorkshop().then( response => {
        this.workshopOptions =response.data;
      });
    },
    /** 转换设备类型数据结构 */
    normalizer(node) {
      if (node.children && !node.children.length) {
        delete node.children;
      }
      return {
        id: node.machineryTypeId,
        label: node.machineryTypeName,
        children: node.children
      };
    },
	/** 查询设备类型下拉树结构 */
    getTreeselect() {
      listMachinerytype().then(response => {
        // debugger;
        this.machineryTypeOptions = [];
        const data = this.handleTree(response.data, "machineryTypeId", "parentTypeId")[0];
        this.machineryTypeOptions.push(data);
      });
    },
    // 筛选节点
    filterNode(value, data) {
      if (!value) return true;
      return data.machineryTypeName.indexOf(value) !== -1;
    },
    // 节点单击事件
    handleNodeClick(data) {
      this.queryParams.machineryTypeId = data.machineryTypeId;
      this.handleQuery();
    },
    // 取消按钮
    cancel() {
      this.open = false;
      this.reset();
    },
    // 表单重置
    reset() {
      this.form = {
        machineryId: null,
        machineryCode: null,
        machineryName: null,
        machineryBrand: null,
        machinerySpec: null,
        machineryTypeId: null,
        machineryTypeCode: null,
        machineryTypeName: null,
        workshopId: null,
        workshopCode: null,
        workshopName: null,
        status: "STOP",
        remark: null,
        createBy: null,
        createTime: null,
        updateBy: null,
        updateTime: null,
        buyTime: null,
        type: 1,
        responsibleName: null,
        responsiblePhone: null,
        machineNcType: null,
        machineIP: null,
        machinePLCData: null,
        mainProgramNumType: 1,
        mainProgramNumVariable: null,
        subProgramNumType: 1,
        subProgramNumVariable: null,
        countType: 1,
        countVariable: null,
        subCountType: 1,
        subCountVariable: null,
        dncTransmissionType: 1,
        cncDirectory: null,
        ftpIp: null,
        ftpUsername: null,
        ftpPassword: null,
        programChangeVariable: null,
        driveType: null,
        isDoorControl: null,
        doorVariable: null,
        programStartCheck: null,
        programEndCheck: null,
        softdriveControlVariable: null,
        programExecuteVariable: null,
        programExecuteStstusVariable: null,
        programStopStstusVariable: null,
        driveMode: null,
        plcType: null,
        plcIp: null,
        isAutoDrive: 2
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
      this.ids = selection.map(item => item.machineryId);
      this.single = selection.length != 1;
      this.multiple = !selection.length;
    },
    // 查询明细按钮操作
    handleView(row){
      this.reset();
      this.getTreeselect();
      this.getWorkshops();
      const machineryId = row.machineryId || this.ids;
      getMachinery(machineryId).then(response => {
        this.form = response.data;
        this.open = true;
        this.title = "查看设备信息";
        this.optType = "view";
      });
    },
    /** 新增按钮操作 */
    handleAdd() {
      // debugger;
      this.reset();
      this.getTreeselect();
      this.getWorkshops();
      if(this.queryParams.machineryTypeId != 0){
        this.form.machineryTypeId = this.queryParams.machineryTypeId;
      }
      this.optType = "add";
      this.open = true;
      this.title = "新增设备";
    },
    /** 修改按钮操作 */
    handleUpdate(row) {
      this.reset();
      this.getTreeselect();
      this.getWorkshops();
      const machineryId = row.machineryId || this.ids
      getMachinery(machineryId).then(response => {
        this.form = response.data;
        this.open = true;
        this.title = "修改设备";
        this.optType = "edit";
      });
    },
    /** 提交按钮 */
    submitForm: function() {
      this.$refs["form"].validate(valid => {
        if (valid) {
          if (this.form.machineryId != undefined) {
            updateMachinery(this.form).then(response => {
              this.$modal.msgSuccess("修改成功");
              this.open = false;
              this.getList();
            });
          } else {
            debugger;
            addMachinery(this.form).then(response => {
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
      const machineryIds = row.machineryId || this.ids;
      this.$modal.confirm('确认删除数据项？').then(function() {
        return delMachinery(machineryIds);
      }).then(() => {
        this.getList();
        this.$modal.msgSuccess("删除成功");
      }).catch(() => {});
    },
    /** 导出按钮操作 */
    handleExport() {
      this.download('mes/dv/machinery/export', {
        ...this.queryParams
      }, `machinery_${new Date().getTime()}.xlsx`)
    },
    /** 导入按钮操作 */
    handleImport() {
      this.upload.title = "设备导入";
      this.upload.open = true;
    },
    /** 下载模板操作 */
    importTemplate() {
      this.download('mes/dv/machinery/importTemplate', {
      }, `md_item_${new Date().getTime()}.xlsx`)
    },
    // 文件上传中处理
    handleFileUploadProgress(event, file, fileList) {
      this.upload.isUploading = true;
    },
    // 文件上传成功处理
    handleFileSuccess(response, file, fileList) {
      this.upload.open = false;
      this.upload.isUploading = false;
      this.$refs.upload.clearFiles();
      this.$alert("<div style='overflow: auto;overflow-x: hidden;max-height: 70vh;padding: 10px 20px 0;'>" + response.msg + "</div>", "导入结果", { dangerouslyUseHTMLString: true });
      this.getList();
    },
    // 提交上传文件
    submitFileForm() {
      this.$refs.upload.submit();
    },
    //自动生成编码
    handleAutoGenChange(autoGenFlag){
      if(autoGenFlag){
        genCode('MACHINERY_CODE').then(response =>{
          this.form.machineryCode = response;
        });
      }else{
        this.form.machineryCode = null;
      }
    },
    mainProgramNumTypeChange(value) {
      if (value != 2) {
        this.form.mainProgramNumVariable = null;
      }
    },
    subProgramNumTypeChange(value) {
      if (value != 2) {
        this.form.subProgramNumVariable = null;
      }
    },
    countTypeChange(value) {
      if (value != 2) {
        this.form.countVariable = null;
      }
    },
    subCountTypeChange(value) {
      if (value != 2) {
        this.form.subCountVariable = null;
      }
    },
    dncTransmissionTypeChange(value) {
      if (value != 1) {
        this.form.cncDirectory = null;
      }
      if (value != 2) {
        this.form.ftpIp = null;
        delete this.form.ftpPort;
        this.form.ftpUsername = null;
        this.form.ftpPassword = null;
      }
    },
    driveTypeChange(value) {
      if (value == '') {
        this.form.programChangeVariable = null;
        this.form.isDoorControl = null;
        this.form.doorVariable = null;
        this.form.programStartCheck = null;
        this.form.programEndCheck = null;
      }
      if (value != 1) {
        this.form.softdriveControlVariable = null;
      }
      if (value != 2) {
        this.form.programExecuteVariable = null;
        this.form.programExecuteStstusVariable = null;
        this.form.programStopStstusVariable = null;
        this.form.driveMode = null;
        this.form.plcType = null;
        this.form.plcIp = null;
        delete this.form.plcPort;
      }
      if (value == 2) {
        this.form.driveMode = 1;
      }
    },
    isDoorControlChange(value) {
      if (value != 1) {
        this.form.doorVariable = null;
        this.form.programStartCheck = null;
        this.form.programEndCheck = null;
      }
    },
    driveModeChange(value) {
      if (value != 2) {
        this.form.plcType = null;
        this.form.plcIp = null;
        delete this.form.plcPort;
      }
    },
    machineryTypeIdChange(value) {
      this.$nextTick(() => {
        this.$refs["form"].validateField('machineryTypeId');
      })
      if (!value) {
        this.form.machineryTypeCode = null;
        this.form.machineryTypeName = null;
      }
    },
    workshopIdChange(value) {
      const item = this.workshopOptions.find(item => item.workshopId == value);
      this.form.workshopCode = item? item.workshopCode : null;
      this.form.workshopName = item? item.workshopName : null;
    },
    machineryTypeIdSelect(node, instanceId) {
      this.form.machineryTypeCode = node.machineryTypeCode;
      this.form.machineryTypeName = node.machineryTypeName;
    },
    createProgram() {
      if (this.requestLoad) {
        return;
      }
      this.requestLoad = true;
      createProgram(this.form.machineryId).then(response => {
        this.$modal.msgSuccess("生成成功");
      }).finally(() => {
        this.requestLoad = false;
      });
    },
    sendProgramToCnc() {
      if (this.requestLoad) {
        return;
      }
      this.requestLoad = true;
      sendProgramToCnc(this.form.machineryId, {programId: null}).then(response => {
        this.$modal.msgSuccess("下发成功");
      }).finally(() => {
        this.requestLoad = false;
      });
    },
    getCountValue() {
      if (!this.form.countVariable) {
        this.$modal.msgWarning("请先维护工件计数宏变量");
      } else {
        this.hblreadLoad = true;
        getValue(this.form.machineryId, {path: this.form.countVariable}).then(response => {
          this.countValue = response.data;
          this.$modal.msgSuccess("操作成功");
        }).finally(() => {
          this.hblreadLoad = false;
        })
      }
    },
    clearCountValue() {
      if (!this.form.countVariable) {
        this.$modal.msgSuccess("请先维护工件计数宏变量");
      } else {
        this.hblreadLoad = true;
        setValue(this.form.machineryId, {path: this.form.countVariable, val : 0}).then(response => {
          if (response.code === 200) {
            this.$modal.msgSuccess("操作成功");
          }
        }).finally(() => {
          this.hblreadLoad = false;
        })
      }
    },
    getSubCountValue() {
      if (!this.form.subCountVariable) {
        this.$modal.msgWarning("请先维护子工件计数宏变量");
      } else {
        this.hblreadLoad = true;
        getValue(this.form.machineryId, {path: this.form.subCountVariable}).then(response => {
          this.subCountValue = response.data;
          this.$modal.msgSuccess("操作成功");
        }).finally(() => {
          this.hblreadLoad = false;
        })
      }
    },
    clearSubCountValue() {
      if (!this.form.subCountVariable) {
        this.$modal.msgSuccess("请先维护子工件计数宏变量");
      } else {
        this.hblreadLoad = true;
        setValue(this.form.machineryId, {path: this.form.subCountVariable, val : 0}).then(response => {
          if (response.code === 200) {
            this.$modal.msgSuccess("操作成功");
          }
        }).finally(() => {
          this.hblreadLoad = false;
        })
      }
    },
    //图片上传成功
    handleImgUplaoded(imgUrl){
      this.form.imgUrl = imgUrl;
    },
    //图片移除
    handleImgRemoved(){
      this.form.imgUrl = null;
    },
    // 程序按钮操作
    handleProgramEdit(row) {
      this.machineryId = row.machineryId;
      this.openProgram = true;
    }
  }
};
</script>

<style lang="scss">
  .machinery-form {
    label {
      font-weight: normal;
    }
  }
</style>
