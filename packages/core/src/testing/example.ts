/**
 * AI 测试框架使用示例
 */
import { TestRunner } from './TestRunner'

// ============================================
// 示例 1: 单条测试用例
// ============================================
async function runSingleTest() {
	const runner = new TestRunner({
		baseURL: 'https://api.openai.com/v1',
		apiKey: 'sk-your-api-key',
		model: 'gpt-4o-mini',
		testTimeout: 60,
	})

	const result = await runner.runTest(`
访问 https://example.com/login
在用户名输入框输入 "test@example.com"
在密码输入框输入 "password123"
点击登录按钮
验证页面跳转到 /dashboard
验证页面显示 "欢迎回来，test"
`)

	console.log(result.success ? '✅ 测试通过' : '❌ 测试失败')
	console.log('断言结果:', result.assertions)
}

// ============================================
// 示例 2: 批量测试 + 报告
// ============================================
async function runTestSuite() {
	const runner = new TestRunner({
		baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
		apiKey: 'sk-your-dashscope-key',
		model: 'qwen-turbo',
	})

	const testCases = [
		`
# 测试用例 1: 正常登录流程
访问 https://example.com/login
输入用户名 "valid@example.com"
输入密码 "correct_password"
点击登录按钮
验证页面显示 "登录成功"
`,
		`
# 测试用例 2: 错误密码提示
访问 https://example.com/login
输入用户名 "valid@example.com"
输入密码 "wrong_password"
点击登录按钮
验证页面显示 "密码错误"
`,
		`
# 测试用例 3: 空表单验证
访问 https://example.com/login
直接点击登录按钮
验证页面显示 "请输入用户名"
`,
	]

	const results = await runner.runTests(testCases)
	console.log(runner.generateReport(results))
}

// ============================================
// 示例 3: 使用 AI 语义断言
// ============================================
async function runWithAIAssertion() {
	const runner = new TestRunner({
		baseURL: 'https://api.openai.com/v1',
		apiKey: 'sk-your-api-key',
		model: 'gpt-4o',
	})

	// AI 语义断言可以处理模糊的预期
	const result = await runner.runTest(`
访问 https://example.com/products
在搜索框输入 "iPhone"
点击搜索按钮
验证页面显示 "iPhone" 相关的产品列表
验证每个产品都有价格、评分和图片
验证页面布局符合电商网站规范
`)

	// AI 会智能判断：
	// - 是否显示 iPhone 相关产品（而不仅仅是包含文字）
	// - 产品信息是否完整
	// - 布局是否合理
	console.log(result)
}

// ============================================
// 示例 4: 集成到 CI/CD
// ============================================
async function runInCI() {
	const runner = new TestRunner({
		baseURL: process.env.LLM_BASE_URL!,
		apiKey: process.env.LLM_API_KEY!,
		model: process.env.LLM_MODEL || 'gpt-4o-mini',
	})

	const criticalTests = [
		// 核心流程测试
		'访问首页并验证关键元素存在',
		'完成用户注册流程',
		'完成下单支付流程',
	]

	const results = await runner.runTests(criticalTests)
	
	// 生成 JSON 报告供 CI 解析
	const jsonReport = JSON.stringify({
		timestamp: new Date().toISOString(),
		summary: {
			total: results.length,
			passed: results.filter(r => r.success).length,
			failed: results.filter(r => !r.success).length,
		},
		details: results,
	}, null, 2)

	console.log(jsonReport)

	// 如果有失败，退出码非零
	const hasFailures = results.some(r => !r.success)
	process.exit(hasFailures ? 1 : 0)
}

// ============================================
// 示例 5: 测试数据驱动
// ============================================
async function runDataDrivenTest() {
	const runner = new TestRunner({
		baseURL: 'https://api.openai.com/v1',
		apiKey: 'sk-your-api-key',
		model: 'gpt-4o-mini',
	})

	// 测试数据
	const testData = [
		{ username: 'user1@example.com', password: 'pass1', expected: '登录成功' },
		{ username: 'user2@example.com', password: 'wrong', expected: '密码错误' },
		{ username: '', password: '', expected: '请输入用户名' },
	]

	// 生成测试用例
	const testCases = testData.map(data => `
访问 https://example.com/login
输入用户名 "${data.username}"
输入密码 "${data.password}"
点击登录按钮
验证页面显示 "${data.expected}"
`)

	const results = await runner.runTests(testCases)
	
	// 验证每个结果
	results.forEach((result, i) => {
		const expected = testData[i].expected
		const passed = result.assertions.some(a => 
			a.passed && a.message.includes(expected)
		)
		console.log(`测试 ${i + 1}: ${passed ? '✅' : '❌'}`)
	})
}

export {
	runSingleTest,
	runTestSuite,
	runWithAIAssertion,
	runInCI,
	runDataDrivenTest,
}
