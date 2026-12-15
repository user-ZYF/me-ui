<!-- ? 虚拟列表组件 -->
<template>
  <div :class="ns.b.value">
    <me-scrollbar ref="scrollbarRef" :height="height" @scroll="onScroll">
      <!-- 填充层：撑开虚拟总高度，可见项通过 translateY 偏移 -->
      <div :style="fillerStyle">
        <div :style="contentStyle" :class="ns.e('content')">
          <div
            v-for="(item, index) in visibleItems"
            :key="getItemKey(item)"
            :ref="(el) => setItemRef(item, el as HTMLElement | null)"
          >
            <slot :item="item" :index="visibleRange.startIndex + index"></slot>
          </div>
        </div>
      </div>
    </me-scrollbar>
  </div>
</template>

<script lang="ts" setup>
import { computed, ref, watch } from "vue";
import type { CSSProperties } from "vue";

import MeScrollbar from "@me-ui/components/scrollbar";
import { useNamespace } from "@me-ui/hooks/use-namespace";
import { isFunction, isNil, isNumber } from "@me-ui/utils/types";

import { virtualListEmits, virtualListProps } from "./virtual-list";
import { useItemHeights } from "./hooks/use-item-height";
import type { HeightChange } from "./hooks/use-item-height";
import { useScrollTo } from "./hooks/use-scroll-to";
import type { ScrollTo, VisibleRange } from "./types";

defineOptions({ name: "MeVirtualList", inheritAttrs: false });

const props = defineProps(virtualListProps);
const emit = defineEmits(virtualListEmits);

const ns = useNamespace("virtual-list");

/** MeScrollbar 引用 */
const scrollbarRef = ref<InstanceType<typeof MeScrollbar>>();

/** 虚拟滚动是否可用 */
const isVirtualEnabled = computed(() => {
  const { height, itemHeight, data } = props;
  return (
    !!(height && itemHeight) &&
    data.length > 0 &&
    itemHeight * data.length > (height || 0)
  );
});

/** 当前滚动位置 */
const scrollTop = ref(0);

/** 是否处于底部 */
const isAtBottom = ref(false);

/** 数据源 */
const items = computed(() => props.data);

/** 获取列表项 key */
function getItemKey(item: Record<string, any>) {
  const { itemKey } = props;
  const key = isFunction(itemKey) ? itemKey(item) : item?.[itemKey];
  if (isNil(key) || (isNumber(key) && Number.isNaN(key))) {
    throw new Error(
      "[me-virtual-list] getItemKey 返回了无效值（undefined / null / NaN），请检查 itemKey 配置是否正确",
    );
  }
  return key;
}

/** 是否正在执行滚动补偿，用于过滤假滚动事件 */
let isCompensating = false;

/** 待消费的 jump 值（可见区域上方项目高度差累积，用于补偿 scrollTop） */
let pendingJump = 0;

/** 高度变化时批量计算 jump */
function onResize(changes: HeightChange[]) {
  for (const change of changes) {
    // 收集顶部在可视区域上方的项目的高度差
    if (change.prevItemTop < scrollTop.value) {
        const diff = change.newHeight - change.oldHeight;
        pendingJump += diff;
    }
  }
}

/** 高度收集 */
const {
  setItemRef,
  collectHeight,
  getItemHeight,
  isHeightCached,
  heightUpdateMark,
  getItemTop,
  getItemBottom,
  findIndexByOffset,
  getTotalHeight,
} = useItemHeights(
  items,
  getItemKey,
  computed(() => props.itemHeight),
  onResize,
);

/** 可见区间计算结果 */
const visibleRange = ref<VisibleRange>({
  totalHeight: undefined,
  startIndex: 0,
  endIndex: 0,
  offset: undefined,
});

watch(
  [
    isVirtualEnabled,
    scrollTop,
    items,
    heightUpdateMark,
    () => props.height,
    () => props.overscan,
  ],
  () => {
    if (!isVirtualEnabled.value) {
      // 清空残留值避免下次再切换为虚拟模式后被误用
      pendingJump = 0;
      visibleRange.value = {
        totalHeight: undefined,
        startIndex: 0,
        endIndex: items.value.length - 1,
        offset: undefined,
      };
      return;
    }

    // 数据总量
    const itemCount = items.value.length;
    // 可见区域顶部
    const visibleTop = scrollTop.value;
    // 预估高度和容器高度
    const { height, overscan } = props;
    // 可见区域底部/
    const visibleBottom = visibleTop + height!;

    // 二分查找可见区间
    const rawStartIndex = findIndexByOffset(visibleTop);
    const rawEndIndex = findIndexByOffset(visibleBottom);

    // 考虑 overscan
    const startIndex = Math.max(0, rawStartIndex - overscan);
    const endIndex = Math.min(itemCount - 1, rawEndIndex + overscan);
    // 起始偏移量
    const startOffset = getItemTop(startIndex);
    // 列表总高度
    const totalHeight = getTotalHeight();

    // 消费pendingJump，补偿scrollTop，避免跳变
    if (pendingJump !== 0) {
      isCompensating = true;
      setScrollTop(scrollTop.value + pendingJump);
      pendingJump = 0;
    }

    visibleRange.value = {
      totalHeight,
      startIndex,
      endIndex,
      offset: startOffset,
    };
  },
  { immediate: true },
);

/** 滚动事件处理 */
function onScroll(top: number) {
  scrollTop.value = top;
  // 假滚动不向外部抛出事件
  if (isCompensating) {
    isCompensating = false;
    return;
  }
  const wrap = scrollbarRef.value?.wrapRef;
  if (wrap) {
    // 容差应对浏览器浮点数精度和亚像素渲染导致的误差
    isAtBottom.value = top + wrap.clientHeight >= wrap.scrollHeight - 2;
  }
  emit("scroll", top);
}

/** 底部修正 */
watch(
  [() => visibleRange.value.totalHeight, isAtBottom],
  ([newTotal]) => {
    if (!isVirtualEnabled.value || !isAtBottom.value || newTotal === undefined){
      return;
    }
    const wrap = scrollbarRef.value?.wrapRef;
    if (!wrap) return;
      const maxScrollTop = newTotal - wrap.clientHeight;
      if (maxScrollTop <= 0) return;
      // 差距超过 1px 才修正，避免亚像素级变化导致不必要的滚动和 watch 循环
      if (Math.abs(scrollTop.value - maxScrollTop) > 1) {
        isCompensating = true;
        setScrollTop(maxScrollTop);
      }
    },
);

/** 设置滚动位置 */
function setScrollTop(top: number) {
  const wrap = scrollbarRef.value?.wrapRef;
  const prevTop = wrap?.scrollTop;
  // 同步更新scrollTop，确保visibleRange尽快更新，避免列表闪烁
  scrollbarRef.value?.setScrollTop(top);
  // 回读 DOM 实际 scrollTop，避免传入的 top 值越界
  scrollTop.value = wrap ? wrap.scrollTop : top;
  // 新旧scrollTop一致时，onscroll不会触发，需要手动重置补偿标记
  if (!wrap || wrap.scrollTop === prevTop) {
    isCompensating = false;
  }
}

/** scrollTo 方法 */
const scrollTo: ScrollTo = useScrollTo({
  containerRef: scrollbarRef,
  data: items,
  getItemHeight,
  isHeightCached,
  getItemKey,
  collectHeight,
  setScrollTop,
  getItemTop,
  getItemBottom,
});

/** 可见项 */
const visibleItems = computed(() => {
  return items.value.slice(visibleRange.value.startIndex, visibleRange.value.endIndex + 1);
});

/** 填充层样式 */
const fillerStyle = computed<CSSProperties>(() => {
  return {
    height: `${visibleRange.value.totalHeight || 0}px`,
  };
});

/** 内容层样式 */
const contentStyle = computed<CSSProperties>(() => {
  return {
    transform: `translateY(${visibleRange.value.offset || 0}px)`,
  };
});

defineExpose({
  /** 滚动到指定位置 */
  scrollTo,
  /** 更新滚动条状态 */
  update: () => scrollbarRef.value?.update(),
});
</script>
