# 包与命令行

合约有依赖、多个入口，或需要复现构建时，用包来管理。除了新建项目，以下命令都在包目录里执行。

## 创建包 {#create-a-package}

执行 `cellc new my_contract`，进入新目录，编写 `src/main.cell`。清单指定语法版次和入口。其他模块放到声明的源码目录下，再显式导入要用的符号。

~~~toml
[package]
name = "my_contract"
version = "0.1.0"
edition = "2027"
entry = "src/main.cell"
~~~

## 固定依赖图 {#lock}

确实要解析依赖时才运行 `cellc lock`。清单和 `Cell.lock` 一起保存。第 5 版锁文件为每个包名固定一组坐标，并记录来源、清单摘要、编译器要求、功能选项、测试入口和链身份。两个依赖要求同名包的不同来源时，需要先统一选择。

~~~bash
cellc lock
cellc check --frozen --offline --target-profile ckb
cellc build --frozen --offline --target riscv64-elf --target-profile ckb
~~~

## 检查整个工作区 {#workspace}

`--locked` 保留已选版本，`--frozen` 还禁止联网和写锁文件。先备好本地依赖，再离线操作。要找一个模块为什么被选中，先看解析图，再看目标对应的构建单元。

~~~bash
cellc check --workspace --frozen --offline
cellc resolve-graph . --offline --json
cellc build-plan . --target riscv64-elf --target-profile ckb --offline --json
~~~

## 先看升级计划 {#upgrade}

先生成计划，再决定要不要改锁文件。逐一检查变化的包、依赖它们的项目、公开接口、数据结构和存储布局。只对看过的计划执行 `cellc update --apply-plan target/upgrade-plan.json`。输入有变动就重新生成。

~~~bash
cellc update-plan . --offline --output target/upgrade-plan.json
~~~

## 读报错和检查格式 {#diagnostics}

先看第一处文件名、行号和列号。程序读取诊断用 `--json`。`cellc fmt --check` 只报告差异。`cellc fmt` 会保留注释，在替换每个文件前核对解析结构。

~~~bash
cellc fmt --check
cellc check --all-targets --json
cellc doc
~~~
