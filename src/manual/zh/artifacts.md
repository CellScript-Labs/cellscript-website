# 构建产物与可执行测试

仓库里的 examples/scenario_basics 带了两个场景，一个成功，一个故意触发断言。先把两者跑通，再写自己的用例。

## 收齐四个文件 {#build-the-four-file-bundle}

到 `build/` 找 `main.elf`、`main.elf.meta.json`、`main.elf.lowering.json` 和 `main.elf.sourcemap.json`。后两个文件把类型化操作、分支、调用和源码位置对应到最终指令范围。

~~~bash
cd examples/scenario_basics
cellc build --frozen --offline --json
cellc verify-artifact build/main.elf --json
~~~

## 检查器如何复核 {#independent}

检查器沿程序核对控制流、栈帧、调用、数据长度和失败出口。`CoreSemanticId` 对应类型化程序，`SourceDigest` 对应源码字节。标识相同本身无法证明每一条指令的语义。文件挪过位置时，显式给出同批记录的路径。

```bash
cellc verify-artifact build/main.elf \
  --metadata evidence/main.meta.json \
  --lowering-record evidence/main.lowering.json \
  --source-map evidence/main.sourcemap.json \
  --json
```

## 为什么看不到某个函数 {#specialization}

以只选转账入口的构建为例。编译器把已知的常量传进辅助函数，删掉走不到的分支。最后一个调用点也消失时，函数就不必留在 ELF 里。记录的类型信息仍在元数据中，未用到的描述符可以从程序里省去。

核对一次整数转换时，沿着源码映射找到超出范围时的退出路径。比较两个版本的成本时，用同一笔交易分别跑完成功和失败两条路径。仅看程序大小推不出执行周期。

## 指定预期的失败 {#scenarios}

复制 `tests/pass.scenario.json`，同时改入口和预期结果。`cellscript-test-scenario-v1` 文件里记录源码、初始 Cell、各步输入输出、依赖、见证、预期结果和资源上限。自带的 `reject` 示例要求错误码 `5`，即 `assertion-failed`。超时不算命中这个错误。

把 `tests/assertion-failure.scenario.json` 与 `tests/scenario_basics.cell` 并排打开。清单里的 `source` 指向测试目录下的源码，`entry.name` 选中 `reject`。这个动作里有一条故意让执行停下的 `require false`。这一小步的预期结果如下。

~~~json
{
  "status": "runtime-error",
  "result": null,
  "runtime_error": { "code": 5, "name": "assertion-failed" }
}
~~~

## 对比两种执行结果 {#run-both-evidence-tiers}

模拟器按源码求值，比较失败时能显示两边的值。虚拟机运行编译出来的入口。第 1 版场景不会把本地记录的 Cell 账本注入交易系统调用。只想编译才用 `--no-run`。过滤条件只选中场景清单时，这些场景也应该执行。

```bash
cellc test --backend simulator --frozen --offline
cellc test --backend ckb-vm --frozen --offline
cellc test --backend all --frozen --offline --json
```

## 四次执行，为什么只算一次通过 {#counts}

查看原始示例最后一条命令的 JSON 报告。`status` 应为 `ok`，`execution` 应为 `executed`。顶层的 `passed` 统计的是 `tests` 里那一份编译测试。真正执行的结果在 `scenarios` 里。两份场景文件（`scenario_files`）各跑两个后端，合计四条执行记录（`scenario_runs`）。

| 入口 | 场景状态 | 第一步的状态 | 运行时错误码 |
| --- | --- | --- | --- |
| `main` | `passed` | `passed` | `null` |
| `reject` | `passed` | `expected-runtime-error` | `5` |

两个后端都应该得到表里的结果。要看虚拟机周期，查 CKB-VM 那行的 `steps[0].cycles`。要看失败的断言，查模拟器那行的 `steps[0].trace`。模拟器步数和虚拟机周期各有自己的计量单位。

## 验证测试真能抓到错误 {#wrong-result}

在包的临时副本里打开 `tests/scenario_basics.cell`，只把 `require false` 改成 `require true`。保持预期不变，重跑上一节最后一条命令。这时命令应该以错误退出。诊断会点名 `assertion-fails`，解释原本预期运行时错误，实际却执行成功了。

如果结果没变，再看一次清单里的 `source`。改 `src/main.cell` 影响的是包入口，这份场景仍会读取自己的文件。恢复 `false` 后再跑一次，逐条检查四条记录。
