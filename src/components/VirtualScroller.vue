<template>
  <div 
    class="virtual-scroller"
    :style="containerStyle"
    @scroll="onScroll"
    ref="container"
  >
    <!-- 总高度占位器 -->
    <div 
      class="scroller-phantom"
      :style="{ height: totalHeight + 'px' }"
    >
      <!-- 可见区域容器 -->
      <div 
        class="scroller-visible"
        :style="{ transform: `translateY(${offsetY}px)` }"
        ref="visibleArea"
      >
        <!-- 动态渲染的项目 -->
        <div
          v-for="item in visibleItems"
          :key="getItemKey(item)"
          class="scroller-item"
          :style="itemStyle"
          :data-index="item.virtualIndex"
        >
          <slot 
            :item="item.data" 
            :index="item.virtualIndex"
            :isVirtual="true"
          />
        </div>
      </div>
      
      <!-- 加载指示器 -->
      <div 
        v-if="isLoading && visibleItems.length > 0"
        class="scroller-loading"
        :style="{ transform: `translateY(${totalHeight - 50}px)` }"
      >
        <el-loading-spinner />
        <span>加载中...</span>
      </div>
    </div>
  </div>
</template>

<script>
/**
 * Phase 2 数据加载优化 - 虚拟滚动组件
 * 
 * 功能特性：
 * - 高性能虚拟滚动
 * - 动态项目高度计算
 * - 平滑滚动体验
 * - 懒加载集成
 * 
 * 作者: Claude Code Assistant
 * 创建时间: 2025-08-27
 * 版本: v2.0
 */
export default {
  name: 'VirtualScroller',
  
  props: {
    // 数据源
    items: {
      type: Array,
      default: () => []
    },
    
    // 项目高度 (固定高度模式)
    itemHeight: {
      type: Number,
      default: 40
    },
    
    // 是否启用动态高度
    dynamicHeight: {
      type: Boolean,
      default: false
    },
    
    // 容器高度
    height: {
      type: [Number, String],
      default: 400
    },
    
    // 预渲染的项目数量 (上下各渲染的额外项目数)
    renderThreshold: {
      type: Number,
      default: 5
    },
    
    // 滚动到底部的阈值 (距离底部多少像素时触发loadMore)
    loadMoreThreshold: {
      type: Number,
      default: 100
    },
    
    // 是否正在加载
    isLoading: {
      type: Boolean,
      default: false
    },
    
    // 是否还有更多数据
    hasMore: {
      type: Boolean,
      default: true
    },
    
    // 项目唯一键生成函数
    keyField: {
      type: [String, Function],
      default: 'id'
    }
  },
  
  data() {
    return {
      // 滚动状态
      scrollTop: 0,
      containerHeight: 0,
      
      // 可见区域计算
      visibleStartIndex: 0,
      visibleEndIndex: 0,
      
      // 项目高度缓存 (动态高度模式)
      itemHeights: new Map(),
      
      // 位置缓存
      positionCache: [],
      
      // 性能监控
      lastScrollTime: 0,
      scrollFrameId: null,
      
      // 初始化状态
      isInitialized: false
    }
  },
  
  computed: {
    /**
     * 容器样式
     */
    containerStyle() {
      return {
        height: typeof this.height === 'number' ? `${this.height}px` : this.height,
        overflow: 'auto',
        position: 'relative'
      }
    },
    
    /**
     * 项目样式
     */
    itemStyle() {
      if (!this.dynamicHeight) {
        return {
          height: `${this.itemHeight}px`,
          minHeight: `${this.itemHeight}px`
        }
      }
      return {}
    },
    
    /**
     * 总高度计算
     */
    totalHeight() {
      if (!this.items.length) return 0
      
      if (this.dynamicHeight) {
        // 动态高度模式：累加所有项目的高度
        return this.positionCache.length > 0 
          ? this.positionCache[this.positionCache.length - 1].bottom
          : this.items.length * this.itemHeight
      } else {
        // 固定高度模式：项目数量 × 固定高度
        return this.items.length * this.itemHeight
      }
    },
    
    /**
     * 偏移量计算
     */
    offsetY() {
      if (!this.positionCache.length) return 0
      
      return this.visibleStartIndex > 0 
        ? this.positionCache[this.visibleStartIndex - 1].bottom
        : 0
    },
    
    /**
     * 可见项目列表
     */
    visibleItems() {
      const items = []
      
      for (let i = this.visibleStartIndex; i <= this.visibleEndIndex && i < this.items.length; i++) {
        items.push({
          data: this.items[i],
          virtualIndex: i
        })
      }
      
      return items
    }
  },
  
  watch: {
    items: {
      handler() {
        this.initializePositions()
        this.updateVisibleRange()
      },
      immediate: true
    },
    
    itemHeight() {
      this.initializePositions()
      this.updateVisibleRange()
    }
  },
  
  mounted() {
    this.initializeContainer()
  },
  
  beforeDestroy() {
    this.cleanup()
  },
  
  methods: {
    /**
     * 初始化容器
     */
    initializeContainer() {
      if (this.$refs.container) {
        this.containerHeight = this.$refs.container.offsetHeight
        this.initializePositions()
        this.updateVisibleRange()
        this.isInitialized = true
        
        console.log('VirtualScroller 初始化完成:', {
          containerHeight: this.containerHeight,
          totalItems: this.items.length,
          itemHeight: this.itemHeight
        })
      }
    },
    
    /**
     * 初始化位置缓存
     */
    initializePositions() {
      this.positionCache = []
      
      if (!this.items.length) return
      
      let top = 0
      
      for (let i = 0; i < this.items.length; i++) {
        const height = this.getItemHeight(i)
        
        this.positionCache.push({
          index: i,
          top: top,
          bottom: top + height,
          height: height
        })
        
        top += height
      }
    },
    
    /**
     * 获取项目高度
     * @param {number} index - 项目索引
     * @returns {number} 项目高度
     */
    getItemHeight(index) {
      if (this.dynamicHeight) {
        // 动态高度模式：尝试从缓存获取，否则使用默认高度
        return this.itemHeights.get(index) || this.itemHeight
      } else {
        // 固定高度模式
        return this.itemHeight
      }
    },
    
    /**
     * 更新项目高度 (动态高度模式)
     * @param {number} index - 项目索引
     * @param {number} height - 实际高度
     */
    updateItemHeight(index, height) {
      if (!this.dynamicHeight) return
      
      const oldHeight = this.getItemHeight(index)
      if (oldHeight === height) return
      
      this.itemHeights.set(index, height)
      
      // 重新计算位置缓存
      this.updatePositionCache(index, height - oldHeight)
    },
    
    /**
     * 更新位置缓存
     * @param {number} startIndex - 开始更新的索引
     * @param {number} heightDiff - 高度差异
     */
    updatePositionCache(startIndex, heightDiff) {
      // 更新当前项目
      if (this.positionCache[startIndex]) {
        this.positionCache[startIndex].height += heightDiff
        this.positionCache[startIndex].bottom += heightDiff
      }
      
      // 更新后续项目的位置
      for (let i = startIndex + 1; i < this.positionCache.length; i++) {
        this.positionCache[i].top += heightDiff
        this.positionCache[i].bottom += heightDiff
      }
    },
    
    /**
     * 滚动事件处理
     * @param {Event} e - 滚动事件
     */
    onScroll(e) {
      // 使用 requestAnimationFrame 优化滚动性能
      if (this.scrollFrameId) {
        cancelAnimationFrame(this.scrollFrameId)
      }
      
      this.scrollFrameId = requestAnimationFrame(() => {
        this.handleScroll(e)
      })
    },
    
    /**
     * 处理滚动逻辑
     * @param {Event} e - 滚动事件
     */
    handleScroll(e) {
      const currentTime = Date.now()
      this.lastScrollTime = currentTime
      
      const scrollTop = e.target.scrollTop
      this.scrollTop = scrollTop
      
      // 更新可见范围
      this.updateVisibleRange()
      
      // 检查是否需要加载更多数据
      this.checkLoadMore(e.target)
      
      // 发送滚动事件
      this.$emit('scroll', {
        scrollTop,
        visibleStartIndex: this.visibleStartIndex,
        visibleEndIndex: this.visibleEndIndex
      })
    },
    
    /**
     * 更新可见范围
     */
    updateVisibleRange() {
      if (!this.positionCache.length || !this.containerHeight) return
      
      const scrollTop = this.scrollTop
      const containerHeight = this.containerHeight
      
      // 计算可见区域的开始和结束位置
      const visibleTop = scrollTop
      const visibleBottom = scrollTop + containerHeight
      
      // 二分查找开始索引
      let startIndex = this.binarySearchStart(visibleTop)
      let endIndex = this.binarySearchEnd(visibleBottom)
      
      // 添加预渲染缓冲区
      startIndex = Math.max(0, startIndex - this.renderThreshold)
      endIndex = Math.min(this.items.length - 1, endIndex + this.renderThreshold)
      
      // 更新可见范围
      if (this.visibleStartIndex !== startIndex || this.visibleEndIndex !== endIndex) {
        this.visibleStartIndex = startIndex
        this.visibleEndIndex = endIndex
        
        // 发送可见范围变更事件
        this.$emit('visible-range-change', {
          startIndex,
          endIndex,
          visibleItems: this.visibleItems.length
        })
      }
    },
    
    /**
     * 二分查找开始索引
     * @param {number} scrollTop - 滚动位置
     * @returns {number} 开始索引
     */
    binarySearchStart(scrollTop) {
      let left = 0
      let right = this.positionCache.length - 1
      let result = 0
      
      while (left <= right) {
        const mid = Math.floor((left + right) / 2)
        const position = this.positionCache[mid]
        
        if (position.bottom <= scrollTop) {
          left = mid + 1
        } else {
          result = mid
          right = mid - 1
        }
      }
      
      return result
    },
    
    /**
     * 二分查找结束索引
     * @param {number} scrollBottom - 滚动底部位置
     * @returns {number} 结束索引
     */
    binarySearchEnd(scrollBottom) {
      let left = 0
      let right = this.positionCache.length - 1
      let result = this.positionCache.length - 1
      
      while (left <= right) {
        const mid = Math.floor((left + right) / 2)
        const position = this.positionCache[mid]
        
        if (position.top >= scrollBottom) {
          result = mid
          right = mid - 1
        } else {
          left = mid + 1
        }
      }
      
      return result
    },
    
    /**
     * 检查是否需要加载更多
     * @param {Element} container - 滚动容器
     */
    checkLoadMore(container) {
      if (!this.hasMore || this.isLoading) return
      
      const { scrollTop, scrollHeight, clientHeight } = container
      const distanceToBottom = scrollHeight - (scrollTop + clientHeight)
      
      if (distanceToBottom <= this.loadMoreThreshold) {
        this.$emit('load-more')
      }
    },
    
    /**
     * 获取项目唯一键
     * @param {object} item - 数据项
     * @returns {string|number} 唯一键
     */
    getItemKey(item) {
      if (typeof this.keyField === 'function') {
        return this.keyField(item.data)
      }
      
      return item.data[this.keyField] || item.virtualIndex
    },
    
    /**
     * 滚动到指定项目
     * @param {number} index - 项目索引
     * @param {string} behavior - 滚动行为 ('auto' | 'smooth')
     */
    scrollToItem(index, behavior = 'auto') {
      if (index < 0 || index >= this.items.length) {
        console.warn('VirtualScroller - 滚动索引超出范围:', index)
        return
      }
      
      const position = this.positionCache[index]
      if (position) {
        this.$refs.container.scrollTo({
          top: position.top,
          behavior
        })
      }
    },
    
    /**
     * 滚动到顶部
     * @param {string} behavior - 滚动行为
     */
    scrollToTop(behavior = 'auto') {
      this.$refs.container.scrollTo({
        top: 0,
        behavior
      })
    },
    
    /**
     * 滚动到底部
     * @param {string} behavior - 滚动行为
     */
    scrollToBottom(behavior = 'auto') {
      this.$refs.container.scrollTo({
        top: this.totalHeight,
        behavior
      })
    },
    
    /**
     * 获取滚动状态信息
     * @returns {object} 状态信息
     */
    getScrollState() {
      return {
        scrollTop: this.scrollTop,
        totalHeight: this.totalHeight,
        containerHeight: this.containerHeight,
        visibleStartIndex: this.visibleStartIndex,
        visibleEndIndex: this.visibleEndIndex,
        visibleCount: this.visibleItems.length,
        totalCount: this.items.length
      }
    },
    
    /**
     * 清理资源
     */
    cleanup() {
      if (this.scrollFrameId) {
        cancelAnimationFrame(this.scrollFrameId)
        this.scrollFrameId = null
      }
      
      this.itemHeights.clear()
      this.positionCache = []
      
      console.log('VirtualScroller - 资源已清理')
    }
  }
}
</script>

<style lang="scss" scoped>
.virtual-scroller {
  position: relative;
  will-change: scroll-position;
  
  .scroller-phantom {
    position: relative;
  }
  
  .scroller-visible {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    will-change: transform;
  }
  
  .scroller-item {
    position: relative;
    box-sizing: border-box;
  }
  
  .scroller-loading {
    position: absolute;
    left: 0;
    right: 0;
    height: 50px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    color: #409EFF;
    font-size: 14px;
  }
}

/* 滚动条样式优化 */
.virtual-scroller::-webkit-scrollbar {
  width: 8px;
}

.virtual-scroller::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 4px;
}

.virtual-scroller::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 4px;
  transition: background 0.2s;
}

.virtual-scroller::-webkit-scrollbar-thumb:hover {
  background: #a1a1a1;
}
</style>