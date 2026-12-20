# CellScript 开发文档

你想把 25 枚 CELL 转给 B。有没有可能数量一枚不少，钱却转给了别人？

## 从一笔转账开始 {#first-transfer}

把输出和输入、见证里的收款人（`to`）逐项对照。先选「改 Lock」，再选「两处都改」。图中用字母代指 Lock 哈希，这里只在本地比较三个字段。

## 回到源码找答案 {#trace}

1. [读转账动作](/docs/transfer/)，找出合约从输入复制的两个值，以及付款人指定的那个值。
2. [编译这个入口](/docs/start/)，去生成的 TypeScript 清单里核对三个参数。
3. [故意改错一行](/docs/diagnostics/)，看看[试写区](/playground/?example=token)会报什么错。修好后，在本机[测试一次预期中的拒绝](/docs/artifacts/#scenarios)。

刚接触 CKB，可以先看 [Cell、Lock 和 Type](/docs/glossary/#cell)。

## 按手头的事找文档 {#choose}

- **写合约**　从[基本语法](/docs/language/)学起，接着看 [Cell 怎样转手](/docs/actions/)和[如何核对整组资产](/docs/invariants/)。
- **组交易**　用 [Recipe](/docs/recipe/) 排好操作，再用 [ProtocolBundle](/docs/protocol-bundle/) 对照实际交易。签名前先核对结果。
- **审查构建结果**　收齐[四个文件](/docs/artifacts/)，再[读验证报告](/docs/verification/#report)。

## 兑换与支付 {#build-a-market}

先[算一笔兑换](/docs/finance/)，再看[别人先成交一笔](/docs/finance/#second)会怎样。还可以追踪手续费怎样计入[区间仓位](/docs/positions/)，或一张订单怎样通过[多个池子](/docs/settlement/)成交。想用支付通道，先[检查 Fiber 资产](/docs/fiber/#report)，再[核对两条通道的余额](/docs/fiber-exchange/)。

## 这份文档对应哪个版本 {#version}

本手册使用 [0.40.0-alpha.1 预览版](/docs/whats-new/)和 2027 版语法。CellScript 仍在开发中。请在本地用测试资产运行示例。
