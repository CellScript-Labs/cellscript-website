# CKB 词汇表

拿一笔转账来看。先找到花掉的 Cell，再找谁能授权这笔支出，最后看哪个新 Cell 归收款人。

## Cell、输入、输出和容量 {#cell}

- **Cell** 带有容量、Lock、可选的 Type 和数据。尚未花掉的 Cell 叫活 Cell。**OutPoint** 用创建它的交易哈希和输出序号定位它。
- **输入**花掉一个活 Cell，**输出**创建一个新 Cell。转手时，原来的被花掉，收款人得到一个新的。详见 [CKB 的 Cell 模型](https://docs.nervos.org/docs/ckb-fundamentals/cell-model)。
- **容量**用 shannon 计量，要能覆盖 Cell 占用的空间。数据里存的代币数量另算。见[资源与 Cell](/docs/resources/)。

## Lock、Type 和身份 {#scripts}

- **Lock Script** 检查谁有权花钱。完整 Lock 相同的输入属于同一个 **Lock 组**。
- **Type Script** 能检查同组输入输出之间的规则，例如代币总量是否相等。完整脚本包含代码哈希、哈希类型和参数 **args**。
- **TYPE_ID** 可以让替换后的 Cell 延续同一个身份。**身份规则**还要说明哪一个业务对象必须延续。保持 Type 相同，未必能保住所有业务字段。
- 构建器可在 `args_parts` 里按顺序提供字节片段。参数只选一种写法。见[目标配置](/docs/targets/)。

## 见证与依赖 {#evidence}

**见证**里可以放签名或动作参数。**Sighash** 是签名覆盖的摘要。要弄清哪些交易字段和见证内容参与了计算。

**CellDep** 引用一个 Cell，不会花掉它。**DepGroup** 指向一组依赖。**HeaderDep** 引用区块头。**筛选记录**说明构建器按什么条件选出活 Cell。把记录和实际输入对上，再看它是否仍可用。见[交易数据](/docs/transaction-data/)。

## 构建记录里有什么 {#build}

**ProofPlan** 列出入口要满足的条件。**TemplateLayout** 说明字段摆在哪里。**ProtocolGraph** 把动作、流程和证据连起来。**编译回执**把源码、生成的记录和产物对应起来。即使回执签过名，也无法告诉你构建之后输入有没有被花掉。见[验证指南](/docs/verification/)。
