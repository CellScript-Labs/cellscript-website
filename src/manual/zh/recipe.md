# 用 Recipe 组合动作

一张维修工单还剩十个工作单位。甲队接四个，乙队接六个。三个合约都要认这次分配，交易里却只需要写一份汇总。

## 先把两段画出来 {#work-order}

`examples/recipe-work-order` 里的 21 号工单从第 0 版开始。一笔交易把它推进到第 1 版，写一份 `AssignmentSummary`，再创建两枚分工 Cell。区间不含右端点，所以编号 4 只分给乙队。

| 队伍 | 起点 | 终点，不含 | 数量
| --- | ---: | ---: | ---:
| 甲队 | 0 | 4 | 4
| 乙队 | 4 | 10 | 6

## 先命名结果，再定输出 {#actions}

`split-work` 需要 `advance` 和 `allocate`。在 `allocate` 内部，`summarize` 写汇总，`assign` 按计划分工。`advance` 和 `assign` 都读编号 1 的同一项输出。父子关系表示谁需要谁，值之间的依赖才决定先算哪一步。

## 在交易里定位四项输出 {#outputs}

打开 `examples/recipe-work-order/src/main.cell`，顺着 `ckb::output` 里的交易下标看。这笔分工交易有旧工单输入，因此 `advance` 走更新分支。没有输入的分支用来创建工单。

| 输出下标 | 数据 | 对照内容 |
| --- | --- | --- |
| 0 | `WorkOrder` | 21 号工单前进一版，总量仍是 10，已分配 10。 |
| 1 | `AssignmentSummary` | 工单号 21，版本 1，分界点 4，总量 10。 |
| 2 | 第一份 `Assignment` | 1 队拿到编号 0 至 3。 |
| 3 | 第二份 `Assignment` | 2 队拿到编号 4 至 9。 |

顺着 `advance` 里的 `has_linked_summary(0)` 和 `assign` 里的 `has_linked_summary(2)` 往下看。两处都把输出 1 的 Type 哈希与各自输出里 32 字节的 Type 参数比较。即使抄了一份完全相同的数据，换个 Type 哈希也对不上。

试着在纸上把输出 2 和 3 交换位置。件数和总量都没变，可 `first.team` 已经变成 2，`assign` 要求这里是 1。这就是[实际输出下标](/docs/protocol-bundle/#roles)的重要性。

## 读数可以共用，额度只能分一次 {#sharing}

给结果指定生产者、数据结构和读取方。规划器会把每位读取方对应到同一个真实输出。一个输入也可以同时被 Lock 和 Type 找到。但金额和数量只能分一次，已经给甲队的四个单位不能再分给乙队。中间计算值只有被安排到实际输出时才会成为 Cell。

## 故意改错一处 {#errors}

把第二段起点改成 3，两队就抢到了同一个单位。删掉 `summarize`，两个读取方都少了必需结果。把上限定为 9，十个单位就分不完。两项精确容量要求互相冲突会报 `PB206`。金额无法确定时，对应输出会标记为未知，不能拿零代替。

## 用同样的办法处理付款 {#settlement}

一次兑换会约定付款，钱包动作也要读这笔钱。把两个条件放在同一项输出上。支付金额仍由定价规则计算。规划器把角色落实到 [ProtocolBundle](/docs/protocol-bundle/)，再由钱包签字并核对完整交易。可以接着看[撤出再存入](/docs/settlement/#migration)的例子。
