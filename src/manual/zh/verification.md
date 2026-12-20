# 元数据与验证

审查时把三个问题分开。这些字节来自哪份源码？检查器对程序查到了哪一步？具体一笔交易执行时发生了什么？

## 选择验证方式 {#assurance-layer}

**Developer** 走 `compiled` 路径，适合依赖已锁定时频繁试改。仅编译的 ELF 构建写出程序和元数据，结构检查标为 `not-requested`。冻结源码检查和 TypeScript 生成也能走这条路。

**Architect** 走 `independent` 路径。默认的本机 ELF 构建还写出代码生成记录和源码映射。选定一种方式后，同一次生成的文件放在一起。

~~~bash
cellc build --target riscv64-elf --target-profile ckb --artifact-assurance independent
cellc verify-artifact build/main.elf --verify-sources --json
~~~

## 读一份转账报告 {#report}

打开[第一次构建](/docs/start/#verify-the-artifact)里转账验证命令输出的 JSON。加了 `--verify-sources` 以后，先找下面这些顶层字段。同一份报告里，可以同时看到构建检查通过、程序还没执行。

| 字段 | 本例的值 | 说明 |
| --- | --- | --- |
| `status` | `ok` | 本次请求的检查已通过。 |
| `sources_verified` | `true` | 检查器核对了源码字节。 |
| `structural_verification` | `verified` | 独立结构检查已通过。 |
| `semantic_equivalence_claimed` | `false` | 报告没有声称程序语义完全等价。 |
| `ckb_vm_evidence` | `not-executed` | 这次检查没有运行虚拟机。 |
| `chain_evidence` | `not-provided` | 这次检查没有链上结果。 |

在 `checked_transaction_runtime_input_requirement_summaries` 里搜 `create-output-lock`，就能找到对 `next_token` 的检查。等真实交易给出 Lock，程序才会拿它与 `to` 比较。要看一次虚拟机执行结果，可以另跑[场景包](/docs/artifacts/#run-both-evidence-tiers)。

## 找出过期的源码 {#changed-source}

在代币包的临时副本里构建转账入口，先验证一次。接着给 `src/main.cell` 加一行 `// edit`。先别重新构建，直接再跑上面的验证命令。此时源码大小和记录的大小不一致。把源码逐字恢复后，原来的检查又会通过。

如果这次改动确实要保留，就重新构建选定的入口，再生成配套客户端。把旧产物另存一份，以便追溯每一组文件分别来自哪份源码。

## 只为一次转账生成客户端 {#client}

在 `examples/token` 目录里，先检查锁定的源码，再给 `transfer_token` 生成 TypeScript 客户端。第一条命令检查包，第二条才选择动作。钱包只需引用这次生成的接口。把两条命令里的 `compiled` 换成 `independent`，就能对同一份源码做独立检查。检查方式变了，转账规则不会变。

~~~bash
cellc check --frozen --target-profile ckb --artifact-assurance compiled
cellc gen-builder . --frozen --entry-action transfer_token --target-profile ckb \
  --artifact-assurance compiled --target typescript --output sdk-compiled
~~~

## 从外到内读报告 {#inspect}

1. 对照源码摘要、目标配置、构建产物和选中的入口。
2. 找到入口 ABI、Cell 角色、字段、允许的效果和见证位置。把 `TemplateLayout` 与构建器真正给出的输出对照。
3. 顺着 [ProofPlan](/docs/invariants/) 找到实际检查。把仍由构建器或外部验证器负责的条件列出来。
4. 成功和拒绝两条路径都看。编译回执能定位一次构建，不能说明一笔付款已经到账。

## 选择仓库检查 {#unified-gate-entry-points}

在仓库根目录运行 `./scripts/cellscript_gate.sh`，按目的选一个参数。

| 参数 | 使用场合 |
| --- | --- |
| `commit` | 日常修改，另跑本次改动的行为测试 |
| `dev` | 工作区集成、检查器变异测试、模拟器和部分后端测试 |
| `ci` | 全工作区测试、静态检查、注册表、虚拟机场景和官网 |
| `backend` | 涉及汇编器、ABI、中间表示或机器码的改动 |
| `release`、`release-quick` | 发布准备，需要指定版本的 CKB 源码、SDK、验证器和打包工具 |

## 做发布决定之前 {#release}

部署审查需要签名交易、实际依赖、节点结果和实测成本。先确认编译器与证据版本匹配。原语检查 `--primitive-strict 0.16` 另有用途。缺了节点结果，浏览器检查或模拟器测试都补不上。
