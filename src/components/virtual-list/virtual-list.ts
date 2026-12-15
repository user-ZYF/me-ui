import type { ExtractPropTypes, PropType } from 'vue';

import type { ItemKey } from './types';

/** VirtualList Props 定义 */
export const virtualListProps = {
  /** 数据列表 */
  data: {
    type: Array as PropType<any[]>,
    default: () => [],
  },
  /** 容器高度 */
  height: {
    type: Number,
    default: undefined,
  },
  /** 每项预估高度 */
  itemHeight: {
    type: Number,
    required: true as const,
  },
  /** 获取项 key 的字段名或函数 */
  itemKey: {
    type: [String, Number, Function] as PropType<string | number | ItemKey>,
    required: true as const,
  },
  /** 视口外额外渲染的项数 */
  overscan: {
    type: Number,
    default: 5,
    validator: (val: number) => val >= 0,
  },
} as const;

/** VirtualList Props 类型 */
export type VirtualListProps = ExtractPropTypes<typeof virtualListProps>;

/** VirtualList Emits 定义 */
export const virtualListEmits = {
  /** 滚动事件 */
  scroll: (_scrollTop: number) => true,
} as const;

/** VirtualList Emits 类型 */
export type VirtualListEmits = typeof virtualListEmits;
