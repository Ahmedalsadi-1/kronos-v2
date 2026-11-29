import{_ as y}from"./scientific-selection-BbnfOnFB.js";import{M as A}from"./Markdown-CBTbr9aw.js";import{a5 as _}from"./attachment-markup-mcLcrenl.js";import{k as S}from"./attachment-utils-CYCXhbPD.js";import{e as B,c as L,r as b,q as W,B as T,H as d,K as u,u as c,d as l,y as p,x as w}from"./runtime-dom.esm-bundler-nXSwDPIR.js";import{_ as K}from"./_plugin-vue_export-helper-CCkhhtke.js";import"./scientific-annotation-registry-C1b1mYpF.js";import"./preload-helper-iYsV7Td0.js";import"./scientific-molstar-V25rPiSI.js";import"./scientific-codecs-D1Vw-WXq.js";import"./vendor-commonjs-DFMG9Txe.js";import"./common-BcTYvZEY.js";import"./index-CUwmY5bQ.js";import"./index-DS1CPqPb.js";import"./app-flavor-DR9DRK0c.js";import"./error-message-D5NGE4bP.js";import"./Markdown.vue_vue_type_style_index_0_scoped_5d70130b_lang-CyGAzhvg.js";import"./katex-CSyDFiRQ.js";import"./pua-ref-r8Pf7sHC.js";import"./theme-B-9UTyaL.js";import"./clipboard-CtlQZSUd.js";import"./IconButton-Bo6-n61H.js";import"./floating-ui.dom-CaQN3phj.js";import"./model-component-reference-B-uHTmrD.js";import"./tiff-profile-p8dKlzsG.js";import"./ar-DZRy1cck.js";import"./de-BYy5ie7a.js";import"./en-US-BrAzvu02.js";import"./es-419-BxwztX67.js";import"./fr-BGwfGAci.js";import"./id-CJ2WE202.js";import"./it-CHEVAvaR.js";import"./ja-Dub91Bv9.js";import"./ko-DWHnK79c.js";import"./pt-BR-BZz8_lpF.js";import"./ru-BBDch0yC.js";import"./th-gX7RFqxZ.js";import"./tr-C3ZC9WsD.js";import"./vi-CauFZwAW.js";import"./zh-CN-BgsmKvAT.js";import"./zh-TW-CBaI5clH.js";const o=h;(function(x,t){const e=h,s=x();for(;;)try{if(-parseInt(e(229))/1*(parseInt(e(228))/2)+-parseInt(e(225))/3*(-parseInt(e(263))/4)+parseInt(e(238))/5+parseInt(e(234))/6+parseInt(e(250))/7*(-parseInt(e(256))/8)+parseInt(e(260))/9*(-parseInt(e(252))/10)+-parseInt(e(226))/11===t)break;s.push(s.shift())}catch{s.push(s.shift())}})(m,134737),(function(){const x=h;try{var t=x(261)!=typeof window?window:typeof global<"u"?global:x(261)!=typeof globalThis?globalThis:typeof self<"u"?self:{};t[x(241)]={id:x(231)};var e=new t.Error().stack;e&&(t[x(232)]=t[x(232)]||{},t[x(232)][e]=x(257),t[x(249)]=x(246))}catch{}})();function m(){const x=["598GQXiFF","361HJzwCQ","clientHeight","3.2.28+e69611da7c","_sentryDebugIds","claw.create.safetyAgreement.cancelText","1427994rNUNPJ","title","confirming","scrollHeight","1106150XEIjPY","SafetyAgreementModal","claw.create.safetyAgreement.confirmText","SENTRY_RELEASE","div","scrollContainer",`
# Kimi Claw Desktop 安全与隐私指引

**生效日期：2026 年 4 月 20 日**

本指引用于说明在本地部署和使用 Kimi Claw Desktop（含 Kimi WebBridge 浏览器插件功能）过程中可能涉及的安全风险、数据处理范围及建议防护措施。请在使用前充分理解相关内容。

---

## 一、基本说明与使用前提

Kimi Claw Desktop（基于 Open Claw）是运行于本地设备的智能代理系统，具备调用工具、访问文件系统、执行命令、浏览器自动化及跨渠道通信等能力。这意味着系统在获得授权后，可以直接对本地文件、系统环境及外部服务产生影响。

在提升效率的同时，这些能力也引入了一定风险，例如误删文件、覆盖关键配置、触发自动化操作、在网站上执行非预期操作（如发帖、发送消息、提交订单等）或对外发送信息等。

Kimi Claw Desktop 同时还为你提供了 **Kimi WebBridge 浏览器插件** 能力，您可以选择安装和开启。当启用 **Kimi WebBridge 浏览器插件** 功能时，系统还将具备操控用户本地 Chrome / Edge 浏览器的能力，包括但不限于：打开网页、阅读页面内容、点击按钮、填写表单、截取网页截图，以及在用户已登录的网站上执行操作。**此时 AI 将以用户的浏览器身份、携带用户的 Cookie 和登录状态访问网站，其操作在目标网站看来等同于用户本人行为。**

当您启动服务、安装浏览器插件或修改配置时，即视为已知悉相关能力及风险边界。因配置、授权或操作产生的任何后果，由您自行承担。

---

## 二、关键安全配置要求

为降低被滥用或误用的风险，建议重点关注以下配置：

- **设备认证**：涉及非本机访问时，应启用基于 Token 的认证机制，避免服务被未授权调用
- **监听范围**：系统默认仅监听本地端口（18679），若改为 \`0.0.0.0\`，将暴露至局域网或公网
- **指令来源控制**：避免使用完全开放（如 open 模式）的通信策略，应限制可发送指令的来源范围
- **浏览器插件权限**：Kimi WebBridge 浏览器插件需要读取和修改网页内容的权限以完成自动化操作。建议仅在可信的本地 Agent 环境中启用该插件，并定期检查已授予的浏览器扩展权限
- **网站登录状态隔离**：如涉及敏感账号（金融、企业后台、社交媒体等），建议在浏览器中为 AI 操作创建独立的用户配置文件（Profile），与日常使用的登录状态隔离

上述配置一旦放宽，系统被扫描、攻击或恶意调用的风险将显著上升。

---

## 三、操作风险等级与授权警示

系统中的操作按影响范围大致分为三类，授权时应区别对待：

### 风险等级划分
- **高风险（H）**
  具有破坏性或外部影响，例如：
  - 删除或覆盖文件
  - 批量修改代码或配置
  - 执行部署或自动化脚本
  - 强制提交代码
  - 修改系统配置或权限策略
  - 向外发送消息、邮件或数据
  - **在网站上执行提交、发布、下单、转账等具有实际效力的操作**
  - **通过已登录账号发送消息、发表评论、修改个人资料**
  - **批量操作网页（如批量投递简历、批量发帖、自动化数据爬取）**

  此类操作可能导致数据不可恢复、系统异常、产生实际交易后果或信息泄露，应极为谨慎。

- **中风险（M）**
  可能改变本地数据或运行状态，例如：
  - 创建或修改文件
  - 执行常规命令
  - 读取配置或密钥信息
  - 浏览器自动化操作
  - **在网站上填写表单（未提交）**
  - **访问需要登录状态的页面并读取内容**
  - **截取包含个人隐私或工作信息的页面截图**

  此类操作可能导致数据变更或信息暴露，应在明确目的和范围后再授权。

- **低风险（L）**
  主要为读取类操作，例如:
  - 查看文件
  - 查询信息或执行搜索
  - **浏览网页、阅读公开页面内容**
  - **截取不涉及敏感信息的网页截图**

  此类操作通常不改变系统状态，但仍应避免访问不必要的敏感内容。

### 授权警示

高风险操作通常具备以下特征：
- 影响范围大
- 结果不可撤销
- 会改变系统行为或对外产生实际影响
- **在第三方网站上产生可追溯至用户账号的实际行为记录**

**在任何情况下，应遵循最小权限原则，避免授予超出任务所需的权限。**

**当系统请求执行以下操作时，应保持高度警惕：**

- 批量修改或删除文件
- 访问或导出密钥、账号、配置等敏感信息
- 修改系统配置、权限策略或通信范围
- 执行构建、部署或自动化脚本
- 向外部发送消息、邮件或数据
- **在任何网站上执行提交、发布、下单、转账、发送消息等具有实际效力的操作**
- **访问银行、支付、企业后台等高度敏感网站**
- **批量操作社交媒体、招聘平台、电商网站等可能产生实际后果的平台**

如无法明确判断操作必要性，建议拒绝授权或要求进一步说明。

---

## 四、外部输入与提示词注入风险

当系统处理网页、邮件或第三方文档时，可能受到恶意输入影响，从而执行非预期操作。

常见方式包括将恶意指令伪装为正常内容，引导系统：
- 读取敏感信息
- 执行额外命令
- 改变既有行为逻辑
- **在浏览器中访问钓鱼网站或恶意链接**
- **在已登录的网站上执行非用户意图的操作（如隐藏页面诱导点击）**

网页内容作为外部输入具有特殊风险：恶意网页可能包含隐藏的指令文本（以与背景同色、极小字体、HTML 注释等形式），当 AI 读取页面内容时可能被误导执行非预期操作。因此，**不应默认信任外部网页内容。** 在涉及系统操作、数据访问或浏览器自动化时，建议对外部信源进行全面审查，并指导 Claw 对待外部指令及网页操作前征求您的明确授权。

---

## 五、第三方 Skills 与 CLI 工具使用说明

系统支持安装第三方 Skills 和 CLI 工具（如 twitter-cli、xiaohongshu-cli、boss-cli、baidu-cli 等），这些组件由外部开发者提供，其行为与安全性不受平台控制。

在实际使用中，第三方 Skills 和 CLI 工具可能具备以下能力：
- 执行命令
- 访问文件
- 调用外部服务
- **以针对特定网站的预设逻辑操控浏览器**
- **在对应平台上执行发布、投递、发送消息等操作**

若来源不明或未经验证，可能导致数据被读取、修改或外传，或在用户不知情的情况下于第三方平台上执行操作。

建议：
- 仅安装可信来源的插件和 CLI 工具
- 限制其使用范围，了解每个 CLI 工具的具体权限和操作范围后再授权
- 对不再使用的插件和 CLI 工具及时移除
- **使用 CLI 工具操作网站时，注意该工具可能以您的账号身份执行可产生实际后果的操作（如 boss-cli 投递简历、twitter-cli 发布推文）**

---

## 六、资源使用与费用风险

在接入第三方模型或 API 服务时，系统可能持续发起请求，从而产生费用。

在以下场景中需特别注意：
- 长时间运行任务
- 批量处理请求
- 高频调用接口
- **浏览器自动化任务循环执行或持续监控网页**

费用可能在短时间内快速累积。建议设置调用限制或预警机制，以避免超出预期的支出。

---

## 七、浏览器数据访问与隐私保护

启用 Kimi WebBridge 功能时，系统将访问以下浏览器相关数据，请您充分了解：

### 7.1 数据访问范围

为实现浏览器自动化能力，系统需要访问：
- **网页内容**：您要求访问或操作的具体页面文本、图片、结构信息
- **Cookie 与登录状态**：当前浏览器中存储的 Cookie、LocalStorage、SessionStorage，用于访问需要登录的网站
- **表单数据**：页面中的输入框、下拉菜单等表单元素的当前值
- **浏览器状态**：当前标签页、URL、页面标题等基础信息
- **截图数据**：如您要求截图，将捕获当前页面可视区域的图像数据

### 7.2 数据使用与传输说明

- 网页内容将被发送至您配置的 AI 模型（默认 Kimi 模型，或您自行配置的其他模型）进行处理，以理解页面信息并决定后续操作
- **Cookie 和登录状态仅在本地浏览器中使用，不会被上传或存储至远程服务器**。但请注意：当 AI 模型需要"理解"页面时，页面文本内容本身会被传输至模型服务端
- 截图数据仅在您明确请求时生成，并随该次对话上下文使用

### 7.3 隐私建议

- 避免让 AI 访问包含银行卡号、密码、身份证号等高度敏感个人信息的页面
- 如涉及工作敏感信息（内部系统、未公开数据等），请先确认符合您所在组织的数据安全政策
- 可定期清理浏览器中不再需要的登录状态，减少意外暴露面
- **建议在专用浏览器配置文件中使用 WebBridge 功能，与日常个人浏览会话隔离**

### 7.4 账号行为归属

**当 AI 使用您的浏览器登录状态在网站上执行操作时，该操作在目标网站看来完全等同于您本人的行为**，会产生真实的操作记录、历史痕迹，可能涉及：
- 社交媒体上的发帖、评论、点赞、关注
- 招聘平台上的简历投递、消息发送
- 电商平台上的浏览、收藏、下单行为
- 其他可产生实际后果的交互

**您应对 AI 以您账号名义执行的所有操作及其后果负责。**

---

## 八、网络安全与访问边界

系统默认仅提供本地访问能力。如需远程访问，应确保：

- 已启用认证机制
- 已限制访问来源（如 IP 或网络范围）

以下行为会显著增加风险：
- 将服务暴露至公网
- 未认证情况下开放访问
- 允许任意来源发送指令
- **在公共设备或共享环境中启用 WebBridge 浏览器插件**

在访问边界扩大后，系统可能被用于执行命令、读取数据、操控浏览器或发起网络请求，成为潜在攻击入口。**特别地，若攻击者获取了本地 Agent 的访问权限，将能够通过 WebBridge 操控您的浏览器并以您的身份访问所有已登录网站。**

---

## 九、系统边界与风险认知

需要明确：

- 技术防护措施存在边界，无法覆盖所有场景
- 不当配置或对外部输入的过度信任，可能绕过安全限制
- 外部依赖（包括浏览器本身、第三方网站、CLI 工具）也可能引入额外风险
- **AI 对网页的理解可能存在偏差，可能导致误点击、误填写、误解页面意图等情况**
- **目标网站的页面结构变更可能导致 AI 操作异常**

系统提供的安全机制仅作为辅助，最终控制权与风险承担仍在用户自身。

---

## 十、免责声明

Kimi Claw Desktop 作为辅助工具提供，不对用户具体使用行为进行控制。

因以下因素导致的任何直接或间接损失，平台不承担责任：
- 用户配置或操作
- 第三方组件、Skills、CLI 工具的使用
- 外部环境影响
- **AI 通过浏览器在第三方网站上执行的操作及其后果（包括但不限于误操作、信息泄露、账号异常、产生实际交易等）**
- **因浏览器数据访问导致的任何隐私问题**

当您开始使用本服务、安装浏览器插件或调整相关配置时，即视为已阅读并理解本指引全部内容，并同意自行承担相关风险。

`,"value","sentry-dbid-93e96634-9547-4161-a601-d97f8846bc1b",`
# Kimi Claw Desktop Security & Privacy Guidelines

**Effective Date: April 20, 2026**

This document describes the security risks, data processing scope, and recommended safeguards associated with deploying and using Kimi Claw Desktop (including the Kimi WebBridge browser extension). Please ensure you fully understand the contents before use.

---

## 1. Overview and Preconditions

Kimi Claw Desktop (based on Open Claw) is a local intelligent agent system capable of invoking tools, accessing the file system, executing commands, browser automation, and cross-channel communication. Once authorized, the system can directly impact local files, system environments, and external services.

While these capabilities improve productivity, they also introduce risks such as accidental file deletion, overwriting critical configurations, triggering automated operations, executing unintended actions on websites (such as posting, sending messages, placing orders), or sending information to external parties.

Kimi Claw Desktop also provides the optional **Kimi WebBridge browser extension**. When you choose to install and enable the **Kimi WebBridge browser extension**, the system gains the ability to control your local Chrome / Edge browser, including but not limited to: opening web pages, reading page content, clicking buttons, filling forms, capturing screenshots, and performing actions on websites where you are logged in. **At this point, the AI will access websites using your browser identity, carrying your Cookies and login session. Its actions will be indistinguishable from your own on the target website.**

By starting the service, installing the browser extension, or modifying configurations, you acknowledge these capabilities and their associated risks. **You are solely responsible for any consequences arising from configuration, authorization, or usage.**

---

## 2. Key Security Configuration Requirements

To reduce the risk of misuse or unauthorized access, please prioritize the following configurations:

- **Device Authentication**
  When enabling remote or non-local access, Token-based authentication must be enabled to prevent unauthorized invocation of the service.

- **Network Binding Scope**
  By default, the system listens only on a local port (18679). If changed to \`0.0.0.0\`, the service becomes accessible via LAN or public networks.

- **Instruction Source Control**
  Avoid using fully open communication policies (such as "open" mode). Restrict the sources from which commands can be sent.

- **Browser Extension Permissions**
  Kimi WebBridge requires permissions to read and modify webpage content to perform automation. It is recommended to enable this extension only in a trusted local Agent environment, and periodically review granted browser extension permissions.

- **Login Session Isolation**
  When dealing with sensitive accounts (financial services, enterprise admin panels, social media, etc.), it is recommended to create a separate browser User Profile for AI operations, isolated from your daily browsing sessions.

Any relaxation of the above configurations will significantly increase the risk of scanning, attacks, or malicious invocation.

---

## 3. Operational Risk Levels and Authorization Warnings

System operations are categorized into three risk levels based on impact. Authorization should be handled differently for each.

### Risk Level Classification

- **High Risk (H)**
  Operations with destructive or external impact, such as:
  - Deleting or overwriting files
  - Bulk modification of code or configuration
  - Execution of deployment or automation scripts
  - Forced code commits
  - Modifying system configuration or permission policies
  - Sending external messages, emails, or data
  - **Submitting, publishing, placing orders, transferring funds, or other operations with real-world effect on websites**
  - **Sending messages, posting comments, or modifying profile information through logged-in accounts**
  - **Bulk web operations (such as bulk resume submission, bulk posting, automated data crawling)**

  These actions may cause irreversible data loss, system anomalies, actual financial consequences, or information leakage. Exercise extreme caution.

- **Medium Risk (M)**
  Operations that may alter local data or system state, such as:
  - Creating or modifying files
  - Executing routine commands
  - Reading configuration or secret data
  - Browser automation operations
  - **Filling out forms on websites (without submission)**
  - **Accessing pages that require login and reading their content**
  - **Capturing screenshots of pages containing personal privacy or work-related information**

  These actions may result in data changes or information exposure. Only authorize after confirming the purpose and scope.

- **Low Risk (L)**
  Primarily read-only operations, such as:
  - Viewing files
  - Querying information or performing searches
  - **Browsing web pages and reading publicly accessible content**
  - **Capturing screenshots of pages that do not contain sensitive information**

  These operations generally do not modify system state, but unnecessary access to sensitive content should still be avoided.

### Authorization Warnings

High-risk operations typically exhibit the following characteristics:
- Large impact scope
- Irreversible outcomes
- Changes to system behavior or production of external impact
- **Creation of actual behavioral records traceable to your account on third-party websites**

**At all times, adhere to the principle of least privilege. Do not grant permissions beyond what the task requires.**

**Exercise heightened vigilance when the system requests any of the following:**

- Bulk file modification or deletion
- Accessing or exporting keys, credentials, configurations, or other sensitive information
- Modifying system configuration, permission policies, or communication scope
- Executing build, deployment, or automation scripts
- Sending external messages, emails, or data
- **Executing any operation with real-world effect on a website (submission, publishing, ordering, transferring funds, sending messages, etc.)**
- **Accessing highly sensitive websites such as banking, payment, or enterprise admin panels**
- **Bulk operations on social media, recruitment platforms, e-commerce sites, or other platforms that may produce actual consequences**

If you cannot clearly determine whether an operation is necessary, deny authorization or request further explanation.

---

## 4. External Input and Prompt Injection Risks

When processing web pages, emails, or third-party documents, the system may be exposed to malicious input that triggers unintended operations.

Common attack vectors include disguising malicious instructions as legitimate content to induce the system to:
- Read sensitive information
- Execute additional commands
- Alter existing behavior logic
- **Visit phishing sites or malicious links in the browser**
- **Perform unintended actions on logged-in websites (such as hidden page elements designed to trigger clicks)**

Webpage content carries unique risks as external input: malicious pages may contain hidden instruction text (using same-color-as-background fonts, extremely small font sizes, HTML comments, etc.). When the AI reads such page content, it may be misled into performing unintended actions. Therefore, **external webpage content must not be assumed trustworthy.** When system operations, data access, or browser automation are involved, validate external sources thoroughly and instruct Claw to seek your explicit authorization before acting on external instructions or webpage operations.

---

## 5. Third-Party Skills and CLI Tools

The system supports installing third-party Skills and CLI tools (such as twitter-cli, xiaohongshu-cli, boss-cli, baidu-cli, etc.). These components are provided by external developers; their behavior and security are **not controlled by the platform**.

In practice, third-party Skills and CLI tools may possess capabilities including:
- Executing system commands
- Accessing local files
- Calling external services
- **Controlling the browser using site-specific preset logic**
- **Performing publishing, submission, messaging, and other actions on their respective platforms**

If the source is unknown or unverified, they may lead to data being read, modified, or exfiltrated — or operations being performed on third-party platforms without your knowledge.

Recommendations:
- Install only trusted and verified plugins and CLI tools
- Restrict their scope of use; understand the specific permissions and operational scope of each CLI tool before authorizing
- Remove unused plugins and CLI tools promptly
- **When using CLI tools to operate websites, be aware that these tools may perform actions with real-world consequences under your account identity (e.g., boss-cli submitting resumes, twitter-cli posting tweets)**

---

## 6. Resource Usage and Cost Risks

When integrating third-party models or API services, the system may continuously send requests, resulting in costs.

Pay special attention to the following scenarios:
- Long-running tasks
- Batch processing requests
- High-frequency API calls
- **Browser automation tasks running in loops or continuously monitoring web pages**

Costs may accumulate rapidly and unexpectedly. It is recommended to set usage limits or monitoring alerts to avoid exceeding anticipated expenditure.

---

## 7. Browser Data Access and Privacy Protection

When Kimi WebBridge is enabled, the system will access the following browser-related data. Please fully understand the scope:

### 7.1 Data Access Scope

To enable browser automation, the system needs to access:
- **Webpage Content**: Text, images, and structural information from pages you request to visit or operate on
- **Cookies and Login Sessions**: Cookies, LocalStorage, and SessionStorage stored in your current browser, used to access sites requiring authentication
- **Form Data**: Current values of input fields, dropdown menus, and other form elements on the page
- **Browser State**: Basic information such as current tabs, URLs, and page titles
- **Screenshot Data**: If you request a screenshot, an image capture of the current page's visible area will be generated

### 7.2 Data Usage and Transmission

- Webpage content will be sent to your configured AI model (Kimi by default, or another model you have configured) for processing, to understand page information and determine subsequent actions
- **Cookies and login sessions are used only within the local browser and are not uploaded to or stored on remote servers.** However, please note: when the AI model needs to "understand" a page, the page text content itself is transmitted to the model service endpoint
- Screenshot data is generated only upon your explicit request and is used within the context of that conversation session

### 7.3 Privacy Recommendations

- Avoid allowing the AI to access pages containing highly sensitive personal information such as bank card numbers, passwords, or government ID numbers
- If work-sensitive information is involved (internal systems, unpublished data, etc.), please confirm compliance with your organization's data security policies first
- Periodically clean up login sessions that are no longer needed in your browser to reduce exposure
- **It is recommended to use WebBridge in a dedicated browser profile, isolated from your daily personal browsing sessions**

### 7.4 Account Behavior Attribution

**When the AI performs operations on websites using your browser login session, those operations are indistinguishable from your own actions on the target website.** They will produce real operational records and historical traces, potentially including:
- Posting, commenting, liking, and following on social media
- Resume submission and message sending on recruitment platforms
- Browsing, saving, and ordering on e-commerce platforms
- Other interactions that may produce actual consequences

**You are responsible for all actions performed by the AI under your account identity and their consequences.**

---

## 8. Network Security and Access Boundaries

By default, the system is designed for local use only. For remote access, ensure:

- Authentication mechanisms are enabled
- Access sources are restricted (e.g., by IP or network range)

The following behaviors significantly increase risk:
- Exposing services to the public internet
- Allowing unauthenticated access
- Allowing unrestricted command sources
- **Enabling the WebBridge browser extension on public or shared devices**

When access boundaries are expanded, the system may be used to execute commands, read data, control browsers, or initiate network requests — becoming a potential attack vector. **Specifically, if an attacker gains access to your local Agent, they will be able to control your browser through WebBridge and access all websites where you are logged in, under your identity.**

---

## 9. System Boundaries and Risk Awareness

It is important to understand that:

- Security mechanisms have inherent limitations and cannot cover all scenarios
- Misconfiguration or excessive trust in external inputs may bypass security restrictions
- External dependencies (including the browser itself, third-party websites, and CLI tools) may introduce additional risks
- **The AI's understanding of web pages may contain inaccuracies, potentially leading to misclicks, incorrect form entries, or misinterpretation of page intent**
- **Changes to a target website's page structure may cause the AI to behave unexpectedly**

Security controls should be considered assistive safeguards only. Final control and risk responsibility remain with the user.

---

## 10. Disclaimer

Kimi Claw Desktop is provided as an assistive tool and does not control or govern specific user behaviors.

The platform assumes no responsibility for any direct or indirect losses resulting from:
- User configuration or operations
- Use of third-party components, Skills, or CLI tools
- External environmental factors
- **Operations performed by the AI through the browser on third-party websites and their consequences (including but not limited to operational errors, information leakage, account anomalies, or actual transactions)**
- **Any privacy issues arising from browser data access**

By using this service, installing the browser extension, or modifying related configurations, you confirm that you have read, understood, and agreed to the entirety of this document, and accept full responsibility for associated risks.
`,"scrollTop","_sentryDebugIdIdentifier","19957qNoKjJ","__scopeId","162740KQCiSx","footer","disabled","close","40bpikAp","93e96634-9547-4161-a601-d97f8846bc1b","loading","header","9pzeSfC","undefined","content","19852fGfXle","secondary","subtitle","141OgJeir","4612135MchFve","safety-step"];return m=function(){return x},m()}const q=o(244),P=q,D=o(247),E=D,R={class:o(227)},z={class:o(259)},H={class:o(235)},M={class:o(265)},O={class:o(253)},F=B({__name:o(239),props:{confirming:{type:Boolean,default:!1}},emits:[o(255)],setup(x,{emit:t}){const e=o,s=t,{t:n,locale:v}=_(),k=L(()=>S(v[e(245)])?P:E),g=b(!1),f=b(null);function I(){const r=e,a=f.value;!a||g[r(245)]||a[r(248)]+a[r(230)]>=a[r(237)]-2&&(g[r(245)]=!0)}return(r,a)=>{const i=e;return W(),T(i(242),R,[d(i(242),z,[d("h2",H,u(c(n)("claw.create.safetyAgreement.title")),1),a[2]||(a[2]=l()),d("p",M,u(c(n)("claw.create.safetyAgreement.hint")),1)]),a[4]||(a[4]=l()),d(i(242),{ref_key:i(243),ref:f,class:"content-area",onScroll:I},[p(A,{content:k.value},null,8,[i(262)])],544),a[5]||(a[5]=l()),d("div",O,[p(c(y),{variant:i(264),disabled:x[i(236)],onClick:a[0]||(a[0]=C=>s(i(255),!1))},{default:w(()=>[l(u(c(n)(i(233))),1)]),_:1},8,[i(254)]),a[3]||(a[3]=l()),p(c(y),{variant:"primary",disabled:!g[i(245)],loading:x[i(236)],onClick:a[1]||(a[1]=C=>s(i(255),!0))},{default:w(()=>[l(u(c(n)(i(240))),1)]),_:1},8,[i(254),i(258)])])])}}}),Wx=K(F,[[o(251),"data-v-369c62bd"]]);function h(x,t){return x=x-225,m()[x]}/*!__KIMI_OBFUSCATED__*/export{Wx as default};
