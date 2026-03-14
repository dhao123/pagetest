/**
 * 测试报告生成器
 * 
 * 支持多种格式：JSON、HTML、JUnit XML
 */
import { TestResult } from './TestRunner'

export interface ReportConfig {
	format: 'json' | 'html' | 'junit' | 'markdown'
	outputPath?: string
	includeScreenshots?: boolean
}

export class TestReporter {
	/**
	 * 生成 JSON 报告
	 */
	static generateJSON(results: TestResult[]): string {
		return JSON.stringify({
			timestamp: new Date().toISOString(),
			summary: {
				total: results.length,
				passed: results.filter(r => r.success).length,
				failed: results.filter(r => !r.success).length,
				duration: results.reduce((sum, r) => sum + r.duration, 0),
			},
			results: results.map((r, i) => ({
				id: i + 1,
				name: r.testCase.slice(0, 100),
				status: r.success ? 'passed' : 'failed',
				duration: r.duration,
				assertions: r.assertions,
				error: r.error,
			})),
		}, null, 2)
	}

	/**
	 * 生成 HTML 报告
	 */
	static generateHTML(results: TestResult[]): string {
		const total = results.length
		const passed = results.filter(r => r.success).length
		const failed = total - passed
		const passRate = ((passed / total) * 100).toFixed(1)

		return `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>AI 测试报告</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: #f5f5f5;
            padding: 20px;
            line-height: 1.6;
        }
        .container {
            max-width: 1200px;
            margin: 0 auto;
            background: white;
            border-radius: 12px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            overflow: hidden;
        }
        .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
        }
        .header h1 { font-size: 28px; margin-bottom: 10px; }
        .header .meta { opacity: 0.9; font-size: 14px; }
        .summary {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            padding: 30px;
            background: #fafafa;
            border-bottom: 1px solid #e0e0e0;
        }
        .stat-card {
            background: white;
            padding: 20px;
            border-radius: 8px;
            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
            text-align: center;
        }
        .stat-card .number {
            font-size: 36px;
            font-weight: bold;
            margin-bottom: 5px;
        }
        .stat-card.passed .number { color: #10b981; }
        .stat-card.failed .number { color: #ef4444; }
        .stat-card.total .number { color: #3b82f6; }
        .stat-card .label { color: #666; font-size: 14px; }
        .results {
            padding: 30px;
        }
        .test-case {
            margin-bottom: 20px;
            border-radius: 8px;
            overflow: hidden;
            border: 1px solid #e0e0e0;
        }
        .test-case.passed { border-left: 4px solid #10b981; }
        .test-case.failed { border-left: 4px solid #ef4444; }
        .test-header {
            padding: 15px 20px;
            background: #f9fafb;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        .test-name {
            font-weight: 500;
            color: #1f2937;
        }
        .test-status {
            padding: 4px 12px;
            border-radius: 20px;
            font-size: 12px;
            font-weight: 500;
        }
        .test-status.passed { background: #d1fae5; color: #065f46; }
        .test-status.failed { background: #fee2e2; color: #991b1b; }
        .test-details {
            padding: 20px;
            background: white;
        }
        .assertion {
            padding: 10px;
            margin-bottom: 10px;
            border-radius: 6px;
            font-size: 14px;
        }
        .assertion.passed {
            background: #f0fdf4;
            color: #166534;
        }
        .assertion.failed {
            background: #fef2f2;
            color: #991b1b;
        }
        .duration {
            color: #6b7280;
            font-size: 13px;
            margin-top: 10px;
        }
        .progress-bar {
            height: 8px;
            background: #e5e7eb;
            border-radius: 4px;
            overflow: hidden;
            margin-top: 20px;
        }
        .progress-fill {
            height: 100%;
            background: linear-gradient(90deg, #10b981, #3b82f6);
            transition: width 0.3s;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🤖 AI 测试执行报告</h1>
            <div class="meta">
                生成时间: ${new Date().toLocaleString()} | 
                总耗时: ${(results.reduce((s, r) => s + r.duration, 0) / 1000).toFixed(2)}s
            </div>
        </div>
        
        <div class="summary">
            <div class="stat-card total">
                <div class="number">${total}</div>
                <div class="label">总用例</div>
            </div>
            <div class="stat-card passed">
                <div class="number">${passed}</div>
                <div class="label">通过</div>
            </div>
            <div class="stat-card failed">
                <div class="number">${failed}</div>
                <div class="label">失败</div>
            </div>
            <div class="stat-card" style="text-align: center;">
                <div class="number" style="color: #8b5cf6;">${passRate}%</div>
                <div class="label">通过率</div>
            </div>
        </div>

        <div class="progress-bar">
            <div class="progress-fill" style="width: ${passRate}%"></div>
        </div>
        
        <div class="results">
            ${results.map((r, i) => `
                <div class="test-case ${r.success ? 'passed' : 'failed'}">
                    <div class="test-header">
                        <span class="test-name">${i + 1}. ${this.escapeHtml(r.testCase.slice(0, 100))}...</span>
                        <span class="test-status ${r.success ? 'passed' : 'failed'}">
                            ${r.success ? '✅ PASS' : '❌ FAIL'}
                        </span>
                    </div>
                    <div class="test-details">
                        ${r.assertions.map(a => `
                            <div class="assertion ${a.passed ? 'passed' : 'failed'}">
                                ${a.passed ? '✓' : '✗'} ${this.escapeHtml(a.message)}
                            </div>
                        `).join('')}
                        <div class="duration">⏱️ ${(r.duration / 1000).toFixed(2)}s</div>
                    </div>
                </div>
            `).join('')}
        </div>
    </div>
</body>
</html>
`
	}

	/**
	 * 生成 JUnit XML 报告（CI/CD 兼容）
	 */
	static generateJUnit(results: TestResult[]): string {
		const total = results.length
		const failures = results.filter(r => !r.success).length
		const time = results.reduce((s, r) => s + r.duration, 0) / 1000

		return `<?xml version="1.0" encoding="UTF-8"?>
<testsuites name="AI Test Suite" tests="${total}" failures="${failures}" time="${time}">
    <testsuite name="AI Web Tests" tests="${total}" failures="${failures}" time="${time}">
        ${results.map((r, i) => `
        <testcase name="${this.escapeXml(r.testCase.slice(0, 100))}" time="${(r.duration / 1000).toFixed(3)}">
            ${!r.success ? `
            <failure message="${this.escapeXml(r.error || 'Test failed')}">
                ${this.escapeXml(r.assertions.filter(a => !a.passed).map(a => a.message).join('\n'))}
            </failure>
            ` : ''}
        </testcase>
        `).join('')}
    </testsuite>
</testsuites>`
	}

	/**
	 * 生成 Markdown 报告
	 */
	static generateMarkdown(results: TestResult[]): string {
		const total = results.length
		const passed = results.filter(r => r.success).length
		const failed = total - passed

		return `# 🤖 AI 测试执行报告

## 📊 汇总

| 指标 | 数值 |
|------|------|
| 总用例 | ${total} |
| ✅ 通过 | ${passed} |
| ❌ 失败 | ${failed} |
| 通过率 | ${((passed / total) * 100).toFixed(1)}% |
| 总耗时 | ${(results.reduce((s, r) => s + r.duration, 0) / 1000).toFixed(2)}s |

## 📝 详细结果

${results.map((r, i) => `
### ${i + 1}. ${r.success ? '✅' : '❌'} ${r.testCase.slice(0, 80)}...

**状态:** ${r.success ? '通过' : '失败'}  
**耗时:** ${(r.duration / 1000).toFixed(2)}s

#### 断言结果

${r.assertions.map(a => `- ${a.passed ? '✅' : '❌'} ${a.message}`).join('\n')}

${r.error ? `**错误:** ${r.error}` : ''}
`).join('\n---\n')}

---

*报告生成时间: ${new Date().toLocaleString()}*
`
	}

	/**
	 * 统一生成报告
	 */
	static generate(results: TestResult[], config: ReportConfig): string {
		switch (config.format) {
			case 'json':
				return this.generateJSON(results)
			case 'html':
				return this.generateHTML(results)
			case 'junit':
				return this.generateJUnit(results)
			case 'markdown':
				return this.generateMarkdown(results)
			default:
				throw new Error(`Unknown format: ${config.format}`)
		}
	}

	private static escapeHtml(str: string): string {
		return str
			.replace(/&/g, '&amp;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;')
			.replace(/"/g, '&quot;')
	}

	private static escapeXml(str: string): string {
		return this.escapeHtml(str)
			.replace(/'/g, '&apos;')
	}
}

export default TestReporter
