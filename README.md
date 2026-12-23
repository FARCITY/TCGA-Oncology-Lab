# TCGA-Oncology-Lab · TCGA 肿瘤队列实验室

从公开病例元数据出发，探索肿瘤病理分期与索引年龄的分布，导出分组统计表。

Explore stage and age distributions from GDC public case metadata.

## v0.3 · 相关癌种公开队列

按疾病背景探索公开队列，检查字段能否支持你的研究问题。 GDC 样例与论文患者没有个体对应关系。TCGA-DLBC 仅展示年龄，不使用实体瘤的 AJCC 病理分期。

打开 index.html，在顶部选择主题，点击「载入公开队列」即可离线体验。使用「更新该队列」访问公开服务。离线样例采集于 2026-12-23。

| GDC 项目 | 记录数 | 可用字段与限制 |
| --- | ---: | --- |
| [TCGA-DLBC](https://portal.gdc.cancer.gov/projects/TCGA-DLBC) | 58 | 48 条年龄有效。不能代表全部非霍奇金淋巴瘤或经典霍奇金淋巴瘤。 |
| [TCGA-CHOL](https://portal.gdc.cancer.gov/projects/TCGA-CHOL) | 51 | 胆管癌项目，不能覆盖所有胆道肿瘤。 |
| [TCGA-PAAD](https://portal.gdc.cancer.gov/projects/TCGA-PAAD) | 185 | 不限定为转移性或接受免疫治疗的患者。 |

相关研究背景可见[淋巴瘤随访](https://pubmed.ncbi.nlm.nih.gov/41804087/)、[胆道肿瘤队列](https://pubmed.ncbi.nlm.nih.gov/40679256/)及[胰腺癌研究](https://pubmed.ncbi.nlm.nih.gov/32527643/)。示例只含年龄、项目与适用的分期字段，不能验证疗效或预测治疗抵抗。

**v0.2**　新增 TCGA-BRCA 离线样例，支持两个队列的分期构成、年龄分层和缺失情况对照。 [查看更新记录](CHANGELOG.md)

Compare two public cohorts by stage, age and missingness. Export counts and percentage-point differences.

![界面预览](preview.png)

## 开始使用

1. 下载本目录，保留文件相对位置，双击 index.html。
2. 使用内置样例或按 example.csv 表头导入 UTF-8 CSV。调整筛选后点击「应用」。
3. 导出结果并检查。请勿提交敏感信息或原始研究文件。

## v0.2 操作示例

1. 打开内置 TCGA-LUAD 样例，点击「固定当前队列为 A」。选择「载入 BRCA 样例」作为 B。固定数据仅保留在当前页面。
2. 查看分期构成与年龄缺失，调整年龄分界。点击「导出对照 CSV」可保存两组计数、分母、年龄分组和百分点差。普通导出仅包含当前队列。
3. 用同一个队列对照自身，所有主期的占比差应为 0。

| 内置队列 | 总记录 | 年龄有效 | 年龄缺失 | 分期未分类 |
| --- | ---: | ---: | ---: | ---: |
| TCGA-LUAD | 585 | 503 | 82 | 77 |
| TCGA-BRCA | 1,098 | 1,097 | 1 | 41 |

两个样例均从 GDC cases 提取，仅保留项目名、分期主期和索引年龄。每个主期分母是相应项目的全部病例，包含未分类。百分点差按 100 ×（B 组比例 − A 组比例）计算后再舍入。跨癌种的分期定义和队列组成可能不同，本工具不推断病情严重性或治疗效果。

## 数据与方法

GDC · TCGA-LUAD · 585 条公开记录 · 2026-12-23。

来源为 [NCI GDC Cases API](https://docs.gdc.cancer.gov/API/Users_Guide/Search_and_Retrieval/)。样例来自 TCGA-LUAD，已移除所有标识符。字段为 project、stage 和 age（age_at_index）。对 ajcc_pathologic_stage 合并亚期，不可识别及有效主期冲突单列。缺失年龄不参与中位数。一次最多读取 3000 条，超限时停止。这里只分析临床元数据，不进行基因表达或基因组分析。

浏览器联网可能受跨域或网络限制，可使用随附快照或按模板导入。仅在点击联网检索时向公开接口发送查询条件，不上传 CSV。

## 验证

安装 Node.js 20 或更新版本后运行 `node test.cjs`。无需安装 npm 依赖。

## Quick start

Open index.html in a modern browser. Try the bundled example or import a UTF-8 CSV with the same columns. Use the export button to save results. No install is needed for the offline demo. Research and education only. Do not use identifiable records or make clinical decisions from these outputs.
