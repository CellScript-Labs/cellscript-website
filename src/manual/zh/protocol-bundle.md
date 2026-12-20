# 用 ProtocolBundle 组交易

两个脚本可以检查同一项输出，彼此不必调用。ProtocolBundle 把各脚本各自负责的条件放到同一笔待签交易上。

## 每个参与方要对上三种身份 {#identities}

以代币转账为例，先找资产的 Type 和输入的 Lock。逐个核对它们用哪个程序和入口、部署在哪里，以及带上实际参数后的完整脚本。两个输出即便共用程序，也可能分属不同脚本组。

`CellDep` 提供代码或数据。要让一个组参与验证，还得在相应输入或输出上使用这个脚本。[运行子程序](/docs/transaction-data/#ipc)则是另一项操作。

## 把两个读取方对到同一项输出 {#roles}

拿[工单的四项输出](/docs/recipe/#outputs)做例子。在 `AssignmentSummary` 这个封闭角色里，`summarize` 提供输出 1，对应的 Cell 声明用 `exclusive`。`advance` 和 `assign` 都在下标 1 上用 `shared-read`。三方还要给出相同的 Molecule 类型名和结构哈希。

在输出 4 再放一份汇总，让其中一方去读，位置就对不上了。即使都指向输出 1，把读取方也标成拥有者仍然会冲突。位置和权限要分开查。如果各方共用的是见证字段，写入方用 `exclusive-write`。

交易数组要保持 CKB 里的顺序。本地证明文件挪动只改变路径。调换输出顺序会改变解析后的组合和它的 `bundle_hash`。

## 离线核对提案 {#check}

先备好各产物、ABI 和验证记录。在输入文件里列出同一笔交易、各脚本扮演的角色和对输入、输出或见证字段的要求。封闭角色要指定唯一生产者、读取方、准确的数据结构和共用位置。下面的文件由构建器提供。

~~~bash
cellc protocol bundle check protocol-bundle.json --output build/protocol-bundle.report.json --json
~~~

## 签名前读报告 {#report}

先确认 `status` 为 `ok`、`conflicts` 为空，再逐个查找每份产物对应的交易验证结果。发生冲突时，先看 `code` 指的是哪条规则，再用 `key` 定位共用位置，用 `artifacts` 找出涉及哪几方。例如 `PB206` 可能来自两方给出的容量要求互不兼容。把输出和双方声明协调好，再跑一次检查。

离线核对通过时，选中的输入可能已经被花掉了。请求签名前，用同一网络和同一笔交易核对活输入与依赖。发现输入变了，就[重新组装提案](/docs/recovery/#retry)，再和最初的请求比较。

## 构建时再选参与方 {#open}

已经选定部署，就写明它的身份。想在交易时再挑一个池子，就提前约定哪些池子可以用。检查接口、获准产物、部署、实际脚本、角色和花费权限。生成的 `openHandleWitnessFromCheckedBundle` 从检查结果提取本次选择。签名前要绑定好，之后再改见证就得重新核对和签名。

~~~bash
cellc protocol bundle check bundle.json --open-admission open.json --output report.json --json
~~~

## 把确定的交易交给钱包 {#wallet}

在生成的 TypeScript 客户端里，把参与方交给 `prepare`。将返回的请求送到外部签名器。下面的片段从钱包签好之后继续。提交前核对网络、创世块、仍可花费的 Cell、费用、容量和最终脚本组坐标。

~~~typescript
const client = builder.createProtocolBundleClient(runtime);
const flow = await client.prepare(bundleInput, [artifact, authArtifact]);
const request = client.signingRequest(flow.prepared);
const signed = await client.resumeSigned(flow.prepared, signedTransaction);
const accepted = await client.acceptSigned(signed);
~~~

## 提交之后还要查什么 {#confirmation}

SDK 分开记录试运行、提交和确认。保存签名字节和交易哈希，检查交易在当前主链上是否达到要求的深度。链头变化时重新看。确认回执记录的是一次观察。这里仍要自己选实际输入，也不能从总周期推算每组的实测周期。
