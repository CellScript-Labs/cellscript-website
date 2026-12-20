# 第一次编译合约

拿仓库自带的代币转账练手。构建完成后，把程序和旁边的三个文件留在一起，别人就能复查这次构建。

## 准备源码 {#prerequisites}

下载 [0.40.0-alpha.1 源码](https://github.com/CellScript-Labs/CellScript/releases/tag/v0.40.0-alpha.1)，解压后进入根目录。仓库指定 Rust 1.97.1。Cargo 还会解析工作区里的 SDK 示例，所以 Rust SDK 要和 CellScript 放在同一级目录。已经有 v5.1.0 可以跳过克隆。生成 RISC-V 程序用的是内置汇编器。

~~~bash
git clone --branch v5.1.0 --depth 1 https://github.com/nervosnetwork/ckb-sdk-rust.git ../ckb-sdk-rust
cargo build --locked -p cellscript --bin cellc
export PATH="$PWD/target/debug:$PATH"
cellc language-contract --json
~~~

先看最后一条命令的输出。这份源码的 `edition` 是 `2027`，`compiler_version` 是 `0.40.0-alpha.1`。升级旧项目时，先看[迁移说明](/docs/whats-new/#edition)。如果语法标识对不上，先确认终端调用了哪一个 `cellc`，再改示例。

## 选定转账动作 {#build-the-compiler}

进入代币包。这里还有发行和销毁动作，命令里点名 `transfer_token`，就能只为转账入口生成程序。

~~~bash
cd examples/token
cellc check --target-profile ckb
cellc build --target riscv64-elf --target-profile ckb --entry-action transfer_token
~~~

## 复查刚生成的文件 {#verify-the-artifact}

留在 `examples/token` 目录。第一条命令对照源码检查 ELF 和配套记录，第二条生成 TypeScript 接口。找不到配套文件时，先看是不是只复制了 ELF。把同一次构建的四个文件一起拿回来。

~~~bash
cellc verify-artifact build/main.elf --verify-sources --json
cellc gen-builder --metadata build/main.elf.meta.json --target typescript --output sdk
~~~

## 去生成的客户端找收款人 {#builder}

生成器应该显示 `Actions: 1`。打开 `sdk/cellscript-builder-manifest.json`，在 `actions[0]` 下查找 `name`，值应为 `transfer_token`。按顺序把 `params` 和[动作声明](/docs/transfer/#roles)核对一遍。

| `name` | `source` | `ty` | 钱包需要提供什么 |
| --- | --- | --- | --- |
| `token` | `input` | `Token` | 要花掉的 Cell |
| `to` | `witness` | `Address` | 收款人的 Lock 哈希，32 字节 |
| `next_token` | `output` | `Token` | 拟创建的后继 |

如果看到四个动作，回头检查入口选择和元数据路径。用 `sdk/src/index.ts` 之前，先核对清单和[验证报告](/docs/verification/#report)里的 `artifact_hash`。有了客户端，还要选择实际可花的 Cell 并接入签名器。

## 只编译一个文件 {#compile-one-source-file}

回到仓库根目录。单文件编译直接给路径，包构建则会读取 `Cell.toml`。两种操作都不会给 CKB 发交易。

~~~bash
cellc examples/token.cell --target riscv64-elf --target-profile ckb --entry-action transfer_token -o /tmp/token.elf
~~~

## 改一次转账 {#next}

打开[可编辑的副本](/playground/?example=token)，对照输入的数量、符号和输出给这两个字段的赋值。下一步读 [Cell 的生命周期](/docs/resources/)。
