import { tokenConfig } from '@me-ui/constants/config';
import { generateDerivedColors } from '@me-ui/utils/derived-colors';
import { isNil } from '@me-ui/utils/types';

import type { ThemeTokens } from './types';

/**
 * 将 ThemeTokens 转换为 CSS 变量键值对
 * @param tokens 主题 Token 配置
 * @returns CSS 变量键值对记录
 */
export function tokensToCssVars(tokens: ThemeTokens): Record<string, string> {
  const cssVars: Record<string, string> = {};

  (Object.keys(tokens) as (keyof ThemeTokens)[]).forEach((key) => {
    const value = tokens[key];
    if (!isNil(value)) {
      const item = tokenConfig[key];
      if (item) {
        cssVars[item.cssVarName] = value;

        // 自动生成 light/dark 派生色
        if (item.hasDerivedColors) {
          Object.assign(cssVars, generateDerivedColors(item.cssVarName, value));
        }
      }
    }
  });

  return cssVars;
}
