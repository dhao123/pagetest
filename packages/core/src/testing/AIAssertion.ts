/**
 * AI 语义断言模块
 * 
 * 使用 LLM 进行智能判断，不依赖固定选择器
 */

export interface AIAssertionConfig {
	baseURL: string
	apiKey: string
	model: string
}

/**
 * 使用 AI 判断页面是否满足预期
 * 
 * 示例：
 * - "页面显示登录成功提示"
 * - "表格中包含3条数据"
 * - "表单验证显示错误信息"
 */
export async function aiAssert(
	pageContent: string,
	expectation: string,
	config: AIAssertionConfig
): Promise<{
	passed: boolean
	confidence: number // 置信度 0-1
	reasoning: string
	suggestion?: string // 失败时的建议
}> {
	const prompt = `
你是一个 Web 测试专家。请判断以下页面内容是否满足测试预期。

## 页面内容（简化表示）
${pageContent.slice(0, 3000)}

## 测试预期
${expectation}

## 判断要求
1. 分析页面内容是否满足预期
2. 如果不满足，说明原因
3. 给出置信度（0-1）
4. 如果失败，给出可能的修复建议

## 输出格式（JSON）
{
  "passed": true/false,
  "confidence": 0.95,
  "reasoning": "详细说明判断依据",
  "suggestion": "如果失败，给出修复建议（可选）"
}
`

	// 调用 LLM 进行判断
	const response = await fetch(`${config.baseURL}/chat/completions`, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			'Authorization': `Bearer ${config.apiKey}`,
		},
		body: JSON.stringify({
			model: config.model,
			messages: [
				{ role: 'system', content: '你是一个专业的 Web 测试断言助手。只输出 JSON 格式。' },
				{ role: 'user', content: prompt }
			],
			temperature: 0.1, // 低温度，更确定性的输出
		}),
	})

	const data = await response.json()
	const content = data.choices[0].message.content
	
	// 解析 JSON 响应
	try {
		const jsonMatch = content.match(/\{[\s\S]*\}/)
		if (jsonMatch) {
			return JSON.parse(jsonMatch[0])
		}
	} catch {
		// 解析失败返回默认结果
	}

	return {
		passed: false,
		confidence: 0,
		reasoning: '无法解析 AI 响应',
		suggestion: '检查 LLM 配置',
	}
}

/**
 * 智能等待断言
 * 等待直到满足条件或超时
 */
export async function aiAssertWithRetry(
	pageContentGetter: () => Promise<string>,
	expectation: string,
	config: AIAssertionConfig,
	options: {
		maxRetries?: number
		interval?: number // 毫秒
	} = {}
): Promise<{
	passed: boolean
	attempts: number
	duration: number
	finalResult?: any
}> {
	const { maxRetries = 5, interval = 1000 } = options
	const startTime = Date.now()

	for (let i = 0; i < maxRetries; i++) {
		const pageContent = await pageContentGetter()
		const result = await aiAssert(pageContent, expectation, config)
		
		if (result.passed && result.confidence > 0.8) {
			return {
				passed: true,
				attempts: i + 1,
				duration: Date.now() - startTime,
				finalResult: result,
			}
		}

		if (i < maxRetries - 1) {
			await new Promise(resolve => setTimeout(resolve, interval))
		}
	}

	return {
		passed: false,
		attempts: maxRetries,
		duration: Date.now() - startTime,
	}
}

export default aiAssert
