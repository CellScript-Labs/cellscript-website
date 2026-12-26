# 0.40 Beta 1 有哪些变化

Beta 1 会检查 BIP340 调用实际运行的验证器，也会检查资源转换时每条成功路径的输出值来源。请一起升级编译器和编辑器，使用测试资产。[发布说明](https://github.com/CellScript-Labs/CellScript/blob/v0.40.0-beta.1/docs/releases/CELLSCRIPT_0_40_BETA_1_RELEASE_NOTES.md)列出了尚未完成的验收项。

调用 BIP340 时，请在消息参数前传入编译期固定的验证器数据哈希。如果显式指定 CellDep 索引，哈希紧跟在索引之后。不能从 Witness 读取预期哈希。

## 先认准语法版本 {#edition}

第一次试用可以先跑[代币转账](/docs/start/)，再看[如何组合多个动作](/docs/recipe/)。[下载 0.40.0-beta.1](https://github.com/CellScript-Labs/CellScript/releases/tag/v0.40.0-beta.1)。

核对 `2027` 和 `cellscript-source-semantics-2027-0.33-authoring-v18`。命令行、编辑器和浏览器编译器需要一起更新。已部署脚本的哈希另有规则，可以在[目标配置](/docs/targets/)里核对。

~~~bash
cellc --version
cellc language-contract --json
~~~

从旧版升级时，把 `Cell.toml` 中的编译器要求改为 `cellscript_version = "=0.40.0-beta.1"`，用 `cellc lock` 重新锁定依赖。检查锁文件的变化，再一起重建合约、元数据和客户端。

销毁资源要写清楚依据。比如代币示例在资源上声明 `consume, burn`，销毁时调用 `destroy_singleton_type(token);`。其他合约要按自己的规则选择检查方式。

## 2027 版语法 {#syntax}

普通记录用 `new` 构造，泛型调用写作 `::<T>`。语句末尾加分号，匹配分支之间加逗号。要把最后一个表达式作为返回值，就别在后面加分号。入口参数写清来源，再通过构建配置选定 Type 动作或 Lock。

调用私有函数时，可以按声明顺序给全部实参写上名字。解构记录可以只取几个字段，用 `..` 略过其余部分。布尔块从左到右短路求值。[查看写法](/docs/language/#calls)。

## 跟踪选定的入口 {#compile}

选定入口后，编译器可以把已知常量代入边界检查，移除不可达的辅助函数，省掉用不到的类型描述。一些具名调用和定长泛型能生成与手写展开版相同的指令。要判断节省了多少周期，得实测这个入口。

检查器能跨已支持的子程序调用追踪嵌套见证的长度，核对组内和交易绝对位置两种 Type 动作的标签。挪过位置的源码也要按大小限制读取。[查看数据读取规则](/docs/transaction-data/)。

## 一次排好整笔交易 {#compose}

[Recipe](/docs/recipe/) 把各个动作的结果按名字接起来，再交给钱包签字。[ProtocolBundle](/docs/protocol-bundle/) 对照参与的脚本检查最终交易。用锁定的源码给[一个动作生成客户端](/docs/verification/#client)。走独立验证路径时，还会另外检查实际部署的程序。

## 顺着例子看资金流向 {#markets}

现在可以从[发现池子](/docs/recovery/#discovery)一路读到[区间出资](/docs/positions/)、[凭证结算](/docs/settlement/#claims)、[费用与返利](/docs/market-rules/)和[签名迁仓](/docs/settlement/#migration)。中途有输入被花掉，就得重新报价。还有四个钱包共同完成八步操作的记账例子。

[Fiber 实例](/docs/fiber-exchange/)从私有网络的池子出发，经过两条通道，最后回到做市方钱包。补回库存的成本只代表那次实测。

## 配套工具 {#tooling}

[试写区](/docs/playground/)能看关联文件，也能从资金流跳到类型声明。[注册表](/docs/registry/)分别记录发布、复现构建和部署。[私密计数器](/docs/proofs/)展示了同一个动作怎样选用两种证明策略。
