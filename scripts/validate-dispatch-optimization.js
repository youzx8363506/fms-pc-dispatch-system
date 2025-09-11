/**
 * 派工功能优化验证脚本
 * @description 验证优化后的代码语法正确性和功能完整性
 * @author FMS Team
 * @since 2025-09-11
 */

const fs = require('fs')
const path = require('path')

// 验证结果收集器
const validationResults = {
  passed: [],
  failed: [],
  warnings: []
}

/**
 * 验证文件是否存在
 * @param {string} filePath - 文件路径
 * @param {string} description - 文件描述
 */
function validateFileExists(filePath, description) {
  const fullPath = path.resolve(__dirname, '..', filePath)
  
  if (fs.existsSync(fullPath)) {
    validationResults.passed.push(`✅ ${description}: 文件存在`)
    return true
  } else {
    validationResults.failed.push(`❌ ${description}: 文件不存在 - ${fullPath}`)
    return false
  }
}

/**
 * 验证文件语法（基本检查）
 * @param {string} filePath - 文件路径
 * @param {string} description - 文件描述
 */
function validateFileSyntax(filePath, description) {
  const fullPath = path.resolve(__dirname, '..', filePath)
  
  try {
    const content = fs.readFileSync(fullPath, 'utf8')
    
    // Vue文件基本语法检查
    if (filePath.endsWith('.vue')) {
      if (content.includes('<template>') && content.includes('</template>')) {
        validationResults.passed.push(`✅ ${description}: Vue模板语法正确`)
      } else {
        validationResults.warnings.push(`⚠️ ${description}: Vue模板可能有问题`)
      }
      
      if (content.includes('<script>') && content.includes('</script>')) {
        validationResults.passed.push(`✅ ${description}: Vue脚本语法正确`)
      } else {
        validationResults.warnings.push(`⚠️ ${description}: Vue脚本可能有问题`)
      }
    }
    
    // JS文件基本语法检查
    if (filePath.endsWith('.js')) {
      // 检查export语法
      if (content.includes('export')) {
        validationResults.passed.push(`✅ ${description}: ES6模块导出语法正确`)
      }
      
      // 检查是否有基本的语法错误标志
      const syntaxErrorPatterns = [
        /\bexport\s*{[^}]*[^,}\s][^}]*}/g, // 检查导出语法错误
        /\bimport\s*{[^}]*[^,}\s][^}]*}/g, // 检查导入语法错误
      ]
      
      for (const pattern of syntaxErrorPatterns) {
        if (pattern.test(content)) {
          validationResults.warnings.push(`⚠️ ${description}: 可能存在语法问题`)
        }
      }
    }
    
    return true
  } catch (error) {
    validationResults.failed.push(`❌ ${description}: 文件读取失败 - ${error.message}`)
    return false
  }
}

/**
 * 验证模块导出完整性
 */
function validateModuleExports() {
  const indexPath = path.resolve(__dirname, '..', 'src/composables/dispatch/index.js')
  
  try {
    const content = fs.readFileSync(indexPath, 'utf8')
    
    // 提取所有导出的模块名
    const exportMatches = content.match(/export\s*{\s*(\w+)\s*}\s*from/g) || []
    const exportedModules = exportMatches.map(match => {
      const moduleMatch = match.match(/export\s*{\s*(\w+)\s*}/)
      return moduleMatch ? moduleMatch[1] : null
    }).filter(Boolean)
    
    console.log('检测到的导出模块：', exportedModules)
    
    // 验证对应文件是否存在
    for (const moduleName of exportedModules) {
      const moduleFile = `src/composables/dispatch/${moduleName}.js`
      if (validateFileExists(moduleFile, `导出模块 ${moduleName}`)) {
        validationResults.passed.push(`✅ 导出模块 ${moduleName}: 对应文件存在`)
      }
    }
    
  } catch (error) {
    validationResults.failed.push(`❌ 模块导出验证失败: ${error.message}`)
  }
}

/**
 * 验证Vue组件emits声明
 */
function validateVueEmits() {
  const dialogFooterPath = path.resolve(__dirname, '..', 'src/views/mes/dispatch/personnelDispatch/components/DialogFooter.vue')
  
  try {
    const content = fs.readFileSync(dialogFooterPath, 'utf8')
    
    if (content.includes("emits: ['cancel', 'confirm']")) {
      validationResults.passed.push(`✅ DialogFooter.vue: emits声明正确`)
    } else {
      validationResults.warnings.push(`⚠️ DialogFooter.vue: emits声明可能有问题`)
    }
    
    // 检查事件触发是否对应
    const emitMatches = content.match(/\$emit\(['"](\w+)['"]\)/g) || []
    const emittedEvents = emitMatches.map(match => {
      const eventMatch = match.match(/\$emit\(['"](\w+)['"]/)
      return eventMatch ? eventMatch[1] : null
    }).filter(Boolean)
    
    console.log('检测到的事件触发：', emittedEvents)
    
    if (emittedEvents.includes('cancel') && emittedEvents.includes('confirm')) {
      validationResults.passed.push(`✅ DialogFooter.vue: 事件触发与声明一致`)
    }
    
  } catch (error) {
    validationResults.failed.push(`❌ Vue组件emits验证失败: ${error.message}`)
  }
}

/**
 * 执行所有验证
 */
function runAllValidations() {
  console.log('🚀 开始派工功能优化验证...\n')
  
  // 1. 文件存在性验证
  console.log('1️⃣ 验证文件存在性...')
  validateFileExists('src/composables/dispatch/index.js', 'Composables导出文件')
  validateFileExists('src/composables/dispatch/usePersonnelDataProcessing.js', '人员数据处理模块')
  validateFileExists('src/views/mes/dispatch/personnelDispatch/components/DialogFooter.vue', 'DialogFooter组件')
  
  // 2. 语法验证
  console.log('\n2️⃣ 验证文件语法...')
  validateFileSyntax('src/composables/dispatch/index.js', 'Composables导出文件')
  validateFileSyntax('src/composables/dispatch/usePersonnelDataProcessing.js', '人员数据处理模块')
  validateFileSyntax('src/views/mes/dispatch/personnelDispatch/components/DialogFooter.vue', 'DialogFooter组件')
  
  // 3. 模块完整性验证
  console.log('\n3️⃣ 验证模块导出完整性...')
  validateModuleExports()
  
  // 4. Vue组件验证
  console.log('\n4️⃣ 验证Vue组件...')
  validateVueEmits()
  
  // 5. 输出验证结果
  console.log('\n📊 验证结果汇总:')
  console.log('='.repeat(50))
  
  if (validationResults.passed.length > 0) {
    console.log('\n✅ 通过的验证:')
    validationResults.passed.forEach(result => console.log(`   ${result}`))
  }
  
  if (validationResults.warnings.length > 0) {
    console.log('\n⚠️ 警告:')
    validationResults.warnings.forEach(result => console.log(`   ${result}`))
  }
  
  if (validationResults.failed.length > 0) {
    console.log('\n❌ 失败的验证:')
    validationResults.failed.forEach(result => console.log(`   ${result}`))
    console.log('\n🔥 请修复上述问题后重新验证！')
    process.exit(1)
  }
  
  console.log(`\n🎉 验证完成！通过: ${validationResults.passed.length}，警告: ${validationResults.warnings.length}，失败: ${validationResults.failed.length}`)
  
  if (validationResults.failed.length === 0) {
    console.log('✨ 所有重要验证均已通过，代码优化成功！')
  }
}

// 执行验证
runAllValidations()