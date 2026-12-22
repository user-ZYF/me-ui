import { resolve } from 'node:path';
import { defineConfig, type UserConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import dts from 'vite-plugin-dts';
import { libInjectCss } from 'vite-plugin-lib-inject-css';

export default defineConfig(({ command }): UserConfig => ({
  plugins: [
    vue(),
    // 生产环境下启用css自动注入和自动生成类型声明
    ...(command === 'build'
      ? [
          // 自动注入css到JS中，使用组件时无需单独导入css
          libInjectCss(),
          // 生成TS声明文件
          dts({
            // 将src中的.d.ts文件原样拷贝到dist
            copyDtsFiles: true,
            // 声明文件结构遵循src结构
            entryRoot: 'src',
            // 处理src下的所有.ts和.vue文件
            include: ['src/**/*.ts', 'src/**/*.vue'],
            // 不为测试文件生成类型声明，不拷贝env.d.ts到dist
            exclude: ['src/**/*.test.ts', 'src/**/*.spec.ts', 'src/env.d.ts'],
          }),
        ]
      : []),
  ],
  resolve: {
    alias: {
      // 路径别名
      '@me-ui': resolve(__dirname, 'src'),
    },
  },
  css: {
    preprocessorOptions: {
      less: {
        // 为less文件和less style块中导入variables.module.less，方便使用颜色变量
        additionalData: `@import "${
          resolve(__dirname, 'src/styles/variables.module.less').replace(/\\/g, '/')
        }";`,
      },
    },
  },
  // dev模式使用play目录作为根目录，方便查看效果
  root: command === 'serve' ? resolve(__dirname, 'play') : undefined,
  build: {
    // 库模式
    lib: {
      // 多入口
      entry: {
        // 新增组件时需同步修改四处：
        // 1. 此处 entry 添加组件入口
        // 2. package.json 的 exports 添加对应子路径导出
        // 3. src/index.ts 导出该组件
        // 4. src/components.d.ts 添加全局组件类型声明
        'index': resolve(__dirname, 'src/index.ts'),
        'button': resolve(__dirname, 'src/components/button/index.ts'),
        'checkbox': resolve(__dirname, 'src/components/checkbox/index.ts'),
        'config-provider': resolve(__dirname, 'src/components/config-provider/index.ts'),
        'form': resolve(__dirname, 'src/components/form/index.ts'),
        'icon': resolve(__dirname, 'src/components/icon/index.ts'),
        'input': resolve(__dirname, 'src/components/input/index.ts'),
        'modal': resolve(__dirname, 'src/components/modal/index.ts'),
        'pagination': resolve(__dirname, 'src/components/pagination/index.ts'),
        'radio': resolve(__dirname, 'src/components/radio/index.ts'),
        'select': resolve(__dirname, 'src/components/select/index.ts'),
        'table': resolve(__dirname, 'src/components/table/index.ts'),
        'tag': resolve(__dirname, 'src/components/tag/index.ts'),
        'scrollbar': resolve(__dirname, 'src/components/scrollbar/index.ts'),
        'tooltip': resolve(__dirname, 'src/components/tooltip/index.ts'),
        'tree': resolve(__dirname, 'src/components/tree/index.ts'),
        'typewriter': resolve(__dirname, 'src/components/typewriter/index.ts'),
        'virtual-list': resolve(__dirname, 'src/components/virtual-list/index.ts'),
        'setup': resolve(__dirname, 'src/setup.ts'),
      },
      // 打包产物使用ESM模块规范
      formats: ['es'],
    },
    rollupOptions: {
      // 不进入打包结果中的库
      external: [
        'vue',
        /^vue\//,
        /^@element-plus\/icons-vue/,
        /^@vueuse\//,
        /^lodash/,
        /^async-validator/,
        /^uuid/,
        /^js-easing-functions/,
      ],
      output: {
        exports: 'named',
        // 输出结果命名方式
        entryFileNames: '[name].js',
        // 静态资源命名方式
        assetFileNames: '[name].[ext]',
      },
    },
    // 每个组件生成独立的css文件，不将所有样式合并成一个css文件
    cssCodeSplit: true,
  },
}));
