# CKB 目标配置

先想清楚交易到哪里找程序。按程序内容的哈希查找，与按代码 Cell 的 Type Script 哈希查找，指向的是两种不同的东西。

## 固定程序内容 {#data}

按程序内容部署时用 `ckb`，对应 `hash_type = data2`。记录真正写进代码 Cell 的那份字节的哈希。即使源码一样，换了工具链也可能生成不同的字节。

~~~bash
cellc check --target-profile ckb
cellc build --target riscv64-elf --target-profile ckb
~~~

## 跟随一条升级线 {#type}

按 Type ID 代码 Cell 定位、使用 `hash_type = type` 时选 `ckb-type-hash`。要查谁能升级、如何追踪同一个 Type ID、客户端接受哪些版本。每次替换后的程序都要重新验证。

~~~bash
cellc build --target riscv64-elf --target-profile ckb-type-hash
~~~

## 选择实际输入之前 {#review}

核对虚拟机版本、脚本参数、依赖、见证位置和占用容量。除了资产的 Type Script，别漏掉真实输入的 Lock。试一次缺依赖，再试一次错误的哈希类型。最后在目标环境里测整笔签名交易。

## Fiber 属于哪一层 {#fiber}

Fiber 是支付网络。[资产适配器](/docs/fiber/)会检查一类满足特定条件的同质化资产。合约仍按 CKB 目标构建，节点运营者另外配置接收哪些资产。
