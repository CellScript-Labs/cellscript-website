# 示例合约

按你想弄清的问题挑一个例子。试写区会把入口和用到的依赖一起打开。

## 钱和资产怎么动 {#money}

- [代币](/playground/?example=token)里有发行、转账、销毁和合并。试着找出合并时检查符号的那一行。
- [NFT](/playground/?example=nft) 追踪单件藏品的挂牌和出价。[AMM](/playground/?example=amm) 同时追踪两种储备。
- [分期解锁](/playground/?example=vesting)看一笔拨款怎样分段释放。[发行](/playground/?example=launch)把代币模块和池子接在一起。

## 谁能花这笔钱 {#authority}

[多签](/playground/?example=multisig)和[时间锁](/playground/?example=timelock)约束的是不同条件。对照[哈希锁](/playground/?example=blake2bHash)和[委托验证](/playground/?example=delegateVerify)，找出检查真正发生的位置。[见证来源](/playground/?example=witnessSource)和[管道示例](/playground/?example=multiStepPipeline)则能看到数据怎样送过去。

## 怎样把规则写出来 {#language}

把[标准写法](/playground/?example=canonicalStyle)和[标准库](/playground/?example=stdlib)对照着读。再从[创建身份](/playground/?example=ckbTypeIdCreate)追踪到[身份的延续和终止](/playground/?example=identityLifecycle)。最后对比[订单簿](/playground/?example=orderBook)、[登记表](/playground/?example=languageRegistry)里的局部检查和[有范围的不变量](/playground/?example=scopedInvariant)。

## 哪些例子需要在本机跑 {#native}

想运行入口、核对预期的运行时错误，先试[两份本地场景](/docs/artifacts/#counts)。要查实际输入输出，就要准备[交易样本](/docs/protocol-bundle/#check)。要看多个脚本如何协作，读[工单示例](/docs/recipe/#work-order)。实际管理储备的合约在 `examples/finance`，七份 [Fiber 源码](/docs/fiber/#assets)在 `examples/fiber`。
