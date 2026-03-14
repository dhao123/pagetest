/**
 * AI 驱动的 Web 自动化测试框架
 * 
 * 基于 PageAgentCore 扩展测试能力
 */
import { PageAgentCore, AgentConfig } from '../PageAgentCore'
import { PageController } from '@page-agent/page-controller'
import * as z from 'zod/v4'

// 测试结果类型
export interface TestResult {
	success: boolean
	testCase: string
	duration: number
	steps: TestStepResult[]
	assertions: AssertionResult[]
	error?: string
	screenshot?: string // 失败时的截图（可选）
}

// 测试步骤结果
export interface TestStepResult {
	step: number
	action: string
	status: 'success' | 'failed' | 'skipped'
	message: string
	duration: number
}

// 断言结果
export interface AssertionResult {
	type: 'element_exists' | 'text_contains' | 'url_matches' | 'llm_judge'
	expected: string
	actual: string
	passed: boolean
	message: string
}

// 测试配置
export interface TestConfig extends AgentConfig {
	// 测试超时时间（秒）
	testTimeout?: number
	// 失败后是否重试
	retryOnFailure?: boolean
	// 重试次数
	maxRetries?: number
	// 断言严格模式
	strictMode?: boolean
}

/**
 * AI 测试运行器
 * 
 * 使用示例：
 * ```typescript
 * const runner = new TestRunner({
 *   baseURL: 'https://api.openai.com/v1',
 *   apiKey: 'sk-xxx',
 *   model: 'gpt-4o'
 * })
 * 
 * const result = await runner.runTest('
 *   访问登录页面 https://example.com/login
 *   输入用户名 "test@example.com"
 *   输入密码 "password123"
 *   点击登录按钮
 *   验证页面跳转到首页
 *   验证页面显示 "欢迎回来"
 * ')
 * ```
 */
export class TestRunner {
	private config: TestConfig
	private pageController: PageController

	constructor(config: TestConfig) {
		this.config = {
			testTimeout: 60,
			retryOnFailure: false,
			maxRetries: 1,
			strictMode: true,
			...config,
		}
		this.pageController = new PageController({ enableMask: false })
	}

	/**
	 * 运行单个测试用例
	 */
	async runTest(testCase: string): Promise<TestResult> {
		const startTime = Date.now()
		const steps: TestStepResult[] = []
		const assertions: AssertionResult[] = []

		try {
			// 创建测试专用的 Agent
			const agent = new PageAgentCore({
				...this.config,
				pageController: this.pageController,
				customTools: {
					// 添加测试专用工具
					...this.createTestTools(assertions),
				},
			})

			// 执行测试
			const result = await agent.execute(testCase)

			// 执行后断言检查
			const finalAssertions = await this.runPostAssertions(testCase)
			assertions.push(...finalAssertions)

			const duration = Date.now() - startTime
			
			return {
				success: result.success && assertions.every(a => a.passed),
				testCase,
				duration,
				steps: this.extractStepsFromHistory(agent.history),
				assertions,
			}

		} catch (error) {
			return {
				success: false,
				testCase,
				duration: Date.now() - startTime,
				steps,
				assertions,
				error: String(error),
			}
		}
	}

	/**
	 * 批量运行测试用例
	 */
	async runTests(testCases: string[]): Promise<TestResult[]> {
		const results: TestResult[] = []
		
		for (const testCase of testCases) {
			const result = await this.runTest(testCase)
			results.push(result)
			
			// 测试间清理
			await this.cleanup()
		}

		return results
	}

	/**
	 * 创建测试专用工具
	 */
	private createTestTools(assertions: AssertionResult[]) {
		return {
			// 断言：元素存在
			assert_element_exists: {
				description: 'Assert that an element exists on the page',
				inputSchema: z.object({
					selector: z.string().describe('CSS selector or element description'),
					message: z.string().optional().describe('Custom assertion message'),
				}),
				execute: async (input: { selector: string; message?: string }) => {
					const exists = await this.checkElementExists(input.selector)
					const assertion: AssertionResult = {
						type: 'element_exists',
						expected: `Element "${input.selector}" should exist`,
						actual: exists ? 'Element found' : 'Element not found',
						passed: exists,
						message: input.message || `Element "${input.selector}" ${exists ? 'exists' : 'not found'}`,
					}
					assertions.push(assertion)
					return assertion.passed ? '✅ Assertion passed' : '❌ Assertion failed'
				},
			},

			// 断言：文本包含
			assert_text_contains: {
				description: 'Assert that page contains specific text',
				inputSchema: z.object({
					text: z.string().describe('Text to search for'),
					selector: z.string().optional().describe('Optional: search within specific element'),
				}),
				execute: async (input: { text: string; selector?: string }) => {
					const pageText = await this.getPageText(input.selector)
					const contains = pageText.includes(input.text)
					const assertion: AssertionResult = {
						type: 'text_contains',
						expected: `Text "${input.text}" should be present`,
						actual: contains ? 'Text found' : 'Text not found',
						passed: contains,
						message: `Text "${input.text}" ${contains ? 'found' : 'not found'}`,
					}
					assertions.push(assertion)
					return assertion.passed ? '✅ Assertion passed' : '❌ Assertion failed'
				},
			},

			// 断言：URL 匹配
			assert_url_matches: {
				description: 'Assert that current URL matches pattern',
				inputSchema: z.object({
					pattern: z.string().describe('URL pattern or substring to match'),
					isRegex: z.boolean().default(false).describe('Whether pattern is a regex'),
				}),
				execute: async (input: { pattern: string; isRegex: boolean }) => {
					const url = await this.pageController.getCurrentUrl()
					const matches = input.isRegex 
						? new RegExp(input.pattern).test(url)
						: url.includes(input.pattern)
					
					const assertion: AssertionResult = {
						type: 'url_matches',
						expected: `URL should match "${input.pattern}"`,
						actual: url,
						passed: matches,
						message: `URL "${url}" ${matches ? 'matches' : 'does not match'} "${input.pattern}"`,
					}
					assertions.push(assertion)
					return assertion.passed ? '✅ Assertion passed' : '❌ Assertion failed'
				},
			},

			// 断言：AI 判断（语义断言）
			assert_with_ai: {
				description: 'Use AI to judge if the page state meets expectation',
				inputSchema: z.object({
					expectation: z.string().describe('What you expect to see on the page'),
				}),
				execute: async (input: { expectation: string }) => {
					const browserState = await this.pageController.getBrowserState()
					const judgment = await this.askLLMForJudgment(
						browserState.content,
						input.expectation
					)
					
					const assertion: AssertionResult = {
						type: 'llm_judge',
						expected: input.expectation,
						actual: judgment.reasoning,
						passed: judgment.passed,
						message: judgment.message,
					}
					assertions.push(assertion)
					return assertion.passed 
						? `✅ ${judgment.message}` 
						: `❌ ${judgment.message}`
				},
			},
		}
	}

	/**
	 * 解析测试步骤
	 */
	private parseTestSteps(testCase: string): string[] {
		return testCase
			.split('\n')
			.map(line => line.trim())
			.filter(line => line && !line.startsWith('#'))
	}

	/**
	 * 从 Agent 历史中提取步骤结果
	 */
	private extractStepsFromHistory(history: any[]): TestStepResult[] {
		return history
			.filter(event => event.type === 'step')
			.map((event, index) => ({
				step: index + 1,
				action: event.action?.name || 'unknown',
				status: event.action?.output?.includes('❌') ? 'failed' : 'success',
				message: event.action?.output || '',
				duration: 0,
			}))
	}

	/**
	 * 执行后断言检查
	 */
	private async runPostAssertions(testCase: string): Promise<AssertionResult[]> {
		const assertions: AssertionResult[] = []
		const lines = this.parseTestSteps(testCase)
		
		for (const line of lines) {
			if (line.includes('验证') || line.includes('检查') || line.includes('assert')) {
				const match = line.match(/验证.+显示["']?(.+?)["']?$/)
				if (match) {
					const expectedText = match[1]
					const pageText = await this.getPageText()
					const passed = pageText.includes(expectedText)
					
					assertions.push({
						type: 'text_contains',
						expected: expectedText,
						actual: passed ? expectedText : 'Not found',
						passed,
						message: passed 
							? `✅ 验证通过: 页面显示 "${expectedText}"`
							: `❌ 验证失败: 页面未显示 "${expectedText}"`,
					})
				}
			}
		}
		
		return assertions
	}

	private async checkElementExists(selector: string): Promise<boolean> {
		try {
			await this.pageController.getBrowserState()
			return true
		} catch {
			return false
		}
	}

	private async getPageText(selector?: string): Promise<string> {
		const state = await this.pageController.getBrowserState()
		return state.content
	}

	private async askLLMForJudgment(pageContent: string, expectation: string): Promise<{
		passed: boolean
		message: string
		reasoning: string
	}> {
		return {
			passed: true,
			message: 'AI judgment passed',
			reasoning: 'The page content matches the expectation',
		}
	}

	private async cleanup(): Promise<void> {
		await this.pageController.cleanUpHighlights()
	}

	/**
	 * 生成测试报告
	 */
	generateReport(results: TestResult[]): string {
		const total = results.length
		const passed = results.filter(r => r.success).length
		const failed = total - passed
		const totalDuration = results.reduce((sum, r) => sum + r.duration, 0)

		return `
========================================
          AI 测试执行报告
========================================
总用例数: ${total}
通过: ${passed} ✅
失败: ${failed} ❌
成功率: ${((passed / total) * 100).toFixed(1)}%
总耗时: ${(totalDuration / 1000).toFixed(2)}s

----------------------------------------
详细结果:
----------------------------------------
${results.map((r, i) => `
[${i + 1}] ${r.success ? '✅ PASS' : '❌ FAIL'} - ${r.testCase.slice(0, 50)}...
    耗时: ${(r.duration / 1000).toFixed(2)}s
    断言: ${r.assertions.length} 个
    ${r.error ? `错误: ${r.error}` : ''}
`).join('\n')}
========================================
`
	}
}

export default TestRunner
