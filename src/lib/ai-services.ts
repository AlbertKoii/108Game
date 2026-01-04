// 多 AI 服務管理器 - 支援自動切換和容錯機制
import { NextRequest } from 'next/server'

interface AIService {
  name: string
  endpoint: string
  headers: (apiKey: string) => Record<string, string>
  prepareRequest: (messages: any[], model?: string) => any
  parseResponse: (response: any) => string
  isAvailable: (apiKey?: string) => boolean
}

// 1. OpenAI GPT 服務
const openaiService: AIService = {
  name: 'OpenAI',
  endpoint: 'https://api.openai.com/v1/chat/completions',
  headers: (apiKey: string) => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${apiKey}`
  }),
  prepareRequest: (messages: any[], model = 'gpt-3.5-turbo') => ({
    model,
    messages,
    max_tokens: 150,
    temperature: 0.8
  }),
  parseResponse: (response: any) => {
    return response.choices?.[0]?.message?.content || '生成失敗'
  },
  isAvailable: (apiKey?: string) => !!apiKey && apiKey.startsWith('sk-')
}

// 2. Google Gemini 服務 (免費額度較高) - 更新為 1.5 系列預設
const geminiService: AIService = {
  name: 'Gemini',
  // 使用基底，實際請求時依照模型組合完整 URL
  endpoint: 'https://generativelanguage.googleapis.com',
  headers: (_apiKey: string) => ({
    'Content-Type': 'application/json'
  }),
  prepareRequest: (messages: any[]) => ({
    contents: [{
      parts: [{
        text: messages.map(m => `${m.role}: ${m.content}`).join('\n')
      }]
    }],
    generationConfig: {
      temperature: 0.8,
      maxOutputTokens: 150
    }
  }),
  parseResponse: (response: any) => {
    return response.candidates?.[0]?.content?.parts?.[0]?.text || '生成失敗'
  },
  isAvailable: (apiKey?: string) => !!apiKey && apiKey.length > 20
}

// 3. Anthropic Claude 服務
const claudeService: AIService = {
  name: 'Claude',
  endpoint: 'https://api.anthropic.com/v1/messages',
  headers: (apiKey: string) => ({
    'Content-Type': 'application/json',
    // Anthropic 使用 x-api-key，而不是 Authorization Bearer
    'x-api-key': apiKey,
    'anthropic-version': '2023-06-01'
  }),
  prepareRequest: (messages: any[]) => ({
    model: 'claude-3-haiku-20240307',
    max_tokens: 150,
    messages: messages.filter(m => m.role !== 'system'),
    system: messages.find(m => m.role === 'system')?.content || ''
  }),
  parseResponse: (response: any) => {
    return response.content?.[0]?.text || '生成失敗'
  },
  isAvailable: (apiKey?: string) => !!apiKey && apiKey.startsWith('sk-ant-')
}

// 4. 免費的 HuggingFace 服務
const huggingfaceService: AIService = {
  name: 'HuggingFace',
  endpoint: 'https://api-inference.huggingface.co/models/microsoft/DialoGPT-medium',
  headers: (apiKey: string) => ({
    'Authorization': `Bearer ${apiKey}`,
    'Content-Type': 'application/json'
  }),
  prepareRequest: (messages: any[]) => ({
    inputs: messages[messages.length - 1]?.content || '生成卡牌內容',
    parameters: {
      max_length: 100,
      temperature: 0.8
    }
  }),
  parseResponse: (response: any) => {
    if (Array.isArray(response) && response[0]?.generated_text) {
      return response[0].generated_text
    }
    return '生成失敗'
  },
  isAvailable: (apiKey?: string) => !!apiKey && apiKey.startsWith('hf_')
}

// AI 服務管理器
export class AIServiceManager {
  private services: AIService[]
  private serviceKeys: Record<string, string>
  private currentServiceIndex: number = 0
  private failedServices: Set<string> = new Set()

  constructor() {
    this.services = [openaiService, geminiService, claudeService, huggingfaceService]
    this.serviceKeys = {
      'OpenAI': process.env.OPENAI_API_KEY || '',
      'Gemini': process.env.GEMINI_API_KEY || '',
      // 'Claude': process.env.ANTHROPIC_API_KEY || '',
      // 'HuggingFace': process.env.HUGGINGFACE_API_KEY || ''
    }
  }

  // 獲取下一個可用的服務
  private getNextAvailableService(): AIService | null {
    const availableServices = this.services.filter(service => 
      service.isAvailable(this.serviceKeys[service.name]) && 
      !this.failedServices.has(service.name)
    )

    if (availableServices.length === 0) {
      // 重置失敗服務列表，給它們第二次機會
      this.failedServices.clear()
      return this.services.find(service => 
        service.isAvailable(this.serviceKeys[service.name])
      ) || null
    }

    // 輪詢使用可用服務
    const service = availableServices[this.currentServiceIndex % availableServices.length]
    this.currentServiceIndex = (this.currentServiceIndex + 1) % availableServices.length
    return service
  }

  // 使用 AI 服務生成內容
  async generateContent(prompt: string, context?: any): Promise<{
    success: boolean
    content: string
    service: string
    error?: string
  }> {
    const messages = [
      {
        role: 'system',
        content: '你是破冰108招遊戲的卡牌內容生成助手。根據用戶提供的關鍵詞和遊戲模式，生成有趣、創意的遊戲卡牌內容。回應要簡潔有趣，適合聚會遊戲。'
      },
      {
        role: 'user',
        content: prompt
      }
    ]

    let attempts = 0
    const maxAttempts = this.services.length

    while (attempts < maxAttempts) {
      const service = this.getNextAvailableService()
      
      if (!service) {
        return {
          success: false,
          content: '所有 AI 服務暫時無法使用',
          service: 'none',
          error: 'No available AI services'
        }
      }

      try {
        const apiKey = this.serviceKeys[service.name]
        const requestData = service.prepareRequest(messages)

        // 構建請求 URL
        let url = service.endpoint
        if (service.name === 'Gemini') {
          // 優先使用新版 1.5 模型；若你需要舊版，設定 GEMINI_MODEL=gemini-pro
          const model = process.env.GEMINI_MODEL || 'gemini-1.5-flash'
          const version = process.env.GEMINI_API_VERSION || 'v1beta'
          url = `${service.endpoint}/${version}/models/${model}:generateContent?key=${apiKey}`
        }

        const response = await fetch(url, {
          method: 'POST',
          headers: service.headers(apiKey),
          body: JSON.stringify(requestData)
        })

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${await response.text()}`)
        }

        const data = await response.json()
        const content = service.parseResponse(data)

        console.log(`✅ 使用 ${service.name} 生成內容成功`)
        
        return {
          success: true,
          content,
          service: service.name
        }

      } catch (error) {
        console.warn(`❌ ${service.name} 服務失敗:`, error)
        this.failedServices.add(service.name)
        attempts++
      }
    }

    return {
      success: false,
      content: '所有 AI 服務都嘗試失敗，使用預設內容',
      service: 'fallback',
      error: 'All AI services failed'
    }
  }

  // 獲取服務狀態
  getServiceStatus() {
    return this.services.map(service => ({
      name: service.name,
      available: service.isAvailable(this.serviceKeys[service.name]),
      hasKey: !!this.serviceKeys[service.name],
      failed: this.failedServices.has(service.name)
    }))
  }

  // 重置失敗狀態
  resetFailedServices() {
    this.failedServices.clear()
  }
}

// 單例模式
export const aiManager = new AIServiceManager()

// 生成卡牌內容的主函數
export async function generateCardContent(
  mode: string, 
  keywords: string[], 
  cardType: string
): Promise<string> {
  const keywordText = keywords.length > 0 ? keywords.join('、') : '有趣、活潑'
  
  const prompts = {
    action: `為「${mode}」模式生成一個動作卡片，要包含這些關鍵詞：${keywordText}。
卡片內容應該是一個有趣的動作挑戰，讓玩家執行。格式：直接給出動作內容，不要其他解釋。`,
    
    invite: `為「${mode}」模式生成一個邀請卡片，要包含這些關鍵詞：${keywordText}。
卡片內容應該邀請其他玩家參與互動。格式：直接給出邀請內容，不要其他解釋。`,
    
    narrative: `為「${mode}」模式生成一個敘事卡片，要包含這些關鍵詞：${keywordText}。
卡片內容應該讓玩家分享故事或經歷。格式：直接給出提問內容，不要其他解釋。`
  }

  const prompt = prompts[cardType as keyof typeof prompts] || prompts.action

  const result = await aiManager.generateContent(prompt)
  
  if (result.success) {
    return result.content
  }
  
  // 如果 AI 服務都失敗，返回預設內容
  return getFallbackContent(cardType, keywords)
}

// 預設內容作為後備
function getFallbackContent(cardType: string, keywords: string[]): string {
  const keyword = keywords[0] || '有趣'
  
  const fallbacks = {
    action: [
      `用${keyword}的方式向大家打招呼`,
      `模仿最${keyword}的動物30秒`,
      `用${keyword}表情說「我愛這個遊戲」`
    ],
    invite: [
      `邀請最${keyword}的人教你他們的招牌動作`,
      `請${keyword}的玩家分享一個秘密技能`,
      `邀請大家用${keyword}方式自我介紹`
    ],
    narrative: [
      `分享一個讓你變得更${keyword}的經歷`,
      `描述你心中最${keyword}的人`,
      `說說${keyword}在你生活中的重要性`
    ]
  }

  const options = fallbacks[cardType as keyof typeof fallbacks] || fallbacks.action
  return options[Math.floor(Math.random() * options.length)]
}