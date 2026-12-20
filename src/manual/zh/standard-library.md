# 标准库

调用一个辅助函数之前，先看它究竟查了哪些字段。业务上还要保证的事情，逐条写成条件。

## 保留 Cell 外层属性 {#cell-metadata-helpers}

数据里的金额说明不了谁可以花钱。如果 Lock、Type Script 和容量都必须保留，就逐项核对。

~~~cellscript
std::cell::same_lock(coin_after, coin_before);
std::cell::same_type(coin_after, coin_before);
std::cell::preserve_capacity(coin_after, coin_before);
~~~

## 核对金额 {#accounting-helpers}

`std::accounting` 处理字段间的记账关系。涉及多个输入时，可以用 `pool` 对一组具名输入输出核对总量。先认币种。40 枚银币和 60 枚蓝币加起来，不能算作某一种币的 100 枚。

## 转移和兑付 {#lifecycle-patterns}

`std::lifecycle` 把输入与具名输出关联起来。[金库示例](/playground/?example=canonicalStyle)的转移操作列出了要保留的字段。兑付收据时，检查声明的输出类型、接收人和承接过去的每一笔金额。打开[标准库示例](/playground/?example=stdlib)与手写的关系对照。

## 限制局部计算量 {#bounded-collection-helpers}

空向量没有元素可供推断，要给出类型。映射适合按键查局部值，集合可以记下已经见过的项。集合大小、迭代和嵌套值都有上限。类型声明通过后，还要检查目标环境能执行哪些操作。

~~~cellscript
let mut keys: Vec<Hash> = [];
~~~

再看 `examples/language/collections/registry.cell` 的 `owners`。这个局部向量用 `Vec::new()` 建立，栈上预留 256 字节。每个地址占 32 字节，最多放 8 个。运行下面的命令，在结果里找 `capacity_elements`。存到 Cell 的字段和另行指定存储区域的集合各有上限。

~~~bash
cellc explain collections examples/language/collections/registry.cell --json
~~~

[多资产转账](/docs/batches/#totals)用两套集合分别给输入和输出查重。

## 读取交易数据 {#runtime-and-ckb-helpers}

组内位置用 `source::group_input`，整笔交易的位置用 `source::input`。[交易数据指南](/docs/transaction-data/)从坐标讲到类型化读取、见证切片、哈希和子程序调用。
