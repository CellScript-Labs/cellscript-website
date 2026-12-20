# 私密授权计数器

计数是公开的。授权加一所用的秘密由持有人保管。examples/zk 里的例子只证明这件事。

## 同一个动作，两种验证程序 {#counter}

本地虚拟机示例在包配置里选 Groth16 或紧凑的 PLONK/KZG。每种策略都绑定证明格式、验证程序和验证密钥。上层动作保持一致。换成付款之类的命题，就需要另写电路和策略。

~~~cellscript
action increment(witness proof: ZkProof<CounterIncrement>) {
    zk::require_valid(proof);
}
~~~

## 先确定要证明的那笔交易 {#bind}

证明绑定新旧 Cell 数据、当前 Type Script 哈希、被花费的 OutPoint 和原始交易哈希。改手续费或输出都可能改变交易哈希。这种情况下要重新生成陈述和证明。

## 同时推进多个计数器 {#set}

独立的计数器集合示例一次处理一至四个分别持有的计数器。先确定共同交易，再逐个收集证明。每个受保护输入都要对应自己的后继。

## 检查失败路径 {#testing}

集合示例在 `examples/zk/counter-set.ts`，两种验证程序的比较在 `examples/zk/plonkish-lock/counter`。分别试旧证明、另一种 Type Script 和改过的见证，记下各自失败的位置。本地跑出的结果只对这组密钥、策略和程序有效。
