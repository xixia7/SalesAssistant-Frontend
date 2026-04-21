/**
 * API 请求封装：统一 baseURL、JSON、错误处理入口。
 * 小程序与 H5 均使用 uni.request。
 */

/** 从 Vite 注入的环境变量读取后端根地址（开发/生产在 .env.* 中配置） */
const BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

/**
 * 发起 POST /generate
 * @param {{ text: string, stage: string }} body
 * @returns {Promise<{ analysis: string, strategy: string, responses: Array<{ type: string, text: string }> }>}
 */
export function postGenerate(body) {
  const url = `${BASE_URL}/generate`

  return new Promise((resolve, reject) => {
    uni.request({
      url,
      method: 'POST',
      header: {
        'Content-Type': 'application/json',
      },
      data: body,
      timeout: 60000,
      success: (res) => {
        const { statusCode, data } = res
        if (statusCode >= 200 && statusCode < 300) {
          resolve(data)
          return
        }
        // FastAPI HTTPException: { detail: string | array }
        const detail = data && data.detail
        const msg =
          typeof detail === 'string'
            ? detail
            : Array.isArray(detail)
              ? detail.map((x) => x.msg || x).join('; ')
              : `请求失败（${statusCode}）`
        reject(new Error(msg))
      },
      fail: (err) => {
        reject(new Error(err.errMsg || '网络异常，请检查后端地址与网络'))
      },
    })
  })
}
