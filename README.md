# TCGA-Oncology-Lab · TCGA 肿瘤队列实验室

从公开病例元数据出发，探索肿瘤病理分期与索引年龄的分布，导出分组统计表。

Explore stage and age distributions from GDC public case metadata.

![界面预览](preview.png)

## 开始使用

1. 下载本目录，保留文件相对位置，双击 index.html。
2. 使用内置样例或按 example.csv 表头导入 UTF-8 CSV。调整筛选后点击「应用」。
3. 导出结果并检查。请勿提交敏感信息或原始研究文件。

## 数据与方法

GDC · TCGA-LUAD · 585 条公开记录 · 2026-12-23。

来源为 [NCI GDC Cases API](https://docs.gdc.cancer.gov/API/Users_Guide/Search_and_Retrieval/)。样例来自 TCGA-LUAD，已移除所有标识符。字段为 project、stage 和 age（age_at_index）。对 ajcc_pathologic_stage 合并亚期，不可识别及有效主期冲突单列。缺失年龄不参与中位数。一次最多读取 3000 条，超限时停止。这里只分析临床元数据，不进行基因表达或基因组分析。

浏览器联网可能受跨域或网络限制，可使用随附快照或按模板导入。仅在点击联网检索时向公开接口发送查询条件，不上传 CSV。

## 验证

安装 Node.js 20 或更新版本后运行 `node test.cjs`。无需安装 npm 依赖。

## Quick start

Open index.html in a modern browser. Try the bundled example or import a UTF-8 CSV with the same columns. Use the export button to save results. No install is needed for the offline demo. Research and education only. Do not use identifiable records or make clinical decisions from these outputs.
