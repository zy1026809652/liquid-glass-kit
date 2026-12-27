# 受限固定管线合成器下的实时物理折射与色散界面表面重构技术报告

**Real-Time Physically-Based Refractive and Dispersive UI Surface Reconstruction under Constrained Filter-Graph Compositors (Technical Report, v7.1.0)**

> **文档定位声明（Academic Positioning Statement）**：本文是一份面向图形学与前端系统社区的**严谨工程技术白皮书与实验报告（Technical Report）**，而非声称达到 3–5 年计算机博士学位体量的毕业论文。凡涉及通用基础研究方向的长期博士课题规划，已独立拆分至 [docs/phd-research-proposal.md](./phd-research-proposal.md)。  
> **数据、真机与硬件诚实声明**：
> 1. 本文全部数值基准由本仓库开源脚本在单台桌面工作站（`12th Gen Intel Core i7-12800HX`，24 线程，Windows 11，无头 Microsoft Edge + Node.js v22）于 `v7.1.0` 代码基线上实测产出。
> 2. **不包含**物理 iPhone 屏幕原始帧缓冲采集（第 4.5 节使用的是公开官方 Apple Newsroom WWDC25 高清新闻截图作为视觉对照，而非对齐原始 framebuffer）、**不包含**实体 Mali/Adreno 手机 GPU 跑分、**不包含**实体 Intel HD 520（i5-6300U）笔记本实测，亦**不包含**人类受试者主观盲测。所有自建模型内部拟合、桌面无 VSync 实测与桌面代理配置档测试均在表格中显式标注真实测量范围。

---

## 摘要（Abstract）

在 Web 浏览器（Blink + Skia）及受限 2D 合成器中实现具备边缘折射、多波长色散与高可读性的物理半透明 UI 表面，通常受限于固定功能滤镜图的离散采样与高昂的多通道合成开销。本文以 `liquid-glass-kit`（**v7.1.0**）为实验平台，围绕**“受限最近邻置换滤镜下的亚像素连续光谱重构与频域加速”**这一具体图形系统问题，给出了一项具备严格数学界的有限模板色度张量构造（Proposition 1）、一项基于高斯散射低通特性的频域截断启发式方法，以及覆盖跨引擎一致性、离群消融、无 VSync 统计学运行时与官方 iOS 26 截图对照的完整实证分析：

1. **有限模板色度张量双线性重构（Proposition 1）**：通过像素微基准实证 Chromium Skia `SkDisplacementMapImageFilter` 对非整数位移执行 `SkFilterMode::kNearest` 整数舍入，而 `<feBlend mode="multiply">` 在 `color-interpolation-filters="sRGB"` 下保持 **0-LSB 逐通道独立精确乘法**；据此将 31 波长 Cauchy 色散（400–700 nm）解析投影至单张共享整数锚点图（$S \le 220 \implies S/510 \le 0.4314 < 0.50$）与 $T \in \{4, 9\}$ 张经真正最大余数法量化的单位字节划分（$\sum_{t=0}^{T-1}\widehat{W}_t^{(c)} \equiv 255$，单抽头误差严格 $< 1/255$）RGB 权重图中。在独立 WebGL2 GLSL ES 3.00 跨引擎验证中（修复初版 32 步奇异点采样偏差与边缘早期返回裁剪 bug 后），DOM Skia 与独立 WebGL2 片元着色器在无模糊 `S3` 凸透镜上达成 **11×11 高斯 SSIM `0.9989`、PSNR `43.44 dB`**（平芯 `40.76 dB`、倒角 `40.14 dB`、1px 边缘 `35.79 dB`）。
2. **基于散射低通衰减的频域截断启发式（Section 3.1）**：在光滑背景假设下，二维高斯散射传递函数对高频空间抖动（IGN）量化噪声具有显著低通衰减；据此设定工程启发式规则——当有效磨砂半径 $\text{effBlur} \ge 3.8\text{ px}$ 时，将 4/9 抽头张量重构切换为 1:1 分辨率单通道 IGN 抖动位移（关闭破坏低频倒角几何的 `mapBlur` 与非物理磨砂 TIR）。在**禁用 VSync**（`--disable-frame-rate-limit --disable-gpu-vsync`）、24 张带纹理与排版卡片的真实滚动 DOM 场景、每配置 5 轮随机顺序试验 × 60 帧（$N = 300$ 帧，重叠移动分块 Bootstrap 95% 置信区间）基准中，`v7-tensor-compact` 将桌面滚动帧时间中位数由 `v5-bilinear-exact` 的 `27.5 ms`（95% CI `[24.2, 30.0]`）与 `v6-tensor-bilinear` 的 `11.85 ms`（95% CI `[10.8, 12.9]`）降至 **`5.8 ms`（95% CI `[5.6, 6.2]`，均值 `6.17 ms`，P95 `9.20 ms`）**，相对 `v5` 提速 **4.74×**（中位数）/ **4.64×**（均值），相对 `v6` 提速 **2.04×**（中位数）；同时相对 5 场景 Windows 解析参考模型保持 `SSIM = 0.9957 / PSNR = 43.27 dB`（全 6 场景均值 `0.9952 / 42.61 dB`，`v6 → v7` 微差 `s2Ssim: 0.9970 → 0.9969`、`p95DeltaEOk: 0.0104 → 0.0108` 如实披露）。
3. **官方 Apple Newsroom WWDC25 iOS 26 实图视觉对照与工程组件**：下载并校验了 8 张官方 `2×` Apple Newsroom iOS 26 界面图（SHA-256 校验，仅本地复现不随 MIT 仓库分发），针对 Light Mode Phone 底部导航胶囊与 Clear Look 主屏 Dock 完成并排光学对照，揭示并定位了 Chromium 嵌套 `backdrop-filter` 隔离与亮色金属描边等真实差距；配套提供 $C^2$ 有理尾单调色调修正、精确解析闭式阻尼谐振弹簧（替代不稳定半隐式 Euler）、Inigo Quilez $C^2$ 液态融合与 WCAG 2.2 对比度守门器。

---

## 1. 问题泛化与研究边界

### 1.1 从特定 UI 风格到受限合成器的通用图形问题

以 Apple WWDC 2025 Liquid Glass [Apple2025] 为代表的现代界面材质体系，将半透明悬浮控件从传统的“高斯模糊 + 半透明底色”推进至“边缘 Snell 折射 + 光谱色散 + Fresnel 方向高光 [Schlick1994] + 多控件液态融合”。若仅将目标限定在复现某一厂商的特定版本外观，研究价值极易随 API 演进失效；本文因此将核心技术问题抽象为两项通用受限合成器子问题：

1. **受限最近邻滤镜图中的连续位移与光谱积分重构**：当底层 2D 合成器仅暴露整数最近邻坐标置换算子 $\mathcal{W}_{\text{nn}}$ 与 sRGB 通道可分离乘法 $\otimes$（典型如当前 Chromium Skia SVG Filter Graph [ChromiumSkia, W3CFilterEffects]）时，如何在零浏览器内核修改前提下以有界误差恢复双线性插值与多波长色散积分？
2. **动态散射半透明 UI 材质的采样预算分配**：无论底层图形后端是 Skia SVG、WebGL2、Android AGSL [AndroidAGSL] 还是 Flutter Impeller [FlutterImpeller]，折射层通常紧随高斯散射（磨砂模糊）。在何种散射半径下，高成本多抽头重构可由单通道空间抖动替代而几乎不引入可见退化？

### 1.2 诚实界定：本文证明什么、未证明什么

| 范畴 | 已在 `v7.1.0` 中实证的结论 | 尚未实证（需后续硬件/人因实验） |
| :--- | :--- | :--- |
| **图形学正确性** | Skia `kNearest` / `feBlend multiply` 实证行为；Proposition 1 整数命中与无截断精确界；DOM Skia vs 独立 WebGL2 着色器达成 `SSIM 0.9989 / PSNR 43.44 dB` | 未获取实体 iPhone 屏幕原始帧缓冲像素对齐真值 |
| **运行时性能** | 单台桌面宿主机无 VSync 实测 5 轮随机试验（`v7-tensor-compact` 中位数 `5.8 ms`，相对 `v5` 提速 `4.74×`） | 无实体 Mali/Adreno 手机 GPU 与 Intel i5-6300U / HD 520 笔记本实测功耗与瓦片带宽 |
| **视觉与可用性** | 官方 Apple Newsroom WWDC25 2× 截图并排视觉/亮度分布对照；WCAG 2.2 对比度守门与解析弹簧数值校验 | 无 2AFC 人类受试者主观盲测与动态滚动眼动阅读实验 |

---

## 2. 核心数学构造（Proposition 1）

为彻底杜绝“定理注水（Theorem Inflation）”，本文仅将具备严格充要边界的有限模板色度张量分解表述为**命题（Proposition 1）**；频域散射截断与其余工程算法均在第 3 节作为**启发式方法与工程设计**如实呈现。

### 2.1 实证前提：Chromium Skia 滤镜图算子探针

在 Windows 11 Microsoft Edge（Blink + Skia）中运行逐像素探针脚本验证得到两条精确系统前提 [ChromiumSkia]：
- **置换滤镜整数截断**：`SkDisplacementMapImageFilter`（`<feDisplacementMap>`）将 8-bit 通道值 $v \in \{0,\dots,255\}$ 线性解码为位移 $\hat{d} = S\cdot(v/255 - 0.5)$，随后以 `SkFilterMode::kNearest` 执行最近邻采样 $\operatorname{round}(\hat{d})$（实测 $d = +0.49\text{ px} \mapsto 0$，$d = +0.53\text{ px} \mapsto +1$）。
- **sRGB 通道独立精确乘法**：在 `color-interpolation-filters="sRGB"` 且两张输入不透明（$A \equiv 255$）时，`<feBlend mode="multiply">` 严格按 R、G、B 三通道独立执行逐像素乘法，实测同步三通道重构误差为 **0 LSB**（实测 `[40, 100, 160]` 精确匹配理论值 `[40, 100, 160]`）。

### 2.2 Proposition 1：最近邻置换与可分离乘法上的有限模板色度张量分解

**命题 1（精确整数锚点命中与有限模板色度支撑条件）**：

1. **精确整数命中充要条件**：欲使任意整数位移 $k \in \mathbb{Z}$（$|k| \le \lfloor S/2 \rfloor$）经 8-bit 编码 $v_k = \operatorname{round}(255(k/S + 0.5))$ 后在 Skia `kNearest` 下零误差还原为 $k$，编码半步长量化误差必须严格小于最近邻舍入阈值 $0.5\text{ px}$：
   $$\frac{S}{2 \times 255} < \frac{1}{2} \iff S < 255$$
   工程上取 $S = 2(\max|k| + 1) \le 220$，从而最大量化偏移 $\frac{S}{510} \le 0.4314 < 0.50$，保证所有整数锚点零偏差命中。
2. **共享锚点与 31 波长 Cauchy 色散张量折叠**：设像素 $\mathbf{p}$ 在基准波长处的连续位移为 $\mathbf{D}_0(\mathbf{p})$，Cauchy 31 波长（$\lambda_j = 400 + 10j\text{ nm}$，$j=0,\dots,30$）色散位移为 $\mathbf{D}(\mathbf{p}, \lambda_j) = \mathbf{D}_0(\mathbf{p})(1 - \gamma_{\text{disp}}\Delta_{\text{rel}}(\lambda_j))$ [Cauchy1836]。选取共享整数锚点 $\mathbf{k}(\mathbf{p})$ 及局部有限模板偏移集 $\mathcal{N}_T$：
   - **$3\times 3$ 中心模板**（$T=9, R=1$）：$\mathbf{k}(\mathbf{p}) = \operatorname{round}(\mathbf{D}_0(\mathbf{p}))$，$\mathcal{N}_9 = \{-1, 0, +1\}^2$；基准小数残差满足 $\|\mathbf{D}_0(\mathbf{p}) - \mathbf{k}(\mathbf{p})\|_\infty \le 0.5$。
   - **$2\times 2$ 紧凑模板**（$T=4$）：$\mathbf{k}(\mathbf{p}) = \lfloor \mathbf{D}_0(\mathbf{p}) \rfloor$，$\mathcal{N}_4 = \{0, +1\}^2$；基准小数残差在 $[0, 1)^2$ 内。

   记单边最大色散位移展宽为 $\delta_{\max}(\mathbf{p}) = \|\mathbf{D}_0(\mathbf{p})\|_\infty \cdot \gamma_{\text{disp}}\max_j |\Delta_{\text{rel}}(\lambda_j)|$。对于任意波长 $\lambda_j$，将其位移相对锚点的偏移 $\mathbf{u}_j(\mathbf{p}) = \mathbf{D}(\mathbf{p}, \lambda_j) - \mathbf{k}(\mathbf{p})$ 的双线性插值权重 $b_t(\mathbf{u}_j)$ 按归一化通道光谱灵敏度 $w^{(c)}(\lambda_j)$ 积分至模板权重张量：
   $$W_t^{(c)}(\mathbf{p}) = \sum_{j=0}^{30} w^{(c)}(\lambda_j)\, b_t(\mathbf{u}_j(\mathbf{p})), \qquad c \in \{R, G, B\},\ t \in \{0,\dots,T-1\}$$
   - **逐像素与一致最坏情况无截断界**：记单像素基准小数残差为 $\mathbf{r}_0(\mathbf{p}) = \mathbf{D}_0(\mathbf{p}) - \mathbf{k}(\mathbf{p})$。
     - 对 **$3\times 3$ 中心模板（$R=1$）**，因为 31 波长 Cauchy 色散在 550 nm 两侧并不对称（$\Delta_{\text{rel}}(400\text{ nm}) \approx +1.8035$ vs $\Delta_{\text{rel}}(700\text{ nm}) \approx -0.7749$），$\|\mathbf{r}_0(\mathbf{p})\|_\infty + \delta_{\max}(\mathbf{p}) \le R$ 构成全部波长双线性支撑盒完全落入 $\{-1,0,+1\}^2$ 的**逐像素充分条件**；而对所有可能的小数残差 $\mathbf{r}_0 \in [-0.5, 0.5]^2$ 取最坏情形（当 $r_{0,i} = \pm 0.5$ 与最大色散方向同向叠加时），得到**一致最坏情况充要界**：
       $$\delta_{\max}(\mathbf{p}) \le R - 0.5 = \mathbf{0.5\text{ px}}$$
     - 对 **$2\times 2$ 模板**，当基准小数残差任意逼近 $0$ 或 $1$ 时，一致最坏情况无截断余量为 **$0.0\text{ px}$**（即仅严格覆盖无色散 $\delta_{\max}=0$ 的纯双线性插值，有色散时自动在 $[0,1]^2$ 边界钳制）。
   - **能量守恒最大余数法字节量化（`quantizeLargestRemainder`）**：对每个像素及每个通道 $(R, G, B)$ 严格执行最大余数法（Hamilton / Hare-Niemeyer Apportionment）——先对所有抽头向下取整 $\lfloor 255 W_t^{(c)} \rfloor$，再将余量 $255 - \sum_t \lfloor 255 W_t^{(c)} \rfloor$ 按小数余数降序逐抽头加 $1$（$A \equiv 255$），严格保证 $\sum_{t=0}^{T-1} \widehat{W}_t^{(c)}(\mathbf{p}) \equiv 255$ 且每一抽头均满足 $|\widehat{W}_t^{(c)}/255 - W_t^{(c)}| < \frac{1}{255}$。$\blacksquare$

**边界钳制工作区（诚实披露）**：在强色散陡峭倒角外缘（如 `S3` 凸透镜最外圈 $\delta_{\max} \approx 2.04\text{ px}$，或 `prism` 预设 $\delta_{\max} > 3\text{ px}$），$\delta_{\max} > 0.5\text{ px}$，此时 $3\times 3$ 模板运行于**边界钳制（Boundary-Clamped）工作区**，超出 $[-1,+1]$ 范围的极端蓝/红光尾部被钳制在相邻整数抽头上，以维持 $T=9$（而非 $5\times 5$ 的 $T=25$）的实时显存带宽。第 4.2 节跨引擎实验实测表明，即便在该边界钳制工作区，`S3` 倒角区相对独立 WebGL2 着色器依然达到 **`40.14 dB`** PSNR。

---

## 3. 工程启发式与配套算法设计（Methods & Heuristics）

本节所有条目均为服务于完整 UI 引擎的工程启发式与成熟数值方法（均不冠以“定理”之名）：

### 3.1 频域散射截断启发式（Frequency-Domain Scattering Cutoff Heuristic）

折射步骤输出常紧接半径为 $\sigma = \frac{1}{2}\text{effBlur}$ 的高斯散射核 $G_\sigma$，其二维频率响应为 $H_\sigma(\boldsymbol{\omega}) = \exp(-\frac{1}{2}\sigma^2\|\boldsymbol{\omega}\|^2)$。当使用交错梯度噪声（IGN，Interleaved Gradient Noise [Jimenez2014]）作为**屏幕空间程序化抖动（Screen-Space Procedural Dithering，非误差扩散）**时，若背景图像 $I$ 局部光滑（$\nabla I$ 为低频），则单通道 `kNearest` 位移量化误差 $e(\mathbf{p}) \approx \nabla I(\mathbf{p}) \cdot \Delta\mathbf{D}(\mathbf{p})$ 的主要能量集中在高频带 $\|\boldsymbol{\omega}\| \ge \pi/2$；此时在 $\sigma = 1.9\text{ px}$（$\text{effBlur} = 3.8\text{ px}$）处，理想低通衰减因子 $|H_\sigma(\pi/2)|^2 = e^{-(1.9)^2(\pi/2)^2} \approx 1.35\times 10^{-4}$（$-38.7\text{ dB}$）。

**严格作用域约束**：上述衰减界仅在光滑背景一阶线性化下成立——若背景自身包含与 IGN 抖动同频的强高频纹理（如 1px 棋盘格），空间乘积 $\nabla I \cdot \Delta\mathbf{D}$ 会发生**混频（Heterodyning）**将部分高频抖动能量折返至低频。因此，我们将 `effBlur >= 3.8 px` 作为**受实证支持的工程启发式规则**而非无条件定理：当触发该阈值时，自动从 4/9 抽头张量重构切换为 1:1 分辨率单通道 IGN 抖动位移，并显式关闭会破坏低频倒角斜率的 `mapBlur` 及非物理磨砂 TIR，由第 4.3 节 6 场景消融实验实证其感知影响。

### 3.2 $C^2$ 有理尾单调色调修正（`evalMonotonicTone`）

针对暗色二次色调映射 $q(L) = \text{lift} + 0.68 L - 0.36 L^2$ 在 $L > 0.9444$ 处导数为负导致亮色高光反转的问题，借鉴单调分段插值约束 [Fritsch1980]，在 $L_0 = 0.85$ 处拼接分式线性尾 $h(u) = \frac{m_0 u}{1 + \kappa u}$（$u = L - L_0$，$m_0 = q'(L_0) = 0.068$，$\kappa = \frac{0.36}{m_0} \approx 5.2941$），在解析意义下满足 $C^0, C^1, C^2$ 精确连续、严格单调递增且具备闭式解析逆函数。

### 3.3 平面/球面法线解耦与 Quilez $C^2$ 三次液态融合

- **表面几何解耦**：采用苹果连续曲率超椭圆过渡（$s = 0.528665$）与 $\cos^6\theta$ Simpson 积分反走样双弧边缘，并修正早期版本将球面径向深度偏置误加于平面倒角胶囊的缺陷。
- **WebGL2 多胶囊液态融合（`dist/liquid-glass-gpu.mjs`）**：采用 Inigo Quilez 的紧支集三次平滑最小函数 $\operatorname{smin}_3(d_1, d_2; k)$ [Quilez2013]，其中 $h = \max(k - |d_1 - d_2|, 0) / k$。由链式法则给出双分支解析梯度并归一化为单位法线：
  $$\alpha = \begin{cases} \frac{1}{2}h^2, & d_1 < d_2 \\ 1 - \frac{1}{2}h^2, & d_1 \ge d_2 \end{cases}, \qquad \nabla d = (1 - \alpha)\nabla d_1 + \alpha\nabla d_2, \qquad \hat{\mathbf{n}} = \frac{\nabla d}{\|\nabla d\|_2}$$

### 3.4 WCAG 2.2 最小遮罩守门与静态莫奈色板

依据 W3C WCAG 2.2 相对亮度公式 [W3CWCAG22] 对背景与前景文本执行 18 步二分搜索，求解满足 $\text{CR} \ge 4.5:1$ 的最小保护遮罩不透明度（`ensureWCAGContrast`）。`MONET_PALETTES` 提供 6 套受 Material You 启发、但实现为轻量静态 sRGB 线性色偏（`rgb * 0.16 + 10`）的预设色板（**不包含**运行时 CAM16/HCT 色彩空间求解器）。

### 3.5 解析闭式阻尼谐振弹簧与 4 级硬件分档

- **无条件稳定解析弹簧（v7.1.0 修复）**：v7.0.0 原有的 4 子步半隐式 Euler 弹簧在极高刚度/过阻尼大步长（如 `dampingRatio = 2.0, response = 0.08, dt = 0.05`）下会数值发散。v7.1.0 将 `createSpring` 全面替换为遵循 WWDC18 `(dampingRatio, response)` 参数化 [Apple2018] 的**闭式解析阻尼谐振子解**（严格覆盖欠阻尼 $\zeta < 1$、临界阻尼 $\zeta = 1$ 与过阻尼 $\zeta > 1$ 三种情形），对任意有限 $\Delta t > 0$ 无条件稳定（默认 `maxDt = Infinity` 不做静默截断，`dt <= 0` 严格零步进无跳变，`Number.isFinite` 隔离 `NaN/null` 污染），且飞行打断严格保持位置与速度 $C^1$ 连续。
- **4 级硬件分档**：依据 UA、`hardwareConcurrency` 与 `UNMASKED_RENDERER_WEBGL` 启发式调度 `windows-ultra`、`windows-balanced`、`windows-low-power`、`android-tbdr`，并提供 Vanilla / React / Vue 3 / Svelte / Web Component / Tailwind / WebGL2 / Android AGSL [AndroidAGSL] / Flutter Impeller [FlutterImpeller] 复用封装。

---

## 4. 实证评估与严格归因分析

### 4.1 评估体系分层（拒绝循环论证）

| 验证层级 | 对比对象 | 指标体系 | 有效证明边界 |
| :--- | :--- | :--- | :--- |
| **Tier 1：跨引擎验证** | DOM Skia SVG (`tensor-bilinear`) vs **独立 WebGL2 GLSL ES 3.00** | 11×11 高斯 SSIM [Wang2004]、分区 PSNR | 证明受限 Skia 滤镜图与原生 GPU 浮点着色器高度一致 |
| **Tier 2：内部拟合与消融** | DOM Skia SVG vs 6 场景 Float64 解析参考模型 | SSIM、MS-SSIM [Wang2003]、Oklab $\Delta E_{\text{OK}}$ [Ottosson2020]、FLIP 梯度代理 [Andersson2020] | 衡量内部拟合自洽度与 Leave-One-Out 模块贡献（**非**苹果真机真值） |
| **Tier 3：无 VSync 统计基准** | 桌面无头 Edge（禁用 VSync，24 卡片纹理 DOM，5 轮随机顺序 × 60 帧） | 分块 Bootstrap 95% CI（`blockSize = 10`）、轮次均值/中位数 SD | 量化桌面宿主机真实无节流帧耗时；代理档标注为 Desktop Proxy Only |
| **Tier 4：官方 iOS 26 实图对照** | Apple Newsroom WWDC25 2× 官方新闻截图 vs Windows Edge 实时渲染 | 并排视觉检验与亮度/梯度分布统计 | 定性定位真实差距（嵌套隔离、亮色描边）；不声明无效像素 SSIM |

### 4.2 Tier 1：独立 WebGL2 跨引擎验证与初版 `18.78 dB / 19.41 dB` 落差归因

在早期版本中，DOM Skia 凸透镜与独立 WebGL2 着色器之间仅测得 `SSIM = 0.9576 / PSNR = 24.03 dB`（相对 `S3` 解析参考 `42.81 dB` 落差 `18.78 dB`，相对修正后的最终跨引擎结果 `43.44 dB` 落差 `19.41 dB`）。经分区 PSNR 诊断，我们定位并修复了三项测试基线与着色器对齐问题：
1. **球面奇异点步长失配**：$h(t) = \sqrt{2t - t^2}$ 在 $t \to 0^+$ 导数为 $1/\sqrt{2t}$；初版 GLSL 以 32 步采样峰值得到 `mx = 17.068`，而核心引擎以 256 步得到 `mx = 18.134`（偏差 `6.25%`，导致 1px 网格倒角区错位 `1.39 px`）。
2. **色调/饱和度管线对齐**：补齐 GLSL 中的 `evalMonotonicTone` 与清晰度耦合饱和度项。
3. **1px 圆角抗锯齿早期返回 bug**：初版 GLSL 中 `if (inside < 0.0) return bg;` 截断了圆角外半像素 MSAA 过渡带；改为 `if (inside < -0.8)` 后，边缘带 PSNR 再次跃升 `+7.17 dB`（`28.62 → 35.79 dB`）。

`v7.1.0` 重新运行 `npm run bench:crossval`（`bench-out/v6-crossval-and-invariants.json`，已移除所有硬编码常量自检，仅保留真实运行时校验）：

| `S3` 无模糊凸透镜对比区域 | 初版（32-step + 裁剪 bug） | 中期（256-step 对齐） | **`v7.1.0` 最终实测（+AA 修复）** | 剩余残差归因 |
| :--- | ---: | ---: | ---: | :--- |
| **全图 11×11 高斯 SSIM** | `0.9576` | `0.9985` | **`0.9989`** | 跨引擎近乎一致 |
| **全图 PSNR** | `24.03 dB` | `40.27 dB` | **`43.44 dB`** | 累计提升 **`+19.41 dB`** |
| 平芯区（`r < 46 px`） | `39.80 dB` | `40.74 dB` | **`40.76 dB`** | 8-bit 帧缓冲舍入底噪 |
| 折射倒角区（`46 ≤ r < 70 px`） | `18.26 dB` | `40.12 dB` | **`40.14 dB`** | 实证 Proposition 1 有效 |
| 1px 圆形外缘（`70 ≤ r ≤ 74 px`） | `17.27 dB` | `28.62 dB` | **`35.79 dB`** | Chromium `border-radius` MSAA vs GLSL `smoothstep` |
| 背景外部（`r > 74 px`） | `99.00 dB` | `99.00 dB` | **`99.00 dB`** | 0 LSB 误差 |

运行时不变式实测：`clarityToneMonotonicity` 覆盖 `1,408` 组输入 `0` 次反转（最小步进 `0.000275`）；`ios26ProfileBoundaryFade` 末端位移值与斜率均为 `0`。

### 4.3 Tier 2：6 场景解析参考拟合度与 Leave-One-Out 消融

实测来源：`node scripts/rsi-oracle-eval.cjs --suite v5 --round 10`（`bench-out/rsi-v5/round10-metrics.json`，`version: "7.1.0"`）与 `npm run bench:ablation`（`bench-out/phd-ablation-v7.json`）。**显式区分 5 个 Windows 场景均值与全部 6 场景均值（含 `S4`）**：

| 场景 ID / 聚合均值 | 平台配置档 | SSIM | MS-SSIM | PSNR (dB) | Mean $\Delta E_{\text{OK}}$ | P95 $\Delta E_{\text{OK}}$ | FLIP 边缘代理 | Seam Spike |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `S1 dark_vibrant_pill` | Windows | `0.9974` | `0.9982` | `42.67` | `0.0033` | `0.0075` | `0.0043` | `0.0034` |
| `S2 light_regular_card` | Windows | `0.9969` | `0.9977` | `45.67` | `0.0030` | `0.0057` | `0.0032` | `0.0101` |
| `S3 convex_lens_grid` | Windows | `0.9981` | `0.9989` | `42.81` | `0.0038` | `0.0081` | `0.0042` | `0.0056` |
| `S5 dark_typography_bar` | Windows | `0.9893` | `0.9927` | `37.48` | `0.0067` | `0.0271` | `0.0064` | `0.0179` |
| `S6 large_sheet_blur` | Windows | `0.9969` | `0.9979` | `47.70` | `0.0029` | `0.0056` | `0.0027` | `0.0073` |
| **5 场景 Windows 均值（`S1,S2,S3,S5,S6`）** | **Windows** | **`0.9957`** | **`0.9971`** | **`43.27`** | **`0.0039`** | **`0.0108`** | **`0.0042`** | **`0.0089`** |
| `S4 android_tbdr_pill` | Android 配置档（桌面仿真） | `0.9924` | `0.9949` | `39.34` | `0.0045` | `0.0191` | `0.0068` | `0.0017` |
| **全 6 场景均值（含 `S4`）** | **All 6 Scenes** | **`0.9952`** | **`0.9967`** | **`42.61`** | **`0.0040`** | **`0.0122`** | **`0.0046`** | **`0.0077`** |

**Leave-One-Out 消融对照（5 Windows 场景均值，来源 `bench-out/phd-ablation-v7.json`）**：

| 消融配置 | 5 场景 SSIM | MS-SSIM | PSNR (dB) | Mean / P95 $\Delta E_{\text{OK}}$ | `S3` SSIM / PSNR | 归因说明 |
| :--- | ---: | ---: | ---: | ---: | ---: | :--- |
| **`full_v7_1_compact`（完整）** | **`0.9957`** | **`0.9971`** | **`43.27`** | `0.0039 / 0.0108` | `0.9981 / 42.81` | 较 `v6`：`s2Ssim −0.0001`、`p95ΔE +0.0004`、`psnr +0.01 dB` |
| `v6_tensor_bilinear`（无频域截断） | `0.9957` | `0.9970` | `43.26` | `0.0038 / 0.0104` | `0.9981 / 42.81` | 多耗 `+39%` 原语、`+42%` 位移通道 |
| `wo_dispersion_monochrome`（关闭色散） | `0.9953` | `0.9968` | `39.28` | `0.0058 / 0.0249` | `0.9962 / 25.67` | `S3` PSNR 暴跌 **`−17.14 dB`** |
| `wo_specular_rim`（关闭边缘高光） | `0.9923` | `0.9938` | `41.52` | `0.0045 / 0.0136` | `0.9948 / 40.69` | 5 场景 SSIM 下降 `−0.0034` |
| `wo_tensor_cascade15`（`v4` 级联） | `0.9774` | `0.9853` | `37.66` | `0.0100 / 0.0514` | `0.9085 / 20.74` | 受 Skia `kNearest` 锯齿影响显著 |
| `wo_tensor_naive8`（朴素 8-bit） | `0.9751` | `0.9839` | `37.05` | `0.0103 / 0.0529` | `0.9009 / 20.57` | 基线 |
| `v7_low_power_igpu`（低配核显档） | `0.9709` | `0.9820` | `36.80` | `0.0108 / 0.0607` | `0.8804 / 19.29` | 以无模糊 `S3` 细线网格精度换取 3-disp 极低负载 |

> **残差定位**：`S5 dark_typography_bar` 为 6 场景最低（`0.9893 / 37.48 dB`），因 Chromium 静态 `.lgk-rim` 叠加层无法逐像素读取下方高亮白字亮度以调制边缘高光，造成单行边界约 `20 LSB` 亮度差。

### 4.4 Tier 3：禁用 VSync 无节流统计学运行时基准（$N = 300$ 帧）

针对早期基准受 165 Hz 显示器 VSync 步长（`6.06 ms`）量化、背景过于简单且未随机化顺序的问题，v7.1.0 重写了 `scripts/statistical-bench.cjs`：启动参数强制加入 **`--disable-frame-rate-limit --disable-gpu-vsync`** 以暴露真实无节流 GPU 合成耗时；背景替换为 **24 张含图像纹理、渐变与多级排版的真实滚动 DOM 信息流**（3 块固定悬浮液态玻璃）；每轮随机打乱 7 种配置测试顺序，含首次 Bake 预热与 **15 帧滚动预热**，采集 5 轮 × 60 帧 = **300 帧**，采用严格重叠步进（`step = 1`、每轮 51 块、共 255 重叠块）的**移动分块 Bootstrap（Moving-Block Bootstrap，1,000 次重采样）**与轮次级统计量（来源：`bench-out/statistical-runtime-v7.json`，`version: "7.1.0"`）：

| 管线配置 | 测量范围（诚实标注） | 原语 | Disp | `<feImage>` | Bake Mean ± SD (ms) | **轮次中位数 Avg ± SD (ms)** | **Pooled P50 [95% MBB CI]** | **Pooled Mean [95% MBB CI]** | P95 / P99 (ms) |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `css-blur-only` | Desktop Host | `0` | `0` | `0` | `0.00 ± 0.00` | `0.24 ± 0.05` | `0.2 [0.2, 0.3]` | `0.25 [0.23, 0.28]` | `0.4 / 0.5` |
| `v4-15bit-cascade` | Desktop Host | `89` | `30` | `7` | `40.32 ± 7.35` | `10.71 ± 0.40` | `10.7 [10.4, 10.9]` | `10.92 [10.56, 11.29]` | `14.31 / 16.21` |
| `v5-bilinear-exact` | Desktop Host | `294` | `60` | `75` | `127.30 ± 23.53` | `28.49 ± 7.18` | `27.5 [24.2, 30.0]` | `28.65 [26.30, 31.03]` | `43.18 / 49.21` |
| `v6-tensor-bilinear` | Desktop Host | `150` | `27` | `30` | `110.54 ± 47.60` | `12.17 ± 2.31` | `11.85 [10.8, 12.9]` | `12.21 [11.38, 13.08]` | `17.11 / 19.50` |
| **`v7-tensor-compact`** | **Desktop Host** | **`108`** | **`19`** | **`21`** | **`70.74 ± 24.45`** | **`6.04 ± 0.89`** | **`5.8 [5.6, 6.2]`** | **`6.17 [5.81, 6.56]`** | **`9.20 / 10.21`** |
| `low-power` 配置档 | **Desktop Proxy Only** | `27` | `3` | `3` | `35.62 ± 16.29` | `0.60 ± 0.29` | `0.7 [0.6, 0.8]` | `0.65 [0.57, 0.75]` | `1.2 / 1.4` |
| `android-tbdr` 配置档 | **Desktop Proxy Only** | `27` | `3` | `3` | `20.46 ± 8.17` | `0.22 ± 0.08` | `0.3 [0.2, 0.3]` | `0.26 [0.23, 0.29]` | `0.5 / 0.7` |

**无 VSync 统计学结论**：
- 解除 VSync 阶跃伪影后，滤镜原语规模与帧耗时呈现清晰的单调缩放关系：`v5-bilinear-exact`（`294` 原语 / `27.5 ms`）→ `v6-tensor-bilinear`（`150` 原语 / `11.85 ms`，**2.32×** 提速）→ `v7-tensor-compact`（`108` 原语 / **`5.8 ms`**，相对 `v5` 中位数提速 **4.74×**、均值提速 **4.64×**，相对 `v6` 中位数提速 **2.04×**、均值提速 **1.98×**，且所有 95% 移动分块置信区间完全不重叠）。
- `v7-tensor-compact` 的 `P95 = 9.20 ms`、`P99 = 10.21 ms` 在桌面宿主机上远低于 `16.67 ms`（60 FPS）预算。
- **诚实边界**：`low-power` 与 `android-tbdr` 在本表的 `0.3–0.7 ms` 仅为精简 3-disp 滤镜图在桌面 i7-12800HX 宿主机上的代理耗时（**Desktop Proxy Only**），不能推演为实体 Intel HD 520 或 Mali/Adreno 手机 GPU 的真实毫秒数。

### 4.5 Tier 4：官方 Apple Newsroom WWDC25 iOS 26 实图视觉与光学对照

为避免完全脱离真实苹果 iOS 26 外观的闭门自洽，我们通过开源复现脚本 `scripts/fetch-ios26-refs.mjs` 直接从 Apple Newsroom 官方页面获取了 8 张 `2×` WWDC25 iOS 26 新闻截图至本地 `.gitignore` 目录 `bench-out/ios26-real/`（不随 MIT 仓库分发，以尊重 Apple 编辑图片版权），重点选取两张代表性界面通过 `npm run bench:ios26` 与 Windows Edge 下的 `liquid-glass-kit v7.1.0` 生成并排对照图（`bench-out/ios26-real/apple-ios26-vs-lgk-side-by-side.png`）：

- **参考图 A（Light Mode Phone 底部导航与圆形搜索钮）**：`Apple-WWDC25-iOS-26-Apple-Intelligence-Phone-unified-layout-250609_inline.jpg.large_2x.jpg`（`1306×1828`，SHA-256 `e501794baeaa4c532430178ab2d2fe01ea6b7cae00742c18d84f38afb69fb182`）
- **参考图 B（Clear Look 主屏搜索胶囊与底部 Dock）**：`Apple-WWDC25-iOS-26-Home-Screen-customization-250609_big.jpg.large_2x.jpg`（`1960×1102`，SHA-256 `68e12eceb1e81bc26f6d90dc652d863e85892347001d3ff83a76522728c6dc69`）

| 对照场景（方法学注：不同壁纸/字体 + JPEG 4:2:0，仅报告分布统计，不宣称像素 SSIM） | 图像来源 | Mean Luma | P98 Luma | Peak Luma | Mean Horizontal Grad |
| :--- | :--- | ---: | ---: | ---: | ---: |
| **Phone Light Mode Tab Bar + Search Pill** | Apple Newsroom 2× Crop | `0.7957` | `0.9765` | `0.9966` | `0.0082` |
| **Phone Light Mode Tab Bar + Search Pill** | `liquid-glass-kit v7.1.0` (Edge) | `0.9146` | `1.0000` | `1.0000` | `0.0105` |
| **Home Screen Clear Look Search + Dock** | Apple Newsroom 2× Crop | `0.4154` | `0.8672` | `1.0000` | `0.0048` |
| **Home Screen Clear Look Search + Dock** | `liquid-glass-kit v7.1.0` (Edge) | `0.5782` | `0.8557` | `1.0000` | `0.0045` |

**通过真实官方 iOS 26 对比发现的三项关键工程洞察**：
1. **Chromium 嵌套 `backdrop-filter` 隔离缺陷（已定位并给出规范）**：在 Apple iOS 26 Clear 主屏中，底部 Dock 与其内部的每个透明 App 图标均能透过原生 CoreAnimation `CABackdropLayer` 连续折射底层壁纸；但在 Chromium 中，于玻璃容器内部再嵌套第二个 SVG `backdrop-filter` 会受 Backdrop Root 规范隔离而渲染成浑浊灰块。v7.1.0 通过外层单一折射 Dock 搭配内层非嵌套通透镜面高光图标显著修复了清透感（`p98Luma 0.8557` vs Apple `0.8672`，`meanHorizontalGrad 0.0045` vs Apple `0.0048`）。
2. **Clear Look 亮暗模式选择**：对比 Apple 官方青蓝壁纸 Clear Dock 发现，即使在中等深色壁纸上，iOS 26 Clear 玻璃仍保持高明度通透高光边，若套用暗色色调压暗（`gain = 0.68`）会导致观感发闷发黑。
3. **剩余真实视觉差距**：Apple 亮色 Phone Tab Bar 外缘拥有更锐利的 1px 冷银色双层金属描边，且对下方滚动文本呈现略偏中性的冷灰衰减；完全消除该差距需要原位读取真机像素级背景亮度的着色器管线（见 [docs/phd-research-proposal.md](./phd-research-proposal.md)）。

### 4.6 配套数值方法校验（`npm run bench:theorems`，`version: "7.1.0"`）

- **最大余数法单位字节量化（`quantizeLargestRemainder`）**：`10,004` 组随机与对抗 4/9 抽头分布 `0` 次总和违例、`0` 次上界违例，单抽头最大误差 **`0.0030334`** 严格小于 $1/255 \approx 0.0039216$。
- **$C^2$ 单调色调修正**：`40,008` 采样点 `0` 次反转（最小步进 `3.3817e-6`），$L_0 = 0.85$ 处解析 $C^1$ 与 $C^2$ 跳变均为严格 **`0`**，解析逆往返最大误差 **`4.663e-15`**。
- **Quilez 三次 `smin` 解析单位法线**：`632` 个空间格点相对中心有限差分最大误差 **`7.15e-11`**。
- **WCAG 2.2 对比度守门**：`1,010` 组背景色 `0` 失败，最低保证对比度 **`4.50:1`**，最大所需遮罩 $\alpha = 0.113$。
- **精确解析弹簧（`createSpring`）**：欠阻尼/临界阻尼/过阻尼三态步长不变性最大误差 **`2.842e-14`**（单步 `0.6 s` vs 60 步 `0.01 s`），`dt = 0` 严格无跳变（`dtZeroNoOp = true`），大步长 `10 s` 精确收敛（`largeDtExact = true`），`NaN/null` 与 `response = 0` 安全隔离（`nanAndResponseZeroSafe = true`），临界阻尼过冲 **`0%`**，飞行打断 $100\ \mu\text{s}$ 步进偏差 `1.879e-4`，极端刚度（`dampingRatio = 2.0, response = 0.08, dt = 0.05`）无条件稳定。

---

## 5. 局限性、外部真机验证工具与生命周期评估

1. **外部真机对比工具（`npm run bench:external`）**：`scripts/external-ground-truth-eval.cjs` 接收任意对齐后的真实设备截图 `ref.png` 与 `cand.png`，执行严格 PNG 头校验、Display P3 `iCCP`/`cICP` 色彩空间告警、11×11 高斯 SSIM、PSNR、Oklab $\Delta E_{\text{OK}}$ 统计并输出 5× 放大残差热力图（缺参退出码 `1`，不含未实现功能宣传）。
2. **缺失的实体硬件与人因数据**：实体 iPhone framebuffer 采集、物理 Mali/Adreno 与 Intel HD 520 硬件计数器（Perfetto / Intel GPA）测试以及 $N \ge 36$ 人（每人 $\ge 60$ 次 2AFC 试次）的 IRB 2AFC 主观实验属于长期系统研究范畴，已在 [docs/phd-research-proposal.md](./phd-research-proposal.md) 中给出完整实验设计与可证伪退出标准。
3. **浏览器演进生命周期**：若未来 Chromium Skia 将 `<feDisplacementMap>` 默认切换为双线性采样，Proposition 1 的 `2×2` 双线性部分将被原生管线吸收，但**单锚点 31 波长 Cauchy 张量色散折叠**与 **Section 3.1 散射频域截断启发式**在多通道色散与跨平台 GPU 采样优化上仍具有独立复用价值。

---

## 参考文献（References）

### 同行评审学术论文与正式国际标准（Peer-Reviewed Literature & Standards）

1. **[Wang2004]** Z. Wang, A. C. Bovik, H. R. Sheikh, and E. P. Simoncelli. "Image Quality Assessment: From Error Visibility to Structural Similarity." *IEEE Transactions on Image Processing*, 13(4):600–612, 2004. DOI: `10.1109/TIP.2003.819861`.
2. **[Wang2003]** Z. Wang, E. P. Simoncelli, and A. C. Bovik. "Multiscale Structural Similarity for Image Quality Assessment." *Proc. 37th IEEE Asilomar Conference on Signals, Systems & Computers*, pp. 1398–1402, 2003. DOI: `10.1109/ACSSC.2003.1292216`.
3. **[Andersson2020]** P. Andersson, J. Nilsson, T. Akenine-Möller, M. Oskarsson, K. Åström, and M. D. Fairchild. "FLIP: A Difference Evaluator for Alternating Images." *Proc. ACM Comput. Graph. Interact. Tech. (HPG)*, 3(2):15:1–15:23, 2020. DOI: `10.1145/3406183`.
4. **[Fritsch1980]** F. N. Fritsch and R. E. Carlson. "Monotone Piecewise Cubic Interpolation." *SIAM Journal on Numerical Analysis*, 17(2):238–246, 1980. DOI: `10.1137/0717021`.
5. **[Schlick1994]** C. Schlick. "An Inexpensive BRDF Model for Physically-Based Rendering." *Computer Graphics Forum*, 13(3):233–246, 1994. DOI: `10.1111/1467-8659.1330233`.
6. **[Cauchy1836]** A. L. Cauchy. *Mémoire sur la dispersion de la lumière*. J. G. Calve, Prague, 1836.
7. **[W3CWCAG22]** W3C Accessibility Guidelines Working Group. *Web Content Accessibility Guidelines (WCAG) 2.2*. W3C Recommendation, October 2023. URL: `https://www.w3.org/TR/WCAG22/`.

### 课程讲义、标准草案与一手系统技术资料（Course Notes, Drafts & System Specifications）

8. **[Jimenez2014]** J. Jimenez. "Next Generation Post Processing in Call of Duty: Advanced Warfare." *ACM SIGGRAPH Course: Advances in Real-Time Rendering in Games*, 2014. URL: `https://www.iryoku.com/next-generation-post-processing-in-call-of-duty-advanced-warfare/`.
9. **[W3CFilterEffects]** W3C CSS Working Group. *Filter Effects Module Level 1*. W3C Working Draft. URL: `https://drafts.fxtf.org/filter-effects/`.
10. **[Apple2025]** Apple Inc. *Apple introduces a delightful and elegant new software design (Liquid Glass) & iOS 26 Newsroom Press Kit*. WWDC 2025, June 2025. URL: `https://www.apple.com/newsroom/2025/06/apple-introduces-a-delightful-and-elegant-new-software-design/`.
11. **[Apple2018]** Apple Inc. *Designing Fluid Interfaces*. WWDC 2018 Session 803. URL: `https://developer.apple.com/videos/play/wwdc2018/803/`.
12. **[Ottosson2020]** B. Ottosson. "A Perceptual Color Space for Image Processing (Oklab)." Technical Note, December 2020. URL: `https://bottosson.github.io/posts/oklab/`.
13. **[Quilez2013]** I. Quilez. "Smooth Minimum Functions for Signed Distance Fields ($C^2$ Cubic Polynomial smin)." Technical Note, 2013. URL: `https://iquilezles.org/articles/smin/`.
14. **[ChromiumSkia]** The Chromium & Skia Projects. *Viz Display Compositor & `SkDisplacementMapImageFilter` Source Documentation*. URL: `https://skia.org/docs/`.
15. **[AndroidAGSL]** Android Open Source Project. *Android Graphics Shading Language (AGSL) & `RenderEffect.createRuntimeShaderEffect` (API 33+)*. URL: `https://developer.android.com/develop/ui/views/graphics/agsl`.
16. **[FlutterImpeller]** Flutter Engineering Team. *Impeller Rendering Engine & Fragment Shaders*. URL: `https://docs.flutter.dev/perf/impeller`.
