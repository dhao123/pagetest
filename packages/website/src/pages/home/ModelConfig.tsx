import { useEffect, useState } from 'react'
import { useLanguage } from '../../i18n/context'

// 预设供应商配置
export const PRESET_PROVIDERS = [
	{
		id: 'demo',
		name: '免费测试 API (演示)',
		nameEn: 'Free Testing API (Demo)',
		model: 'qwen3.5-plus',
		baseURL: 'https://page-ag-testing-ohftxirgbn.cn-shanghai.fcapp.run',
		apiKey: 'NA',
	},
	{
		id: 'lmstudio',
		name: 'LM Studio (本地)',
		nameEn: 'LM Studio (Local)',
		model: 'qwen2.5-7b-instruct',
		baseURL: 'http://localhost:1234/v1',
		apiKey: 'sk-no-key-required',
	},
	{
		id: 'ollama',
		name: 'Ollama (本地)',
		nameEn: 'Ollama (Local)',
		model: 'qwen3:14b',
		baseURL: 'http://localhost:11434/v1',
		apiKey: 'ollama',
	},
	{
		id: 'dashscope',
		name: '阿里云 DashScope (通义千问)',
		nameEn: 'Alibaba DashScope (Qwen)',
		model: 'qwen-turbo',
		baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
		apiKey: '',
	},
	{
		id: 'deepseek',
		name: 'DeepSeek',
		nameEn: 'DeepSeek',
		model: 'deepseek-chat',
		baseURL: 'https://api.deepseek.com/v1',
		apiKey: '',
	},
	{
		id: 'moonshot',
		name: 'Moonshot AI (Kimi)',
		nameEn: 'Moonshot AI (Kimi)',
		model: 'moonshot-v1-8k',
		baseURL: 'https://api.moonshot.cn/v1',
		apiKey: '',
	},
	{
		id: 'zhipu',
		name: '智谱 AI (GLM)',
		nameEn: 'Zhipu AI (GLM)',
		model: 'glm-4-flash',
		baseURL: 'https://open.bigmodel.cn/api/paas/v4',
		apiKey: '',
	},
	{
		id: 'openai',
		name: 'OpenAI',
		nameEn: 'OpenAI',
		model: 'gpt-4o-mini',
		baseURL: 'https://api.openai.com/v1',
		apiKey: '',
	},
	{
		id: 'groq',
		name: 'Groq',
		nameEn: 'Groq',
		model: 'llama-3.2-90b-vision-preview',
		baseURL: 'https://api.groq.com/openai/v1',
		apiKey: '',
	},
	{
		id: 'custom',
		name: '自定义配置',
		nameEn: 'Custom Configuration',
		model: '',
		baseURL: '',
		apiKey: '',
	},
]

export interface ModelConfig {
	provider: string
	model: string
	baseURL: string
	apiKey: string
}

const STORAGE_KEY = 'pageagent_model_config'

export function useModelConfig() {
	const [config, setConfig] = useState<ModelConfig>(() => {
		// 从 localStorage 读取配置
		if (typeof window !== 'undefined') {
			const saved = localStorage.getItem(STORAGE_KEY)
			if (saved) {
				try {
					return JSON.parse(saved)
				} catch {
					// 解析失败时使用默认配置
				}
			}
		}
		// 默认使用演示 API
		const defaultProvider = PRESET_PROVIDERS[0]
		return {
			provider: defaultProvider.id,
			model: defaultProvider.model,
			baseURL: defaultProvider.baseURL,
			apiKey: defaultProvider.apiKey,
		}
	})

	const saveConfig = (newConfig: ModelConfig) => {
		setConfig(newConfig)
		if (typeof window !== 'undefined') {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(newConfig))
		}
	}

	return { config, saveConfig }
}

interface ModelConfigPanelProps {
	config: ModelConfig
	onConfigChange: (config: ModelConfig) => void
	isOpen: boolean
	onToggle: () => void
}

export function ModelConfigPanel({
	config,
	onConfigChange,
	isOpen,
	onToggle,
}: ModelConfigPanelProps) {
	const { isZh } = useLanguage()
	const [localConfig, setLocalConfig] = useState(config)

	// 当外部配置变化时同步
	useEffect(() => {
		setLocalConfig(config)
	}, [config])

	const handleProviderChange = (providerId: string) => {
		const provider = PRESET_PROVIDERS.find((p) => p.id === providerId)
		if (provider) {
			const newConfig = {
				provider: providerId,
				model: provider.model,
				baseURL: provider.baseURL,
				apiKey: provider.apiKey,
			}
			setLocalConfig(newConfig)
			onConfigChange(newConfig)
		}
	}

	const handleCustomChange = (field: keyof ModelConfig, value: string) => {
		const newConfig = { ...localConfig, [field]: value }
		setLocalConfig(newConfig)
		onConfigChange(newConfig)
	}

	const isCustom = localConfig.provider === 'custom'
	const currentProvider = PRESET_PROVIDERS.find((p) => p.id === localConfig.provider)

	return (
		<div className="bg-white/50 dark:bg-gray-800/30 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
			{/* 配置按钮 */}
			<button
				onClick={onToggle}
				className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
			>
				<div className="flex items-center gap-2">
					<svg
						className="w-4 h-4 text-blue-500"
						fill="none"
						stroke="currentColor"
						viewBox="0 0 24 24"
					>
						<path
							strokeLinecap="round"
							strokeLinejoin="round"
							strokeWidth={2}
							d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
						/>
						<path
							strokeLinecap="round"
							strokeLinejoin="round"
							strokeWidth={2}
							d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
						/>
					</svg>
					<span>{isZh ? '模型配置' : 'Model Configuration'}</span>
					{currentProvider && currentProvider.id !== 'custom' && (
						<span className="ml-2 text-xs text-gray-400">
							({isZh ? currentProvider.name : currentProvider.nameEn})
						</span>
					)}
				</div>
				<svg
					className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
					fill="none"
					stroke="currentColor"
					viewBox="0 0 24 24"
				>
					<path
						strokeLinecap="round"
						strokeLinejoin="round"
						strokeWidth={2}
						d="M19 9l-7 7-7-7"
					/>
				</svg>
			</button>

			{/* 配置面板 */}
			{isOpen && (
				<div className="px-4 pb-4 border-t border-gray-200 dark:border-gray-700">
					<div className="pt-4 space-y-4">
						{/* 供应商选择 */}
						<div>
							<label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-2">
								{isZh ? '选择供应商' : 'Select Provider'}
							</label>
							<select
								value={localConfig.provider}
								onChange={(e) => handleProviderChange(e.target.value)}
								className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
							>
								{PRESET_PROVIDERS.map((p) => (
									<option key={p.id} value={p.id}>
										{isZh ? p.name : p.nameEn}
									</option>
								))}
							</select>
						</div>

						{/* 自定义配置字段 */}
						{isCustom && (
							<div className="space-y-3 p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
								<div>
									<label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
										Model
									</label>
									<input
										type="text"
										value={localConfig.model}
										onChange={(e) => handleCustomChange('model', e.target.value)}
										placeholder="e.g., gpt-4o, qwen-turbo"
										className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
									/>
								</div>
								<div>
									<label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
										Base URL
									</label>
									<input
										type="text"
										value={localConfig.baseURL}
										onChange={(e) => handleCustomChange('baseURL', e.target.value)}
										placeholder="https://api.example.com/v1"
										className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
									/>
								</div>
							</div>
						)}

						{/* API Key 输入 */}
						<div>
							<label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
								API Key
								{localConfig.apiKey && !isCustom && (
									<span className="ml-2 text-xs text-green-600 dark:text-green-400">
										{isZh ? '(已预填)' : '(pre-filled)'}
									</span>
								)}
							</label>
							<input
								type="password"
								value={localConfig.apiKey}
								onChange={(e) => handleCustomChange('apiKey', e.target.value)}
								placeholder={isZh ? '输入你的 API Key' : 'Enter your API Key'}
								className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
							/>
						</div>

						{/* 提示信息 */}
						<div className="text-xs text-gray-500 dark:text-gray-400 bg-blue-50 dark:bg-blue-900/20 p-2 rounded-lg">
							{isZh ? (
								<p>
									💡 配置会自动保存到浏览器本地存储
									{localConfig.provider === 'demo' && ' · 演示 API 仅供测试使用'}
								</p>
							) : (
								<p>
									💡 Configuration is automatically saved to browser local storage
									{localConfig.provider === 'demo' && ' · Demo API is for testing only'}
								</p>
							)}
						</div>
					</div>
				</div>
			)}
		</div>
	)
}
