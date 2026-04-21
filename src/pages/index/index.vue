<template>
  <!-- 核心页：输入客户原话 → 选阶段 → 生成三条可复制话术 -->
  <view class="page">
    <view class="hero">
      <text class="hero-title">AI 销售沟通助手</text>
      <text class="hero-sub">把客户的话贴进来，10 秒内出三条成交向回复</text>
    </view>

    <!-- 输入区 -->
    <view class="card">
      <text class="label">客户说的话</text>
      <textarea
        class="input"
        v-model="customerText"
        auto-height
        :maxlength="800"
        :placeholder="placeholder"
        :focus="inputFocus"
        :show-confirm-bar="false"
        :adjust-position="true"
      />
      <text class="hint">支持长按粘贴 · 最多 800 字</text>
    </view>

    <!-- 阶段选择：picker 在各端表现一致，利于单手点选 -->
    <view class="card">
      <text class="label">当前阶段</text>
      <picker mode="selector" :range="stages" :value="stageIndex" @change="onStageChange">
        <view class="picker-line">
          <text class="picker-text">{{ stages[stageIndex] }}</text>
          <text class="picker-caret">▼</text>
        </view>
      </picker>
    </view>

    <!-- 主操作：大尺寸触摸目标 -->
    <button
      class="primary-btn"
      type="default"
      :disabled="loading || !customerText.trim()"
      @click="onGenerate"
    >
      {{ loading ? '生成中…' : '生成更容易成交的回复' }}
    </button>

    <!-- 加载遮罩：强化「正在思考」反馈 -->
    <view v-if="loading" class="loading-mask" aria-busy="true">
      <view class="loading-card">
        <view class="spinner" />
        <text class="loading-text">正在生成话术，请稍候</text>
      </view>
    </view>

    <!-- 结果区：三条话术卡片 -->
    <view v-if="result" class="result-block">
      <text class="section-title">推荐话术</text>
      <view v-for="(item, idx) in result.responses" :key="idx" class="reply-card">
        <view class="reply-head">
          <view class="tag" :class="'tag-' + idx">{{ item.type }}</view>
          <button class="copy-btn" size="mini" @click="copyText(item.text)">复制</button>
        </view>
        <text class="reply-body" user-select>{{ item.text }}</text>
      </view>

      <!-- 可折叠：状态判断与策略 -->
      <view class="accordion card-flat">
        <view class="accordion-header" @click="extraOpen = !extraOpen">
          <text class="accordion-title">客户状态判断 · 建议策略</text>
          <text class="accordion-caret">{{ extraOpen ? '收起' : '展开' }}</text>
        </view>
        <view v-show="extraOpen" class="accordion-body">
          <text class="sub-label">客户状态判断</text>
          <text class="para" user-select>{{ result.analysis }}</text>
          <text class="sub-label">建议策略</text>
          <text class="para" user-select>{{ result.strategy }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { postGenerate } from '../../utils/request.js'

/** 输入框占位文案（需求指定） */
const placeholder = '请输入客户的话，例如：我再考虑一下'

/** 阶段选项（与产品流程一致） */
const stages = ['刚加微信', '初步沟通', '看房后', '犹豫中', '临近成交']

/** 当前选中的阶段下标 */
const stageIndex = ref(3)

/** 客户原文 */
const customerText = ref('')

/** 进入页面后聚焦输入框（H5/小程序均尽量支持） */
const inputFocus = ref(true)

/** 请求中状态 */
const loading = ref(false)

/** 接口返回的完整结果 */
const result = ref(null)

/** 附加分析区是否展开 */
const extraOpen = ref(false)

/**
 * picker 变更：同步阶段下标
 * @param {UniPickerChangeEvent} e
 */
function onStageChange(e) {
  stageIndex.value = Number(e.detail.value)
}

/**
 * 调用后端生成话术
 */
async function onGenerate() {
  const text = customerText.value.trim()
  if (!text) {
    uni.showToast({ title: '请先输入客户的话', icon: 'none' })
    return
  }

  loading.value = true
  result.value = null
  extraOpen.value = false

  try {
    const data = await postGenerate({
      text,
      stage: stages[stageIndex.value],
    })
    result.value = data
    uni.pageScrollTo({ scrollTop: 99999, duration: 200 })
  } catch (err) {
    uni.showToast({
      title: err.message || '生成失败',
      icon: 'none',
      duration: 2800,
    })
  } finally {
    loading.value = false
  }
}

/**
 * 复制到剪贴板（微信小程序必须用 uni.setClipboardData）
 * @param {string} text
 */
function copyText(text) {
  if (!text) return
  uni.setClipboardData({
    data: text,
    success: () => {
      uni.showToast({ title: '已复制，可直接粘贴发送', icon: 'none' })
    },
    fail: () => {
      uni.showToast({ title: '复制失败，请重试', icon: 'none' })
    },
  })
}
</script>

<style scoped lang="scss">
/* 设计方向：极简工具型 + 单手友好 + 大按钮；避免花哨渐变 */
.page {
  min-height: 100vh;
  padding: 24rpx 28rpx 80rpx;
  box-sizing: border-box;
  background: #f3f2ef;
}

.hero {
  margin-bottom: 20rpx;
}

.hero-title {
  display: block;
  font-size: 40rpx;
  font-weight: 700;
  color: #1a1f1c;
  letter-spacing: 0.5px;
}

.hero-sub {
  display: block;
  margin-top: 8rpx;
  font-size: 26rpx;
  color: #5c6560;
  line-height: 1.5;
}

.card {
  background: #fff;
  border-radius: 20rpx;
  padding: 24rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 8rpx 28rpx rgba(26, 31, 28, 0.06);
}

.card-flat {
  box-shadow: none;
  border: 1rpx solid #e3e6e3;
}

.label {
  display: block;
  font-size: 26rpx;
  color: #3d4540;
  font-weight: 600;
  margin-bottom: 12rpx;
}

.input {
  width: 100%;
  min-height: 200rpx;
  font-size: 30rpx;
  line-height: 1.55;
  color: #1a1f1c;
  padding: 16rpx;
  box-sizing: border-box;
  background: #f7f8f6;
  border-radius: 16rpx;
  border: 1rpx solid #e5e8e4;
}

.hint {
  display: block;
  margin-top: 10rpx;
  font-size: 22rpx;
  color: #8a928c;
}

.picker-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 22rpx 18rpx;
  background: #f7f8f6;
  border-radius: 16rpx;
  border: 1rpx solid #e5e8e4;
}

.picker-text {
  font-size: 30rpx;
  color: #1a1f1c;
}

.picker-caret {
  font-size: 22rpx;
  color: #8a928c;
}

/* 主按钮：加高、满宽，适合外勤单手点击 */
.primary-btn {
  width: 100%;
  height: 104rpx;
  line-height: 104rpx;
  margin: 8rpx 0 28rpx;
  border-radius: 20rpx;
  font-size: 32rpx;
  font-weight: 700;
  color: #fff !important;
  background: linear-gradient(180deg, #166a45 0%, #14532d 100%) !important;
  border: none !important;
  box-shadow: 0 12rpx 32rpx rgba(20, 83, 45, 0.28);
}

.primary-btn::after {
  border: none;
}

.loading-mask {
  position: fixed;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  background: rgba(26, 31, 28, 0.35);
  z-index: 999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40rpx;
}

.loading-card {
  background: #fff;
  border-radius: 24rpx;
  padding: 40rpx 48rpx;
  align-items: center;
  display: flex;
  flex-direction: column;
  gap: 20rpx;
  box-shadow: 0 16rpx 48rpx rgba(0, 0, 0, 0.12);
}

.spinner {
  width: 56rpx;
  height: 56rpx;
  border-radius: 50%;
  border: 5rpx solid #e5e8e4;
  border-top-color: #14532d;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.loading-text {
  font-size: 28rpx;
  color: #3d4540;
}

.result-block {
  margin-top: 8rpx;
}

.section-title {
  display: block;
  font-size: 30rpx;
  font-weight: 700;
  color: #1a1f1c;
  margin: 8rpx 0 16rpx 4rpx;
}

.reply-card {
  background: #fff;
  border-radius: 20rpx;
  padding: 22rpx;
  margin-bottom: 18rpx;
  box-shadow: 0 8rpx 28rpx rgba(26, 31, 28, 0.06);
  border: 1rpx solid #edf0ec;
}

.reply-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12rpx;
}

.tag {
  font-size: 22rpx;
  padding: 8rpx 16rpx;
  border-radius: 999rpx;
  color: #fff;
  font-weight: 600;
}

.tag-0 {
  background: #2f6b4f;
}

.tag-1 {
  background: #b45309;
}

.tag-2 {
  background: #1d4ed8;
}

.copy-btn {
  margin: 0 !important;
  font-size: 24rpx !important;
  padding: 0 22rpx !important;
  height: 56rpx !important;
  line-height: 56rpx !important;
  border-radius: 999rpx !important;
  background: #f0f4f1 !important;
  color: #14532d !important;
  border: 1rpx solid #d5e0d8 !important;
}

.reply-body {
  font-size: 30rpx;
  line-height: 1.55;
  color: #1f2933;
  white-space: pre-wrap;
}

.accordion {
  margin-top: 12rpx;
  padding: 0;
  overflow: hidden;
}

.accordion-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24rpx;
  background: #fff;
}

.accordion-title {
  font-size: 28rpx;
  font-weight: 600;
  color: #1a1f1c;
}

.accordion-caret {
  font-size: 24rpx;
  color: #14532d;
  font-weight: 600;
}

.accordion-body {
  padding: 0 24rpx 24rpx;
  background: #fff;
}

.sub-label {
  display: block;
  font-size: 24rpx;
  font-weight: 600;
  color: #5c6560;
  margin: 12rpx 0 8rpx;
}

.para {
  display: block;
  font-size: 28rpx;
  line-height: 1.55;
  color: #2b3330;
  white-space: pre-wrap;
}
</style>
