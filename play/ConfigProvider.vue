<!-- MeConfigProvider 全局配置组件示例：动态主题 + 全局尺寸 -->
<template>
  <div class="play-config-provider">
    <h1>MeConfigProvider 配置组件示例</h1>

    <!-- ==================== 控制区 ==================== -->
    <section class="play-section">
      <h2>主题控制</h2>
      <p class="play-desc">修改下方 token，右侧/下方组件实时响应；派生色（light/dark）由 JS 自动计算</p>
      <div class="play-controls">
        <label v-for="item in colorItems" :key="item.key" class="play-color-item">
          <span>{{ item.label }}</span>
          <input v-model="theme[item.key]" type="color" />
          <code>{{ theme[item.key] }}</code>
        </label>
      </div>
      <div class="play-controls">
        <span>预设主题：</span>
        <me-button
          v-for="preset in presets"
          :key="preset.name"
          size="small"
          @click="applyPreset(preset)"
        >
          {{ preset.name }}
        </me-button>
        <me-button size="small" plain @click="applyPreset(null)">恢复默认</me-button>
      </div>
      <div class="play-controls">
        <span>圆角：</span>
        <me-radio-group v-model="radius">
          <me-radio value="4px" label="直角 4px" />
          <me-radio value="12px" label="圆角 12px" />
        </me-radio-group>
      </div>
    </section>

    <section class="play-section">
      <h2>全局尺寸</h2>
      <p class="play-desc">size 通过 inject 传递，Form 等组件读取（按钮的 size 是自身 prop，不受影响）</p>
      <me-radio-group v-model="size">
        <me-radio value="large" label="large" />
        <me-radio value="default" label="default" />
        <me-radio value="small" label="small" />
      </me-radio-group>
    </section>

    <!-- ==================== 效果预览 ==================== -->
    <section class="play-section">
      <h2>效果预览</h2>
      <me-config-provider :theme="currentTheme" :size="size">
        <div class="play-preview">
          <h3>按钮</h3>
          <div class="play-row">
            <me-button type="primary">Primary</me-button>
            <me-button type="success">Success</me-button>
            <me-button type="warning">Warning</me-button>
            <me-button type="danger">Danger</me-button>
            <me-button type="info">Info</me-button>
          </div>
          <div class="play-row">
            <me-button type="primary" plain>Primary</me-button>
            <me-button type="success" plain>Success</me-button>
            <me-button type="warning" plain>Warning</me-button>
            <me-button type="danger" plain>Danger</me-button>
            <me-button type="info" plain>Info</me-button>
          </div>

          <h3>标签</h3>
          <div class="play-row">
            <me-tag type="primary">primary</me-tag>
            <me-tag type="success">success</me-tag>
            <me-tag type="warning">warning</me-tag>
            <me-tag type="danger">danger</me-tag>
            <me-tag type="info">info</me-tag>
          </div>

          <h3>表单（跟随全局 size）</h3>
          <me-form :data="form">
            <me-form-item label="用户名" prop-path="username">
              <me-input v-model="form.username" placeholder="跟随全局尺寸" />
            </me-form-item>
            <me-form-item label="城市" prop-path="city">
              <me-select
                v-model="form.city"
                :options="cityOptions"
                clearable
                placeholder="请选择"
              />
            </me-form-item>
            <me-form-item label="选项" prop-path="checks">
              <me-checkbox-group v-model="form.checks">
                <me-checkbox value="a" label="选项A" />
                <me-checkbox value="b" label="选项B" />
              </me-checkbox-group>
            </me-form-item>
            <me-form-item>
              <me-button type="primary">提交</me-button>
            </me-form-item>
          </me-form>
        </div>
      </me-config-provider>
    </section>

    <!-- ==================== 嵌套覆盖 ==================== -->
    <section class="play-section">
      <h2>嵌套 ConfigProvider 局部覆盖</h2>
      <p class="play-desc">内层只覆盖 colorPrimary，与外层其他 token 合并</p>
      <me-config-provider :theme="currentTheme">
        <div class="play-row">
          <me-button type="primary">外层主题</me-button>
          <me-config-provider :theme="{ colorPrimary: '#722ed1' }">
            <me-button type="primary">内层紫色</me-button>
          </me-config-provider>
        </div>
      </me-config-provider>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { computed, reactive, ref } from 'vue';

import type { ComponentSize } from '../src/types/config';
import type { ThemeTokens } from '../src/components/config-provider/types';

/** 可控的颜色 token */
const colorItems = [
  { key: 'colorPrimary', label: '主色' },
  { key: 'colorSuccess', label: '成功' },
  { key: 'colorWarning', label: '警告' },
  { key: 'colorDanger', label: '危险' },
] as const;

const defaults: Record<(typeof colorItems)[number]['key'], string> = {
  colorPrimary: '#409eff',
  colorSuccess: '#67c23a',
  colorWarning: '#e6a23c',
  colorDanger: '#f56c6c',
};

/** 当前颜色 token（响应式） */
const theme = reactive({ ...defaults });

/** 圆角 */
const radius = ref('4px');

/** 预设主题 */
const presets: { name: string; colors: typeof defaults }[] = [
  {
    name: '默认蓝',
    colors: { ...defaults },
  },
  {
    name: '紫罗兰',
    colors: {
      colorPrimary: '#722ed1',
      colorSuccess: '#52c41a',
      colorWarning: '#fa8c16',
      colorDanger: '#f5222d',
    },
  },
  {
    name: '墨绿',
    colors: {
      colorPrimary: '#134e4a',
      colorSuccess: '#16a34a',
      colorWarning: '#d97706',
      colorDanger: '#dc2626',
    },
  },
];

function applyPreset(preset: (typeof presets)[number] | null) {
  Object.assign(theme, preset?.colors ?? defaults);
}

/** 全局尺寸 */
const size = ref<ComponentSize>('default');

/** 传给 ConfigProvider 的完整 theme */
const currentTheme = computed<ThemeTokens>(() => ({
  ...theme,
  borderRadiusBase: radius.value,
}));

/** 预览表单数据 */
const form = reactive({
  username: '',
  city: '',
  checks: [] as string[],
});

const cityOptions = [
  { label: '北京', value: 'bj' },
  { label: '上海', value: 'sh' },
  { label: '广州', value: 'gz' },
];
</script>

<style scoped>
.play-config-provider {
  padding: 24px;
}
.play-section {
  margin-bottom: 32px;
}
.play-desc {
  color: #888;
  font-size: 13px;
  margin-bottom: 8px;
}
.play-controls {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}
.play-color-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
}
.play-color-item input[type='color'] {
  width: 36px;
  height: 24px;
  padding: 0;
  border: 1px solid #ddd;
  cursor: pointer;
}
.play-color-item code {
  color: #888;
  font-size: 12px;
}
.play-row {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}
.play-preview {
  padding: 16px;
  border: 1px solid #ebeef5;
  border-radius: 8px;
}
.play-preview h3 {
  margin: 16px 0 8px;
  font-size: 14px;
  color: #666;
}
.play-preview h3:first-child {
  margin-top: 0;
}
</style>
