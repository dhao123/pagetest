/**
 * Page Agent Testing Framework
 * 
 * AI 驱动的 Web 自动化测试框架
 * 
 * @example
 * ```typescript
 * import { TestRunner, TestReporter } from '@page-agent/core/testing'
 * 
 * const runner = new TestRunner({
 *   baseURL: 'https://api.openai.com/v1',
 *   apiKey: 'sk-xxx',
 *   model: 'gpt-4o-mini'
 * })
 * 
 * const result = await runner.runTest(`
 *   访问 https://example.com
 *   点击登录按钮
 *   验证页面显示登录表单
 * `)
 * 
 * console.log(result.success ? '✅ PASS' : '❌ FAIL')
 * ```
 */

export { TestRunner, TestConfig, TestResult, TestStepResult, AssertionResult } from './TestRunner'
export { aiAssert, aiAssertWithRetry } from './AIAssertion'
export { TestReporter, ReportConfig } from './TestReporter'

// 重新导出以方便使用
export { default } from './TestRunner'
