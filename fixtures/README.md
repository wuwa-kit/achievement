# 测试样本

常规 Rust 测试使用内存数据或临时目录，不依赖真实账号和游戏安装。网页交接测试使用 Rust `transfer-test-host` 生成的虚构账号：

```powershell
mise exec -- pnpm publish:test-host
mise exec -- pnpm exec playwright test handoff.spec.ts --project desktop
```

虚构档案位于 `artifacts/transfer-fixtures/`，可随时重新生成。根目录 `pnpm test:e2e` 会先完成这一步。

可选的真实档案回归仍读取被 Git 忽略的 `local/`：

- `achievements.json`：历史 v2 网页兼容样本。
- `csharp-live/achievements.json`：包含其他玩法记录的历史 v2 样本，目录名为旧采集记录标识，不依赖旧工具。
- `session-24624/achievement-snapshot-first.json`、`achievement-snapshot.json`：历史双快照样本。

缺少这些私有数据时，相应网页样本测试明确标记为跳过；交接测试不受影响。可从本地备份恢复这些文件，勿提交真实账号数据。网页静态配置来自 `data/achievement-catalog.json`。

Rust 采集回归可通过 `verify-capture DIRECTORY` 重放保存的 NetTrace、对象地址和内存读取记录，详见 [采集库说明](../crates/rust-probe/README.md)。测试输出位于根目录 `artifacts/` 或子项目的测试结果目录。
