# 面向动态背景与异构合成器的实时物理折射界面材质系统：博士课题开题构想

**Real-Time Physically-Based Refractive UI Surface Systems across Dynamic Backdrops and Heterogeneous Compositors: A Doctoral Research Proposal**

> **定位声明**：本文不是已完成的博士学位论文，而是一份面向 **MIT CSAIL / CMU SCS / 清华大学计算机系** 开题标准（PhD Thesis Proposal）的 **3–5 年博士课题研究规划**。它将前期开源原型 `liquid-glass-kit`（v7.1.0）在受限浏览器管线上的工程探索，跃迁为不绑定单一厂商或特定浏览器版本的 **实时渲染 × 图形合成系统 × 计算感知** 交叉基础科学问题。

---

## 1. 中心论题（Thesis Statement）

> **中心论题**：现代跨平台图形用户界面（Web 浏览器、移动端合成器与空间计算窗口系统）缺乏对物理基折射/色散半透明表面的一等合成器抽象，导致界面在光学真实感、移动端 TBDR/低配核显合成带宽与人眼阅读无障碍之间长期失衡。通过在系统底层建立 **(1) API 无关的频空自适应可微折射材质表示**、**(2) 面向桌面与移动端 TBDR 的跨层合批统一光学合成器架构** 以及 **(3) 基于人类心理物理实验的可读性与对比度自适应约束模型**，可以在异构硬件上同步实现经真实物理/真机真值验证的光学保真度、可预测的 60–120 Hz 帧时间与内存带宽预算，以及具备统计显著性保障的阅读无障碍体验。

---

## 2. 相关工作与从工程原型向基础科学问题的跃迁

前期开源工程原型 [docs/technical-report-v8.md](./technical-report-v8.md) 展示了在零内核修改的 Chromium Skia SVG 滤镜图下，利用有限模板色度张量分解实现亚像素色散折射与频域剪枝加速的可行性。然而，作为 3–5 年博士课题，必须突破三项根本学术缺口：

1. **超越特定 API 绕路**：已有浏览器与跨平台合成器（如 Servo WebRender [MozillaWebRender]、Chromium Viz / Skia Graphite [SkiaGraphite] 与 Flutter Impeller）已逐步向 GPU 驱动的声明式渲染迁移，但仍将标准 DOM/Widget 层与可编程折射着色器割裂，每层折射均触发独立的离屏纹理拷贝（Readback / RenderPass Split）。
2. **超越自建参考模型的循环论证**：可微渲染领域（如 Mitsuba 3 [Jakob2022]、DiffVG [Li2020] 与 Nvdiffrast [Laine2020]）已证明可直接从真实光学采集图像反演连续几何与材质参数，但尚缺乏面向高刷动态 UI 半透明折射表面的频空联合采样界与公开多终端物理真值数据集。
3. **补齐计算感知与人因闭环**：现有无障碍对比度规范（W3C WCAG 2.2 [W3CWCAG22] 与 APCA [SomersAPCA]）面向静态纯色或均匀磨砂背景，尚未定量刻画动态折射扭曲、边缘色散与高频滚动背景文字耦合对正常视力及低视力用户阅读速度、回视率与视觉疲劳的影响。

因此，本课题规划为 **三篇可独立发表于顶会/顶刊、前后有机咬合的主体论文（3-Paper Dissertation Architecture）**。

---

## 3. 三大主体研究模块与基线设计

### 模块一（Rendering / Graphics）：API 无关的频空自适应折射 UI 材质表示与可微逆向拟合
- **科学问题**：给定任意动态背景信号 $I(\mathbf{p})$、光学厚度场 $h(\mathbf{p})$、色散函数 $n(\lambda)$ 与散射粗糙度 $\sigma$，如何在背景含任意空间频率（含混频效应）的前提下，推导最小多波长/亚像素采样预算与感知误差之间的紧致理论界，并从真实物理采集数据中反演低维通用材质表示？
- **研究内容**：
  1. 建立 API 无关的连续折射-体散射-色散前向模型，分析 $\nabla I \cdot \Delta\mathbf{D}$ 频谱卷积（混频）条件下的最优自适应采样率分配 $T(\sigma, \|\nabla I\|, \omega_I)$。
  2. 基于可微光栅化与可微路径追踪框架（对标 Mitsuba 3 [Jakob2022] / Nvdiffrast [Laine2020]），构建 **公开多设备物理真值数据集**：含暗室光学平台实拍磨砂/清晰折射玻璃样品 + 高速采帧卡获取的 iOS Metal / macOS / Windows 原始帧缓冲（Display P3 线性光校准）。
- **对比基线与退出门槛**：对比无剪枝 31 波长蒙特卡洛路径追踪参考、固定 9-tap 张量重构与传统纯高斯磨砂；要求在真实物理采集测试集上，将采样数削减 $\ge 50\%$ 的同时保持全图感知误差 **Oklab $\Delta E_{\text{OK}} < 0.015$** [Ottosson2020] 且 **$\text{FLIP} < 0.030$** [Andersson2020]。
- **目标发表**：ACM SIGGRAPH / ACM Transactions on Graphics (TOG) 或 EGSR。

### 模块二（Systems / Compositor）：声明式 UI 与物理折射着色器的统一合批合成器架构
- **科学问题**：如何在不破坏现有声明式布局树语义的前提下，消除多个折射浮层触发的冗余全屏离屏拷贝与移动端 TBDR（Tile-Based Deferred Rendering）片上瓦片驱逐，并原生支持多元素 $C^2$ 紧支集 SDF 液态融合？
- **研究内容**：
  1. 在开源 Chromium（Viz / Skia Graphite [SkiaGraphite]）或 Flutter Impeller 源码层实现 **Unified Optical Layer Pass**：自动将同一 Z-簇内的多个声明式折射节点合批至单一 GPU RenderPass，共享单次背景采样，并在片元管线内原生求值多元素 SDF 液桥。
  2. 设计 **TBDR 瓦片光晕裁剪（Tile-Halo Dependency Pruning）**：依据局部最大折射偏移半径 $R_{\max}$ 计算精确瓦片依赖边界，避免非必要全屏 Readback 与片外 DRAM 写回。
- **对比基线与真实硬件退出门槛**：以未修改的 Chromium Skia Graphite 与 Flutter Impeller 多层 `backdrop-filter` 管线为基线，在三类**物理硬件**上使用硬件性能计数器实测：
  - 低配集成核显笔记本（**Intel Core i5-6300U / HD 520**，Intel GPA）：动态滚动 3 个折射浮层 P95 帧时间 $\le 16.67\text{ ms}$（稳态 $\ge 50\text{–}60\text{ FPS}$）；
  - 物理移动端 TBDR GPU（**ARM Mali & Qualcomm Adreno**，Perfetto / Snapdragon Profiler）：DRAM 读写带宽与每帧 GPU 能耗（mJ/frame）相对基线下降 **$\ge 40\%$**，P95 帧时间 $\le 8.33\text{ ms}$（120 Hz 目标）；
  - 桌面高刷独显基准（RenderDoc / GPU Timestamps）：合批开销随浮层数亚线性增长。
- **目标发表**：ACM UIST、EuroSys 或 ACM SIGGRAPH Systems Track。

### 模块三（HCI / Computational Perception）：动态折射与色散界面的可读性建模与无障碍自适应约束
- **科学问题**：动态折射、色散晕影与镜面高光如何定量影响正常视力与低视力用户的感知真实感（JND）、阅读速度、回视率与主观视觉疲劳？
- **实验设计与统计功效（Power Analysis）**：
  - **主要终点（Primary Endpoints）**：(a) 2AFC 盲测中近似管线相对物理/原生真值的正确辨识率（等效性检验，容忍界 $p \in [0.45, 0.55]$）；(b) 动态滚动阅读任务的每分钟阅读字数（WPM）、眼动回视率（Regression Rate）与视觉搜索反应时（RT）。
  - **样本量与功效计算**：采用受试者内拉丁方平衡设计（Within-Subject Counterbalanced Latin Square）与线性混合效应模型（LMM）；设定双侧检验显著性 $\alpha = 0.01$、统计功效 $1 - \beta = 0.85$、中等偏大受试者内效应量 $d_z = 0.65$，经非中心配对 $t$ 分布功效分析得出最小所需样本量 $N \ge 35$（为满足 4/6 条件拉丁方完全平衡，设定目标招募 **$N \ge 36$ 名受试者**，含低视力/光敏分层队列，全部实验在机构伦理审查 IRB 批准下执行）。同时针对 2AFC 等效性检验（容忍界 $p \in [0.45, 0.55]$），规定每位受试者完成 $\ge 60$ 次随机二选一试次（累计 $\ge 2,160$ 次独立二元判别），保证 $\pm 0.05$ 等效区间具备充分统计把握度。
  - **自适应约束求解器**：结合背景局部空间频率与 WCAG 2.2 / APCA [W3CWCAG22, SomersAPCA] 构建实时折射-色散-遮罩联动控制器；要求在动态高频文字背景滚动任务中，相对固定参数基线显著降低阅读错误率与眼动回视率（$p < 0.01$），同时 2AFC 审美评分无显著下降。
- **目标发表**：ACM CHI 或 ACM Transactions on Applied Perception (TAP)。

---

## 4. 3–5 年博士研究里程碑与可证伪退出标准

| 阶段 | 时间跨度 | 核心交付与可证伪退出标准 |
| :--- | :--- | :--- |
| **Phase 1：物理真值与可微渲染理论** | Year 1 – Year 2 | 发布校准后的多设备物理真值数据集（光学平台实拍 + iOS/macOS/Windows 帧缓冲）；完成含混频项的频空采样界证明与可微反演；测试集达成 $\Delta E_{\text{OK}} < 0.015$、$\text{FLIP} < 0.030$，投稿论文 1（SIGGRAPH / TOG）。 |
| **Phase 2：统一光学合成器与真机硬件评测** | Year 2 – Year 3.5 | 完成 Chromium Skia Graphite / Flutter Impeller 合批光学层与 TBDR Tile-Halo 裁剪原型；在物理 Mali/Adreno 与 Intel HD 520 实测 DRAM 带宽/功耗下降 $\ge 40\%$、P95 满足目标帧预算，投稿论文 2（UIST / EuroSys）。 |
| **Phase 3：IRB 人类感知实验与博士论文答辩** | Year 3.5 – Year 5 | 完成 $N \ge 36$ 人（每人 $\ge 60$ 次 2AFC 试次）的 IRB 2AFC 与眼动阅读实验；验证感知自适应约束求解器的统计显著性（$\alpha = 0.01, 1-\beta \ge 0.85$），投稿论文 3（CHI / TAP）；汇总三篇同行评审成果撰写并答辩完整博士学位论文。 |

---

## 5. 与当前开源工程 `liquid-glass-kit` 的关系

当前开源库 `liquid-glass-kit`（v7.1.0）构成了本博士课题的 **前期可行性探索原型（Preliminary Feasibility Prototype）**，验证了受限固定管线下的有限模板色度张量重构、无 VSync 频域加速潜力与跨 8 栈声明式封装；其全部当前工程结果与单机实测诚实边界记录于 [docs/technical-report-v8.md](./technical-report-v8.md)。

---

## 参考文献（Selected Proposal References）

1. **[Jakob2022]** W. Jakob, S. Speierer, N. Roussel, and D. Vicini. "Dr.Jit: A Just-In-Time Compiler for Differentiable Rendering (Mitsuba 3)." *ACM Transactions on Graphics (SIGGRAPH)*, 41(4):124:1–124:19, 2022. DOI: `10.1145/3528223.3530099`.
2. **[Li2020]** T.-M. Li, M. Lukáč, M. Gharbi, and J. Ragan-Kelley. "Differentiable Vector Graphics Rasterization for Editing and Learning (DiffVG)." *ACM Transactions on Graphics (SIGGRAPH Asia)*, 39(6):193:1–193:15, 2020. DOI: `10.1145/3414685.3417871`.
3. **[Laine2020]** S. Laine, J. Hellsten, T. Karras, Y. Seol, J. Lehtinen, and T. Aila. "Modular Primitives for High-Performance Differentiable Rendering (Nvdiffrast)." *ACM Transactions on Graphics (SIGGRAPH Asia)*, 39(6):194:1–194:14, 2020. DOI: `10.1145/3414685.3417861`.
4. **[Andersson2020]** P. Andersson et al. "FLIP: A Difference Evaluator for Alternating Images." *Proc. ACM Comput. Graph. Interact. Tech. (HPG)*, 3(2):15:1–15:23, 2020. DOI: `10.1145/3406183`.
5. **[Ottosson2020]** B. Ottosson. "A Perceptual Color Space for Image Processing (Oklab)." Technical Note, 2020. URL: `https://bottosson.github.io/posts/oklab/`.
6. **[W3CWCAG22]** W3C Accessibility Guidelines Working Group. *Web Content Accessibility Guidelines (WCAG) 2.2*. W3C Recommendation, 2023. URL: `https://www.w3.org/TR/WCAG22/`.
7. **[SomersAPCA]** A. Somers. *Accessible Perceptual Contrast Algorithm (APCA / WCAG 3.0 Draft Research)*. URL: `https://github.com/Myndex/SAPC-APCA`.
8. **[MozillaWebRender]** Servo & Mozilla Graphics Team. *WebRender: GPU-Based 2D Renderer for the Web*. URL: `https://github.com/servo/webrender`.
9. **[SkiaGraphite]** The Skia Graphics Project. *Graphite: Modern GPU Backend Architecture for Skia*. URL: `https://skia.org/docs/dev/design/`.
