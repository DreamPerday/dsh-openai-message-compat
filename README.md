# 消息内容兼容 / Message content compatibility

**OpenDesign 自动兼容**：现有 `llm-pi-ai` 来源中指向 OpenDesign 的来源可使用独立的[自动兼容包](packages/dsh-opendesign-auto-compat/README.md)，无需切换来源。下文介绍原有的独立兼容来源插件。

适用于 **DSH 的 OpenAI Chat Completions 兼容模型来源**。默认提供 `OpenDesign（空消息兼容）` 示例，可配置为其他网关。它不是只修某一台电脑、某个会话或某个消息索引的脚本。

## 能解决什么

某些网关拒绝历史中的空用户消息或纯空白内容，返回 `empty_message_content` / `messages[n].content`。本插件在原适配器完成请求转换后，通过 SDK 的 `onPayload` 钩子处理即将发送的独立协议对象：

- 跳过没有实际内容的 user/system/developer 消息，以及没有内容也没有工具调用的 assistant 消息；
- 保留只有工具调用的 assistant 消息，不删除工具调用；
- 空工具结果替换为明确的 `(no tool output)`，保留工具 ID 和调用/结果配对；
- 移除内容数组中的空白文本块，保留图片、音频和未知扩展块；
- 不修改原始会话日志、不压缩或删除历史、不修改冻结的 LOOP 请求，不改变实际权限。

历史里原有的空消息和以后产生的空消息都会在**选择本插件来源时**经过同一处理。不需要针对每个索引另打补丁。

## 安装与使用

1. 推荐在 DSH 对话中让助手使用 `plugin_manager` 安装下载的 `.tgz` 文件（action 为 install_bundle，target 为安装包的绝对路径）。也可使用支持包路径的插件安装入口。若只能安装本地目录，解压源码 ZIP 后，先在该目录执行 `pnpm install --prod --ignore-scripts`，再选择包含本包 [package.json](<package.json>) 的目录；**不能把尚未安装依赖的源码目录直接链接安装**。目录方式需要可用的 Node.js/pnpm，推荐优先使用 `.tgz` 方式。
2. 安装器可能要求批准间接依赖的安装脚本。本次验证遇到 `@google/genai@2.21.0` 和 `protobufjs@7.6.6`；先核对安装器实际列出的包和版本，由你明确决定是否批准，不要绕过安全提示。该批准只属于当前机器/profile，不随安装包转移。若插件管理器提示重启，请完全退出并重开 DSH。
3. 打开模型/来源设置，找到 **OpenDesign（空消息兼容）**。默认 API 地址为 `https://amr-link.open-design.ai/v1`，模型 `deepseek-v4.1-flash`。
4. 默认引用 `CC_SWITCH_DSH_OPENDESIGN`，与使用该引用的原 OpenDesign 来源共用凭据；凭据服务更新同一引用后，兼容来源下一次请求会读取更新值。若你的原来源使用其他凭据引用，请将兼容来源的 apiKeyEnv 设置为与原来源完全相同；仅在 CC Switch 修改 Key 并不保证 DSH 的凭据已同步，须确认原来源实际能使用新 Key。安装包不包含密钥。
5. 回到出错会话，在模型选择器里选择 **OpenDesign（空消息兼容）** 下的模型。原来的 `opendesign` 来源不受影响，也不会自动被替换。
6. 在输入框中发送非空文字继续工作。先用普通消息确认可用，再继续重要任务。

**仅安装而仍选择原来源，不会生效。** 不自动启动任何训练、SSH 或其他任务。

## 其他来源

插件设置中的 `providers` 是可编辑字典，每个键必须是未被其他插件占用的来源 ID，例如 `my-gateway-compat`。可增加多个来源。每个来源需要显式配置：

```yaml
providers:
  my-gateway-compat:
    displayName: My gateway（消息兼容）
    api: openai-completions
    baseURL: https://your-gateway.example/v1
    apiKeyEnv: MY_GATEWAY_API_KEY
    models:
      - id: your-model-id
        name: Your model
        input: [text]
        contextWindow: 128000
```

模型能力、上下文窗口和 reasoningEfforts 必须按你的服务填写，不要照抄示例能力。需要图片输入时明确声明 `input: [text, image]`，但这不会让不支持图片的模型获得视觉能力。密钥通过 DSH 凭据服务配置，不要写入插件源码或对外分发的配置。不要使用与现有来源相同的字典键；出现冲突应改名，而不是删除原来源。

原有的超时、重试、headers、compat 等设置沿用上游适配器配置模型；它们不是本插件新增的权限。

## 支持范围与限制

- 运行时要求：DSH `>=0.2.2-rc.5 <0.2.3`，pi-ai 1.3.0；实际验证版本与结果见[发布说明](<RELEASE_NOTES.md>)。尚未验证的其他 DSH 版本不保证兼容，升级后应重新验证。
- 仅支持显式 `api: openai-completions`。不宣称支持 Responses、Anthropic、Gemini 或任意网页聊天接口。
- 不修复鉴权、额度、模型不存在、上下文超限、无效工具 Schema、孤立工具结果、网络/服务超时等其他错误。
- 不伪造工具调用或结果 ID，不把推理内容挪入可见正文，不丢弃未知内容类型来掩盖协议问题。
- 若一整个请求都没有可用消息，会明确失败并要求输入非空文字，而不是伪造用户指令。
- 新来源与原来源属于独立适配器，第一次切换可能按 DSH 规则退化重放旧的供应商专用元数据；原正文和工具记录不被修改。

## 卸载

在插件管理器移除 `dsh-openai-message-compat`，然后切回原来源。不会删除对话历史或凭据。卸载后本插件来源不再可用。

## 许可证与源码

MIT。包含 DeepSeek Harness 上游适配器的获许可修改副本；原安装包未修改。详见本包的 [NOTICE.md](<NOTICE.md>)、[LICENSE](<LICENSE>)、[UPSTREAM.json](<UPSTREAM.json>)。源码随包提供，无需用户本机安装 TypeScript 或编译器；运行使用预构建的 [dist/index.js](<dist/index.js>)。本插件本身没有生命周期安装脚本，但间接 SDK 依赖可能要求脚本审批，见安装步骤。
