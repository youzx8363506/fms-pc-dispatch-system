<template>
  <div class="simple-recall-demo">
    <h2>已回收状态整行颜色测试</h2>
    
    <el-table 
      :data="tableData" 
      border 
      stripe
      :row-class-name="tableRowClassName"
      style="width: 100%; margin-top: 20px;">
      
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="code" label="编号" width="150" />
      <el-table-column prop="name" label="名称" width="200" />
      <el-table-column prop="quantity" label="数量" width="100" />
      
      <!-- 状态列 - 只显示单元格颜色 -->
      <el-table-column prop="status" label="状态" width="120" align="center">
        <template slot-scope="scope">
          <span 
            :style="{
              display: 'inline-block',
              width: '80px',
              color: '#fff',
              padding: '4px 8px',
              borderRadius: '4px',
              fontSize: '12px',
              backgroundColor: getStatusColor(scope.row.status)
            }">
            {{ getStatusText(scope.row.status) }}
          </span>
        </template>
      </el-table-column>
      
      <el-table-column label="操作" width="150">
        <template slot-scope="scope">
          <el-button size="mini" type="text">修改</el-button>
          <el-button size="mini" type="text">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    
    <div style="margin-top: 30px; padding: 20px; background: #f5f7fa; border-radius: 4px;">
      <h3>说明：</h3>
      <ul>
        <li>第一行：状态为"已回收(RECALLED)" - <strong>整行显示浅红色背景</strong></li>
        <li>第二行：状态为"待派工(PENDING)" - <strong>只有状态单元格显示橙色</strong></li>
      </ul>
    </div>
  </div>
</template>

<script>
export default {
  name: 'SimpleRecallDemo',
  
  data() {
    return {
      tableData: [
        {
          id: 1,
          code: 'DIS202501090001',
          name: '测试任务A - 已回收',
          quantity: 100,
          status: 'RECALLED'  // 已回收状态
        },
        {
          id: 2,
          code: 'DIS202501090002',
          name: '测试任务B - 待派工',
          quantity: 200,
          status: 'PENDING'   // 待派工状态
        }
      ]
    }
  },
  
  methods: {
    /**
     * 设置表格行样式类名
     * 只有已回收状态才返回特殊类名
     */
    tableRowClassName({ row }) {
      if (row.status === 'RECALLED') {
        console.log('应用recalled-row类到行:', row)
        return 'recalled-row'
      }
      return ''
    },
    
    /**
     * 获取状态对应的颜色
     */
    getStatusColor(status) {
      const colors = {
        'RECALLED': '#F56C6C',    // 红色 - 已回收
        'PENDING': '#FFA500',     // 橙色 - 待派工
        'DISPATCHED': '#4169E1',  // 蓝色 - 已派工
        'COMPLETED': '#32CD32'    // 绿色 - 已完成
      }
      return colors[status] || '#909399'
    },
    
    /**
     * 获取状态文本
     */
    getStatusText(status) {
      const texts = {
        'RECALLED': '已回收',
        'PENDING': '待派工',
        'DISPATCHED': '已派工',
        'COMPLETED': '已完成'
      }
      return texts[status] || '未知'
    }
  },
  
  mounted() {
    console.log('表格数据:', this.tableData)
  }
}
</script>

<style lang="scss" scoped>
.simple-recall-demo {
  padding: 20px;
  
  h2 {
    color: #303133;
    margin-bottom: 20px;
  }
  
  h3 {
    color: #409EFF;
    margin-bottom: 10px;
  }
  
  ul {
    list-style: disc;
    padding-left: 20px;
    
    li {
      margin: 5px 0;
      color: #606266;
    }
  }
}
</style>

<style lang="scss">
/* 已回收行的样式 - 整行变色 */
.el-table .recalled-row {
  background-color: #fef0f0 !important;
  
  td {
    background-color: #fef0f0 !important;
    color: #909399 !important;
    text-decoration: line-through;
  }
  
  /* 状态列不要删除线 */
  td:nth-child(5) span {
    text-decoration: none !important;
  }
  
  /* 操作列不要删除线 */
  td:last-child {
    text-decoration: none !important;
  }
}

/* 鼠标悬停效果 */
.el-table .recalled-row:hover td {
  background-color: #fde2e2 !important;
}

/* 处理斑马纹 */
.el-table--striped .el-table__body tr.recalled-row.el-table__row--striped td {
  background-color: #fef0f0 !important;
}
</style>