# unocss-preset-bg-image 开发规范

## 包职责

本包只提供 UnoCSS 背景图片 preset，不包含布局 shortcuts、rem 转换或其他项目级 UnoCSS 配置。

## 实现约束

- 仅输出 ESM，并提供完整 TypeScript 类型声明。
- 支持 Node.js 20 或更高版本、UnoCSS 66。
- `bgi`、`bgn` 名称固定，不提供重命名配置。
- 只允许从用户配置的 `source.dir` 内读取图片。
- 磁盘路径与浏览器 URL 必须分开处理。
- 不自动扫描全部图片生成 safelist。
- 不引入现有依赖无法解决的新依赖。

## 测试要求

- 使用 Node.js 内置测试运行器。
- 测试必须覆盖 class、attributify、子目录、背景模式、尺寸转换、多语言、hover、缺图警告、safelist 和路径安全。
- 任何行为调整必须同步更新 README 和 `ROADMAP.md`。
