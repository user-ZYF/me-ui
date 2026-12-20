import tinycolor from 'tinycolor2';

import {
  cssVarColorWarning,
  cssVarColorDanger,
  suffixLight3,
  suffixLight5,
  suffixLight7,
  suffixLight8,
  suffixLight9,
  suffixDark2,
} from '@me-ui/styles/variables.module.less';

import type { TokenConfigItem } from '@me-ui/types/config';

/** 派生色规则 */
interface DerivedRule {
  /** 派生色后缀 */
  suffix: string;
  /** 混合比例 */
  percent: number;
  /** 混合基底色 */
  base: 'white' | 'black';
}

/**
 * 默认派生色规则
 */
const DEFAULT_RULES: DerivedRule[] = [
  { suffix: suffixLight3, percent: 70, base: 'white' },
  { suffix: suffixLight5, percent: 50, base: 'white' },
  { suffix: suffixLight7, percent: 30, base: 'white' },
  { suffix: suffixLight8, percent: 20, base: 'white' },
  { suffix: suffixLight9, percent: 10, base: 'white' },
  { suffix: suffixDark2, percent: 80, base: 'black' },
];

/**
 * 部分颜色（如 warning、danger）的原始设计稿派生色不完全遵循默认混合比例，需单独覆盖
 */
const COLOR_PERCENT_OVERRIDES: Record<string, Record<string, number>> = {
  [cssVarColorWarning]: { [suffixLight3]: 80, [suffixLight7]: 40 },
  [cssVarColorDanger]: { [suffixLight7]: 40 },
};

/**
 * 为基础色生成派生色 CSS 变量键值对
 * @param baseVar 基础色 CSS 变量名，如 --me-color-primary
 * @param baseColor 基础色色值，如 #409eff
 * @returns 派生色 CSS 变量键值对
 */
export function generateDerivedColors(
  baseVar: string,
  baseColor: string,
): Record<string, string> {
  const color = tinycolor(baseColor);
  if (!color.isValid()) return {};

  const overrides = COLOR_PERCENT_OVERRIDES[baseVar];
  const result: Record<string, string> = {};
  for (const rule of DEFAULT_RULES) {
    const percent = overrides?.[rule.suffix] ?? rule.percent;
    const base = rule.base === 'white' ? '#fff' : '#000';
    result[`${baseVar}${rule.suffix}`] = tinycolor
      .mix(color, base, 100 - percent)
      .toHexString();
  }

  const { r, g, b } = color.toRgb();
  result[`${baseVar}-rgb`] = `${r} ${g} ${b}`;

  return result;
}

let injected = false;

/**
 * 重置注入状态（仅供单元测试使用）
 */
export function resetInjection(): void {
  injected = false;
}

/**
 * 生成 :root CSS 变量声明文本（基础变量 + 派生色）
 * @param config token 配置表，hasDerivedColors 为 true 的项会自动生成派生色
 * @returns `:root { ... }` CSS 文本
 */
export function getRootCssVarsText(
  config: Record<string, TokenConfigItem>,
): string {
  const declarations: string[] = [];
  for (const { cssVarName, defaultColor, hasDerivedColors } of Object.values(config)) {
    declarations.push(`  ${cssVarName}: ${defaultColor};`);

    // 派生色：自动生成 light/dark 变体
    if (hasDerivedColors) {
      const derivedColors = generateDerivedColors(cssVarName, defaultColor);
      for (const [name, value] of Object.entries(derivedColors)) {
        declarations.push(`  ${name}: ${value};`);
      }
    }
  }
  return `:root {\n${declarations.join('\n')}\n}`;
}

/**
 * 将所有 CSS 变量注入 :root（基础变量 + 派生色）
 * 在库初始化时自动调用，确保只注入一次
 * @param config token 配置表，hasDerivedColors 为 true 的项会自动生成派生色
 */
export function injectRootCssVars(
  config: Record<string, TokenConfigItem>,
): void {
  if (injected) return;
  if (typeof document === 'undefined') return;
  if (!document.head) return;

  const style = document.createElement('style');
  style.setAttribute('data-me-ui', 'root-vars');
  style.textContent = getRootCssVarsText(config);
  document.head.appendChild(style);
  injected = true;
}
