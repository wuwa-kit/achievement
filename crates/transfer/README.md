# Rust 网页交接服务

此 crate 为网页 handoff 兼容协议提供测试宿主。当前 Tauri 客户端直接保存本地档案，不再启动交接服务。服务绑定随机回环端口，使用 v1 handoff 协议，检查 Origin、Host、Bearer 密钥及 transferId；成功接收后由宿主停止会话。

在仓库根目录执行：

```powershell
mise exec -- cargo test --manifest-path crates/transfer/Cargo.toml
mise exec -- pnpm publish:test-host
```

`transfer-test-host fixtures DIRECTORY` 生成两份虚构 v3 账号档案；`transfer-test-host serve PAYLOAD TICKET` 启动服务，将浏览器接收链接写入 TICKET，收到确认后输出 `Received` 并退出。测试目标为 `http://127.0.0.1:14231`；旧客户端链接的目标为正式网站。

真实 HTTP 测试覆盖来源与凭据校验、预检、完整载荷、缓存策略、错误/超大确认请求、接收和取消。该服务、测试宿主及档案生成均不需要其他语言运行时。
